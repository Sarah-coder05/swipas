// Server-only helpers for payments (/api/pay/*): Paystack calls, the Supabase service client,
// working out who is asking, and paying sellers out. The money rules themselves live in the
// database functions in supabase/payments-setup.sql; these routes only call them.
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from './supabase-config';
import { pz, pzCancelled, pzCompleted, pzConfigured, pzFind, pzFunded, pzUuid } from './pandascrow';
import { psConfigured, psDispute, psFunded, psRefunded, psReleased, psStatus } from './payscrow';

const PAYSTACK = 'https://api.paystack.co';

/**
 * Who holds the money for new payments. Payscrow as soon as its keys are in Vercel
 * (lib/payscrow.ts); else Pandascrow (lib/pandascrow.ts); else the older Paystack escrow
 * (PAYSTACK_SECRET_KEY). Payments already started keep the method they were made with.
 */
// Who holds new marketplace payments. Swipas never holds buyers' money itself: holding third-party
// funds needs a CBN licence (Paystack asked for proof on 12 Dec 2026). So Paystack (money held by
// Swipas, older setup) is only used for new deals if PAY_PAYSTACK_ESCROW=1 is set on purpose.
// Paystack stays on for Swipas Pro, and for finishing payments made the older way.
export const payProvider = (): 'payscrow' | 'pandascrow' | 'paystack' | null =>
  psConfigured() ? 'payscrow' : pzConfigured() ? 'pandascrow' : process.env.PAYSTACK_SECRET_KEY && process.env.PAY_PAYSTACK_ESCROW === '1' ? 'paystack' : null;

/** Set in Vercel: SUPABASE_SECRET_KEY, plus the Payscrow keys. Older Paystack payments still settle with PAYSTACK_SECRET_KEY. */
export const payConfigured = () => !!process.env.SUPABASE_SECRET_KEY && (payProvider() !== null || !!process.env.PAYSTACK_SECRET_KEY);

