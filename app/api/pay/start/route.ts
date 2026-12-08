// POST /api/pay/start  { offerId, method: 'pandascrow' | 'paystack' | 'wallet', spot?, when?, web? }   (buyer, signed in)
// Secures the agreed price in escrow and books the meetup (spot and when) with it.
//   pandascrow: creates the escrow at Pandascrow and returns its checkout link (url).
//   paystack:   (older setup) returns an access code for the Paystack popup, and a link as a fallback.
//   wallet:     (older setup) done at once from the Swipas wallet.
import { caller, db, dbError, newReference, payConfigured, payProvider, paystack, preflight, readJson, reply } from '@/lib/pay';
import { PZ_MIN, escrowFees, pz, pzFind, pzMessage, pzUuid } from '@/lib/pandascrow';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { offerId, method, spot, when, web } = await readJson<{ offerId: string; method: string; spot: string; when: string; web: boolean }>(req);
  if (typeof offerId !== 'string' || !['pandascrow', 'paystack', 'wallet'].includes(method as string)) return reply(req, { ok: false, error: 'bad_request' }, 400);
  // New payments go to whoever holds the money now (an app that hasn't updated may still ask for Paystack).
  const provider = payProvider();
  if (method !== 'wallet' && method !== provider) return reply(req, { ok: false, error: 'update_app' }, 400);
  if (method === 'wallet' && provider === 'pandascrow') return reply(req, { ok: false, error: 'update_app' }, 400);

  // Pandascrow pays the seller's bank straight from escrow, so it needs the account up front.
  let bank: { bank_code: string; bank_name: string; account_number: string; account_name: string } | null = null;
  if (method === 'pandascrow') {
    const { data: o } = await db().from('offers').select('seller_id,amount,counter').eq('id', offerId).maybeSingle<{ seller_id: string; amount: number; counter: number | null }>();
    if (!o) return reply(req, { ok: false, error: 'not_found' }, 404);
    // Pandascrow's smallest escrow is ₦5,000 (sandbox: "The minimum escrow amount is NGN 5,000.00").
    if ((o.counter || o.amount) < PZ_MIN) return reply(req, { ok: false, error: 'below_min' }, 400);
    const { data: b } = await db().from('payout_accounts').select('bank_code,bank_name,account_number,account_name').eq('user_id', o.seller_id).maybeSingle();
    if (!b) return reply(req, { ok: false, error: 'seller_no_bank' }, 400);
    bank = b;
  }

  const reference = newReference();
  const { data: pay, error } = await db().rpc('pay_start', { p_user: me.id, p_offer: offerId, p_method: method, p_reference: reference,
    p_spot: typeof spot === 'string' ? spot.slice(0, 120) : null, p_when: typeof when === 'string' ? when.slice(0, 60) : null }).single<{ id: string; amount: number; status: string; seller_id: string; offer_id: string }>();
  if (error || !pay) return reply(req, { ok: false, error: dbError(error?.message) }, 400);
  if (method === 'wallet') return reply(req, { ok: true, paymentId: pay.id, reference, status: pay.status });

  const back = (web ? 'https://app.swipas.com' : 'https://www.swipas.com/app-live');
  const done = 'https://www.swipas.com/pay/done?ref=' + encodeURIComponent(reference) + '&back=' + encodeURIComponent(back);

  if (method === 'pandascrow') {
    const [{ data: o }, sellerUser, { data: people }] = await Promise.all([
      db().from('offers').select('listing_id, listings(title)').eq('id', pay.offer_id).single<{ listing_id: string; listings: { title: string } | null }>(),
      db().auth.admin.getUserById(pay.seller_id),
      db().from('profiles').select('id,name').in('id', [me.id, pay.seller_id]),
    ]);
    const nameOf = (id: string) => ((people ?? []) as { id: string; name: string | null }[]).find((x) => x.id === id)?.name || 'Swipas user';
    const sellerEmail = sellerUser.data.user?.email;
    if (!sellerEmail) return reply(req, { ok: false, error: 'server_error' }, 500);
    const title = (o?.listings?.title || 'Swipas item').slice(0, 120);
    const week = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    try {
      const made = await pz().escrow.createOnetime({
        uuid: pzUuid(), initiator_id: pzUuid(), initiator_role: 'broker',
        title, description: `Swipas sale: ${title}. Paid before an in-person inspection; released once the buyer has the item.`,
        currency: 'NGN', amount: pay.amount,   // naira (checked in the sandbox)
        buyer_details: { name: nameOf(me.id), email: me.email },
        seller_details: { name: nameOf(pay.seller_id), email: sellerEmail },
        ...escrowFees(),
        inspection_period: 1, delivery_date: week, how_dispute_is_handled: 'platform',
        payment_gateway: 'payment_link', callback_url: done,
        payout: { payout_type: 'bank', bank_name: bank!.bank_name, bank_code: bank!.bank_code, account_number: bank!.account_number, account_name: bank!.account_name, receiver_type: 'individual' },
        idempotency_key: reference,
        metadata: { payment_id: pay.id, offer_id: pay.offer_id, reference },
      });
      if (!made.payment_url) throw new Error('No checkout link from Pandascrow');
      // Fees as Pandascrow worked them out, so both sides see real numbers.
      const e = await pzFind(made.escrow_id).catch(() => null);
      await db().rpc('pay_pz_created', { p_payment: pay.id, p_escrow: made.escrow_id, p_url: made.payment_url, p_fee: e?.fee ?? null, p_seller: e?.sellerGets ?? null });
      return reply(req, { ok: true, paymentId: pay.id, reference, url: made.payment_url, buyerPays: e?.buyerPays ?? pay.amount });
    } catch (err) {
      await db().from('payments').update({ status: 'expired', updated_at: new Date().toISOString() }).eq('id', pay.id);
      const m = pzMessage(err);
      console.error('pandascrow create', m);
      // The Pandascrow account owner can't be the buyer in their own escrow (only happens when testing).
      return reply(req, { ok: false, error: /own email/i.test(m) ? 'own_email' : 'provider_error' }, 502);
    }
  }

  const init = await paystack<{ authorization_url: string; access_code: string }>('/transaction/initialize', {
    method: 'POST',
    body: {
      email: me.email, amount: pay.amount * 100, currency: 'NGN', reference,
      channels: ['card', 'bank_transfer', 'ussd', 'bank'],
      callback_url: done,
      metadata: { payment_id: pay.id, offer_id: offerId, cancel_action: done + '&cancelled=1' },
    },
  });
  if (!init.status) return reply(req, { ok: false, error: 'provider_error', message: init.message }, 502);
  await db().from('payments').update({ access_code: init.data.access_code }).eq('id', pay.id);
  return reply(req, { ok: true, paymentId: pay.id, reference, accessCode: init.data.access_code, url: init.data.authorization_url });
}
