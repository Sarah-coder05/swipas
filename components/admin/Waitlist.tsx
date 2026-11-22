'use client';
// Everyone who joined the waitlist on swipas.com, with counts and a CSV download.
import { useMemo, useState } from 'react';
import { DAY, errText, fmtDay, sb, type Admin, type Seller, type Signup } from '@/lib/admin/data';
import { Icon, type ShowToast } from './ui';
import { LoadingBlock } from '../LogoSpin';

type Props = { me: Admin; signups: Signup[] | null; sellers: Seller[]; reload: () => void; toast: ShowToast; goSellers: () => void };
const ROLE_LABEL = { Buy: 'Buyer', Sell: 'Seller', Both: 'Buyer and seller' } as const;
const PAGE = 100;

export function Waitlist({ me, signups, sellers, reload, toast, goSellers }: Props) {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [confirm, setConfirm] = useState<number | null>(null);
  const all = useMemo(() => signups ?? [], [signups]);
  const inPipeline = useMemo(() => new Set(sellers.map((s) => s.waitlist_id).filter(Boolean)), [sellers]);

  const week = all.filter((s) => Date.now() - Date.parse(s.created_at) < 7 * DAY).length;
  const n = (r: Signup['role']) => all.filter((s) => s.role === r).length;
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return all.filter((s) => (!role || s.role === role) && (!t || s.name.toLowerCase().includes(t) || s.email.toLowerCase().includes(t)));
  }, [all, q, role]);

  async function addToSellers(s: Signup) {
    const { error } = await sb().from('sellers').insert({ waitlist_id: s.id, source: 'waitlist', name: s.name, email: s.email });
    if (error) { toast(errText(error.message)); return; }
    reload(); toast(`${s.name} added to the seller pipeline`);
  }
  async function remove(s: Signup) {
    const { error } = await sb().from('waitlist').delete().eq('id', s.id);
    setConfirm(null);
    if (error) { toast(errText(error.message)); return; }
    reload(); toast(`${s.name} removed from the waitlist`);
  }
  function download() {
    const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const rows = [['Name', 'Email', 'Joined as', 'Joined on', 'Flagged'], ...list.map((s) => [s.name, s.email, ROLE_LABEL[s.role], new Date(s.created_at).toISOString().slice(0, 10), s.flagged ? 'yes' : ''])];
    const blob = new Blob([rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `swipas-waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <main className="wrap">
      <header className="top">
        <div className="intro">
          <h1>Waitlist</h1>
          <p>Everyone who joined on swipas.com. Sellers go straight into the seller pipeline.</p>
        </div>
        <button className="btn btn-cream" onClick={download} disabled={!list.length}><Icon n="download" />Download CSV</button>
      </header>

      <section className="statrow" aria-label="Waitlist numbers">
        <div className="stat"><span className="k">Total</span><span className="v">{signups ? all.length : '–'}</span></div>
        <div className="stat"><span className="k">This week</span><span className="v">{signups ? week : '–'}</span></div>
        <div className="stat"><span className="k">Buyers</span><span className="v">{signups ? n('Buy') : '–'}</span></div>
        <div className="stat"><span className="k">Sellers</span><span className="v">{signups ? n('Sell') : '–'}</span></div>
        <div className="stat"><span className="k">Both</span><span className="v">{signups ? n('Both') : '–'}</span></div>
      </section>

      <section className="tools" aria-label="Filters">
        <div className="field grow">
          <label htmlFor="wq">Search</label>
          <div className="search"><Icon n="search" /><input className="input" id="wq" type="search" placeholder="Name or email" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} /></div>
        </div>
        <div className="field">
          <label htmlFor="wr">Joined as</label>
          <select className="select" id="wr" value={role} onChange={(e) => { setRole(e.target.value); setShown(PAGE); }}>
            <option value="">Everyone</option><option value="Buy">Buyers</option><option value="Sell">Sellers</option><option value="Both">Buyers and sellers</option>
          </select>
        </div>
      </section>

      {!signups ? <div className="list"><LoadingBlock text="Loading the waitlist" /></div> : list.length === 0 ? (
        <div className="list"><div className="state"><h2>{all.length ? 'Nobody matches' : 'No signups yet'}</h2></div></div>
      ) : (
        <div className="tablewrap">
          <table className="tbl">
            <thead><tr><th>Name</th><th>Email</th><th>Joined as</th><th>Joined</th><th><span className="vh">Actions</span></th></tr></thead>
            <tbody>
              {list.slice(0, shown).map((s) => (
                <tr key={s.id}>
                  <td className="nm2">{s.name}{s.flagged && <> <span className="role" title="The hidden bot trap was filled in. Check before emailing.">Possible bot</span></>}</td>
                  <td>{s.email}</td>
                  <td>{ROLE_LABEL[s.role]}</td>
                  <td className="num">{fmtDay(s.created_at)}</td>
                  <td className="act">
                    {confirm === s.id ? (
                      <span className="actions" style={{ justifyContent: 'flex-end' }}>
                        <span className="caption">Remove?</span>
                        <button className="btn btn-sm btn-danger" onClick={() => remove(s)}>Remove</button>
                        <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(null)}>Cancel</button>
                      </span>
                    ) : (
                      <span className="actions" style={{ justifyContent: 'flex-end' }}>
                        {inPipeline.has(s.id)
                          ? <button className="btn-link" onClick={goSellers}>In seller pipeline</button>
                          : <button className="btn btn-sm btn-ghost" onClick={() => addToSellers(s)}>Add to sellers</button>}
                        {me.role === 'super_admin' && <button className="btn-link danger" onClick={() => setConfirm(s.id)}>Remove</button>}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {list.length > shown && (
        <div className="more"><span className="caption">Showing {shown} of {list.length}</span><button className="btn btn-ghost" onClick={() => setShown(shown + PAGE)}>Show more</button></div>
      )}
    </main>
  );
}
