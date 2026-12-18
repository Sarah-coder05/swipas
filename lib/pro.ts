// Server-only helpers for Swipas Pro (/api/pro/*): card payments through Paystack, renewals and
// lapses. The rules themselves (prices, dates, who is Pro) live in supabase/pro.sql.
import { randomBytes } from 'crypto';
import { db, paystack } from './pay';

export const PRO_PLANS = ['m1', 'm3', 'm6'] as const;
export type ProPlan = (typeof PRO_PLANS)[number];
export const isPlan = (p: unknown): p is ProPlan => typeof p === 'string' && (PRO_PLANS as readonly string[]).includes(p);

/** Pro needs the Supabase secret key; card payments also need Paystack's. */
export const proConfigured = () => !!process.env.SUPABASE_SECRET_KEY;
export const proCardConfigured = () => proConfigured() && !!process.env.PAYSTACK_SECRET_KEY;

/** A reference nobody can guess, e.g. PRO-9F3K2A7QXM1AB2. Paystack webhooks use the prefix to tell Pro apart. */
export const proReference = () => 'PRO-' + randomBytes(8).toString('base64url').replace(/[-_]/g, '').toUpperCase().slice(0, 10) + Date.now().toString(36).toUpperCase().slice(-4);
export const isProReference = (ref: string) => ref.startsWith('PRO-');

type Authorization = { authorization_code?: string; card_type?: string; last4?: string; reusable?: boolean; channel?: string };
type Verified = { status: string; amount: number; reference: string; authorization?: Authorization };

const cardLabel = (a?: Authorization) => (a?.last4 ? `${(a.card_type || 'Card').trim().replace(/^\w/, (c) => c.toUpperCase())} ·· ${a.last4}` : 'Card');

/** Records a Paystack charge (checkout or renewal) as paid, keeping the card for renewals if Paystack allows it. */
async function recordPaid(d: Verified) {
  const a = d.authorization;
  const keep = a?.reusable && a.channel === 'card' ? a.authorization_code ?? null : null;
  const { error } = await db().rpc('pro_card_paid', { p_reference: d.reference, p_amount_kobo: d.amount, p_card_auth: keep, p_card_label: cardLabel(a) });
  if (error) throw new Error(error.message);
}

/** Checks a Pro checkout with Paystack and, if it was paid, switches Pro on. */
export async function confirmProCheckout(reference: string) {
  const v = await paystack<Verified>('/transaction/verify/' + encodeURIComponent(reference));
  if (!v.status) return { paid: false as const };
  if (v.data?.status === 'failed' || v.data?.status === 'abandoned') {
    await db().rpc('pro_card_failed', { p_reference: reference });
    return { paid: false as const };
  }
  if (v.data?.status !== 'success') return { paid: false as const };
  await recordPaid(v.data);
  return { paid: true as const };
}

type Due = { user_id: string; plan: ProPlan; method: 'wallet' | 'card'; card_auth: string | null };

/**
 * Renews every plan ending in the next 26 hours that still has auto-renew on: from the wallet,
 * or by charging the saved card. A failed try is recorded; after three the plan simply ends.
 * Then gives listings of anyone whose Pro has lapsed their 24 hours back.
 */
export async function renewPro() {
  const { data, error } = await db().rpc('pro_due');
  if (error) throw new Error(error.message);
  let renewed = 0, failed = 0;
  for (const s of (data ?? []) as Due[]) {
    try {
      if (s.method === 'wallet') {
        const { error: e } = await db().rpc('pro_pay_wallet', { p_user: s.user_id, p_plan: s.plan, p_reference: proReference(), p_renewal: true });
        if (e) throw new Error(/wallet_too_low/.test(e.message) ? 'Not enough in the Swipas wallet' : e.message);
      } else {
        if (!s.card_auth || !process.env.PAYSTACK_SECRET_KEY) throw new Error('No saved card to charge');
        const { data: u } = await db().auth.admin.getUserById(s.user_id);
        const email = u.user?.email;
        if (!email) throw new Error('No email on the account');
        const reference = proReference();
        const { data: pay, error: e } = await db().rpc('pro_card_start', { p_user: s.user_id, p_plan: s.plan, p_reference: reference, p_renewal: true }).single<{ amount: number }>();
        if (e || !pay) throw new Error(e?.message ?? 'Could not start the renewal');
        const c = await paystack<Verified>('/transaction/charge_authorization', {
          method: 'POST',
          body: { authorization_code: s.card_auth, email, amount: pay.amount * 100, currency: 'NGN', reference, metadata: { kind: 'pro', renewal: true } },
        });
        if (!c.status || c.data?.status !== 'success') {
          await db().rpc('pro_card_failed', { p_reference: reference });
          throw new Error(c.message || 'The card was declined');
        }
        await recordPaid({ ...c.data, reference });
      }
      renewed++;
    } catch (err) {
      failed++;
      await db().rpc('pro_renew_failed', { p_user: s.user_id, p_error: err instanceof Error ? err.message : 'Renewal failed' });
    }
  }
  const { data: lapsed } = await db().rpc('pro_lapse');
  return { renewed, failed, lapsedListings: (lapsed as number | null) ?? 0 };
}

