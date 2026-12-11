'use client';
// Item interest tab (super admins only): people who told us what they'd sell at launch, from
// www.swipas.com/list-your-item (design: "Swipas Item Interest Admin", 11 Dec 2026).
// The database only shows these rows to super admins (supabase/item-interest.sql); the tab is
// hidden from everyone else as well.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sb } from '@/lib/admin/data';
import { II_CATS, II_STATUSES, II_WHEN, type IIStatus } from '@/lib/item-interest';
import { II_BODY, II_SUBJECT } from '@/lib/email/item-interest';
import { Icon, type ShowToast } from './ui';
import { LoadingBlock } from '../LogoSpin';

type Item = { id: string; position: number; name: string; category: string; category_other: string | null; condition: string; price_ngn: number | null; timing: string; photo_path: string | null };
type Lead = { id: string; created_at: string; first_name: string; email: string; phone: string | null; city: string; area: string | null; heard_from: string | null; consent: boolean; status: IIStatus; contacted_at: string | null; items: Item[] };
type Stats = { people: number; week: number; items: number; value: number; ready: number; all: number; cats: { c: string; n: number }[]; days: { d: string; n: number }[]; cities: string[] };
type Filters = { q: string; cat: string; city: string; when: string; status: string };

const PAGE = 50;
const COLS = 'id,created_at,first_name,email,phone,city,area,heard_from,consent,status,contacted_at,items:item_lead_items(id,position,name,category,category_other,condition,price_ngn,timing,photo_path)';
const naira = (n: number) => '₦' + Math.round(n || 0).toLocaleString('en-NG');
const value = (p: Lead) => p.items.reduce((a, b) => a + (b.price_ngn || 0), 0);
const fastest = (p: Lead) => II_WHEN.find((t) => p.items.some((i) => i.timing === t)) ?? '';
const sorted = (p: Lead) => [...p.items].sort((a, b) => a.position - b.position);
const catOf = (i: Item) => (i.category === 'Other' && i.category_other ? `Other: ${i.category_other}` : i.category);
const fmtPhone = (p: string) => p.replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3');
function ago(iso: string) {
  const h = (Date.now() - Date.parse(iso)) / 36e5;
  if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min ago';
  if (h < 24) return Math.round(h) + ' h ago';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** The same query for the table, the CSV and "copy emails": filters run in the database. */
function query(f: Filters) {
  const inner = f.cat || f.when ? ',f:item_lead_items!inner(id)' : '';
  let q = sb().from('item_leads').select(COLS + inner, { count: 'exact' });
  if (f.status) q = q.eq('status', f.status);
  if (f.city) q = q.eq('city', f.city);
  if (f.cat) q = q.eq('f.category', f.cat);
  if (f.when) q = q.eq('f.timing', f.when);
  const t = f.q.trim().replace(/[%,()*\\]/g, ' ').trim();
  if (t) q = q.or(`first_name.ilike.*${t}*,email.ilike.*${t}*,phone.ilike.*${t.replace(/\s/g, '')}*`);
  return q.order('created_at', { ascending: false });
}
async function fetchAll(f: Filters) {
  const out: Lead[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await query(f).range(from, from + 999);
    if (error) throw error;
    out.push(...((data ?? []) as unknown as Lead[]));
    if (!data || data.length < 1000) return out;
  }
}
function downloadCsv(people: Lead[]) {
  const head = ['signed_up', 'first_name', 'email', 'phone', 'city', 'area', 'heard_from', 'consent', 'status', 'item', 'category', 'condition', 'price_ngn', 'timing'];
  const cell = (v: unknown) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lines = [head.join(',')];
  people.forEach((p) => sorted(p).forEach((i) => lines.push([p.created_at, p.first_name, p.email, p.phone, p.city, p.area, p.heard_from, p.consent ? 'yes' : 'no', p.status, i.name, catOf(i), i.condition, i.price_ngn, i.timing].map(cell).join(','))));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
  a.download = 'swipas-item-interest-' + new Date().toISOString().slice(0, 10) + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function authed(path: string, body: unknown) {
  const { data } = await sb().auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: 'unauthorized' } as Record<string, unknown>;
  const r = await fetch(path, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  return ((await r?.json().catch(() => null)) ?? { ok: false, error: 'offline' }) as Record<string, unknown>;
}

export function ItemInterest({ toast, myEmail }: { toast: ShowToast; myEmail: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [rows, setRows] = useState<Lead[] | null>(null);
  const [count, setCount] = useState(0);
  const [f, setF] = useState<Filters>({ q: '', cat: '', city: '', when: '', status: '' });
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [launch, setLaunch] = useState(false);
  const [err, setErr] = useState(false);
  const [updated, setUpdated] = useState('');
  const fRef = useRef(f); fRef.current = f;

  const loadStats = useCallback(async () => {
    const { data, error } = await sb().rpc('item_interest_stats');
    if (!error) setStats(data as Stats);
  }, []);
  const loadRows = useCallback(async (more = false) => {
    const from = more ? (rows?.length ?? 0) : 0;
    const { data, error, count: c } = await query(fRef.current).range(from, from + PAGE - 1);
    if (error) { setErr(true); return; }
    setErr(false);
    setRows((r) => (more ? [...(r ?? []), ...((data ?? []) as unknown as Lead[])] : ((data ?? []) as unknown as Lead[])));
    setCount(c ?? 0);
    setUpdated(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
  }, [rows?.length]);

  // Filters: reload the first page (search waits for typing to pause).
  useEffect(() => { const t = setTimeout(() => { loadRows(false); setSel(new Set()); }, f.q ? 300 : 0); return () => clearTimeout(t); }, [f]);
  useEffect(() => { loadStats(); }, [loadStats]);
  // Live: new sign-ups and status changes from other super admins (RLS applies to Realtime too).
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const ch = sb().channel('item-interest')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'item_leads' }, () => { clearTimeout(t); t = setTimeout(() => { loadStats(); loadRows(false); toast('New sign-up received'); }, 800); })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'item_leads' }, () => { clearTimeout(t); t = setTimeout(() => { loadStats(); loadRows(false); }, 500); })
      .subscribe();
    return () => { clearTimeout(t); sb().removeChannel(ch); };
  }, []);

  async function setStatus(ids: string[], s: IIStatus) {
    const { error } = await sb().from('item_leads').update({ status: s }).in('id', ids);
    if (error) { toast('That didn’t save. Try again.'); return false; }
    setRows((r) => r && r.map((p) => (ids.includes(p.id) ? { ...p, status: s } : p)));
    loadStats();
    return true;
  }
  const copy = (t: string, msg: string) => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(msg), () => toast('The browser blocked copying'));
  async function exportFiltered() { try { const all = await fetchAll(f); downloadCsv(all); toast('Exported ' + all.length + ' people'); } catch { toast('The export didn’t load. Try again.'); } }

  const list = rows ?? [];
  const chosen = list.filter((p) => sel.has(p.id));
  const allOn = list.length > 0 && list.every((p) => sel.has(p.id));
  const catMax = Math.max(1, ...(stats?.cats ?? []).map((x) => x.n));
  const dayMax = Math.max(1, ...(stats?.days ?? []).map((x) => x.n));
  const lead = open ? list.find((p) => p.id === open) ?? null : null;
  const set = (k: keyof Filters) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  return (
    <main className="wrap">
      <header className="top">
        <div className="intro">
          <h1>Item interest</h1>
          <p>People who told us what they&rsquo;d sell once Swipas launches. Updated {updated || '…'}. Only super admins can see this tab.</p>
        </div>
        <div className="actions">
          <a className="btn btn-cream" href="/list-your-item" target="_blank" rel="noopener"><Icon n="out" />Open form</a>
          <button className="btn btn-primary" onClick={() => setLaunch(true)}><Icon n="mail" />Email at launch</button>
        </div>
      </header>

      <section className="statrow" aria-label="Item interest numbers">
        <div className="stat"><span className="k">People</span><span className="v">{stats ? stats.people : '–'}</span><span className="caption">{stats ? stats.week + ' in the last 7 days' : ''}</span></div>
        <div className="stat"><span className="k">Items to sell</span><span className="v">{stats ? stats.items : '–'}</span><span className="caption">{stats ? (stats.items / Math.max(1, stats.people)).toFixed(1) + ' per person' : ''}</span></div>
        <div className="stat"><span className="k">Est. value</span><span className="v">{stats ? naira(stats.value) : '–'}</span><span className="caption">Sum of asking prices given</span></div>
        <div className="stat"><span className="k">Ready right away</span><span className="v">{stats ? Math.round((stats.ready / Math.max(1, stats.items)) * 100) + '%' : '–'}</span><span className="caption">{stats ? `${stats.ready} of ${stats.items} items` : ''}</span></div>
      </section>

      <section className="ii-charts" aria-label="Charts">
        <div className="ii-chart">
          <div className="ii-ch"><h2>Items by category</h2><span className="caption">{stats ? stats.items + ' items' : ''}</span></div>
          {stats && stats.cats.length === 0 && <p className="caption">No items yet.</p>}
          <div className="ii-bars">{(stats?.cats ?? []).map(({ c, n }) => <div key={c} className="ii-bar"><span>{c}</span><span className="t" aria-hidden="true"><i style={{ width: (n / catMax) * 100 + '%' }} /></span><b>{n}</b></div>)}</div>
        </div>
        <div className="ii-chart">
          <div className="ii-ch"><h2>Sign-ups, last 14 days</h2><span className="caption">{stats ? stats.days.reduce((a, b) => a + b.n, 0) + ' people' : ''}</span></div>
          <div className="ii-cols" role="img" aria-label={stats ? 'Sign-ups per day: ' + stats.days.map((d) => `${new Date(d.d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} ${d.n}`).join(', ') : 'Loading'}>
            {(stats?.days ?? []).map((d, i) => <div key={d.d} className="ii-col"><b>{d.n || ''}</b><i className={d.n ? '' : 'zero'} style={{ height: (d.n ? Math.max(6, (d.n / dayMax) * 100) : 2) + '%' }} /><span>{i % 2 ? '' : new Date(d.d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span></div>)}
          </div>
        </div>
      </section>

      <section className="tools" aria-label="Filters">
        <div className="field grow"><label htmlFor="iq">Search</label><div className="search"><Icon n="search" /><input className="input" id="iq" type="search" placeholder="Name, email or phone" value={f.q} onChange={set('q')} /></div></div>
        <div className="field"><label htmlFor="ic">Category</label><select className="select" id="ic" value={f.cat} onChange={set('cat')}><option value="">All categories</option>{II_CATS.map(([c]) => <option key={c}>{c}</option>)}</select></div>
        <div className="field"><label htmlFor="ict">City</label><select className="select" id="ict" value={f.city} onChange={set('city')}><option value="">All cities</option>{(stats?.cities ?? []).sort().map((c) => <option key={c}>{c}</option>)}</select></div>
        <div className="field"><label htmlFor="iw">Timing</label><select className="select" id="iw" value={f.when} onChange={set('when')}><option value="">Any timing</option>{II_WHEN.map((w) => <option key={w}>{w}</option>)}</select></div>
        <div className="field"><label htmlFor="is">Status</label><select className="select" id="is" value={f.status} onChange={set('status')}><option value="">Any status</option>{II_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div className="field"><span className="vh">Export</span><button className="btn btn-cream" onClick={exportFiltered} disabled={!count}><Icon n="download" />Export CSV</button></div>
      </section>

      {sel.size > 0 && (
        <div className="ii-bulk" role="region" aria-label="Selected people">
          <b>{sel.size} selected</b>
          <button className="btn btn-sm btn-ghost" onClick={() => copy(chosen.map((p) => p.email).join(', '), 'Copied ' + chosen.length + ' emails')}>Copy emails</button>
          <button className="btn btn-sm btn-ghost" onClick={() => { downloadCsv(chosen); toast('Exported ' + chosen.length + ' people'); }}>Export</button>
          <button className="btn btn-sm btn-primary" onClick={async () => { if (await setStatus([...sel], 'Contacted')) { toast(sel.size + ' marked contacted'); setSel(new Set()); } }}>Mark contacted</button>
        </div>
      )}

      {err ? (
        <div className="list"><div className="state"><h2>This tab didn&rsquo;t load</h2><p className="caption">Check that supabase/item-interest.sql has been run, then reload.</p></div></div>
      ) : !rows ? <div className="list"><LoadingBlock text="Loading item interest" /></div> : list.length === 0 ? (
        <div className="list"><div className="state"><h2>{stats?.all ? 'No one matches these filters' : 'No sign-ups yet'}</h2>{!stats?.all && <p className="caption">Share www.swipas.com/list-your-item to get the first ones.</p>}</div></div>
      ) : (
        <div className="tablewrap">
          <table className="tbl ii-tbl">
            <thead><tr>
              <th className="ii-cb"><input type="checkbox" aria-label="Select everyone shown" checked={allOn} onChange={(e) => setSel(e.target.checked ? new Set([...sel, ...list.map((p) => p.id)]) : new Set([...sel].filter((id) => !list.some((p) => p.id === id))))} /></th>
              <th>Signed up</th><th>Person</th><th>Location</th><th>Items</th><th>Est. value</th><th>Timing</th><th>Status</th>
            </tr></thead>
            <tbody>
              {list.map((p) => {
                const its = sorted(p), fast = fastest(p);
                return (
                  <tr key={p.id} className={sel.has(p.id) ? 'sel' : ''}>
                    <td className="ii-cb"><input type="checkbox" aria-label={'Select ' + p.first_name} checked={sel.has(p.id)} onChange={(e) => { const s = new Set(sel); if (e.target.checked) s.add(p.id); else s.delete(p.id); setSel(s); }} /></td>
                    <td className="num">{ago(p.created_at)}</td>
                    <td><button className="ii-who" onClick={() => setOpen(p.id)}><b>{p.first_name}</b><span>{p.email}</span></button></td>
                    <td>{p.city}{p.area && <><br /><span className="caption">{p.area}</span></>}</td>
                    <td><div className="ii-items"><span>{its[0]?.name}</span><span className="caption">{its.length > 1 ? `+${its.length - 1} more` : its[0] ? catOf(its[0]) : ''}</span></div></td>
                    <td className="num">{value(p) ? naira(value(p)) : <span className="caption">Not given</span>}</td>
                    <td><span className={'ii-tag' + (fast === 'Right away' ? ' fast' : '')}>{fast}</span></td>
                    <td><span className={'ii-pill ' + p.status.toLowerCase()}>{p.status}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {rows && (
        <div className="more">
          <span className="caption">Showing {list.length} of {count} {count === 1 ? 'person' : 'people'}</span>
          {list.length < count && <button className="btn btn-ghost" onClick={() => loadRows(true)}>Show 50 more</button>}
        </div>
      )}

      {lead && <LeadPanel p={lead} onClose={() => setOpen(null)} setStatus={async (s) => { if (await setStatus([lead.id], s)) toast('Status set to ' + s); }} />}
      {launch && <LaunchPanel onClose={() => setLaunch(false)} toast={toast} myEmail={myEmail} copy={copy} reload={() => { loadStats(); loadRows(false); }} />}
    </main>
  );
}

function useEscape(onClose: () => void) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k); ref.current?.focus();
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  return ref;
}

function LeadPanel({ p, onClose, setStatus }: { p: Lead; onClose: () => void; setStatus: (s: IIStatus) => void }) {
  const close = useEscape(onClose);
  const [urls, setUrls] = useState<Record<string, string>>({});
  // Photos are private: super admins get short-lived signed links.
  useEffect(() => {
    const paths = p.items.map((i) => i.photo_path).filter((x): x is string => !!x);
    if (!paths.length) return;
    sb().storage.from('item-photos').createSignedUrls(paths, 600).then(({ data }) => setUrls(Object.fromEntries((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl as string]))));
  }, [p]);
  const its = sorted(p), v = value(p);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="panel" role="dialog" aria-modal="true" aria-label={p.first_name}>
        <div className="phd"><div className="t"><h2>{p.first_name}</h2><span className={'ii-pill ' + p.status.toLowerCase()} style={{ justifySelf: 'start' }}>{p.status}</span></div><button ref={close} className="iconbtn" onClick={onClose} aria-label="Close"><Icon n="x" /></button></div>
        <dl className="ii-kv">
          <dt>Email</dt><dd><a href={'mailto:' + p.email}>{p.email}</a></dd>
          <dt>WhatsApp</dt><dd>{p.phone ? fmtPhone(p.phone) : 'Not given'}</dd>
          <dt>Location</dt><dd>{p.city}{p.area ? ', ' + p.area : ''}</dd>
          <dt>Signed up</dt><dd>{new Date(p.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</dd>
          <dt>Heard via</dt><dd>{p.heard_from || 'Not given'}</dd>
          <dt>Emails</dt><dd>{p.consent && p.status !== 'Unsubscribed' ? 'Agreed' : 'No'}</dd>
          {p.contacted_at && <><dt>Contacted</dt><dd>{new Date(p.contacted_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></>}
        </dl>
        <div className="sec">
          <h3>{its.length} item{its.length > 1 ? 's' : ''} · {v ? naira(v) : 'no prices given'}</h3>
          {its.map((i) => (
            <div key={i.id} className="ii-ditem">
              <span className="ii-ph">{i.photo_path && urls[i.photo_path] ? <a href={urls[i.photo_path]} target="_blank" rel="noopener"><img src={urls[i.photo_path]} alt={'Photo of ' + i.name} /></a> : <span className="caption">No photo</span>}</span>
              <div style={{ flex: 1, minWidth: 0 }}><b>{i.name}</b><div className="caption">{catOf(i)} · {i.condition} · {i.timing}</div></div>
              <b className="num">{i.price_ngn ? naira(i.price_ngn) : ''}</b>
            </div>
          ))}
        </div>
        <div className="sec">
          <div className="field"><label htmlFor="ii-st">Status</label><select className="select" id="ii-st" value={p.status} onChange={(e) => setStatus(e.target.value as IIStatus)}>{II_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div className="actions">
            <a className="btn btn-primary" href={`mailto:${p.email}?subject=${encodeURIComponent('About the items you want to sell on Swipas')}`}><Icon n="mail" />Email {p.first_name}</a>
            {p.phone && <a className="btn btn-ghost" href={`https://wa.me/234${p.phone.slice(1)}`} target="_blank" rel="noopener"><Icon n="wa" />WhatsApp</a>}
          </div>
        </div>
      </aside>
    </>
  );
}

function LaunchPanel({ onClose, toast, myEmail, copy, reload }: { onClose: () => void; toast: ShowToast; myEmail: string; copy: (t: string, m: string) => void; reload: () => void }) {
  const close = useEscape(onClose);
  const [who, setWho] = useState<{ emails: string[]; items: number } | null>(null);
  const [busy, setBusy] = useState<'' | 'test' | 'all'>(''), [sure, setSure] = useState(false), [tested, setTested] = useState(false);
  useEffect(() => {
    fetchAll({ q: '', cat: '', city: '', when: '', status: '' }).then((all) => {
      const ok = all.filter((p) => p.consent && p.status !== 'Unsubscribed');
      setWho({ emails: [...new Set(ok.map((p) => p.email))], items: ok.reduce((a, p) => a + p.items.length, 0) });
    }).catch(() => setWho({ emails: [], items: 0 }));
  }, []);
  const n = who?.emails.length ?? 0;
  const body = useMemo(() => II_BODY, []);
  async function send(test: boolean) {
    setBusy(test ? 'test' : 'all');
    const r = await authed('/api/item-interest/email', { test });
    setBusy('');
    if (!r.ok) { toast(r.error === 'no_email_key' ? 'Email isn’t set up: RESEND_API_KEY is missing in Vercel.' : r.error === 'forbidden' ? 'Only super admins can send this.' : 'That didn’t send. Try again.'); return; }
    if (test) { setTested(true); toast('Test sent to ' + myEmail); return; }
    toast(`Sent to ${r.sent} of ${r.of} people. Everyone still New is now Contacted.`);
    reload(); onClose();
  }
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="panel" role="dialog" aria-modal="true" aria-label="Email at launch">
        <div className="phd"><div className="t"><h2>Email at launch</h2></div><button ref={close} className="iconbtn" onClick={onClose} aria-label="Close"><Icon n="x" /></button></div>
        <p style={{ margin: 0 }}>{who ? <><b>{n} {n === 1 ? 'person' : 'people'}</b> agreed to hear from us, listing {who.items} items. Unsubscribed people are left out. Each email uses their first name and first item, and has an unsubscribe link.</> : 'Counting who agreed…'}</p>
        <div className="ii-mail"><div className="ii-subj">Subject: {II_SUBJECT}</div>{body}</div>
        <div className="actions">
          <button className="btn btn-ghost" disabled={!n} onClick={() => copy((who?.emails ?? []).join(', '), `Copied ${n} emails`)}>Copy {n} emails</button>
          <button className="btn btn-ghost" onClick={() => copy(body, 'Message copied')}>Copy message</button>
        </div>
        <div className="sec">
          <h3>1. Send a test to yourself</h3>
          <p className="caption" style={{ margin: 0 }}>Goes to {myEmail}, with a sample item, so you can check how it looks.</p>
          <button className="btn btn-ghost" disabled={!!busy} onClick={() => send(true)}>{busy === 'test' ? 'Sending…' : 'Send test to me'}</button>
        </div>
        <div className="sec">
          <h3>2. Send to everyone</h3>
          {!tested && <p className="caption" style={{ margin: 0 }}>Send yourself a test first.</p>}
          {sure ? (
            <div className="actions">
              <span className="caption">Email {n} people now? This can&rsquo;t be undone.</span>
              <button className="btn btn-primary" disabled={!!busy} onClick={() => send(false)}>{busy === 'all' ? 'Sending…' : `Yes, send to ${n}`}</button>
              <button className="btn btn-ghost" onClick={() => setSure(false)}>Cancel</button>
            </div>
          ) : <button className="btn btn-primary" disabled={!tested || !n || !!busy} onClick={() => setSure(true)}><Icon n="mail" />Send to {n}</button>}
        </div>
      </aside>
    </>
  );
}
