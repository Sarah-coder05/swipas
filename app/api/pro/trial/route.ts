// POST /api/pro/trial  { code, web? }   (signed in)
// Starts a free month of Swipas Pro with the person's own welcome code (supabase/pro-trial.sql):
// checks the code, then returns a Paystack checkout for the ₦50 card check (refunded at once).
// GET /api/pro/trial?ref=PROT-…   (signed in)
// Asks Paystack whether that card check went through (in case the webhook is slow), and returns
// { status: 'pending' | 'paid' | 'failed', sub }.
import { caller, db, paystack, preflight, readJson, reply } from '@/lib/pay';
import { confirmProTrial, PRO_TRIAL_CHECK_NAIRA, proCardConfigured, proTrialReference } from '@/lib/pro';

export const OPTIONS = preflight;
const CODE_ERRORS = ['bad_code', 'code_used', 'code_expired', 'already_pro'];

export async function POST(req: Request) {
  if (!proCardConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { code, web } = await readJson<{ code: string; web: boolean }>(req);
  if (typeof code !== 'string' || !/^\s*SW-?[A-Za-z0-9]{5}\s*$/i.test(code)) return reply(req, { ok: false, error: 'bad_code' }, 400);
  const clean = code.trim().toUpperCase().replace(/^SW-?/, 'SW-');
  const reference = proTrialReference();
  const { error } = await db().rpc('pro_trial_check_start', { p_user: me.id, p_code: clean, p_reference: reference });
  if (error) {
    const known = CODE_ERRORS.find((c) => error.message.includes(c));
    return reply(req, { ok: false, error: known ?? 'server_error' }, known ? 400 : 500);
  }
  const back = web ? 'https://app.swipas.com' : 'https://www.swipas.com/app-live';
  const done = 'https://www.swipas.com/pay/done?for=pro&ref=' + encodeURIComponent(reference) + '&back=' + encodeURIComponent(back);
  // Card only: Paystack then gives us a card we can charge when the free month ends.
  const init = await paystack<{ authorization_url: string; access_code: string }>('/transaction/initialize', {
    method: 'POST',
    body: { email: me.email, amount: PRO_TRIAL_CHECK_NAIRA * 100, currency: 'NGN', reference, channels: ['card'], callback_url: done, metadata: { kind: 'pro_trial', cancel_action: done + '&cancelled=1' } },
  });
  if (!init.status) {
    await db().rpc('pro_trial_check_done', { p_reference: reference, p_status: 'failed', p_error: init.message || 'Paystack refused' });
    return reply(req, { ok: false, error: 'provider_error', message: init.message }, 502);
  }
  return reply(req, { ok: true, reference, accessCode: init.data.access_code, url: init.data.authorization_url });
}

export async function GET(req: Request) {
  if (!proCardConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const ref = new URL(req.url).searchParams.get('ref') ?? '';
  const { data: k } = await db().from('pro_trial_checks').select('user_id,status,error').eq('reference', ref).maybeSingle<{ user_id: string; status: string; error: string | null }>();
  if (!k || k.user_id !== me.id) return reply(req, { ok: false, error: 'not_found' }, 404);
  let status: string = k.status === 'refunded' ? 'paid' : k.status;
  if (status === 'pending') status = await confirmProTrial(ref).catch(() => 'pending');
  const { data: after } = await db().from('pro_trial_checks').select('error').eq('reference', ref).maybeSingle<{ error: string | null }>();
  const { data: sub } = await db().from('pro_subs').select('plan,method,since,period_end,auto,card_label,renew_error,trial').eq('user_id', me.id).maybeSingle();
  return reply(req, { ok: true, status, error: status === 'failed' ? (after?.error === 'card_not_reusable' ? 'card_not_reusable' : 'card_failed') : null, sub });
}
