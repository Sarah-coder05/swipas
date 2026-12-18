// POST /api/pay/webhook   (Paystack → Swipas)
// Set this URL in Paystack → Settings → API Keys & Webhooks → Test/Live Webhook URL:
//   https://www.swipas.com/api/pay/webhook
// Every event is checked against our secret key before anything happens.
import { NextResponse } from 'next/server';
import { confirmCheckout, db, webhookIsGenuine } from '@/lib/pay';
import { confirmProCheckout, confirmProTrial, isProReference, isProTrialReference } from '@/lib/pro';

type Event = { event: string; data: { reference?: string; amount?: number; transfer_code?: string; reason?: string } };

export async function POST(req: Request) {
  const raw = await req.text();
  if (!webhookIsGenuine(raw, req.headers.get('x-paystack-signature'))) return new NextResponse('bad signature', { status: 401 });
  let e: Event;
  try { e = JSON.parse(raw) as Event; } catch { return new NextResponse('bad body', { status: 400 }); }
  const ref = e.data?.reference ?? '';

  try {
    if (e.event === 'charge.success' && isProTrialReference(ref)) {
      // The ₦50 card check for a free month of Pro: starts it, then refunds the ₦50.
      await confirmProTrial(ref);
    } else if (e.event === 'charge.success' && isProReference(ref)) {
      // Swipas Pro (card checkout or renewal): checked with Paystack before Pro switches on.
      await confirmProCheckout(ref);
    } else if (e.event === 'charge.success' && ref) {
      // Double-check with Paystack rather than trusting the amount in the event.
      const r = await confirmCheckout(ref);
      if (r.paid) {
        // Paid for a checkout that had been replaced: put the money in the buyer's wallet.
        await db().rpc('pay_paystack_orphan', { p_reference: ref, p_amount_kobo: e.data.amount ?? 0 });
      }
    } else if (e.event.startsWith('transfer.') && ref.startsWith('po')) {
      const hex = ref.slice(2);
      const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
      const ok = e.event === 'transfer.success';
      await db().rpc('pay_payout_update', { p_payment: id, p_status: ok ? 'paid' : 'failed', p_transfer: e.data.transfer_code ?? null, p_error: ok ? null : (e.data.reason || e.event).slice(0, 300) });
    }
  } catch {
    // Tell Paystack to try again later.
    return new NextResponse('retry', { status: 500 });
  }
  return new NextResponse('ok', { status: 200 });
}
