// POST /api/item-interest   (the public "List your item" form, www.swipas.com/list-your-item)
// 1. Checks the Cloudflare Turnstile token (bot check).
// 2. Allows 5 submissions per IP per hour (IPs are stored only as a salted hash).
// 3. Saves the person and their items with submit_item_interest() (supabase/item-interest.sql).
// 4. Returns a one-time upload link for each item that has a photo. The browser shrinks the photo
//    to about 1200 px and uploads it straight to the private item-photos bucket.
import { createHash, randomUUID } from 'crypto';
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

  // Each photo gets its own path under pending/<random folder>/<item number>.jpg.
  const folder = randomUUID();
  const items = d.items.map((it, n) => ({
    name: it.name.trim(), category: it.category, category_other: it.category === 'Other' ? (it.category_other ?? '').trim() : null,
    condition: it.condition, price_ngn: it.price_ngn ?? null, timing: it.timing, photo_path: it.photo ? `pending/${folder}/${n + 1}.jpg` : null,
  }));
  const name = d.first_name.trim();
  const { error } = await db().rpc('submit_item_interest', {
    p: {
      first_name: name.charAt(0).toUpperCase() + name.slice(1), email: d.email.trim().toLowerCase(), phone: d.phone ? d.phone.replace(/\s/g, '') : null,
      city: d.city.trim(), area: d.area?.trim() || null, heard_from: d.heard_from?.trim() || null, consent: true, items,
    },
  });
  if (error) { console.error('item interest', error.message); return no('server_error', 500); }

  const uploads: (string | null)[] = [];
  for (const it of items) {
    if (!it.photo_path) { uploads.push(null); continue; }
    const { data: up } = await db().storage.from('item-photos').createSignedUploadUrl(it.photo_path);
    uploads.push(up?.signedUrl ?? null);
  }
  return NextResponse.json({ ok: true, uploads }, { headers: { 'Cache-Control': 'no-store' } });
}
