// POST /api/pay/refund  { paymentId, reason? }   (buyer before handover, or seller, signed in)
// Calls the deal off. The full amount goes to the buyer's Swipas wallet (never back to the card).
import { caller, db, dbError, payConfigured, preflight, readJson, reply } from '@/lib/pay';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { paymentId, reason } = await readJson<{ paymentId: string; reason: string }>(req);
  if (typeof paymentId !== 'string') return reply(req, { ok: false, error: 'bad_request' }, 400);
  const { data: p } = await db().from('payments').select('buyer_id,seller_id').eq('id', paymentId).maybeSingle();
  if (!p) return reply(req, { ok: false, error: 'not_found' }, 404);
  const by = p.buyer_id === me.id ? 'buyer' : p.seller_id === me.id ? 'seller' : null;
  if (!by) return reply(req, { ok: false, error: 'not_allowed' }, 403);
  const { error } = await db().rpc('pay_refund', { p_user: me.id, p_payment: paymentId, p_by: by, p_reason: typeof reason === 'string' ? reason.slice(0, 200) : '' });
  return error ? reply(req, { ok: false, error: dbError(error.message) }, 400) : reply(req, { ok: true });
}
