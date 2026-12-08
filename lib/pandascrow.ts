// Server-only: escrow through Pandascrow (pandascrow.io). Pandascrow holds the buyer's money under
// its own licence, so Swipas never does. Swipas acts as the "broker": every escrow is created on
// the Swipas Pandascrow account, with the buyer and seller as the two parties.
//
// Set in Vercel (Settings → Environment Variables):
//   PANDASCROW_API_KEY      the key from Pandascrow → Developers (test key while testing)
//   PANDASCROW_SECRET_KEY   the webhook secret (sktest… / sklive…)
//   PANDASCROW_UUID         the Swipas account's Pandascrow user id
//   PANDASCROW_LIVE         "1" only once Pandascrow has approved the live account
// Optional, for the fee split (see escrowFees below):
//   PANDASCROW_WHO_PAYS     buyer | seller | both   (default seller)
//   Pandascrow adds Swipas's share to its own 3% and charges the total to whoever pays.
//   PANDASCROW_PARTNER_FEE  Swipas's commission in percent, e.g. "5" (default 5)
//
// Webhook URL to set in Pandascrow → Developers → Webhooks: https://www.swipas.com/api/pay/pandascrow
import Pandascrow, { PandascrowError, verifyWebhook } from 'pandascrow';

export const pzConfigured = () => !!process.env.PANDASCROW_API_KEY && !!process.env.PANDASCROW_UUID;

let client: Pandascrow | null = null;
export function pz(): Pandascrow {
  if (!client) client = new Pandascrow(process.env.PANDASCROW_API_KEY!, { sandbox: process.env.PANDASCROW_LIVE !== '1', timeout: 20000 });
  return client;
}
export const pzUuid = () => process.env.PANDASCROW_UUID!;
/** Pandascrow's smallest escrow, in naira. */
export const PZ_MIN = 5000;

/** Pandascrow's message for a failed call, short enough to log or show support. */
export const pzMessage = (e: unknown) => (e instanceof PandascrowError || e instanceof Error ? e.message : String(e)).slice(0, 300);

/** Who pays Pandascrow's fee, and Swipas's own share. Kept in settings so we can tune it without a release. */
export function escrowFees() {
  const who = process.env.PANDASCROW_WHO_PAYS;
  const fee = Number(process.env.PANDASCROW_PARTNER_FEE ?? '5');
  return {
    who_pay_fees: (who === 'buyer' || who === 'both' ? who : 'seller') as 'buyer' | 'seller' | 'both',
    partner_escrow_fee: Number.isFinite(fee) && fee > 0 ? String(fee) : undefined,
  };
}

/** Pandascrow amounts come back as numbers or strings like "350.00". Whole naira: the sandbox
 *  takes and shows naira (a ₦50,000 deal showed as ₦50,000.00), though support said kobo. */
export const naira = (v: unknown) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? Math.round(n) : 0;
};

export type PzEscrow = {
  status: string;
  amount: number;
  fee: number;          // everything taken off the seller's side (Pandascrow + Swipas)
  sellerGets: number;   // what lands in the seller's bank
  buyerPays: number;
  metadata: Record<string, unknown> | null;
};

/** Reads one escrow and flattens the parts Swipas needs. */
export async function pzFind(escrowId: number | string): Promise<PzEscrow> {
  const d = await pz().escrow.find(pzUuid(), escrowId);
  const e = (Array.isArray(d) ? d[0]?.escrow ?? d[0] : d.escrow ?? d) as Record<string, any>;
  const fb = (e.fee_breakdown ?? {}) as Record<string, unknown>;
  const amount = naira(e.amount);
  const sellerGets = fb.amount_receive != null ? naira(fb.amount_receive) : amount;
  return {
    status: String(e.status ?? '').toLowerCase(),
    amount,
    fee: Math.max(0, amount - sellerGets),
    sellerGets,
    buyerPays: fb.amount_pay != null ? naira(fb.amount_pay) : amount,
    metadata: (e.metadata as Record<string, unknown>) ?? null,
  };
}

/** The buyer's money has arrived (anything past pending/partly paid that isn't a cancellation). */
export const pzFunded = (status: string) => !['', 'pending', 'partially_funded', 'cancelled', 'canceled', 'expired', 'failed', 'refunded'].includes(status);
export const pzCompleted = (status: string) => ['completed', 'released', 'closed'].includes(status);
export const pzCancelled = (status: string) => ['cancelled', 'canceled', 'refunded'].includes(status);

/** Checks a webhook really came from Pandascrow (HMAC-SHA256 of the raw body). Throws if not. */
export const pzVerify = (raw: string, signature: string | null) => verifyWebhook(process.env.PANDASCROW_SECRET_KEY ?? '', raw, signature);
