// POST /api/pay/dispute  { paymentId, note }   (buyer, signed in)
// Something's wrong after handover. The money stays held. Pandascrow's team decides for
// Pandascrow payments; a super admin decides for older ones.
import { caller, db, dbError, payConfigured, preflight, readJson, reply } from '@/lib/pay';
import { pz, pzMessage, pzUuid } from '@/lib/pandascrow';
import { psDispute, psMessage } from '@/lib/payscrow';
import { sendAdminEmail } from '@/lib/email/admin';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { paymentId, note } = await readJson<{ paymentId: string; note: string }>(req);
  if (typeof paymentId !== 'string') return reply(req, { ok: false, error: 'bad_request' }, 400);
  const { data: p } = await db().from('payments').select('buyer_id,status,method,pz_escrow_id,ps_number').eq('id', paymentId).maybeSingle();
  if (!p || p.buyer_id !== me.id) return reply(req, { ok: false, error: 'not_allowed' }, 403);
  if (p.method === 'payscrow') {
    if (p.status !== 'held') return reply(req, { ok: false, error: 'not_held' }, 400);
    try { await psDispute(p.ps_number, 'customer', typeof note === 'string' && note.trim().length >= 10 ? note.trim() : 'The buyer reported a problem with the item after handover.'); }
    catch (err) { console.error('payscrow dispute', psMessage(err)); return reply(req, { ok: false, error: 'provider_error' }, 502); }
  }
  if (p.method === 'pandascrow') {
    if (p.status !== 'held') return reply(req, { ok: false, error: 'not_held' }, 400);
    try { await pz().escrow.dispute(pzUuid(), p.pz_escrow_id, (typeof note === 'string' && note.trim() ? note : 'The buyer reported a problem with the item').slice(0, 500)); }
    catch (err) { console.error('pandascrow dispute', pzMessage(err)); return reply(req, { ok: false, error: 'provider_error' }, 502); }
  }
  const { data, error } = await db().rpc('pay_dispute', { p_user: me.id, p_payment: paymentId, p_note: typeof note === 'string' ? note.slice(0, 500) : '' }).single<{ amount: number; reference: string }>();
  if (error || !data) return reply(req, { ok: false, error: dbError(error?.message) }, 400);
  // Tell the super admins (for Payscrow and Pandascrow deals, so they can follow it up with them).
  const { data: supers } = await db().from('admins').select('email').eq('role', 'super_admin');
  const text = `A buyer reported a problem after handover. ₦${data.amount.toLocaleString('en-NG')} is held (reference ${data.reference}).\n\nTheir note: ${note || '(none)'}\n\n${p.method === 'payscrow' || p.method === 'pandascrow' ? `${p.method === 'payscrow' ? 'Payscrow' : 'Pandascrow'} is handling this dispute. Follow it in the ${p.method === 'payscrow' ? 'Payscrow' : 'Pandascrow'} dashboard.` : 'Open https://www.swipas.com/admin#payments to release or refund it.'}`;
  await Promise.all((supers ?? []).map((s: { email: string }) => sendAdminEmail(s.email, { subject: 'Payment dispute to review', text, html: '<p>' + text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>') + '</p>' }))).catch(() => {});
  return reply(req, { ok: true });
}
