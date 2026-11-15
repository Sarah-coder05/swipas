// POST /api/waitlist            — saves a waitlist signup to Supabase.
// GET  /api/waitlist?email=...   — tells the form whether that email is already on the list.
//
// The Supabase table is locked (no public read/write). The only public entry points are two
// database functions: `join_waitlist` (validates input, inserts one row, ignores duplicate
// emails) and `waitlist_has_email` (returns true/false only). The publishable key below is
// designed to be public; it can only call those functions.
import { NextResponse, after } from 'next/server';
import { sendWaitlistEmail } from '@/lib/email/waitlist';
import { EMAIL_RE, NAME_RE, ROLES, normEmail, normName, type JoinResult, type Role } from '@/lib/waitlist';

const SUPABASE_URL = process.env.SUPABASE_URL ?? 'https://vwwhngfxjtazvyiiusbo.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_sZOqM0q4FzQ6p7MTx68U1A_TTOt6Tmd';

const json = (body: JoinResult, status = 200) => NextResponse.json(body, { status });

export async function GET(req: Request) {
  const email = normEmail(new URL(req.url).searchParams.get('email') ?? '');
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ ok: false, error: 'invalid_email' }, { status: 400 });
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/waitlist_has_email`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_email: email }),
      cache: 'no-store',
    });
    const data: unknown = await res.json().catch(() => null);
    if (res.ok && typeof data === 'boolean') {
      return NextResponse.json({ ok: true, exists: data }, { headers: { 'Cache-Control': 'no-store' } });
    }
    console.error('waitlist: unexpected Supabase response to email check', res.status);
  } catch (err) {
    console.error('waitlist: email check failed', err);
  }
  return NextResponse.json({ ok: false, error: 'server_error' }, { status: 502 });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > 2000) return json({ ok: false, error: 'bad_request' }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400);
  }
  if (!body || typeof body !== 'object') return json({ ok: false, error: 'bad_request' }, 400);
  const { name, email, role, swp_trap } = body as Record<string, unknown>;

  // Honeypot: bots tend to fill the hidden "swp_trap" field. We still save the signup
  // (a real person's browser may have autofilled it) but mark it flagged for review.
  const flagged = typeof swp_trap === 'string' && swp_trap.trim() !== '';

  if (typeof name !== 'string' || !NAME_RE.test(normName(name))) return json({ ok: false, error: 'invalid_name' }, 400);
  if (typeof email !== 'string' || !EMAIL_RE.test(normEmail(email)) || email.length > 254) return json({ ok: false, error: 'invalid_email' }, 400);
  const r: Role = typeof role === 'string' && (ROLES as readonly string[]).includes(role) ? (role as Role) : 'Buy';

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/join_waitlist`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_name: normName(name), p_email: normEmail(email), p_role: r, p_flagged: flagged }),
      cache: 'no-store',
    });
    const data: unknown = await res.json().catch(() => null);
    if (res.ok && (data === 'joined' || data === 'already_joined')) {
      // New signups get the confirmation email (sent after the response, so the form stays fast).
      // Suspected bots (trap field filled) don't, so the list can't be used to spam people.
      if (data === 'joined' && !flagged) after(() => sendWaitlistEmail(normName(name), normEmail(email)));
      return json({ ok: true, status: data });
    }

    const msg = data && typeof data === 'object' && 'message' in data ? String((data as { message: unknown }).message) : '';
    if (msg === 'invalid_name' || msg === 'invalid_email' || msg === 'invalid_role') return json({ ok: false, error: msg }, 400);
    console.error('waitlist: unexpected Supabase response', res.status, msg);
    return json({ ok: false, error: 'server_error' }, 502);
  } catch (err) {
    console.error('waitlist: request to Supabase failed', err);
    return json({ ok: false, error: 'server_error' }, 502);
  }
}
