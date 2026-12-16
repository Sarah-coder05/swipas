// GET /api/pay/banks   Nigerian banks the seller can be paid into (for the payout account form).
// Comes from Payscrow or Pandascrow (or Paystack for the older setup), so the bank codes match whoever pays.
import { payConfigured, payProvider, paystack, preflight, reply } from '@/lib/pay';
import { pz, pzMessage } from '@/lib/pandascrow';
import { psBanks, psMessage } from '@/lib/payscrow';

export const OPTIONS = preflight;

type Bank = { name: string; code: string };
let cache: { at: number; banks: Bank[] } | null = null;

export async function GET(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  if (cache && Date.now() - cache.at < 6 * 3600e3) return reply(req, { ok: true, banks: cache.banks });
  let banks: Bank[] = [];
  if (payProvider() === 'payscrow') {
    try { banks = await psBanks(); }
    catch (err) { console.error('payscrow banks', psMessage(err)); return reply(req, { ok: false, error: 'provider_error' }, 502); }
  } else if (payProvider() === 'pandascrow') {
    try {
      const d = await pz().bank.banks();
      const list = (Array.isArray(d) ? d : Array.isArray(d.banks) ? d.banks : Array.isArray(d.data) ? d.data : []) as Record<string, unknown>[];
      // Pandascrow: { banks: [{ bankName, bankCode, nibssBankCode }] }
      banks = list.map((b) => ({ name: String(b.bankName ?? b.name ?? b.bank_name ?? '').trim(), code: String(b.bankCode ?? b.code ?? b.bank_code ?? '') })).filter((b) => b.name && b.code);
    } catch (err) { console.error('pandascrow banks', pzMessage(err)); return reply(req, { ok: false, error: 'provider_error' }, 502); }
  } else {
    const r = await paystack<{ name: string; code: string; active: boolean }[]>('/bank?country=nigeria&currency=NGN&perPage=200');
    if (!r.status) return reply(req, { ok: false, error: 'provider_error' }, 502);
    banks = r.data.filter((b) => b.active).map((b) => ({ name: b.name, code: b.code }));
  }
  banks = [...new Map(banks.map((b) => [b.code + b.name, b])).values()].sort((a, b) => a.name.localeCompare(b.name));
  if (banks.length) cache = { at: Date.now(), banks };
  return reply(req, { ok: true, banks });
}
