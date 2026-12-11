// POST /api/pro/start  { plan: 'm1' | 'm3' | 'm6', method: 'wallet' | 'card', web? }   (signed in)
// Buys (or extends) Swipas Pro.
//   wallet: paid at once from the Swipas wallet; returns the payment.
//   card:   returns an access code for the Paystack popup, and a link as a fallback. The plan
//           switches on when Paystack confirms the charge (webhook, or /api/pro/status).
import { caller, db, preflight, readJson, reply, paystack } from '@/lib/pay';
import { isPlan, proCardConfigured, proConfigured, proReference } from '@/lib/pro';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!proConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { plan, method, web } = await readJson<{ plan: string; method: string; web: boolean }>(req);
  if (!isPlan(plan) || (method !== 'wallet' && method !== 'card')) return reply(req, { ok: false, error: 'bad_request' }, 400);
  const reference = proReference();

  if (method === 'wallet') {
    const { data, error } = await db().rpc('pro_pay_wallet', { p_user: me.id, p_plan: plan, p_reference: reference, p_renewal: false }).single();
    if (error || !data) return reply(req, { ok: false, error: /wallet_too_low/.test(error?.message ?? '') ? 'wallet_too_low' : 'server_error' }, 400);
    return reply(req, { ok: true, reference, payment: data });
  }

  if (!proCardConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const { data: pay, error } = await db().rpc('pro_card_start', { p_user: me.id, p_plan: plan, p_reference: reference, p_renewal: false }).single<{ id: string; amount: number }>();
  if (error || !pay) return reply(req, { ok: false, error: 'server_error' }, 400);
  const back = web ? 'https://app.swipas.com' : 'https://www.swipas.com/app-live';
  const done = 'https://www.swipas.com/pay/done?for=pro&ref=' + encodeURIComponent(reference) + '&back=' + encodeURIComponent(back);
  // Card only, so Paystack gives us a card we can charge again when the plan renews.
  const init = await paystack<{ authorization_url: string; access_code: string }>('/transaction/initialize', {
    method: 'POST',
    body: { email: me.email, amount: pay.amount * 100, currency: 'NGN', reference, channels: ['card'], callback_url: done, metadata: { kind: 'pro', plan, cancel_action: done + '&cancelled=1' } },
  });
  if (!init.status) {
    await db().rpc('pro_card_failed', { p_reference: reference });
    return reply(req, { ok: false, error: 'provider_error', message: init.message }, 502);
  }
  await db().from('pro_payments').update({ access_code: init.data.access_code }).eq('id', pay.id);
  return reply(req, { ok: true, reference, accessCode: init.data.access_code, url: init.data.authorization_url });
}
