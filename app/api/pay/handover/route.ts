// POST /api/pay/handover  { paymentId }   (seller, signed in)
// The seller has handed the item over. The buyer has 24 hours to release or report a problem.
import { caller, db, dbError, payConfigured, preflight, readJson, reply } from '@/lib/pay';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { paymentId } = await readJson<{ paymentId: string }>(req);
  if (typeof paymentId !== 'string') return reply(req, { ok: false, error: 'bad_request' }, 400);
  const { error } = await db().rpc('pay_handed_over', { p_user: me.id, p_payment: paymentId });
  return error ? reply(req, { ok: false, error: dbError(error.message) }, 400) : reply(req, { ok: true });
}
