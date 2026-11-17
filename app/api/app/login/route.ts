// POST /api/app/login  { email }  — emails a 6-digit sign-in code for the Swipas phone app.
//
// Anyone can sign up, so codes are rate limited per email (one every 45 seconds, 10 a day).
// The code comes from Supabase (secret key, server only) and is sent from noreply@swipas.com.
// The app exchanges it for a session with supabase.auth.verifyOtp({ type: 'email' }).
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from '@/lib/supabase-config';
import { EMAIL_RE, normEmail } from '@/lib/waitlist';
import { appCodeEmail, sendAdminEmail } from '@/lib/email/admin';

// The phone app loads from these origins (Capacitor on iOS and Android).
const ORIGINS = ['capacitor://localhost', 'https://localhost', 'http://localhost', 'http://localhost:3000'];
const cors = (req: Request): Record<string, string> => {
  const o = req.headers.get('origin') ?? '';
  return ORIGINS.includes(o) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' } : {};
};
const reply = (req: Request, body: { ok: boolean; error?: string }, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store', ...cors(req) } });

export function OPTIONS(req: Request) {
  return new NextResponse(null, { status: 204, headers: cors(req) });
}

export async function POST(req: Request) {
  let email = '';
  try {
    const body = (await req.json()) as { email?: unknown };
    email = typeof body.email === 'string' ? normEmail(body.email) : '';
  } catch {
    return reply(req, { ok: false, error: 'bad_request' }, 400);
  }
  if (!EMAIL_RE.test(email) || email.length > 254) return reply(req, { ok: false, error: 'invalid_email' }, 400);

  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret || !process.env.RESEND_API_KEY) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const sb = createClient(SUPABASE_URL, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: recent, error: rErr } = await sb.from('app_code_sends').select('sent_at').eq('email', email)
    .gte('sent_at', new Date(Date.now() - 864e5).toISOString()).order('sent_at', { ascending: false }).limit(10);
  if (rErr) { console.error('app login: rate check failed', rErr.message); return reply(req, { ok: false, error: 'server_error' }, 502); }
  if (recent.length >= 10) return reply(req, { ok: false, error: 'too_many' }, 429);
  if (recent[0] && Date.now() - Date.parse(recent[0].sent_at) < 45_000) return reply(req, { ok: false, error: 'wait' }, 429);

  let link = await sb.auth.admin.generateLink({ type: 'magiclink', email });
  if (link.error) {
    await sb.auth.admin.createUser({ email, email_confirm: true });
    link = await sb.auth.admin.generateLink({ type: 'magiclink', email });
  }
  const code = link.data?.properties?.email_otp;
  if (link.error || !code) { console.error('app login: no code', link.error?.message); return reply(req, { ok: false, error: 'server_error' }, 502); }

  await sb.from('app_code_sends').insert({ email });
  if (!(await sendAdminEmail(email, appCodeEmail(code), 'Swipas <noreply@swipas.com>'))) return reply(req, { ok: false, error: 'server_error' }, 502);
  return reply(req, { ok: true });
}
