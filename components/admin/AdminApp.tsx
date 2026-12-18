'use client';
// www.swipas.com/admin — sign in with an emailed code, then work the seller pipeline,
// look at the waitlist, write press stories and (super admins) manage the team.
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { PAY_FIELDS, canPress, personRole, sb, type Admin, type PayRow, type PressRow, type Seller, type Signup } from '@/lib/admin/data';
import { Sellers } from './Sellers';
import { Waitlist } from './Waitlist';
import { Team } from './Team';
import { Press } from './Press';
import { Payments } from './Payments';
import { ItemInterest } from './ItemInterest';
import { ProCodes } from './ProCodes';
import { Toast, useToast } from './ui';
import { LoadingBlock, LogoSpin } from '../LogoSpin';
import { HatLogo } from '../site/SantaHat';

type Tab = 'sellers' | 'waitlist' | 'items' | 'payments' | 'pro' | 'press' | 'team';

export default function AdminApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    const auth = sb().auth;
    auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <div className="adm"><div className="login"><LoadingBlock size={56} /></div></div>;
  if (!session) return <div className="adm"><Login /></div>;
  return <div className="adm"><Workspace email={(session.user.email || '').toLowerCase()} /></div>;
}

/* ── Sign in ─────────────────────────────────────────────────────────────── */
function Login() {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (step === 'code') codeRef.current?.focus(); }, [step]);

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    const em = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { setErr('Enter a valid email address.'); return; }
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em }) });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (data.ok) { setEmail(em); setStep('code'); setCode(''); }
      else if (data.error === 'not_configured') setErr('Sign-in is not switched on yet. The Supabase secret key still needs to be added in Vercel.');
      else setErr('We could not send a code right now. Try again in a minute.');
    } catch {
      setErr('We could not reach the server. Check your connection and try again.');
    }
    setBusy(false);
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    const token = code.replace(/\D/g, '');
    if (token.length < 6) { setErr('Enter the code from the email.'); return; }
    setBusy(true); setErr('');
    const { error } = await sb().auth.verifyOtp({ email, token, type: 'email' });
    setBusy(false);
    if (error) setErr('That code did not work. It may have expired or already been used. Send a new one and try again.');
  }

  return (
    <div className="login">
      <div className="login-card">
        <HatLogo h={26} />
        {step === 'email' ? (
          <>
            <div style={{ display: 'grid', gap: 8 }}>
              <h1 style={{ fontSize: 28 }}>Admin sign in</h1>
              <p className="caption" style={{ margin: 0 }}>Enter your work email. If you are on the Swipas admin team, we will email you a sign-in code.</p>
            </div>
            <form onSubmit={sendCode} noValidate>
              <div className="field">
                <label htmlFor="em">Email</label>
                <input className="input" id="em" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
              </div>
              {err && <p className="note-err" role="alert" style={{ margin: 0 }}>{err}</p>}
              <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? <><LogoSpin size={18} />Sending</> : 'Email me a code'}</button>
            </form>
          </>
        ) : (
          <>
            <div style={{ display: 'grid', gap: 8 }}>
              <h1 style={{ fontSize: 28 }}>Check your email</h1>
              <p className="caption" style={{ margin: 0 }}>If <b>{email}</b> is on the admin team, a code is on its way. It can take a minute, so check your spam folder too.</p>
            </div>
            <form onSubmit={verify} noValidate>
              <div className="field">
                <label htmlFor="code">Sign-in code</label>
                <input ref={codeRef} className="input codeinput" id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
              </div>
              {err && <p className="note-err" role="alert" style={{ margin: 0 }}>{err}</p>}
              <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? <><LogoSpin size={18} />Checking</> : 'Sign in'}</button>
            </form>
            <div className="actions" style={{ justifyContent: 'space-between' }}>
              <button className="btn-link" type="button" onClick={() => { setStep('email'); setErr(''); }}>Use a different email</button>
              <button className="btn-link" type="button" onClick={() => sendCode()} disabled={busy}>Send a new code</button>
            </div>
          </>
        )}
        <p className="caption" style={{ margin: 0 }}>No access? Ask a super admin to add you on the Team page.</p>
      </div>
    </div>
  );
}

