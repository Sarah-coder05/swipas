// GET /api/pay/cron   (Vercel Cron, see vercel.json)
// Releases payments 24 hours after handover when the buyer did nothing, retries payouts
// that were still processing, and catches up with any Pandascrow webhook that never arrived. The app also triggers the release check whenever it looks up a
// payment, so the daily run is only a safety net.
// Also renews Swipas Pro plans and ends lapsed ones (lib/pro.ts).
import { NextResponse } from 'next/server';
import { autoRelease, db, payConfigured, payout, pzSync } from '@/lib/pay';
import { proConfigured, renewPro } from '@/lib/pro';

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== 'Bearer ' + secret) return new NextResponse('unauthorized', { status: 401 });
  const pro = proConfigured() ? await renewPro().catch((err) => ({ error: err instanceof Error ? err.message : 'failed' })) : null;
  if (!payConfigured()) return NextResponse.json({ ok: false, error: 'not_configured', pro });
  const released = await autoRelease();
  const { data: stuck } = await db().from('payments').select('id').eq('status', 'released').eq('payout_status', 'processing').is('transfer_code', null).limit(50);
  for (const p of stuck ?? []) await payout(p.id).catch(() => {});
  const { data: open } = await db().from('payments').select('id').eq('method', 'pandascrow').in('status', ['held', 'disputed']).limit(100);
  for (const p of open ?? []) await pzSync(p.id).catch(() => {});
  return NextResponse.json({ ok: true, released, retried: stuck?.length ?? 0, checked: open?.length ?? 0, pro });
}
