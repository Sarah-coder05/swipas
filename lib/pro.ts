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
