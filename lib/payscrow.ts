// Server-only: escrow through Payscrow (payscrow.net, Marketplace "Broker API v3"). Payscrow holds
// the buyer's money under its own licence, so Swipas never does. Swipas is the broker; the seller
// is Payscrow's "merchant" and the buyer its "customer".
//
// Set in Vercel (Settings → Environment Variables), and in .env.local for local testing:
//   PAYSCROW_BROKER_KEY       Marketplace API key (Payscrow dashboard → Access & API → Create API Key)
//   PAYSCROW_WEBHOOK_SECRET   Access & API → Webhook Signing Secret
//   PAYSCROW_API_URL          optional; defaults to https://api.payscrow.net (set the staging address while testing)
//   PAYSCROW_SWIPAS_BANK_CODE, PAYSCROW_SWIPAS_ACCOUNT_NUMBER, PAYSCROW_SWIPAS_ACCOUNT_NAME
//                             Swipas's own bank account: its share of each sale's fee is paid here.
// Every order sends its notifications to https://www.swipas.com/api/pay/payscrow.
//
// Fees: the buyer pays the price only. Swipas charges the seller 5% (min ₦200, max ₦10,000, the
// Terms of use), and Payscrow's own fee comes out of that 5%: Payscrow charges the "merchant" side
// (merchantChargePercentage 100) and the settlement is split between the seller's bank
// (price − Swipas fee) and Swipas's bank (Swipas fee − Payscrow fee).
import { createHmac, timingSafeEqual } from 'crypto';

const API = () => (process.env.PAYSCROW_API_URL || 'https://api.payscrow.net').replace(/\/+$/, '');

/** Swipas's own bank account, for its share of the fee. */
export const psSwipasBank = () => ({
  bankCode: process.env.PAYSCROW_SWIPAS_BANK_CODE ?? '',
  accountNumber: process.env.PAYSCROW_SWIPAS_ACCOUNT_NUMBER ?? '',
  accountName: process.env.PAYSCROW_SWIPAS_ACCOUNT_NAME ?? '',
});

export const psConfigured = () => {
  const b = psSwipasBank();
  return !!process.env.PAYSCROW_BROKER_KEY && !!process.env.PAYSCROW_WEBHOOK_SECRET && !!b.bankCode && /^[0-9]{10}$/.test(b.accountNumber) && !!b.accountName;
};

/** Payscrow's smallest transaction, in naira (payscrow.net/home/pricing). Swipas's own floor is ₦2,000. */
export const PS_MIN = 1000;

/** The Swipas fee on a sale: 5%, at least ₦200, at most ₦10,000 (same as public.swipas_fee). */
export const swipasFee = (price: number) => Math.min(10000, Math.max(200, Math.round(price * 0.05)), price);

export class PayscrowError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); }
}
export const psMessage = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);

type Envelope<T> = { success?: boolean; isSuccessful?: boolean; message?: string; code?: string; errors?: unknown; data?: T };

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const res = await fetch(API() + path, {
    method,
    headers: { BrokerApiKey: process.env.PAYSCROW_BROKER_KEY ?? '', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });
  const j = (await res.json().catch(() => ({}))) as Envelope<T> & T;
  const failed = !res.ok || j.success === false || j.isSuccessful === false || (j.data as Envelope<unknown> | undefined)?.isSuccessful === false;
  if (failed) {
    const errs = Array.isArray(j.errors) ? j.errors.join('; ') : j.errors ? JSON.stringify(j.errors) : '';
    const inner = j.data as Envelope<unknown> | undefined;
    const innerErrs = Array.isArray(inner?.errors) ? inner.errors.join('; ') : '';
    throw new PayscrowError(j.message || errs || innerErrs || `Payscrow answered ${res.status}`, res.status, j.code);
  }
  return (j.data ?? j) as T;
}

/* ── Fees ─────────────────────────────────────────────────────────────────── */
export type PsQuote = { totalCharge: number; merchantCharge: number; customerCharge: number; grandTotalPayable: number; totalSettlementAmount: number };

/** Payscrow's fee on an amount, all of it charged to the merchant side (the seller's settlement). */
export async function psQuote(amount: number): Promise<PsQuote> {
  const q = await call<Record<string, unknown>>('GET', `/api/v3/marketplace/charges/calculate?currencyCode=NGN&amount=${amount}&merchantChargePercentage=100`);
  const n = (k: string) => Math.round(Number(q[k] ?? 0) * 100) / 100;
  return { totalCharge: n('totalCharge'), merchantCharge: n('merchantCharge'), customerCharge: n('customerCharge'), grandTotalPayable: n('grandTotalPayable'), totalSettlementAmount: n('totalSettlementAmount') };
}

/**
 * How a sale's money is split once released. The seller always gets the price minus the Swipas fee.
 * Swipas gets what's left after Payscrow's fee. On very large sales (above about ₦495,000)
 * Payscrow's fee is more than the ₦10,000 cap, so there's nothing left for Swipas and the seller
 * covers the difference (swipasShare 0, sellerGets lower). Waiting on a decision about this.
 */
export function psSplit(price: number, q: PsQuote) {
  const settle = q.totalSettlementAmount;
  const fee = swipasFee(price);
  const swipasShare = Math.max(0, Math.round((settle - (price - fee)) * 100) / 100);
  const sellerGets = Math.round((settle - swipasShare) * 100) / 100;
  return { settle, fee, swipasShare, sellerGets, payscrowFee: q.totalCharge };
}

