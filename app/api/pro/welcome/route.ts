// POST /api/pro/welcome   (signed in; the app calls it once a new account is set up)
// Emails the person their Swipas Pro welcome code straight away, if they have one waiting. Codes are
// only made while the "welcome codes" switch is on (supabase/pro-trial.sql); the daily job also
// sends any that were missed.
import { caller, preflight, reply } from '@/lib/pay';
import { proConfigured, sendProCodes } from '@/lib/pro';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!proConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const sent = await sendProCodes(me.id).catch((err) => { console.error('pro welcome code', err); return 0; });
  return reply(req, { ok: true, sent });
}
