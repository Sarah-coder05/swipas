// POST /api/admin/press-revalidate  (Authorization: Bearer <admin session token>)
// Called by the admin after a story is saved, published, unpublished or deleted, so
// www.swipas.com/press shows the change on the next visit instead of up to 10 minutes later.
import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase-config';
import { PRESS_TAG } from '@/lib/press-server';

const reply = (body: { ok: boolean; error?: string }, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return reply({ ok: false, error: 'unauthorized' }, 401);
  // Ask the database, as this user, whether they are a super admin (only they can change live stories).
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: 'Bearer ' + token } },
  });
  const { data, error } = await sb.rpc('is_super_admin');
  if (error) return reply({ ok: false, error: 'unauthorized' }, 401);
  if (data !== true) return reply({ ok: false, error: 'forbidden' }, 403);
  revalidateTag(PRESS_TAG, { expire: 0 });
  return reply({ ok: true });
}