/* ── Orders ───────────────────────────────────────────────────────────────── */
export type PsParty = { name: string; email: string; phone: string };
export type PsBank = { bankCode: string; accountNumber: string; accountName: string };

export async function psStart(o: {
  reference: string; seller: PsParty; buyer: PsParty; title: string; description: string; price: number;
  sellerBank: PsBank; sellerGets: number; swipasShare: number; returnUrl: string; webhookUrl: string;
}) {
  const settlementAccounts = [{ ...o.sellerBank, amount: o.sellerGets }];
  if (o.swipasShare > 0) settlementAccounts.push({ ...psSwipasBank(), amount: o.swipasShare });
  const d = await call<{ transactionNumber: string; paymentLink: string; totalPayable: number }>('POST', '/api/v3/marketplace/transactions/start', {
    transactionReference: o.reference,
    merchantName: o.seller.name.slice(0, 300), merchantEmailAddress: o.seller.email, merchantPhoneNo: o.seller.phone,
    customerName: o.buyer.name.slice(0, 300), customerEmailAddress: o.buyer.email, customerPhoneNo: o.buyer.phone,
    currencyCode: 'NGN',
    merchantChargePercentage: 100,
    items: [{ name: o.title.slice(0, 300), description: o.description.slice(0, 4000), quantity: 1, price: o.price }],
    settlementAccounts,
    returnUrl: o.returnUrl,
    webhookNotificationUrl: o.webhookUrl,
  });
  if (!d.transactionNumber || !d.paymentLink) throw new PayscrowError('No order number or checkout link from Payscrow', 502);
  return d;
}

export type PsStatus = {
  status: string; inEscrow: boolean; inDispute: boolean;
  releaseAuthorized: boolean; refunded: boolean;
};

/** Where an order is now. status: Pending, In Progress, Completed, Finalized or Terminated. */
export async function psStatus(transactionNumber: string): Promise<PsStatus> {
  const d = await call<Record<string, any>>('GET', `/api/v3/marketplace/transactions/${encodeURIComponent(transactionNumber)}/status`);
  return {
    status: String(d.status ?? '').toLowerCase().replace(/\s+/g, ''),
    inEscrow: !!d.inEscrow,
    inDispute: !!d.inDispute,
    releaseAuthorized: !!d.fulfilmentReview?.releaseAuthorizedUtc,
    refunded: !!d.inactivityPolicy?.refundedUtc,
  };
}
/** The buyer has paid and the money is in escrow (or has moved on from it). */
export const psFunded = (s: PsStatus) => s.inEscrow || ['inprogress', 'completed', 'finalized'].includes(s.status);
/** The money went to the seller. */
export const psReleased = (s: PsStatus) => !s.refunded && !s.inDispute && (s.releaseAuthorized || ((s.status === 'completed' || s.status === 'finalized') && !s.inEscrow));
/** The money went back to the buyer. */
export const psRefunded = (s: PsStatus) => s.refunded || s.status === 'terminated';

/** The seller handed the item over: starts Payscrow's review period (set in its dashboard). */
export const psFulfil = (transactionNumber: string, notes: string, evidenceLink: string) =>
  call<unknown>('POST', `/api/v3/marketplace/transactions/${encodeURIComponent(transactionNumber)}/fulfilment`, { notes: notes.slice(0, 4000), evidenceLinks: [evidenceLink] });

/** Releases the money to the seller with the code Payscrow gave the buyer. */
export const psApplyCode = (transactionId: string, code: string) =>
  call<unknown>('POST', '/api/v3/escrow/escrowtransactions/applycode', { transactionId, code });

/** Opens a Payscrow dispute (also how a paid order gets refunded: Payscrow has no refund call). */
export const psDispute = (transactionNumber: string, by: 'customer' | 'merchant', complaint: string) =>
  call<unknown>('POST', `/api/v3/marketplace/transactions/${encodeURIComponent(transactionNumber)}/broker/raise-dispute`, {
    requestedBy: by, complaint: complaint.padEnd(10, '.').slice(0, 1000),
  });

/** Nigerian banks Payscrow can pay into. */
export async function psBanks(): Promise<{ name: string; code: string }[]> {
  const d = await call<{ banks?: { name: string; code: string }[] }>('GET', '/api/v3/payments/banks/broker/supported-banks');
  return (d.banks ?? []).map((b) => ({ name: String(b.name ?? '').trim(), code: String(b.code ?? '') })).filter((b) => b.name && b.code);
}

/* ── Notifications ────────────────────────────────────────────────────────── */
/**
 * Checks a notification really came from Payscrow: HMAC-SHA256 of "timestamp.rawBody" with the
 * webhook signing secret, sent as "sha256=<hex>", and no more than 5 minutes old.
 */
export function psVerify(raw: string, timestamp: string | null, signature: string | null) {
  const secret = process.env.PAYSCROW_WEBHOOK_SECRET;
  if (!secret || !timestamp || !signature || !/^[0-9]+$/.test(timestamp)) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const want = 'sha256=' + createHmac('sha256', secret).update(timestamp + '.' + raw).digest('hex');
  const a = Buffer.from(want), b = Buffer.from(signature.trim().toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Nigerian mobile number in the form Payscrow and Swipas keep: 080…, 070…, 090… (11 digits). */
export function psPhone(v: unknown): string | null {
  const d = String(v ?? '').replace(/[\s()-]/g, '').replace(/^\+?234/, '0');
  return /^0[7-9][01][0-9]{8}$/.test(d) ? d : null;
}
