'use client';
// Payments tab (super admins): money held in escrow, problems buyers reported, seller payouts.
import { useMemo, useState } from 'react';
import { fmtDay, sb, type PayRow } from '@/lib/admin/data';
import { type ShowToast } from './ui';
import { LoadingBlock, LogoSpin } from '../LogoSpin';

type Props = { rows: PayRow[] | null; reload: () => void; toast: ShowToast };
const naira = (n: number | null | undefined) => '₦' + (n ?? 0).toLocaleString('en-NG');

const STATUS: Record<PayRow['status'], { label: string; cls: string }> = {
  pending: { label: 'Checkout open', cls: 'role' },
  held: { label: 'Held in escrow', cls: 'role super' },
  disputed: { label: 'Problem reported', cls: 'role review' },
  released: { label: 'Released', cls: 'role' },
  refunded: { label: 'Refunded to wallet', cls: 'role' },
  expired: { label: 'Checkout replaced', cls: 'role' },
};
const PAYOUT: Record<PayRow['payout_status'], string> = {
  none: '–', waiting_account: 'Seller has no bank account yet', processing: 'Sending to bank', paid: 'Paid to bank', failed: 'Bank transfer failed',
};

async function act(paymentId: string, action: 'release' | 'refund' | 'retry_payout') {
  const { data } = await sb().auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: 'unauthorized' };
  const res = await fetch('/api/admin/pay-resolve', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ paymentId, action }) }).catch(() => null);
  return ((await res?.json().catch(() => null)) ?? { ok: false }) as { ok: boolean; error?: string };
}

