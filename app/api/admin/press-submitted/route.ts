// POST /api/admin/press-submitted  { id }  (Authorization: Bearer <session token>)
// Emails every super admin that a press story is waiting for review. Only someone who can
// use Press can trigger it, and only for a story that really is waiting for review.
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from '@/lib/supabase-config';
import { reviewEmail, sendAdminEmail } from '@/lib/email/admin';

const reply = (body: { ok: boolean; error?: string }, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  let id = 0;
  try {
    const body = (await req.json()) as { id?: unknown };
    id = typeof body.id === 'number' && Number.isInteger(body.id) ? body.id : 0;
  } catch {
    return reply({ ok: false, error: 'bad_request' }, 400);
  }
  if (!token || !id) return reply({ ok: false, error: 'bad_request' }, 400);

  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret || !process.env.RESEND_API_KEY) return reply({ ok: false, error: 'not_configured' }, 503);
  const sb = createClient(SUPABASE_URL, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: who } = await sb.auth.getUser(token);
  const callerEmail = who.user?.email?.toLowerCase();
  if (!callerEmail) return reply({ ok: false, error: 'unauthorized' }, 401);

  const [{ data: team, error: teamErr }, { data: post }] = await Promise.all([
    sb.from('admins').select('*'),
    sb.from('press_posts').select('title,status').eq('id', id).maybeSingle(),
  ]);
  if (teamErr) return reply({ ok: false, error: 'server_error' }, 502);
  const caller = team?.find((a) => a.email === callerEmail);
  if (!caller || !(caller.role === 'editor' || caller.role === 'super_admin' || (caller.role === 'admin' && caller.press === true))) return reply({ ok: false, error: 'forbidden' }, 403);
  if (!post || post.status !== 'review') return reply({ ok: false, error: 'not_found' }, 404);

  const to = (team ?? []).filter((a) => a.role === 'super_admin' && a.email !== callerEmail);
  const sent = await Promise.all(to.map((a) => sendAdminEmail(a.email, reviewEmail(a.name, caller.name, post.title))));
  return reply({ ok: sent.every(Boolean) });
}
