// POST /api/pay/refund  { paymentId, reason? }   (buyer before handover, or seller, signed in)
// Calls the deal off. Pandascrow: it can't cancel an escrow once it's paid, so this opens a
// Pandascrow dispute asking for a refund; the payment shows as disputed until Pandascrow refunds
// the buyer (then pzSync marks it refunded).
// Older payments: the full amount goes to the buyer's Swipas wallet (never back to the card).
import { caller, db, dbError, payConfigured, preflight, readJson, reply } from '@/lib/pay';
import { pz, pzMessage, pzUuid } from '@/lib/pandascrow';
import { psDispute, psMessage } from '@/lib/payscrow';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { paymentId, reason } = await readJson<{ paymentId: string; reason: string }>(req);
  if (typeof paymentId !== 'string') return reply(req, { ok: false, error: 'bad_request' }, 400);
  const { data: p } = await db().from('payments').select('buyer_id,seller_id,offer_id,status,method,handed_over_at,pz_escrow_id,ps_number').eq('id', paymentId).maybeSingle();
  if (!p) return reply(req, { ok: false, error: 'not_found' }, 404);
  const by = p.buyer_id === me.id ? 'buyer' : p.seller_id === me.id ? 'seller' : null;
  if (!by) return reply(req, { ok: false, error: 'not_allowed' }, 403);
  const why = typeof reason === 'string' ? reason.slice(0, 200) : '';

  // A seller calling off a paid meetup counts towards the meetup change limit (3 in 24 hours,
  // supabase/meetup-limit.sql). The buyer walking away at the inspection doesn't.
  if (by === 'seller' && p.status === 'held' && !p.handed_over_at) {
    const { error: lim } = await db().rpc('meet_take', { p_user: me.id, p_offer: p.offer_id, p_kind: 'cancel' });
    if (lim && /meet_limit/.test(lim.message)) return reply(req, { ok: false, error: 'meet_limit' }, 429);
    // Before meetup-limit.sql is run the function doesn't exist yet: carry on without the limit.
    if (lim && !/meet_take|does not exist|schema cache/.test(lim.message)) return reply(req, { ok: false, error: dbError(lim.message) }, 400);
  }

  if (p.method === 'pandascrow' || p.method === 'payscrow') {
    // Same rules as the database, checked before anything is cancelled at the escrow service.
    if (p.status !== 'held' || (by === 'buyer' && p.handed_over_at)) return reply(req, { ok: false, error: p.status !== 'held' ? 'not_held' : 'not_allowed' }, 400);
    const note = (by === 'buyer'
      ? 'The buyer walked away at the in-person inspection, before receiving the item. Please refund the buyer in full.'
      : 'The seller called the deal off before handing over the item. Please refund the buyer in full.') + (why ? ' Reason: ' + why : '');
    const h = p.method === 'payscrow' ? 'Payscrow' : 'Pandascrow';
    try {
      // Neither service can cancel a paid order, so the refund is asked for through a dispute.
      if (p.method === 'payscrow') await psDispute(p.ps_number, by === 'buyer' ? 'customer' : 'merchant', note);
      else await pz().escrow.dispute(pzUuid(), p.pz_escrow_id, note.slice(0, 500));
    } catch (err) { console.error(h + ' refund dispute', p.method === 'payscrow' ? psMessage(err) : pzMessage(err)); return reply(req, { ok: false, error: 'provider_error' }, 502); }
    const { data: done } = await db().from('payments').update({ status: 'disputed', dispute_note: note.slice(0, 500), updated_at: new Date().toISOString() })
      .eq('id', paymentId).eq('status', 'held').select('id');
    if (done?.length) await db().from('messages').insert({ offer_id: p.offer_id, sender_id: me.id,
      body: by === 'buyer' ? `I walked away at the inspection. ${h} will refund me once they have reviewed it.` : `I called the deal off. ${h} will refund you once they have reviewed it.` });
    return reply(req, { ok: true, refund: 'pending' });
  }
  const { error } = await db().rpc('pay_refund', { p_user: me.id, p_payment: paymentId, p_by: by, p_reason: why });
  return error ? reply(req, { ok: false, error: dbError(error.message) }, 400) : reply(req, { ok: true });
}
