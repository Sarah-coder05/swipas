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

const reply = (body: { ok: boolean; error?: string }, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function codeEmail(name: string, code: string) {
  const first = name.trim().split(/\s+/)[0] || 'there';
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f4;font-family:Inter,Arial,sans-serif;color:#191c1f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px">
<tr><td><img src="https://www.swipas.com/email/logo.png" alt="Swipas" height="28" style="display:block;height:28px;border:0"></td></tr>
<tr><td style="padding-top:28px;font-size:22px;font-weight:600">Hi ${esc(first)}, here is your sign-in code</td></tr>
<tr><td style="padding-top:12px;font-size:16px;line-height:1.5;color:#505a63">Enter this code on the Swipas admin page. It works once and expires in 1 hour.</td></tr>
<tr><td style="padding-top:24px"><div style="display:inline-block;padding:14px 22px;border-radius:12px;background:#f4f4f4;font-size:32px;font-weight:700;letter-spacing:8px;font-family:Menlo,Consolas,monospace">${esc(code)}</div></td></tr>
<tr><td style="padding-top:24px;font-size:14px;line-height:1.5;color:#8d969e">If you didn't ask for this, you can ignore this email. Nobody can sign in without the code.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `Hi ${first}, here is your Swipas admin sign-in code: ${code}\n\nIt works once and expires in 1 hour. If you didn't ask for this, you can ignore this email.`;
  return { html, text };
}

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

  const { html, text } = codeEmail(admin.name, code);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'Swipas Admin <noreply@swipas.com>', to: [email], subject: `${code} is your Swipas admin code`, html, text }),
  });
  if (!res.ok) {
    console.error('admin login: Resend error', res.status, (await res.text()).slice(0, 300));
    return reply({ ok: false, error: 'server_error' }, 502);
  }
  return reply({ ok: true });
}
