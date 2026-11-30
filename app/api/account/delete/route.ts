// /api/account/delete   (signed in)
//   GET:  can this account be deleted right now?  { ok, blocked: null | 'deal_open' | 'payout_owed' | 'wallet_balance' }
//   POST: delete it. Removes the listing photos, then the sign-in; the database deletes the
//         profile, listings, offers, chats, saves and wallet with it, and keeps payment records
//         without the person's name (supabase/account-delete.sql).
import { caller, db, preflight, reply } from '@/lib/pay';

export const OPTIONS = preflight;

const BLOCKED = ['deal_open', 'payout_owed', 'wallet_balance'] as const;
const blockedBy = (msg: string | undefined) => BLOCKED.find((b) => (msg ?? '').includes(b)) ?? null;

export async function GET(req: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { data, error } = await db().rpc('account_delete_check', { p_user: me.id });
  if (error) return reply(req, { ok: false, error: 'server_error' }, 500);
  return reply(req, { ok: true, blocked: blockedBy(data as string | undefined) });
}

/** Every photo in the person's folder of the listing-photos bucket. */
async function removePhotos(userId: string) {
  const bucket = db().storage.from('listing-photos');
  for (let round = 0; round < 50; round++) {
    const { data } = await bucket.list(userId, { limit: 100 });
    if (!data?.length) return;
    const { error } = await bucket.remove(data.map((f) => `${userId}/${f.name}`));
    if (error) throw new Error(error.message);
  }
}

export async function POST(req: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);

  const prep = await db().rpc('account_delete_prepare', { p_user: me.id });
  if (prep.error) {
    const b = blockedBy(prep.error.message);
    return reply(req, b ? { ok: false, error: 'blocked', blocked: b } : { ok: false, error: 'server_error' }, b ? 409 : 500);
  }
  try { await removePhotos(me.id); } catch { return reply(req, { ok: false, error: 'server_error' }, 500); }
  const { error } = await db().auth.admin.deleteUser(me.id);
  if (error) return reply(req, { ok: false, error: 'server_error' }, 500);
  return reply(req, { ok: true });
}
