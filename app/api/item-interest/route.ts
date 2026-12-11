// POST /api/item-interest   (the public "List your item" form, www.swipas.com/list-your-item)
// 1. Checks the Cloudflare Turnstile token (bot check).
// 2. Allows 5 submissions per IP per hour (IPs are stored only as a salted hash).
// 3. Saves the person and their items with submit_item_interest() (supabase/item-interest.sql).
import { createHash } from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/lib/pay';
import { iiProblem, type IISubmission } from '@/lib/item-interest';

const no = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: { 'Cache-Control': 'no-store' } });

async function humanCheck(token: unknown, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  // Without keys the check is skipped only on a developer's computer, never on the live site.
  if (!secret) return process.env.NODE_ENV !== 'production';
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) });
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, cache: 'no-store' }).catch(() => null);
  const j = (await r?.json().catch(() => null)) as { success?: boolean } | null;
  return !!j?.success;
}

export async function POST(req: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return no('not_configured', 503);
  let b: { token?: unknown; data?: IISubmission };
  try { b = await req.json(); } catch { return no('bad_request'); }
  const d = b.data;
  if (!d || typeof d !== 'object') return no('bad_request');
  const problem = iiProblem(d);
  if (problem) return no('invalid:' + problem);

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
  if (!(await humanCheck(b.token, ip))) return no('bot_check', 403);
  const ipHash = createHash('sha256').update(ip + '|' + process.env.SUPABASE_SECRET_KEY!.slice(-16)).digest('hex');
  const { data: allowed, error: rateErr } = await db().rpc('item_interest_allow', { p_ip_hash: ipHash });
  if (rateErr) return no('server_error', 500);
  if (!allowed) return no('too_many', 429);

  // The form no longer asks for a price or a photo (design of 11 Dec, 11:32); the columns stay empty.
  const items = d.items.map((it) => ({
    name: it.name.trim(), category: it.category, category_other: it.category === 'Other' ? (it.category_other ?? '').trim() : null,
    condition: it.condition, timing: it.timing,
  }));
  const name = d.first_name.trim();
  const { error } = await db().rpc('submit_item_interest', {
    p: {
      first_name: name.charAt(0).toUpperCase() + name.slice(1), email: d.email.trim().toLowerCase(), phone: d.phone ? d.phone.replace(/\s/g, '') : null,
      city: d.city.trim(), area: d.area?.trim() || null, heard_from: d.heard_from?.trim() || null, consent: true, items,
    },
  });
  if (error) { console.error('item interest', error.message); return no('server_error', 500); }

  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
