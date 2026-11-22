// POST /api/admin/invite  { email }  (Authorization: Bearer <session token>)
// Sends the "you've been added to the admin team" email. Only a signed-in super admin can
// trigger it, and only for someone who is already on the team list.
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from '@/lib/supabase-config';
import { normEmail } from '@/lib/waitlist';
import { inviteEmail, sendAdminEmail } from '@/lib/email/admin';

const reply = (body: { ok: boolean; error?: string }, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  let email = '';
  try {
    const body = (await req.json()) as { email?: unknown };
    email = typeof body.email === 'string' ? normEmail(body.email) : '';
  } catch {
    return reply({ ok: false, error: 'bad_request' }, 400);
  }
  if (!token || !email) return reply({ ok: false, error: 'bad_request' }, 400);

  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret || !process.env.RESEND_API_KEY) return reply({ ok: false, error: 'not_configured' }, 503);
  const sb = createClient(SUPABASE_URL, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: who } = await sb.auth.getUser(token);
  const callerEmail = who.user?.email?.toLowerCase();
  if (!callerEmail) return reply({ ok: false, error: 'unauthorized' }, 401);

  const { data: rows, error } = await sb.from('admins').select('*').in('email', [callerEmail, email]);
  if (error) return reply({ ok: false, error: 'server_error' }, 502);
  const caller = rows?.find((r) => r.email === callerEmail);
  const invitee = rows?.find((r) => r.email === email);
  if (caller?.role !== 'super_admin') return reply({ ok: false, error: 'forbidden' }, 403);
  if (!invitee) return reply({ ok: false, error: 'not_found' }, 404);

  const sent = await sendAdminEmail(invitee.email, inviteEmail(invitee.name, invitee.email, invitee.role, caller.name, invitee.press === true));
  return sent ? reply({ ok: true }) : reply({ ok: false, error: 'server_error' }, 502);
}
