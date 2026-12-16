// POST /api/pay/release  { paymentId, amount?, otp? }   (buyer, signed in)
// Payscrow: `otp` is the release code Payscrow gave the buyer; Payscrow checks it and pays the
// seller's bank (there's no way to ask Payscrow to send it again).
// Pandascrow: without `otp`, asks Pandascrow to email the buyer their 6-digit release code
// ({ ok, codeSent }). With it, Pandascrow checks the code and pays the seller's bank.
// Older Paystack/wallet payments: releases `amount` (can be lower than held if they agreed a
// lower price; the rest goes to the buyer's wallet), then pays the seller's bank account.
import { caller, db, dbError, payConfigured, payout, preflight, readJson, reply } from '@/lib/pay';
import { pz, pzMessage, pzUuid } from '@/lib/pandascrow';
import { PayscrowError, psApplyCode, psMessage } from '@/lib/payscrow';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { paymentId, amount, otp } = await readJson<{ paymentId: string; amount: number; otp: string }>(req);
  if (typeof paymentId !== 'string') return reply(req, { ok: false, error: 'bad_request' }, 400);

  const { data: p } = await db().from('payments').select('id,buyer_id,status,method,amount,pz_escrow_id,ps_tx_id').eq('id', paymentId).maybeSingle();
  if (!p || p.buyer_id !== me.id) return reply(req, { ok: false, error: 'not_allowed' }, 403);

  if (p.method === 'payscrow') {
    if (p.status !== 'held') return reply(req, { ok: false, error: 'not_held' }, 400);
    // Payscrow's "paid" notification brings the id we need; until it arrives, ask the buyer to wait a moment.
    if (!p.ps_tx_id) return reply(req, { ok: false, error: 'not_ready_release' }, 409);
    if (typeof otp !== 'string' || !/^[0-9A-Za-z]{4,10}$/.test(otp.trim())) return reply(req, { ok: false, error: 'bad_code' }, 400);
    try { await psApplyCode(p.ps_tx_id, otp.trim()); }
    catch (err) {
      const m = psMessage(err);
      if (/code|invalid|incorrect|expired/i.test(m) || (err instanceof PayscrowError && (err.status === 400 || err.status === 422))) return reply(req, { ok: false, error: 'bad_code' }, 400);
      console.error('payscrow apply code', m);
      return reply(req, { ok: false, error: 'provider_error' }, 502);
    }
    const { error } = await db().rpc('pay_release', { p_user: me.id, p_payment: p.id, p_amount: p.amount, p_by: 'buyer' });
    if (error && dbError(error.message) !== 'not_held') return reply(req, { ok: false, error: dbError(error.message) }, 400);
    return reply(req, { ok: true });
  }

  if (p.method === 'pandascrow') {
    if (p.status !== 'held' || !p.pz_escrow_id) return reply(req, { ok: false, error: 'not_held' }, 400);
    if (otp === undefined) {
      try { await pz().escrow.resendReleaseOtp(pzUuid(), p.pz_escrow_id); }
      catch (err) { console.error('pandascrow otp', pzMessage(err)); return reply(req, { ok: false, error: 'provider_error' }, 502); }
      return reply(req, { ok: true, codeSent: true });
    }
    if (typeof otp !== 'string' || !/^[0-9]{4,8}$/.test(otp)) return reply(req, { ok: false, error: 'bad_code' }, 400);
    try { await pz().escrow.complete(pzUuid(), p.pz_escrow_id, otp); }
    catch (err) {
      const m = pzMessage(err);
      if (/otp|code/i.test(m)) return reply(req, { ok: false, error: 'bad_code' }, 400);
      console.error('pandascrow complete', m);
      return reply(req, { ok: false, error: 'provider_error' }, 502);
    }
    const { error } = await db().rpc('pay_release', { p_user: me.id, p_payment: p.id, p_amount: p.amount, p_by: 'buyer' });
    if (error && dbError(error.message) !== 'not_held') return reply(req, { ok: false, error: dbError(error.message) }, 400);
    return reply(req, { ok: true });
  }

  if (!Number.isInteger(amount)) return reply(req, { ok: false, error: 'bad_request' }, 400);
  const { error } = await db().rpc('pay_release', { p_user: me.id, p_payment: paymentId, p_amount: amount, p_by: 'buyer' });
  if (error) return reply(req, { ok: false, error: dbError(error.message) }, 400);
  await payout(paymentId).catch(() => {});
  return reply(req, { ok: true });
}