export function Payments({ rows, reload, toast }: Props) {
  const [view, setView] = useState<'attention' | 'held' | 'all'>('attention');
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; action: 'release' | 'refund' } | null>(null);
  const all = useMemo(() => (rows ?? []).filter((p) => p.status !== 'expired'), [rows]);
  const needs = (p: PayRow) => p.status === 'disputed' || p.payout_status === 'failed';
  // Problems involving a Swipas Pro member come first (Pro: priority dispute resolution).
  const list = all.filter((p) => (view === 'attention' ? needs(p) : view === 'held' ? p.status === 'held' || p.status === 'disputed' : true))
    .sort((a, b) => Number(!!b.pro && b.status === 'disputed') - Number(!!a.pro && a.status === 'disputed'));
  const held = all.filter((p) => p.status === 'held' || p.status === 'disputed');
  const fees = all.filter((p) => p.status === 'released').reduce((s, p) => s + (p.fee ?? 0), 0);
  const waiting = all.filter((p) => p.payout_status === 'waiting_account').length;

  async function run(id: string, action: 'release' | 'refund' | 'retry_payout') {
    setBusy(id + action); setConfirm(null);
    const r = await act(id, action);
    setBusy(null);
    toast(r.ok ? { release: 'Released to the seller', refund: 'Refunded to the buyer’s wallet', retry_payout: 'Payout sent again' }[action] : 'That didn’t go through: ' + (r.error ?? 'try again'));
    reload();
  }

  return (
    <main className="wrap">
      <header className="top">
        <div className="intro">
          <h1>Payments</h1>
          <p>Money buyers secured in escrow, problems they reported after handover, and payouts to sellers’ banks. New payments are held by Payscrow, which pays sellers and settles reported problems itself; earlier ones went through Pandascrow or Paystack.</p>
        </div>
      </header>

      <section className="statrow" aria-label="Payment numbers">
        <div className="stat"><span className="k">Held now</span><span className="v">{rows ? naira(held.reduce((s, p) => s + p.amount, 0)) : '–'}</span></div>
        <div className="stat"><span className="k">Problems to review</span><span className="v">{rows ? all.filter((p) => p.status === 'disputed').length : '–'}</span></div>
        <div className="stat"><span className="k">Sellers without a bank account</span><span className="v">{rows ? waiting : '–'}</span></div>
        <div className="stat"><span className="k">Fees from released sales</span><span className="v">{rows ? naira(fees) : '–'}</span></div>
      </section>

      <section className="tools" aria-label="Filter">
        <div className="field">
          <label htmlFor="pv">Show</label>
          <select className="select" id="pv" value={view} onChange={(e) => setView(e.target.value as typeof view)}>
            <option value="attention">Needs attention</option><option value="held">Held in escrow</option><option value="all">All payments</option>
          </select>
        </div>
      </section>

      {!rows ? <div className="list"><LoadingBlock text="Loading payments" /></div> : list.length === 0 ? (
        <div className="list"><div className="state"><h2>{view === 'attention' ? 'Nothing needs you right now' : 'No payments yet'}</h2></div></div>
      ) : (
        <div className="tablewrap">
          <table className="tbl">
            <thead><tr><th>Item</th><th>Buyer → seller</th><th>Amount</th><th>Status</th><th>Seller payout</th><th>Date</th><th><span className="vh">Actions</span></th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td className="nm2">{p.offers?.listings?.title ?? 'Item'}<div className="caption">{p.reference} · {p.method === 'wallet' ? 'Wallet' : p.method === 'payscrow' ? 'Payscrow' : p.method === 'pandascrow' ? 'Pandascrow' : 'Paystack'}</div>{p.dispute_note && <div className="caption" style={{ color: 'var(--charcoal)' }}>Problem: “{p.dispute_note}”</div>}</td>
                  <td>{p.buyer?.name ?? 'Buyer'} → {p.seller?.name ?? 'Seller'}</td>
                  <td className="num">{naira(p.amount)}{p.status === 'released' && <div className="caption">Seller {naira(p.seller_amount)} · fee {naira(p.fee)}{p.refunded_amount ? ` · back to buyer ${naira(p.refunded_amount)}` : ''}</div>}</td>
                  <td><span className={STATUS[p.status].cls}>{STATUS[p.status].label}</span>{p.status === 'disputed' && p.pro && <div className="caption"><b>Pro member: reply within 2 hours</b></div>}{p.status === 'held' && p.handed_over_at && <div className="caption">Handed over {fmtDay(p.handed_over_at)}</div>}</td>
                  <td className="caption">{PAYOUT[p.payout_status]}{p.payout_error && <div style={{ color: 'var(--s-closed)' }}>{p.payout_error}</div>}</td>
                  <td className="num">{fmtDay(p.created_at)}</td>
                  <td className="act">
                    <span className="actions" style={{ justifyContent: 'flex-end' }}>
                      {busy?.startsWith(p.id) ? <LogoSpin size={22} label="Working" /> : confirm?.id === p.id ? (
                        <>
                          <span className="caption">{confirm.action === 'release' ? `Pay the seller ${naira(p.amount)} minus 5%?` : `Refund ${naira(p.amount)} to the buyer’s wallet?`}</span>
                          <button className={'btn btn-sm ' + (confirm.action === 'refund' ? 'btn-danger' : 'btn-primary')} onClick={() => run(p.id, confirm.action)}>Yes</button>
                          <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(null)}>Cancel</button>
                        </>
                      ) : (p.method === 'pandascrow' || p.method === 'payscrow') && (p.status === 'disputed' || p.payout_status === 'failed') ? (
                        <span className="caption">Handled in the {p.method === 'payscrow' ? 'Payscrow' : 'Pandascrow'} dashboard</span>
                      ) : p.status === 'disputed' ? (
                        <>
                          <button className="btn btn-sm btn-primary" onClick={() => setConfirm({ id: p.id, action: 'release' })}>Pay seller</button>
                          <button className="btn btn-sm btn-ghost" onClick={() => setConfirm({ id: p.id, action: 'refund' })}>Refund buyer</button>
                        </>
                      ) : p.payout_status === 'failed' ? (
                        <button className="btn btn-sm btn-ghost" onClick={() => run(p.id, 'retry_payout')}>Retry payout</button>
                      ) : null}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
