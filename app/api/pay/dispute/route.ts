// POST /api/pay/dispute  { paymentId, note }   (buyer, signed in)
// Something's wrong after handover. The money stays held and a super admin decides.
import { caller, db, dbError, payConfigured, preflight, readJson, reply } from '@/lib/pay';
import { sendAdminEmail } from '@/lib/email/admin';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { paymentId, note } = await readJson<{ paymentId: string; note: string }>(req);
  if (typeof paymentId !== 'string') return reply(req, { ok: false, error: 'bad_request' }, 400);
  const { data, error } = await db().rpc('pay_dispute', { p_user: me.id, p_payment: paymentId, p_note: typeof note === 'string' ? note.slice(0, 500) : '' }).single<{ amount: number; reference: string }>();
  if (error || !data) return reply(req, { ok: false, error: dbError(error?.message) }, 400);
  // Tell the super admins.
  const { data: supers } = await db().from('admins').select('email').eq('role', 'super_admin');
  const text = `A buyer reported a problem after handover. ₦${data.amount.toLocaleString('en-NG')} is held (reference ${data.reference}).\n\nTheir note: ${note || '(none)'}\n\nOpen https://www.swipas.com/admin#payments to release or refund it.`;
  await Promise.all((supers ?? []).map((s: { email: string }) => sendAdminEmail(s.email, { subject: 'Payment dispute to review', text, html: '<p>' + text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>') + '</p>' }))).catch(() => {});
  return reply(req, { ok: true });
}
