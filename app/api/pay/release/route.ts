// POST /api/pay/release  { paymentId, amount }   (buyer, signed in)
// Releases the money to the seller (amount can be lower than held if they agreed a lower price;
// the rest goes to the buyer's wallet), then pays the seller's bank account.
import { caller, db, dbError, payConfigured, payout, preflight, readJson, reply } from '@/lib/pay';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { paymentId, amount } = await readJson<{ paymentId: string; amount: number }>(req);
  if (typeof paymentId !== 'string' || !Number.isInteger(amount)) return reply(req, { ok: false, error: 'bad_request' }, 400);
  const { error } = await db().rpc('pay_release', { p_user: me.id, p_payment: paymentId, p_amount: amount, p_by: 'buyer' });
  if (error) return reply(req, { ok: false, error: dbError(error.message) }, 400);
  await payout(paymentId).catch(() => {});
  return reply(req, { ok: true });
}
