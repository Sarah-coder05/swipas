// POST /api/pay/start  { offerId, method: 'paystack' | 'wallet' }   (buyer, signed in)
// Secures the agreed price in escrow. Wallet: done at once. Paystack: returns an access code for
// the Paystack popup in the app (and a checkout link as a fallback).
import { caller, db, dbError, newReference, payConfigured, paystack, preflight, readJson, reply } from '@/lib/pay';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { offerId, method } = await readJson<{ offerId: string; method: string }>(req);
  if (typeof offerId !== 'string' || (method !== 'paystack' && method !== 'wallet')) return reply(req, { ok: false, error: 'bad_request' }, 400);

  const reference = newReference();
  const { data: pay, error } = await db().rpc('pay_start', { p_user: me.id, p_offer: offerId, p_method: method, p_reference: reference }).single<{ id: string; amount: number; status: string }>();
  if (error || !pay) return reply(req, { ok: false, error: dbError(error?.message) }, 400);
  if (method === 'wallet') return reply(req, { ok: true, paymentId: pay.id, reference, status: pay.status });

  const init = await paystack<{ authorization_url: string; access_code: string }>('/transaction/initialize', {
    method: 'POST',
    body: {
      email: me.email, amount: pay.amount * 100, currency: 'NGN', reference,
      channels: ['card', 'bank_transfer', 'ussd', 'bank'],
      callback_url: 'https://www.swipas.com/pay/done?ref=' + encodeURIComponent(reference),
      metadata: { payment_id: pay.id, offer_id: offerId, cancel_action: 'https://www.swipas.com/pay/done?ref=' + encodeURIComponent(reference) + '&cancelled=1' },
    },
  });
  if (!init.status) return reply(req, { ok: false, error: 'paystack_error', message: init.message }, 502);
  await db().from('payments').update({ access_code: init.data.access_code }).eq('id', pay.id);
  return reply(req, { ok: true, paymentId: pay.id, reference, accessCode: init.data.access_code, url: init.data.authorization_url });
}
