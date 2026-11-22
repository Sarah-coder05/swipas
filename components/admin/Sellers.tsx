'use client';
// Seller onboarding pipeline: stage counts, who is working on what, a filterable list,
// and a side panel for working one seller (stage, contact, checklist, notes, history).
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  CATS, CHECKS, CLOSED, LABEL, ORDER, REASONS, SOURCE_LABEL, STAGES, TIPS, ago, errText, firstMessage, fmt, isDue, pct, safeUrl, sb, stageVars, waLink,
  type Admin, type Seller, type SellerEvent, type StageId,
} from '@/lib/admin/data';
import { Avatar, Icon, type ShowToast } from './ui';
import { LoadingBlock, LogoSpin } from '../LogoSpin';

type Props = { me: Admin; team: Admin[]; sellers: Seller[] | null; reload: () => void; toast: ShowToast };
type Filter = { stage: string; q: string; source: string; owner: string; cat: string; area: string; sort: string };
const NONE = '__none';
const PAGE = 50;

export function Sellers({ me, team, sellers, reload, toast }: Props) {
  const [f, setF] = useState<Filter>({ stage: 'all', q: '', source: '', owner: '', cat: '', area: '', sort: 'updated' });
  const [shown, setShown] = useState(PAGE);
  const [openId, setOpenId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [moreFilters, setMoreFilters] = useState(false);
  const set = (p: Partial<Filter>) => { setF((x) => ({ ...x, ...p })); setShown(PAGE); };

  const all = useMemo(() => sellers ?? [], [sellers]);
  const nameOf = (email: string | null) => team.find((a) => a.email === email)?.name ?? email ?? '';

  const counts = useMemo(() => {
    const c: Record<string, number> = { new: 0, contacted: 0, interested: 0, onboarding: 0, converted: 0, closed: 0, followup: 0 };
    all.forEach((s) => { c[s.stage]++; if (isDue(s)) c.followup++; });
    return c;
  }, [all]);
  const mine = all.filter((s) => s.assignee === me.email && s.stage !== 'closed' && s.stage !== 'converted').length;
  const unassigned = all.filter((s) => !s.assignee && s.stage !== 'closed').length;
  const fromWaitlist = all.filter((s) => s.source === 'waitlist').length;
  const fromSheet = all.filter((s) => s.source === 'lead_sheet').length;
  const areas = useMemo(() => [...new Set(all.map((s) => s.area).filter((a): a is string => !!a))].sort(), [all]);

  const list = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    const out = all.filter((s) => {
      if (f.stage === 'followup' ? !isDue(s) : f.stage !== 'all' && s.stage !== f.stage) return false;
      if (f.source && s.source !== f.source) return false;
      if (f.owner === NONE ? !!s.assignee : f.owner && s.assignee !== f.owner) return false;
      if (f.cat && s.category !== f.cat) return false;
      if (f.area && s.area !== f.area) return false;
      if (q && ![s.name, s.email, s.phone, s.area, s.sells, s.category, s.link, s.address, s.handle, s.website, s.found_on].some((v) => v && v.toLowerCase().includes(q))) return false;
      return true;
    });
    if (f.sort === 'name') out.sort((a, b) => a.name.localeCompare(b.name));
    else if (f.sort === 'newest') out.sort((a, b) => b.created_at.localeCompare(a.created_at));
    else if (f.sort === 'list') out.sort((a, b) => a.id - b.id);
    else out.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    return out;
  }, [all, f]);

  const open = all.find((s) => s.id === openId) ?? null;
  useEffect(() => { document.querySelector('.adm')?.classList.toggle('locked', !!open || adding); }, [open, adding]);

  async function update(s: Seller, patch: Partial<Seller>, msg?: string, undo?: Partial<Seller>) {
    const { error } = await sb().from('sellers').update(patch).eq('id', s.id);
    if (error) { toast(errText(error.message)); return false; }
    reload();
    if (msg) toast(msg, undo ? () => update(s, undo) : undefined);
    return true;
  }
  const advance = (s: Seller) => {
    const i = ORDER.indexOf(s.stage);
    const to = ORDER[i + 1];
    if (to) update(s, { stage: to }, `${s.name} moved to ${LABEL[to]}`, { stage: s.stage });
  };

  const people = team.map((a) => ({
    a,
    active: all.filter((s) => s.assignee === a.email && s.stage !== 'closed' && s.stage !== 'converted').length,
    done: all.filter((s) => s.assignee === a.email && s.stage === 'converted').length,
  }));

  return (
    <main className="wrap">
      <header className="top">
        <div className="intro">
          <h1>Seller onboarding</h1>
          <p>Sellers from the Swipas waitlist, plus the ones your team adds. Move each one from first contact to their first listing.</p>
        </div>
        <button className="btn btn-primary" id="addBtn" type="button" onClick={() => setAdding(true)}><Icon n="plus" />Add seller</button>
      </header>

      <section className="summary" aria-label="Pipeline summary">
        <div className="facts num">
          {sellers ? (
            <>
              <span><b>{all.length}</b> sellers</span>
              <span><b>{fromWaitlist}</b> from the waitlist</span>
              {fromSheet > 0 && <span><b>{fromSheet}</b> from the lead sheet</span>}
              <span><b>{counts.converted}</b> converted ({pct(counts.converted, all.length - counts.closed)}%)</span>
            </>
          ) : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><LogoSpin size={18} />Loading pipeline</span>}
        </div>
        <div className="quick">
          <button className="btn btn-sm btn-tint" style={stageVars('interested')} aria-pressed={f.owner === me.email} onClick={() => set({ owner: f.owner === me.email ? '' : me.email, stage: 'all' })}>Mine ({mine})</button>
          <button className="btn btn-sm btn-tint" style={stageVars('new')} aria-pressed={f.owner === NONE} onClick={() => set({ owner: f.owner === NONE ? '' : NONE })}>Unassigned ({unassigned})</button>
          <button className="btn btn-sm btn-tint" style={stageVars('followup')} aria-pressed={f.stage === 'followup'} onClick={() => set({ stage: f.stage === 'followup' ? 'all' : 'followup' })}>Follow up ({counts.followup})</button>
        </div>
      </section>

      <section className="stages" aria-label="Pipeline stages">
        {[...STAGES, CLOSED].map((s) => (
          <button key={s.id} type="button" className="stage" style={stageVars(s.id)} aria-pressed={f.stage === s.id} onClick={() => set({ stage: f.stage === s.id ? 'all' : s.id })}>
            <span className="lab"><span>{s.label}</span><span>{pct(counts[s.id], all.length)}%</span></span>
            <span className="cnt">{counts[s.id]}</span>
            <span className="bar"><i style={{ width: pct(counts[s.id], all.length) + '%' }} /></span>
            <span className="desc">{s.desc}</span>
          </button>
        ))}
      </section>

      <section className="team" aria-labelledby="teamH">
        <div className="th"><h3 id="teamH">Who is onboarding</h3></div>
        <div className="people">
          {people.map(({ a, active, done }) => (
            <button key={a.email} type="button" className="person" aria-pressed={f.owner === a.email} onClick={() => set({ owner: f.owner === a.email ? '' : a.email })}>
              <Avatar name={a.name} email={a.email} team={team} />
              <span className="pn">{a.name}{a.email === me.email ? ' (you)' : ''}</span>
              <span className="ps">{active} active · {done} converted</span>
            </button>
          ))}
        </div>
      </section>

      <section className={'tools' + (moreFilters ? ' open' : '')} aria-label="Filters">
        <div className="field grow">
          <label htmlFor="q">Search</label>
          <div className="search"><Icon n="search" /><input className="input" id="q" type="search" placeholder="Name, email, phone, area or item" autoComplete="off" value={f.q} onChange={(e) => set({ q: e.target.value })} /></div>
        </div>
        <div className="field">
          <label htmlFor="fStage">Stage</label>
          <select className={'select' + (f.stage !== 'all' ? ' staged' : '')} style={stageVars(f.stage)} id="fStage" value={f.stage} onChange={(e) => set({ stage: e.target.value })}>
            <option value="all">All stages</option>
            {[...STAGES, CLOSED].map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            <option value="followup">Needs a follow-up</option>
          </select>
        </div>
        <button className="btn btn-ghost filtertoggle" type="button" aria-expanded={moreFilters} onClick={() => setMoreFilters(!moreFilters)}>More filters</button>
        <div className="field extra">
          <label htmlFor="fSrc">Source</label>
          <select className="select" id="fSrc" value={f.source} onChange={(e) => set({ source: e.target.value })}>
            <option value="">All sources</option><option value="waitlist">Waitlist</option><option value="lead_sheet">Lead sheet</option><option value="manual">Added by the team</option>
          </select>
        </div>
        <div className="field extra">
          <label htmlFor="fCat">Category</label>
          <select className="select" id="fCat" value={f.cat} onChange={(e) => set({ cat: e.target.value })}>
            <option value="">All categories</option>{CATS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="field extra">
          <label htmlFor="fArea">Area</label>
          <select className="select" id="fArea" value={f.area} onChange={(e) => set({ area: e.target.value })}>
            <option value="">All areas</option>{areas.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
        <div className="field extra">
          <label htmlFor="fOwner">Responsible</label>
          <select className="select" id="fOwner" value={f.owner} onChange={(e) => set({ owner: e.target.value })}>
            <option value="">Everyone</option><option value={NONE}>Unassigned</option>
            {team.map((a) => <option key={a.email} value={a.email}>{a.name}</option>)}
          </select>
        </div>
        <div className="field extra">
          <label htmlFor="fSort">Sort</label>
          <select className="select" id="fSort" value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
            <option value="updated">Recently updated</option><option value="newest">Newest first</option><option value="name">Name A-Z</option><option value="list">Lead sheet order</option>
          </select>
        </div>
      </section>

      <section className="listwrap" aria-label="Sellers">
        {f.stage !== 'all' && TIPS[f.stage] && (
          <div className="focusbar" style={stageVars(f.stage)}>
            <div className="fb"><b>{f.stage === 'followup' ? 'Needs a follow-up' : LABEL[f.stage as StageId]} · {list.length}</b><span className="tip">{TIPS[f.stage]}</span></div>
            <button className="btn btn-sm btn-ghost" onClick={() => set({ stage: 'all' })}>Show all stages</button>
          </div>
        )}
        <div className="list">
          {!sellers ? (
            <LoadingBlock text="Loading sellers" />
          ) : list.length === 0 ? (
            <div className="state">
              <h2>{all.length ? 'No sellers match' : 'No sellers yet'}</h2>
              <p className="caption">{all.length ? 'Try a different search or clear the filters.' : 'People who join the waitlist as sellers appear here automatically. You can also use Add seller.'}</p>
              {all.length > 0 && <button className="btn btn-ghost" onClick={() => set({ stage: 'all', q: '', source: '', owner: '', cat: '', area: '' })}>Clear filters</button>}
            </div>
          ) : (
            <>
              <div className="row head" aria-hidden="true">
                <span>Seller</span><span>Category</span><span>Source</span><span>Area</span><span>Stage</span><span>Responsible</span><span />
              </div>
              {list.slice(0, shown).map((s) => {
                const stg = STAGES.find((x) => x.id === s.stage);
                const step = ORDER.indexOf(s.stage);
                return (
                  <div key={s.id} className="row lead" tabIndex={0} role="button" aria-label={`Open ${s.name}`} onClick={() => setOpenId(s.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpenId(s.id); } }}>
                    <div className="c-name">
                      <span className="nm">{s.name}</span>
                      <span className="sub">{[s.phone, s.email].filter(Boolean).join(' · ') || s.sells || 'No contact details yet'}</span>
                      <span className="meta">{[s.category, s.area].filter(Boolean).join(' · ')}</span>
                    </div>
                    <div className="c-cat">{s.category || '—'}</div>
                    <div className="c-ch"><span className="tag">{SOURCE_LABEL(s)}</span></div>
                    <div className="c-area">{s.area || '—'}</div>
                    <div className="c-stage" style={stageVars(s.stage)}>
                      <span className="stl"><span className="chip">{LABEL[s.stage]}</span>{isDue(s) && <span className="due">Follow up</span>}</span>
                      <span className={'meter' + (s.stage === 'closed' ? ' closed' : '')}>{ORDER.map((_, i) => <span key={i} className={s.stage !== 'closed' && i <= step ? 'on' : ''} />)}</span>
                    </div>
                    <div className={'c-own owner' + (s.assignee ? '' : ' none')}><Avatar name={nameOf(s.assignee)} email={s.assignee} team={team} sm /><span>{s.assignee ? nameOf(s.assignee) : 'Unassigned'}</span></div>
                    <div className="c-act" style={stageVars(s.stage)}>
                      {stg?.next && <button className="btn btn-sm btn-tint" onClick={(e) => { e.stopPropagation(); advance(s); }}>{stg.next}</button>}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
        {list.length > shown && (
          <div className="more">
            <span className="caption">Showing {shown} of {list.length}</span>
            <button className="btn btn-ghost" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more</button>
          </div>
        )}
      </section>

      {open && <SellerPanel key={open.id} s={open} me={me} team={team} update={update} close={() => setOpenId(null)} reload={reload} toast={toast} />}
      {adding && <AddSeller me={me} team={team} close={() => setAdding(false)} done={(id) => { setAdding(false); reload(); setOpenId(id); }} toast={toast} />}
    </main>
  );
}

/* ── One seller ─────────────────────────────────────────────────────────── */
type PanelProps = {
  s: Seller; me: Admin; team: Admin[]; close: () => void; reload: () => void; toast: ShowToast;
  update: (s: Seller, patch: Partial<Seller>, msg?: string, undo?: Partial<Seller>) => Promise<boolean>;
};
function SellerPanel({ s, me, team, update, close, reload, toast }: PanelProps) {
  const [events, setEvents] = useState<SellerEvent[] | null>(null);
  const [closing, setClosing] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [msg, setMsg] = useState(() => firstMessage(s, me.name));
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const nameOf = (email: string | null) => team.find((a) => a.email === email)?.name ?? email ?? 'Someone';

  async function loadEvents() {
    const { data } = await sb().from('seller_events').select('*').eq('seller_id', s.id).order('at', { ascending: false }).limit(200);
    setEvents((data as SellerEvent[]) ?? []);
  }
  useEffect(() => {
    loadEvents();
    const ch = sb().channel('ev-' + s.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'seller_events', filter: `seller_id=eq.${s.id}` }, () => loadEvents()).subscribe();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', esc);
    return () => { sb().removeChannel(ch); removeEventListener('keydown', esc); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.id]);
  useEffect(() => { loadEvents(); /* refresh history after every change */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.updated_at]);

  const stg = STAGES.find((x) => x.id === s.stage);
  const step = ORDER.indexOf(s.stage);
  const wa = waLink(s.phone, msg);
  const link = safeUrl(s.link);
  const website = safeUrl(s.website);

  async function addNote(e: FormEvent) {
    e.preventDefault();
    const t = note.trim();
    if (!t) return;
    const { error } = await sb().from('seller_events').insert({ seller_id: s.id, kind: 'note', text: t.slice(0, 2000), by_email: me.email });
    if (error) { toast(errText(error.message)); return; }
    setNote(''); loadEvents(); toast('Note added');
  }
  async function del() {
    const { error } = await sb().from('sellers').delete().eq('id', s.id);
    if (error) { toast(errText(error.message)); return; }
    close(); reload(); toast(`${s.name} removed from the pipeline`);
  }

  const checks = s.checklist || {};
  const describe = (ev: SellerEvent) => {
    if (ev.kind === 'stage') { const [st, r] = ev.text.split(':'); return `Moved to ${LABEL[st as StageId] ?? st}${r ? ` (${r})` : ''}`; }
    if (ev.kind === 'assign') return ev.text ? `Assigned to ${nameOf(ev.text)}` : 'Unassigned';
    if (ev.kind === 'check') { const [k, v] = ev.text.split(':'); const l = CHECKS.find((c) => c[0] === k)?.[1] ?? k; return `${v === 'true' ? 'Ticked' : 'Unticked'}: ${l}`; }
    return ev.text;
  };

  return (
    <>
      <div className="scrim" onClick={close} />
      <aside className="panel" role="dialog" aria-modal="true" aria-labelledby="pTitle">
        <div className="phd">
          <div className="t">
            <h2 id="pTitle">{s.name}</h2>
            <span className="caption">{s.source === 'waitlist' ? 'Joined the waitlist as a seller' : s.source === 'lead_sheet' ? `From the lead sheet${s.found_on ? ` (found on ${s.found_on})` : ''}` : `Added by ${nameOf(s.created_by)}`} · {fmt(s.created_at)}</span>
          </div>
          <button className="iconbtn" onClick={close} aria-label="Close"><Icon n="x" /></button>
        </div>

        <section className="sec" style={{ ...stageVars(s.stage), borderTop: 0, paddingTop: 0 }}>
          <h3>Stage</h3>
          <div className="steps">
            {STAGES.map((x, i) => (
              <button key={x.id} type="button" className={'step' + (s.stage === x.id ? ' current' : s.stage !== 'closed' && i < step ? ' done' : '')} disabled={s.stage === x.id}
                onClick={() => update(s, { stage: x.id }, `${s.name} moved to ${x.label}`, { stage: s.stage })}>
                <span className="n">{i + 1}</span>{x.label}
              </button>
            ))}
          </div>
          <div className="stagepick field">
            <label htmlFor="pStage">Stage</label>
            <select className="select staged" id="pStage" value={s.stage} onChange={(e) => update(s, { stage: e.target.value as StageId }, `${s.name} moved to ${LABEL[e.target.value as StageId]}`, { stage: s.stage })}>
              {[...STAGES, CLOSED].map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </div>
          <p className="caption" style={{ margin: 0 }}>
            {s.stage === 'closed' ? `Closed${s.closed_reason ? `: ${s.closed_reason}` : ''}. ` : `${stg?.desc}. `}In this stage since {fmt(s.stage_at)}{isDue(s) ? ', follow-up due' : ''}.
          </p>
          <div className="actions">
            {stg?.next && <button className="btn btn-stage" onClick={() => { const to = ORDER[step + 1]; update(s, { stage: to }, `${s.name} moved to ${LABEL[to]}`, { stage: s.stage }); }}>{stg.next}</button>}
            {s.stage === 'closed'
              ? <button className="btn btn-ghost" onClick={() => update(s, { stage: 'new' }, `${s.name} reopened`)}>Reopen</button>
              : !closing && <button className="btn-link" onClick={() => setClosing(true)}>Close this lead</button>}
          </div>
          {closing && s.stage !== 'closed' && (
            <div className="closebox">
              <div className="field">
                <label htmlFor="reason">Why are you closing it?</label>
                <select className="select" id="reason" value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
              </div>
              <div className="actions">
                <button className="btn btn-primary" onClick={async () => { if (await update(s, { stage: 'closed', closed_reason: reason }, `${s.name} closed`, { stage: s.stage })) setClosing(false); }}>Close lead</button>
                <button className="btn btn-ghost" onClick={() => setClosing(false)}>Cancel</button>
              </div>
            </div>
          )}
        </section>

        <section className="sec">
          <h3>Responsible</h3>
          <div className="field">
            <label htmlFor="pOwner" className="vh">Responsible</label>
            <select className="select" id="pOwner" value={s.assignee ?? ''} onChange={(e) => update(s, { assignee: e.target.value || null }, e.target.value ? `Assigned to ${nameOf(e.target.value)}` : 'Unassigned')}>
              <option value="">Unassigned</option>
              {team.map((a) => <option key={a.email} value={a.email}>{a.name}{a.email === me.email ? ' (you)' : ''}</option>)}
            </select>
          </div>
          {s.assignee !== me.email && <div><button className="btn-link" onClick={() => update(s, { assignee: me.email }, 'Assigned to you')}>Assign to me</button></div>}
        </section>

        <section className="sec">
          <div className="kv"><h3>Contact</h3>{!editing && <button className="btn-link" onClick={() => setEditing(true)}>Edit details</button>}</div>
          {editing ? (
            <SellerForm initial={s} submitLabel="Save details" onCancel={() => setEditing(false)} onSubmit={async (v) => { if (await update(s, v, 'Details saved')) setEditing(false); }} />
          ) : (
            <>
              <div className="kvs">
                <div className="kv"><span className="caption">Email</span><span className="v">{s.email || '—'}</span></div>
                <div className="kv"><span className="caption">Phone</span><span className="v">{s.phone || '—'}</span></div>
                <div className="kv"><span className="caption">Area</span><span className="v">{s.area || '—'}</span></div>
                <div className="kv"><span className="caption">Category</span><span className="v">{s.category || '—'}</span></div>
                <div className="kv"><span className="caption">Sells</span><span className="v">{s.sells || '—'}</span></div>
                {s.address && <div className="kv"><span className="caption">Address</span><span className="v">{s.address}</span></div>}
                {s.handle && <div className="kv"><span className="caption">Handle</span><span className="v">{s.handle}</span></div>}
                {website && <div className="kv"><span className="caption">Website</span><a className="v" href={website} target="_blank" rel="noopener noreferrer">{s.website}</a></div>}
                {link && <div className="kv"><span className="caption">{s.source === 'lead_sheet' ? 'Where we found them' : 'Link'}</span><a className="v" href={link} target="_blank" rel="noopener noreferrer">{s.channel ? `Open ${s.channel === 'Directory' ? 'directory listing' : s.channel === 'Jiji' ? 'Jiji shop' : s.channel + ' page'}` : s.link}</a></div>}
              </div>
              <div className="field">
                <label htmlFor="msg">Message</label>
                <textarea className="textarea" id="msg" value={msg} onChange={(e) => setMsg(e.target.value)} />
              </div>
              <div className="actions">
                {wa && <a className="btn btn-primary" href={wa} target="_blank" rel="noopener noreferrer"><Icon n="wa" />Open WhatsApp</a>}
                {s.email && <a className="btn btn-ghost" href={`mailto:${s.email}?subject=${encodeURIComponent('Selling on Swipas')}&body=${encodeURIComponent(msg)}`}><Icon n="mail" />Email</a>}
                <button className="btn btn-ghost" onClick={() => navigator.clipboard?.writeText(msg).then(() => toast('Message copied'), () => toast('Copy did not work. Select the text and copy it.'))}>Copy message</button>
              </div>
              {!s.phone && <p className="caption" style={{ margin: 0 }}>Add a phone number to message them on WhatsApp.</p>}
              {s.stage === 'new' && <div><button className="btn-link" onClick={() => update(s, { stage: 'contacted' }, `${s.name} moved to Contacted`, { stage: 'new' })}>I sent the message: mark contacted</button></div>}
            </>
          )}
        </section>

        <section className="sec">
          <h3>Onboarding checklist</h3>
          {CHECKS.map(([k, label]) => (
            <label key={k} className="check">
              <input type="checkbox" checked={!!checks[k]} onChange={(e) => update(s, { checklist: { ...checks, [k]: e.target.checked } })} />
              <span>{label}</span>
            </label>
          ))}
        </section>

        <section className="sec">
          <h3>Notes and history</h3>
          <form onSubmit={addNote} style={{ display: 'grid', gap: 8 }}>
            <label htmlFor="note" className="vh">Add a note</label>
            <textarea className="textarea" id="note" placeholder="What did they say? What is the next step?" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} style={{ minHeight: 72 }} />
            <div><button className="btn btn-ghost btn-sm" type="submit" disabled={!note.trim()}>Add note</button></div>
          </form>
          {events === null ? <LoadingBlock size={32} text="Loading history" style={{ padding: '24px 0' }} /> : (
            <ul className="log">
              {events.map((ev) => (
                <li key={ev.id}>
                  <span className="what" style={ev.kind === 'note' ? { color: 'var(--charcoal)' } : undefined}>{describe(ev)}</span>
                  <span className="when">{ev.kind === 'note' ? 'Note by ' : ''}{ev.by_email ? nameOf(ev.by_email) : ev.kind === 'created' && s.source === 'waitlist' ? 'Automatic' : s.source === 'lead_sheet' ? 'Old tracker' : 'System'} · {fmt(ev.at)} · {ago(ev.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {me.role === 'super_admin' && (
          <section className="sec">
            {confirmDel ? (
              <div className="closebox">
                <span>Remove {s.name} and their history from the pipeline? This can&apos;t be undone.{s.source === 'waitlist' ? ' They stay on the waitlist.' : ''}</span>
                <div className="actions"><button className="btn btn-danger" onClick={del}>Remove seller</button><button className="btn btn-ghost" onClick={() => setConfirmDel(false)}>Cancel</button></div>
              </div>
            ) : <div><button className="btn-link danger" onClick={() => setConfirmDel(true)}>Remove from pipeline</button></div>}
          </section>
        )}
      </aside>
    </>
  );
}

/* ── Add / edit form ────────────────────────────────────────────────────── */
type FormValues = Pick<Seller, 'name' | 'email' | 'phone' | 'area' | 'category' | 'sells' | 'link' | 'address'>;
function SellerForm({ initial, submitLabel, onSubmit, onCancel, extra }: { initial?: Partial<Seller>; submitLabel: string; onSubmit: (v: FormValues) => void | Promise<void>; onCancel: () => void; extra?: ReactNode }) {
  const [v, setV] = useState<Record<keyof FormValues, string>>({
    name: initial?.name ?? '', email: initial?.email ?? '', phone: initial?.phone ?? '', area: initial?.area ?? '', category: initial?.category ?? '', sells: initial?.sells ?? '', link: initial?.link ?? '', address: initial?.address ?? '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const ch = (k: keyof FormValues) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!v.name.trim()) { setErr('Enter a name.'); return; }
    if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) { setErr('That email does not look right.'); return; }
    setErr(''); setBusy(true);
    const clean = (x: string) => x.trim() || null;
    await onSubmit({ name: v.name.trim(), email: clean(v.email.toLowerCase()), phone: clean(v.phone), area: clean(v.area), category: clean(v.category), sells: clean(v.sells), link: clean(v.link), address: clean(v.address) });
    setBusy(false);
  }
  return (
    <form onSubmit={submit} noValidate style={{ display: 'grid', gap: 12 }}>
      <div className="grid2">
        <div className="field full"><label htmlFor="fName">Name or business name</label><input className="input" id="fName" value={v.name} onChange={ch('name')} maxLength={100} autoFocus /></div>
        <div className="field"><label htmlFor="fPhone">Phone (WhatsApp)</label><input className="input" id="fPhone" type="tel" inputMode="tel" placeholder="0803 123 4567" value={v.phone} onChange={ch('phone')} maxLength={40} /></div>
        <div className="field"><label htmlFor="fEmail">Email</label><input className="input" id="fEmail" type="email" value={v.email} onChange={ch('email')} maxLength={254} /></div>
        <div className="field"><label htmlFor="fArea">Area</label><input className="input" id="fArea" placeholder="e.g. Wuse 2" value={v.area} onChange={ch('area')} maxLength={80} /></div>
        <div className="field"><label htmlFor="fCatF">Category</label>
          <select className="select" id="fCatF" value={v.category} onChange={ch('category')}><option value="">Choose one</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        <div className="field full"><label htmlFor="fSells">What they sell</label><input className="input" id="fSells" placeholder="e.g. thrift clothes and shoes" value={v.sells} onChange={ch('sells')} maxLength={300} /></div>
        <div className="field full"><label htmlFor="fLink">Instagram, shop or website link</label><input className="input" id="fLink" placeholder="instagram.com/…" value={v.link} onChange={ch('link')} maxLength={300} /></div>
        <div className="field full"><label htmlFor="fAddr">Address</label><input className="input" id="fAddr" placeholder="Shop or pickup address" value={v.address} onChange={ch('address')} maxLength={200} /></div>
        {extra}
      </div>
      {err && <p className="note-err" role="alert" style={{ margin: 0 }}>{err}</p>}
      <div className="actions"><button className="btn btn-primary" type="submit" disabled={busy}>{busy ? <><LogoSpin size={18} />Saving</> : submitLabel}</button><button className="btn btn-ghost" type="button" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

function AddSeller({ me, team, close, done, toast }: { me: Admin; team: Admin[]; close: () => void; done: (id: number) => void; toast: ShowToast }) {
  const [assignee, setAssignee] = useState(me.email);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc);
  }, [close]);
  return (
    <>
      <div className="scrim" onClick={close} />
      <aside className="panel" role="dialog" aria-modal="true" aria-labelledby="addTitle">
        <div className="phd">
          <div className="t"><h2 id="addTitle">Add a seller</h2><span className="caption">For sellers you found yourself. Waitlist sellers are added automatically.</span></div>
          <button className="iconbtn" onClick={close} aria-label="Close"><Icon n="x" /></button>
        </div>
        <SellerForm
          submitLabel="Add seller"
          onCancel={close}
          extra={
            <div className="field full"><label htmlFor="fAs">Responsible</label>
              <select className="select" id="fAs" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                <option value="">Unassigned</option>{team.map((a) => <option key={a.email} value={a.email}>{a.name}{a.email === me.email ? ' (you)' : ''}</option>)}
              </select>
            </div>
          }
          onSubmit={async (v) => {
            const { data, error } = await sb().from('sellers').insert({ ...v, source: 'manual', assignee: assignee || null }).select('id').single();
            if (error) { toast(errText(error.message)); return; }
            toast(`${v.name} added`);
            done((data as { id: number }).id);
          }}
        />
      </aside>
    </>
  );
}
