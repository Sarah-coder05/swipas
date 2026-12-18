// POST /api/pro/auto  { on: boolean }   (signed in)
// Turns auto-renew off (cancel: Pro stays on until the paid period ends) or back on.
import { caller, db, preflight, readJson, reply } from '@/lib/pay';
import { proConfigured } from '@/lib/pro';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!proConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { on } = await readJson<{ on: boolean }>(req);
  if (typeof on !== 'boolean') return reply(req, { ok: false, error: 'bad_request' }, 400);
  const { data, error } = await db().rpc('pro_set_auto', { p_user: me.id, p_on: on }).single();
  if (error || !data) return reply(req, { ok: false, error: /not_pro/.test(error?.message ?? '') ? 'not_pro' : 'server_error' }, 400);
  const { plan, method, since, period_end, auto, card_label, renew_error, trial } = data as Record<string, unknown>;
  return reply(req, { ok: true, sub: { plan, method, since, period_end, auto, card_label, renew_error, trial } });
}
