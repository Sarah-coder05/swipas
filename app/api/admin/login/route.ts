// POST /api/admin/login  { email }  — emails a 6-digit sign-in code to people on the admin team.
//
// Only emails listed in the `admins` table get a code; anyone else gets the same reply, so the
// form never reveals who is on the team. The code is created with the Supabase secret key
// (SUPABASE_SECRET_KEY in Vercel, server only) and sent from noreply@swipas.com with Resend.
// The browser then exchanges the code for a session with supabase.auth.verifyOtp().
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from '@/lib/supabase-config';
import { EMAIL_RE, normEmail } from '@/lib/waitlist';
import { codeEmail, sendAdminEmail } from '@/lib/email/admin';

const reply = (body: { ok: boolean; error?: string }, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  let email = '';
  try {
    const body = (await req.json()) as { email?: unknown };
    email = typeof body.email === 'string' ? normEmail(body.email) : '';
  } catch {
    return reply({ ok: false, error: 'bad_request' }, 400);
  }
  if (!EMAIL_RE.test(email) || email.length > 254) return reply({ ok: false, error: 'invalid_email' }, 400);

  const secret = process.env.SUPABASE_SECRET_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  if (!secret || !resendKey) {
    console.error('admin login: SUPABASE_SECRET_KEY or RESEND_API_KEY is not set');
    return reply({ ok: false, error: 'not_configured' }, 503);
  }

  const sb = createClient(SUPABASE_URL, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: admin, error: lookupErr } = await sb.from('admins').select('name').eq('email', email).maybeSingle();
  if (lookupErr) {
    console.error('admin login: lookup failed', lookupErr.message);
    return reply({ ok: false, error: 'server_error' }, 502);
  }
  if (!admin) return reply({ ok: true }); // Not on the team: same answer, no email.

  // Create the sign-in account the first time this person signs in, then make a one-time code.
  let link = await sb.auth.admin.generateLink({ type: 'magiclink', email });
  if (link.error) {
    await sb.auth.admin.createUser({ email, email_confirm: true });
    link = await sb.auth.admin.generateLink({ type: 'magiclink', email });
  }
  const code = link.data?.properties?.email_otp;
  if (link.error || !code) {
    console.error('admin login: could not create a code', link.error?.message);
    return reply({ ok: false, error: 'server_error' }, 502);
  }

  if (!(await sendAdminEmail(email, codeEmail(admin.name, code)))) return reply({ ok: false, error: 'server_error' }, 502);
  return reply({ ok: true });
}
