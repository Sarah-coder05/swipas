// POST /api/pay/bank  { bankCode, accountNumber, confirm? }   (seller, signed in)
// Step 1 (no confirm): Paystack looks up the account name so the seller can check it.
// Step 2 (confirm: true): saves it as their payout account and pays any sales waiting for it.
import { caller, db, payConfigured, payout, paystack, preflight, readJson, reply } from '@/lib/pay';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { bankCode, accountNumber, confirm } = await readJson<{ bankCode: string; accountNumber: string; confirm: boolean }>(req);
  if (typeof bankCode !== 'string' || !/^[0-9A-Za-z]{2,10}$/.test(bankCode) || typeof accountNumber !== 'string' || !/^[0-9]{10}$/.test(accountNumber)) {
    return reply(req, { ok: false, error: 'bad_request' }, 400);
  }
  const look = await paystack<{ account_name: string }>(`/bank/resolve?account_number=${accountNumber}&bank_code=${encodeURIComponent(bankCode)}`);
  if (!look.status) return reply(req, { ok: false, error: 'account_not_found' }, 400);
  if (!confirm) return reply(req, { ok: true, accountName: look.data.account_name });

  const banks = await paystack<{ name: string; code: string }[]>('/bank?country=nigeria&currency=NGN&perPage=200');
  const bankName = (banks.data ?? []).find((b) => b.code === bankCode)?.name ?? bankCode;
  const rec = await paystack<{ recipient_code: string }>('/transferrecipient', {
    method: 'POST',
    body: { type: 'nuban', name: look.data.account_name, account_number: accountNumber, bank_code: bankCode, currency: 'NGN' },
  });
  if (!rec.status) return reply(req, { ok: false, error: 'paystack_error' }, 502);
  const { error } = await db().from('payout_accounts').upsert({
    user_id: me.id, bank_code: bankCode, bank_name: bankName, account_number: accountNumber, account_name: look.data.account_name,
    recipient_code: rec.data.recipient_code, updated_at: new Date().toISOString(),
  });
  if (error) return reply(req, { ok: false, error: 'server_error' }, 500);

  // Pay out sales that were waiting for this account.
  const { data: waiting } = await db().from('payments').select('id').eq('seller_id', me.id).eq('status', 'released').in('payout_status', ['waiting_account', 'failed']);
  for (const w of waiting ?? []) {
    await db().rpc('pay_payout_update', { p_payment: w.id, p_status: 'processing', p_transfer: null, p_error: null });
    await payout(w.id).catch(() => {});
  }
  return reply(req, { ok: true, accountName: look.data.account_name, bankName });
}
