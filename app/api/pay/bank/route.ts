// POST /api/pay/bank  { bankCode, accountNumber, confirm? }   (seller, signed in)
// Step 1 (no confirm): looks up the account name so the seller can check it.
// Step 2 (confirm: true): saves it as their payout account. Pandascrow escrows carry the account
// from the start; older Paystack sales waiting for an account are paid out now.
import { caller, db, payConfigured, payout, payProvider, paystack, preflight, readJson, reply } from '@/lib/pay';
import { pz, pzMessage, pzUuid } from '@/lib/pandascrow';

export const OPTIONS = preflight;

async function lookUp(bankCode: string, accountNumber: string): Promise<{ name: string; bank: string } | null | 'error'> {
  if (payProvider() === 'pandascrow') {
    try {
      // Pandascrow: { account: { number, bank, name, … } }
      const d = await pz().bank.validate(pzUuid(), bankCode, accountNumber);
      const a = (d.account ?? d) as Record<string, unknown>;
      const name = String(a.name ?? a.account_name ?? a.accountName ?? '').trim();
      return name ? { name, bank: '' } : null;
    } catch (err) {
      const m = pzMessage(err);
      if (/not found|invalid|could not|unable/i.test(m)) return null;
      console.error('pandascrow validate', m);
      return 'error';
    }
  }
  const look = await paystack<{ account_name: string }>(`/bank/resolve?account_number=${accountNumber}&bank_code=${encodeURIComponent(bankCode)}`);
  return look.status ? { name: look.data.account_name, bank: '' } : null;
}

export async function POST(req: Request) {
  if (!payConfigured()) return reply(req, { ok: false, error: 'not_configured' }, 503);
  const me = await caller(req);
  if (!me) return reply(req, { ok: false, error: 'unauthorized' }, 401);
  const { bankCode, accountNumber, confirm } = await readJson<{ bankCode: string; accountNumber: string; confirm: boolean }>(req);
  if (typeof bankCode !== 'string' || !/^[0-9A-Za-z]{2,10}$/.test(bankCode) || typeof accountNumber !== 'string' || !/^[0-9]{10}$/.test(accountNumber)) {
    return reply(req, { ok: false, error: 'bad_request' }, 400);
  }
  const look = await lookUp(bankCode, accountNumber);
  if (look === 'error') return reply(req, { ok: false, error: 'provider_error' }, 502);
  if (!look) return reply(req, { ok: false, error: 'account_not_found' }, 400);
  if (!confirm) return reply(req, { ok: true, accountName: look.name });

  let bankName = look.bank, recipient = '';
  if (payProvider() === 'pandascrow') {
    if (!bankName) {
      const d = await pz().bank.banks().catch(() => []);
      const list = (Array.isArray(d) ? d : Array.isArray(d.banks) ? d.banks : []) as Record<string, unknown>[];
      const hit = list.find((b) => String(b.bankCode ?? b.code ?? b.bank_code) === bankCode);
      bankName = String(hit?.bankName ?? hit?.name ?? hit?.bank_name ?? bankCode).trim();
    }
  } else {
    const banks = await paystack<{ name: string; code: string }[]>('/bank?country=nigeria&currency=NGN&perPage=200');
    bankName = (banks.data ?? []).find((b) => b.code === bankCode)?.name ?? bankCode;
    const rec = await paystack<{ recipient_code: string }>('/transferrecipient', {
      method: 'POST',
      body: { type: 'nuban', name: look.name, account_number: accountNumber, bank_code: bankCode, currency: 'NGN' },
    });
    if (!rec.status) return reply(req, { ok: false, error: 'provider_error' }, 502);
    recipient = rec.data.recipient_code;
  }
  const { error } = await db().from('payout_accounts').upsert({
    user_id: me.id, bank_code: bankCode, bank_name: bankName, account_number: accountNumber, account_name: look.name,
    recipient_code: recipient, updated_at: new Date().toISOString(),
  });
  if (error) return reply(req, { ok: false, error: 'server_error' }, 500);

  // Older Paystack sales that were waiting for this account.
  if (recipient) {
    const { data: waiting } = await db().from('payments').select('id').eq('seller_id', me.id).eq('status', 'released').neq('method', 'pandascrow').in('payout_status', ['waiting_account', 'failed']);
    for (const w of waiting ?? []) {
      await db().rpc('pay_payout_update', { p_payment: w.id, p_status: 'processing', p_transfer: null, p_error: null });
      await payout(w.id).catch(() => {});
    }
  }
  return reply(req, { ok: true, accountName: look.name, bankName });
}
