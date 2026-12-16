// POST /api/pay/payscrow   (Payscrow → Swipas)
// Every order created by /api/pay/start sends its notifications here (webhookNotificationUrl).
// Each one is checked against our webhook signing secret (X-PayScrow-Signature over
// "timestamp.rawBody"), then the order is read back from Payscrow before anything changes
// (psSync), so a forged or replayed notification can't move money.
import { NextResponse } from 'next/server';
import { db, psSync } from '@/lib/pay';
import { psMessage, psVerify } from '@/lib/payscrow';

type Note = { event?: string; transactionNumber?: string; externalReference?: string; transactionId?: string; paymentStatus?: string };

export async function POST(req: Request) {
  const raw = await req.text();
  if (!psVerify(raw, req.headers.get('x-payscrow-timestamp'), req.headers.get('x-payscrow-signature'))) {
    return new NextResponse('bad signature', { status: 401 });
  }
  let n: Note;
  try { n = JSON.parse(raw) as Note; } catch { return new NextResponse('bad body', { status: 400 }); }

  try {
    // Find our payment: by our reference (Payscrow's externalReference), else by its order number.
    const ref = typeof n.externalReference === 'string' ? n.externalReference : '';
    const num = typeof n.transactionNumber === 'string' ? n.transactionNumber : '';
    let q = db().from('payments').select('id').eq('method', 'payscrow');
    q = ref ? q.eq('reference', ref) : q.eq('ps_number', num);
    const { data } = ref || num ? await q.maybeSingle() : { data: null };
    if (!data) return NextResponse.json({ ok: true });   // not one of ours (e.g. a test notification)

    // The "paid" notification carries the id that releasing with the buyer's code needs.
    const txId = String(n.paymentStatus ?? '').toLowerCase() === 'paid' && typeof n.transactionId === 'string' ? n.transactionId : undefined;
    await psSync(data.id, txId);
  } catch (err) {
    console.error('payscrow notification', psMessage(err));
    return new NextResponse('retry', { status: 500 });   // Payscrow tries again later (up to 8 times)
  }
  return NextResponse.json({ ok: true });
}
