// GET /api/pro/status[?ref=PRO-…]   (signed in)
// The signed-in person's Pro plan. With ref, first asks Paystack whether that card checkout was
// paid (in case the webhook is slow) and also returns that payment.
import { caller, db, preflight, reply } from '@/lib/pay';
import { confirmProCheckout, proConfigured } from '@/lib/pro';

export const OPTIONS = preflight;

export async function GET(req: Request) {
  if (!proConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const ref = new URL(req.url).searchParams.get('ref') ?? '';
  let payment = null;
  if (ref) {
    const { data: p } = await db().from('pro_payments').select('id,user_id,status,method').eq('reference', ref).maybeSingle<{ id: string; user_id: string; status: string; method: string }>();
    if (!p || p.user_id !== me.id) return reply(req, { ok: false, error: 'not_found' }, 404);
    if (p.status === 'pending' && p.method === 'card') {
      try { await confirmProCheckout(ref); } catch { /* answered below with the current state */ }
    }
    ({ data: payment } = await db().from('pro_payments').select('id,plan,amount,method,reference,status,card_label,period_start,period_end,paid_at').eq('id', p.id).single());
  }
  const { data: sub } = await db().from('pro_subs').select('plan,method,since,period_end,auto,card_label,renew_error,trial').eq('user_id', me.id).maybeSingle();
  return reply(req, { ok: true, sub, payment });
}
