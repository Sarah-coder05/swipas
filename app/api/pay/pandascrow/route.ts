// POST /api/pay/pandascrow   (Pandascrow → Swipas)
// Set this URL in Pandascrow → Developers → Webhooks: https://www.swipas.com/api/pay/pandascrow
// Every event is checked against our webhook secret, and then the escrow is read back from
// Pandascrow before anything changes (pzSync), so a forged or replayed event can't move money.
import { NextResponse } from 'next/server';
import { db, pzSync } from '@/lib/pay';
import { pzVerify } from '@/lib/pandascrow';

type Event = { event: string; data: { escrow_id?: number | string; metadata?: { payment_id?: string } | null; escrow?: { id?: number | string; escrow_id?: number | string } } };

// Pandascrow counts a delivery as received only on HTTP 200 with exactly this body.
const ack = () => NextResponse.json({ status: true });

export async function POST(req: Request) {
  const raw = await req.text();
  let e: Event;
  try { e = (await pzVerify(raw, req.headers.get('x-pandascrow-signature'))) as unknown as Event; }
  catch { return new NextResponse('bad signature', { status: 401 }); }

  try {
    // Find our payment: by the id we stored in the escrow's metadata, else by the escrow id.
    let paymentId = typeof e.data?.metadata?.payment_id === 'string' ? e.data.metadata.payment_id : '';
    if (!paymentId) {
      const escrowId = Number(e.data?.escrow_id ?? e.data?.escrow?.escrow_id ?? e.data?.escrow?.id);
      if (Number.isFinite(escrowId) && escrowId > 0) {
        const { data } = await db().from('payments').select('id').eq('pz_escrow_id', escrowId).maybeSingle();
        paymentId = data?.id ?? '';
      }
    }
    if (!paymentId || !/^[0-9a-f-]{36}$/.test(paymentId)) return ack();   // not one of ours (e.g. a test event)

    await pzSync(paymentId);   // paid, completed, dispute resolved, cancelled…
    if (e.event.startsWith('escrow.payout.')) {
      const st = e.event === 'escrow.payout.completed' ? 'paid' : e.event === 'escrow.payout.failed' ? 'failed' : 'processing';
      await db().rpc('pay_payout_update', { p_payment: paymentId, p_status: st, p_transfer: null, p_error: st === 'failed' ? 'Pandascrow couldn’t pay the seller’s bank. Check it in the Pandascrow dashboard.' : null });
    }
  } catch {
    return new NextResponse('retry', { status: 500 });   // Pandascrow tries again later
  }
  return ack();
}
