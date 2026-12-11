// POST /api/item-interest/unsubscribe   { t } from the button on /list-your-item/unsubscribe,
// or ?t=… from a mail app's one-click unsubscribe (List-Unsubscribe-Post header, RFC 8058).
import { NextResponse } from 'next/server';
import { db } from '@/lib/pay';

export async function POST(req: Request) {
  let t = new URL(req.url).searchParams.get('t') ?? '';
  if (!t && (req.headers.get('content-type') ?? '').includes('application/json')) t = ((await req.json().catch(() => ({}))) as { t?: string }).t ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(t) || !process.env.SUPABASE_SECRET_KEY) return NextResponse.json({ ok: false }, { status: 400 });
  const { data, error } = await db().rpc('unsubscribe_item_interest', { p_token: t });
  return NextResponse.json({ ok: !error && data === true }, { status: error ? 500 : 200, headers: { 'Cache-Control': 'no-store' } });
}