let admin: SupabaseClient | null = null;
/** Supabase with the secret key: can call the payment functions. Never send it to a browser. */
export function db(): SupabaseClient {
  if (!admin) admin = createClient(SUPABASE_URL, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

/** The signed-in app user making the request (from "Authorization: Bearer <token>"). */
export async function caller(req: Request): Promise<{ id: string; email: string } | null> {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data } = await db().auth.getUser(token);
  return data.user ? { id: data.user.id, email: (data.user.email ?? '').toLowerCase() } : null;
}

// The phone app runs on https://www.swipas.com/app-live (same origin); these cover local builds.
const ORIGINS = ['capacitor://localhost', 'https://localhost', 'http://localhost', 'http://localhost:3000'];
export function cors(req: Request): Record<string, string> {
  const o = req.headers.get('origin') ?? '';
  return ORIGINS.includes(o) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', Vary: 'Origin' } : {};
}
export const preflight = (req: Request) => new NextResponse(null, { status: 204, headers: cors(req) });
export function reply(req: Request, body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store', ...cors(req) } });
}

/** Turns a database error into a short code the app understands. */
export function dbError(msg: string | undefined) {
  const m = msg ?? '';
  for (const code of ['not_allowed', 'not_ready', 'already_paid', 'wallet_too_low', 'not_held', 'bad_amount', 'not_found', 'amount_mismatch', 'unknown_reference', 'payment_held', 'price_too_low']) {
    if (m.includes(code)) return code;
  }
  return 'server_error';
}

export async function readJson<T>(req: Request): Promise<Partial<T>> {
  try { return (await req.json()) as Partial<T>; } catch { return {}; }
}

/* ── Paystack ─────────────────────────────────────────────────────────────── */
type PaystackReply<T> = { status: boolean; message: string; data: T };

export async function paystack<T>(path: string, init?: { method?: 'GET' | 'POST'; body?: unknown }): Promise<PaystackReply<T>> {
  const res = await fetch(PAYSTACK + path, {
    method: init?.method ?? 'GET',
    headers: { Authorization: 'Bearer ' + process.env.PAYSTACK_SECRET_KEY, 'Content-Type': 'application/json' },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
  });
  const j = (await res.json().catch(() => ({ status: false, message: 'Paystack did not answer', data: null }))) as PaystackReply<T>;
  return res.ok ? j : { ...j, status: false };
}

/** Paystack signs every webhook with our secret key (HMAC SHA-512 of the raw body). */
export function webhookIsGenuine(raw: string, signature: string | null) {
  if (!signature || !process.env.PAYSTACK_SECRET_KEY) return false;
  const want = createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(raw).digest('hex');
  const a = Buffer.from(want), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** A reference nobody can guess, e.g. SWP-9F3K2A7QXM. */
export const newReference = () => 'SWP-' + randomBytes(8).toString('base64url').replace(/[-_]/g, '').toUpperCase().slice(0, 10) + Date.now().toString(36).toUpperCase().slice(-4);

/** Checks a checkout with Paystack and, if it was paid, marks the money as held. */
export async function confirmCheckout(reference: string) {
  const v = await paystack<{ status: string; amount: number; reference: string }>('/transaction/verify/' + encodeURIComponent(reference));
  if (!v.status || v.data?.status !== 'success') return { paid: false as const };
  const { error } = await db().rpc('pay_paystack_paid', { p_reference: reference, p_amount_kobo: v.data.amount });
  if (error && dbError(error.message) === 'unknown_reference') return { paid: false as const };
  if (error) throw new Error(error.message);
  return { paid: true as const };
}

/* ── Paying sellers ───────────────────────────────────────────────────────── */
type PayRow = { id: string; seller_id: string; seller_amount: number | null; payout_status: string; status: string };

/**
 * Sends the seller's share to their bank account for a released payment.
 * Safe to call again: Paystack refuses a second transfer with the same reference.
 */
export async function payout(paymentId: string) {
  const { data: p } = await db().from('payments').select('id,seller_id,seller_amount,payout_status,status').eq('id', paymentId).maybeSingle<PayRow>();
  if (!p || p.status !== 'released' || !p.seller_amount || p.payout_status === 'paid') return;
  const { data: acct } = await db().from('payout_accounts').select('recipient_code').eq('user_id', p.seller_id).maybeSingle<{ recipient_code: string }>();
  if (!acct) { await db().rpc('pay_payout_update', { p_payment: p.id, p_status: 'waiting_account', p_transfer: null, p_error: null }); return; }

  const t = await paystack<{ transfer_code: string; status: string }>('/transfer', {
    method: 'POST',
    body: { source: 'balance', amount: p.seller_amount * 100, recipient: acct.recipient_code, reference: 'po' + p.id.replace(/-/g, ''), reason: 'Swipas sale payout' },
  });
  if (!t.status) {
    await db().rpc('pay_payout_update', { p_payment: p.id, p_status: 'failed', p_transfer: null, p_error: t.message?.slice(0, 300) ?? 'Transfer failed' });
    return;
  }
  const st = t.data.status;
  await db().rpc('pay_payout_update', {
    p_payment: p.id,
    p_status: st === 'success' ? 'paid' : st === 'otp' ? 'failed' : 'processing',
    p_transfer: t.data.transfer_code,
    p_error: st === 'otp' ? 'Paystack is asking for an OTP. Turn off OTP for transfers in Paystack → Settings → Preferences.' : null,
  });
}

/** Releases payments whose 24 hours after handover are up, then pays those sellers. */
export async function autoRelease() {
  const cutoff = new Date(Date.now() - 24 * 3600e3).toISOString();
  // Payscrow and Pandascrow deals are released by the buyer's code, or by the escrow service itself.
  const { data } = await db().from('payments').select('id,amount').eq('status', 'held').not('method', 'in', '(pandascrow,payscrow)').not('handed_over_at', 'is', null).lte('handed_over_at', cutoff).limit(50);
  let n = 0;
  for (const p of (data ?? []) as { id: string; amount: number }[]) {
    const { error } = await db().rpc('pay_release', { p_user: null, p_payment: p.id, p_amount: p.amount, p_by: 'auto' });
    if (!error) { n++; await payout(p.id); }
  }
  return n;
}

/* ── Pandascrow ───────────────────────────────────────────────────────────── */
type PzRow = { id: string; status: string; method: string; amount: number; pz_escrow_id: number | null };

/**
 * Brings one Pandascrow payment up to date with Pandascrow: money arrived, released (by the
 * buyer's code, Pandascrow's inspection period or a dispute decision) or refunded.
 * Never trusts a webhook on its own: it always reads the escrow from Pandascrow first.
 */
export async function pzSync(paymentId: string) {
  const { data: p } = await db().from('payments').select('id,status,method,amount,pz_escrow_id').eq('id', paymentId).maybeSingle<PzRow>();
  if (!p || p.method !== 'pandascrow' || !p.pz_escrow_id) return null;
  const e = await pzFind(p.pz_escrow_id);
  let status = p.status;

  if ((status === 'pending' || status === 'expired') && pzFunded(e.status) && e.amount >= p.amount) {
    const { data: now } = await db().rpc('pay_pz_paid', { p_payment: p.id }).single<{ status: string }>();
    status = now?.status ?? status;
    // Paid a checkout we had replaced while another payment already holds the money. Pandascrow
    // can't cancel a funded escrow, so ask Pandascrow to refund it through a dispute.
    if (status === 'expired') await pz().escrow.dispute(pzUuid(), p.pz_escrow_id, 'The buyer paid twice for the same Swipas deal. Please refund this escrow to the buyer.').catch(() => {});
  }
  if ((status === 'held' || status === 'disputed') && pzCompleted(e.status)) {
    await db().rpc('pay_release', { p_user: null, p_payment: p.id, p_amount: p.amount, p_by: status === 'disputed' ? 'admin' : 'auto' });
    status = 'released';
  } else if ((status === 'held' || status === 'disputed') && pzCancelled(e.status)) {
    await db().rpc('pay_refund', { p_user: null, p_payment: p.id, p_by: 'admin', p_reason: '' });
    status = 'refunded';
  }
  return { status, escrow: e };
}

/* ── Payscrow ─────────────────────────────────────────────────────────────── */
type PsRow = { id: string; status: string; method: string; amount: number; ps_number: string | null };

/**
 * Brings one Payscrow payment up to date with Payscrow: money arrived, released (by the buyer's
 * code, the end of Payscrow's review period or a dispute decision) or refunded.
 * Never trusts a notification on its own: it always reads the order from Payscrow first.
 * txId (from a verified "paid" notification) is what releasing with the buyer's code needs.
 */
export async function psSync(paymentId: string, txId?: string) {
  const { data: p } = await db().from('payments').select('id,status,method,amount,ps_number').eq('id', paymentId).maybeSingle<PsRow>();
  if (!p || p.method !== 'payscrow' || !p.ps_number) return null;
  const s = await psStatus(p.ps_number);
  let status = p.status;

  if (psFunded(s) && (txId || status === 'pending' || status === 'expired')) {
    const { data: now } = await db().rpc('pay_ps_paid', { p_payment: p.id, p_tx_id: txId ?? null }).single<{ status: string }>();
    status = now?.status ?? status;
    // Paid a checkout we had replaced while another payment already holds the money: Payscrow
    // has no refund call, so ask for the refund through a dispute (once, on the paid notification).
    if (status === 'expired' && txId) await psDispute(p.ps_number, 'customer', 'The buyer paid twice for the same Swipas deal. Please refund this order to the buyer in full.').catch(() => {});
  }
  if ((status === 'held' || status === 'disputed') && psReleased(s)) {
    await db().rpc('pay_release', { p_user: null, p_payment: p.id, p_amount: p.amount, p_by: status === 'disputed' ? 'admin' : 'auto' });
    status = 'released';
  } else if ((status === 'held' || status === 'disputed') && psRefunded(s)) {
    await db().rpc('pay_refund', { p_user: null, p_payment: p.id, p_by: 'admin', p_reason: '' });
    status = 'refunded';
  }
  return { status, order: s };
}

/** Brings an escrow-service payment (Payscrow or Pandascrow) up to date. */
export const extSync = (paymentId: string, method: string) => (method === 'payscrow' ? psSync(paymentId) : method === 'pandascrow' ? pzSync(paymentId) : Promise.resolve(null));