/* ── Free month with a welcome code (supabase/pro-trial.sql) ─────────────── */

/** References for the ₦50 card check, e.g. PROT-9F3K2A7QXM1AB2 (not "PRO-", so they never count as a Pro payment). */
export const proTrialReference = () => 'PROT-' + proReference().slice(4);
export const isProTrialReference = (ref: string) => ref.startsWith('PROT-');
export const PRO_TRIAL_CHECK_NAIRA = 50;

/**
 * Checks a ₦50 card check with Paystack. If it went through with a card we can charge again, the
 * free month starts and the ₦50 is refunded. Returns the check's status.
 */
export async function confirmProTrial(reference: string): Promise<'pending' | 'paid' | 'failed'> {
  // Already settled (the webhook and the app's check can both get here): don't refund twice.
  const { data: k } = await db().from('pro_trial_checks').select('status').eq('reference', reference).maybeSingle<{ status: string }>();
  if (!k) throw new Error('unknown_reference');
  if (k.status !== 'pending') return k.status === 'failed' ? 'failed' : 'paid';
  const v = await paystack<Verified>('/transaction/verify/' + encodeURIComponent(reference));
  if (!v.status) return 'pending';
  if (v.data?.status === 'failed' || v.data?.status === 'abandoned') {
    await db().rpc('pro_trial_check_done', { p_reference: reference, p_status: 'failed', p_error: 'The card check didn’t go through' });
    return 'failed';
  }
  if (v.data?.status !== 'success') return 'pending';
  const a = v.data.authorization;
  const keep = a?.reusable && a.channel === 'card' ? a.authorization_code ?? null : null;
  const { error } = await db().rpc('pro_trial_begin', { p_reference: reference, p_amount_kobo: v.data.amount, p_card_auth: keep, p_card_label: cardLabel(a) });
  // Refund the ₦50 either way: started (card saved) or refused (that card can't be charged again).
  const r = await paystack('/refund', { method: 'POST', body: { transaction: reference } });
  if (error) {
    await db().rpc('pro_trial_check_done', { p_reference: reference, p_status: 'failed', p_error: /card_not_reusable/.test(error.message) ? 'card_not_reusable' : error.message });
    if (/card_not_reusable/.test(error.message)) return 'failed';
    throw new Error(error.message);
  }
  if (r.status) await db().rpc('pro_trial_check_done', { p_reference: reference, p_status: 'refunded' });
  else console.error('pro trial: ₦50 refund failed', reference, r.message);
  return 'paid';
}

type Unsent = { user_id: string; code: string; email: string; name: string | null };

/** Emails codes that haven't gone out yet (everyone's, or one person's). Returns how many were sent. */
export async function sendProCodes(user?: string) {
  if (!process.env.RESEND_API_KEY) return 0;
  const { proCodeEmail, proSendBatch } = await import('./email/pro');
  let sent = 0;
  for (let round = 0; round < 50; round++) {
    const { data, error } = await db().rpc('pro_codes_unsent', { p_user: user ?? null, p_limit: 100 });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Unsent[];
    if (!rows.length) break;
    const expires = new Date(Date.now() + 30 * 864e5);
    const n = await proSendBatch(rows.map((r) => proCodeEmail(r, expires)));
    const ids = rows.map((r) => r.user_id);
    if (n !== rows.length) { await db().rpc('pro_code_email_failed', { p_users: ids, p_error: 'Resend did not accept the batch' }); break; }
    await db().rpc('pro_code_emailed', { p_users: ids });
    sent += n;
    if (user || rows.length < 100) break;
  }
  return sent;
}

type Reminder = { user_id: string; email: string; name: string | null; period_end: string; card_label: string | null };

/** The "your free month ends in 3 days" emails. Returns how many were sent. */
export async function sendProTrialReminders() {
  if (!process.env.RESEND_API_KEY) return 0;
  const { proTrialReminderEmail, proSendBatch } = await import('./email/pro');
  const { data, error } = await db().rpc('pro_trial_reminders_due');
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Reminder[];
  if (!rows.length) return 0;
  const n = await proSendBatch(rows.map(proTrialReminderEmail));
  if (n === rows.length) await db().rpc('pro_trial_reminded', { p_users: rows.map((r) => r.user_id) });
  return n;
}