/* ── Signed in ───────────────────────────────────────────────────────────── */
function Workspace({ email }: { email: string }) {
  const [tab, setTab] = useState<Tab>(() => {
    const h = typeof location !== 'undefined' ? location.hash.slice(1) : '';
    return h === 'waitlist' || h === 'items' || h === 'payments' || h === 'pro' || h === 'press' || h === 'team' ? h : 'sellers';
  });
  const [team, setTeam] = useState<Admin[] | null>(null);
  const [sellers, setSellers] = useState<Seller[] | null>(null);
  const [signups, setSignups] = useState<Signup[] | null>(null);
  const [press, setPress] = useState<PressRow[] | null>(null);
  const [pays, setPays] = useState<PayRow[] | null>(null);
  const [loadErr, setLoadErr] = useState(false);
  const toast = useToast();

  const loadTeam = useCallback(async () => {
    const { data, error } = await sb().from('admins').select('*').order('created_at');
    if (error) { setLoadErr(true); return; }
    setTeam(data as Admin[]);
  }, []);
  const loadSellers = useCallback(async () => {
    // Supabase returns at most 1000 rows per request, so read in pages.
    const rows: Seller[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb().from('sellers').select('*').order('id').range(from, from + 999);
      if (error) { setLoadErr(true); return; }
      rows.push(...(data as Seller[]));
      if (data.length < 1000) break;
    }
    setSellers(rows);
  }, []);
  const loadSignups = useCallback(async () => {
    const rows: Signup[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb().from('waitlist').select('*').order('created_at', { ascending: false }).range(from, from + 999);
      if (error) { setLoadErr(true); return; }
      rows.push(...(data as Signup[]));
      if (data.length < 1000) break;
    }
    setSignups(rows);
  }, []);
  const loadPays = useCallback(async () => {
    const { data, error } = await sb().from('payments').select(PAY_FIELDS).order('created_at', { ascending: false }).limit(500);
    // Only super admins can read payments; before payments-setup.sql the table doesn't exist.
    const list = error ? [] : (data as unknown as PayRow[]);
    // Swipas Pro members' problems go first. Before pro.sql has been run there's no pro_until: no one is Pro.
    const ids = [...new Set(list.filter((p) => p.status === 'disputed').flatMap((p) => [p.buyer_id, p.seller_id]))];
    if (ids.length) {
      const { data: pros } = await sb().from('profiles').select('id,pro_until').in('id', ids);
      const on = new Set(((pros ?? []) as { id: string; pro_until: string | null }[]).filter((r) => r.pro_until && Date.parse(r.pro_until) > Date.now()).map((r) => r.id));
      for (const p of list) p.pro = on.has(p.buyer_id) || on.has(p.seller_id);
    }
    setPays(list);
  }, []);
  const loadPress = useCallback(async () => {
    const { data, error } = await sb().from('press_posts').select('*').order('updated_at', { ascending: false });
    // Before press-setup.sql has been run the table doesn't exist: show an empty list, not an error.
    setPress(error ? [] : (data as PressRow[]));
  }, []);

  useEffect(() => {
    loadTeam(); loadSellers(); loadSignups(); loadPress(); loadPays();
    // Live updates from the rest of the team.
    let t: ReturnType<typeof setTimeout> | undefined;
    const soon = (fn: () => void) => { clearTimeout(t); t = setTimeout(fn, 300); };
    const ch = sb().channel('admin-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sellers' }, () => soon(() => { loadSellers(); loadSignups(); }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'admins' }, () => loadTeam())
      .subscribe();
    const onFocus = () => { loadSellers(); loadSignups(); loadTeam(); loadPress(); loadPays(); };
    addEventListener('focus', onFocus);
    return () => { clearTimeout(t); sb().removeChannel(ch); removeEventListener('focus', onFocus); };
  }, [loadTeam, loadSellers, loadSignups, loadPress, loadPays]);

  useEffect(() => { history.replaceState(null, '', tab === 'sellers' ? location.pathname : '#' + tab); }, [tab]);

  const me = team?.find((a) => a.email === email) ?? null;
  const signOut = () => sb().auth.signOut();

  if (loadErr) {
    return <Centered title="The admin did not load" text="Check your connection and reload the page." action={<button className="btn btn-primary" onClick={() => location.reload()}>Reload</button>} />;
  }
  if (!team) return <div className="login"><LoadingBlock size={56} text="Opening the admin" /></div>;
  if (!me) {
    return <Centered title="You don't have admin access" text={`${email} is not on the Swipas admin team. Ask a super admin to add you, then sign in again.`} action={<button className="btn btn-ghost" onClick={signOut}>Sign out</button>} />;
  }
  // Which tabs each role gets. The database enforces the same rules (supabase/press-roles.sql).
  const tabs: Tab[] = me.role === 'editor' ? ['press'] : me.role === 'super_admin' ? ['sellers', 'waitlist', 'items', 'payments', 'pro', 'press', 'team'] : canPress(me) ? ['sellers', 'waitlist', 'press', 'team'] : ['sellers', 'waitlist', 'team'];
  const shown: Tab = tabs.includes(tab) ? tab : tabs[0];
  // Press editors can be on the team list but never work sellers.
  const staff = team.filter((a) => a.role !== 'editor');

  return (
    <>
      <header className="nav">
        <div className="nav-in">
          <a className="brand" href="/admin"><HatLogo h={22} /><span>Admin</span></a>
          <nav className="tabs" aria-label="Admin sections">
            {tabs.includes('sellers') && <button className="tab" aria-current={shown === 'sellers' ? 'page' : undefined} onClick={() => setTab('sellers')}>Sellers{sellers && <span className="n">{sellers.length}</span>}</button>}
            {tabs.includes('waitlist') && <button className="tab" aria-current={shown === 'waitlist' ? 'page' : undefined} onClick={() => setTab('waitlist')}>Waitlist{signups && <span className="n">{signups.length}</span>}</button>}
            {tabs.includes('items') && <button className="tab" aria-current={shown === 'items' ? 'page' : undefined} onClick={() => setTab('items')}>Item interest</button>}
            {tabs.includes('payments') && <button className="tab" aria-current={shown === 'payments' ? 'page' : undefined} onClick={() => setTab('payments')}>Payments{pays && pays.some((p) => p.status === 'disputed' || p.payout_status === 'failed') && <span className="n">{pays.filter((p) => p.status === 'disputed' || p.payout_status === 'failed').length}</span>}</button>}
            {tabs.includes('pro') && <button className="tab" aria-current={shown === 'pro' ? 'page' : undefined} onClick={() => setTab('pro')}>Pro</button>}
            {tabs.includes('press') && <button className="tab" aria-current={shown === 'press' ? 'page' : undefined} onClick={() => setTab('press')}>Press{press && <span className="n">{me.role === 'super_admin' ? press.filter((p) => p.status === 'review').length || press.length : press.length}</span>}</button>}
            {tabs.includes('team') && <button className="tab" aria-current={shown === 'team' ? 'page' : undefined} onClick={() => setTab('team')}>Team<span className="n">{team.length}</span></button>}
          </nav>
          <div className="who-me">
            <span>{me.name}</span>
            {(me.role !== 'admin' || me.press) && <span className={'role' + (me.role === 'super_admin' ? ' super' : '')}>{personRole(me)}</span>}
            <button className="btn-link" onClick={signOut}>Sign out</button>
          </div>
        </div>
      </header>
      {shown === 'sellers' && <Sellers me={me} team={staff} sellers={sellers} reload={loadSellers} toast={toast.show} />}
      {shown === 'waitlist' && <Waitlist me={me} signups={signups} sellers={sellers ?? []} reload={() => { loadSignups(); loadSellers(); }} toast={toast.show} goSellers={() => setTab('sellers')} />}
      {shown === 'items' && <ItemInterest toast={toast.show} myEmail={email} />}
      {shown === 'payments' && <Payments rows={pays} reload={loadPays} toast={toast.show} />}
      {shown === 'pro' && <ProCodes toast={toast.show} />}
      {shown === 'press' && <Press me={me} team={team} posts={press} reload={loadPress} toast={toast.show} />}
      {shown === 'team' && <Team me={me} team={team} sellers={sellers ?? []} reload={loadTeam} toast={toast.show} />}
      <Toast state={toast.state} />
    </>
  );
}

function Centered({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="login">
      <div className="login-card" style={{ textAlign: 'center', justifyItems: 'center' }}>
        <h2>{title}</h2>
        {text && <p className="caption" style={{ margin: 0 }}>{text}</p>}
        {action}
      </div>
    </div>
  );
}
