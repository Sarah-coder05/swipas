// GET /api/pay/banks   Nigerian banks Paystack can pay into (for the seller's payout account form).
import { payConfigured, paystack, preflight, reply } from '@/lib/pay';

export const OPTIONS = preflight;

export async function GET(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const r = await paystack<{ name: string; code: string; active: boolean }[]>('/bank?country=nigeria&currency=NGN&perPage=200');
  if (!r.status) return reply(req, { ok: false, error: 'paystack_error' }, 502);
  const banks = r.data.filter((b) => b.active).map((b) => ({ name: b.name, code: b.code })).sort((a, b) => a.name.localeCompare(b.name));
  return reply(req, { ok: true, banks });
}
