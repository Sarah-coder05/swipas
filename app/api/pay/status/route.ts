// GET /api/pay/status?ref=SWP-…   (buyer, signed in)
// Asks Payscrow or Pandascrow (or Paystack, for older payments) whether a checkout was paid, in case the
// webhook is slow, and returns the payment.
// Also releases any payments whose 24 hours after handover are up.
import { autoRelease, caller, confirmCheckout, db, extSync, payConfigured, preflight, reply } from '@/lib/pay';

export const OPTIONS = preflight;

export async function GET(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const ref = new URL(req.url).searchParams.get('ref') ?? '';
  const { data: p } = await db().from('payments').select('id,buyer_id,seller_id,status,reference,method,amount').eq('reference', ref).maybeSingle();
  if (!p || (p.buyer_id !== me.id && p.seller_id !== me.id)) return reply(req, { ok: false, error: 'not_found' }, 404);
  if (p.status === 'pending' && p.method === 'paystack') {
    try { await confirmCheckout(ref); } catch { /* answered below with the current state */ }
  }
  if ((p.method === 'pandascrow' || p.method === 'payscrow') && ['pending', 'held', 'disputed'].includes(p.status)) {
    try { await extSync(p.id, p.method); } catch { /* answered below with the current state */ }
  }
  void autoRelease().catch(() => {});
  const { data: now } = await db().from('payments').select('id,status,amount').eq('id', p.id).single();
  return reply(req, { ok: true, payment: now });
}
