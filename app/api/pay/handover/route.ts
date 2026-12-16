// POST /api/pay/handover  { paymentId }   (seller, signed in)
// The seller has handed the item over. The buyer has 24 hours to release or report a problem.
// Payscrow: also tells Payscrow the order was fulfilled, which starts its review period (set in
// the Payscrow dashboard to 1 day), after which Payscrow releases the money by itself.
import { caller, db, dbError, payConfigured, preflight, readJson, reply } from '@/lib/pay';
import { psFulfil, psMessage } from '@/lib/payscrow';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { paymentId } = await readJson<{ paymentId: string }>(req);
  if (typeof paymentId !== 'string') return reply(req, { ok: false, error: 'bad_request' }, 400);
  const { data: pay, error } = await db().rpc('pay_handed_over', { p_user: me.id, p_payment: paymentId }).single<{ method: string; ps_number: string | null; offer_id: string }>();
  if (error || !pay) return reply(req, { ok: false, error: dbError(error?.message) }, 400);
  if (pay.method === 'payscrow' && pay.ps_number) {
    const { data: o } = await db().from('offers').select('listing_id').eq('id', pay.offer_id).maybeSingle<{ listing_id: string }>();
    // Swipas has marked it handed over either way; if Payscrow didn't hear, its review period
    // simply doesn't start and the buyer's code (or a dispute) still settles it.
    await psFulfil(pay.ps_number, 'The seller handed the item over to the buyer at the in-person meetup arranged in the Swipas app.',
      'https://www.swipas.com/l/' + (o?.listing_id ?? '')).catch((err) => console.error('payscrow fulfilment', psMessage(err)));
  }
  return reply(req, { ok: true });
}
