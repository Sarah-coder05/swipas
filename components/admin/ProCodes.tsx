'use client';
// Pro tab (super admins only): Swipas Pro welcome codes (supabase/pro-trial.sql). Each person gets
// their own code for a free month, emailed to them. Nothing goes out until a super admin turns it on.
import { useCallback, useEffect, useState } from 'react';
import { sb } from '@/lib/admin/data';
import { Icon, type ShowToast } from './ui';
import { LoadingBlock } from '../LogoSpin';

type Settings = { welcome_auto: boolean; auto_since: string | null };
type Stats = { accounts: number; issued: number; emailed: number; used: number; expired: number; waiting: number; on_trial: number; converted: number };
type Code = { user_id: string; code: string; created_at: string; emailed_at: string | null; expires_at: string | null; used_at: string | null };

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '–');
function status(c: Code): [string, string] {
  if (c.used_at) return ['Used', 'listed'];
  if (c.expires_at && Date.parse(c.expires_at) < Date.now()) return ['Expired', 'contacted'];
  if (c.emailed_at) return ['Emailed', 'new'];
  return ['Not sent', 'contacted'];
}
async function authed(body: unknown) {
  const { data } = await sb().auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: 'unauthorized' } as Record<string, unknown>;
  const r = await fetch('/api/admin/pro-codes', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  return ((await r?.json().catch(() => null)) ?? { ok: false, error: 'offline' }) as Record<string, unknown>;
}
const ERR: Record<string, string> = { no_email_key: 'Email isn’t set up (RESEND_API_KEY).', forbidden: 'Only super admins can do this.', offline: 'No connection. Try again.' };

export function ProCodes({ toast }: { toast: ShowToast }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [codes, setCodes] = useState<Code[] | null>(null);
  const [busy, setBusy] = useState(false), [confirm, setConfirm] = useState(false), [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const [s, st, c] = await Promise.all([
      sb().from('pro_settings').select('welcome_auto,auto_since').maybeSingle(),
      sb().rpc('pro_code_stats').maybeSingle(),
      sb().from('pro_codes').select('user_id,code,created_at,emailed_at,expires_at,used_at').order('created_at', { ascending: false }).limit(100),
    ]);
    if (s.error || st.error || c.error) { setFailed(true); return; }
    setSettings(s.data as Settings); setStats(st.data as Stats); setCodes((c.data ?? []) as Code[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (body: Record<string, unknown>, ok: (r: Record<string, unknown>) => string) => {
    setBusy(true);
    const r = await authed(body);
    setBusy(false);
    toast(r.ok ? ok(r) : ERR[String(r.error)] ?? 'That didn’t work. Try again.');
    load();
  };

  if (failed) return <main className="wrap"><div className="state"><p>Couldn’t load Swipas Pro codes. Has <code>supabase/pro-trial.sql</code> been run?</p></div></main>;
  if (!settings || !stats || !codes) return <main className="wrap"><LoadingBlock /></main>;
  const without = Math.max(0, stats.accounts - stats.issued);

  return (
    <main className="wrap">
      <header className="top">
        <div className="intro">
          <h1>Swipas Pro</h1>
          <p>Welcome codes: each person gets their own code for a free month of Pro, by email. They have 30 days from the email to use it, add a card (₦50 check, refunded) and pay ₦3,000 a month after, unless they cancel. Only super admins can see this tab.</p>
        </div>
        <div className="actions">
          <button className="btn btn-cream" disabled={busy} onClick={() => act({ action: 'test' }, (r) => 'Sample sent to ' + r.to)}><Icon n="mail" />Send me a sample</button>
          <button className="btn btn-primary" disabled={busy || without === 0} onClick={() => setConfirm(true)}><Icon n="mail" />Send codes to everyone</button>
        </div>
      </header>

      <section className="statrow" aria-label="Pro code numbers">
        <div className="stat"><span className="k">Accounts</span><span className="v">{stats.accounts}</span><span className="caption">{without ? `${without} without a code yet` : 'Everyone has a code'}</span></div>
        <div className="stat"><span className="k">Codes emailed</span><span className="v">{stats.emailed}</span><span className="caption">{stats.waiting ? `${stats.waiting} waiting to send` : `${stats.expired} expired unused`}</span></div>
        <div className="stat"><span className="k">On a free month</span><span className="v">{stats.on_trial}</span><span className="caption">{stats.used} codes used in all</span></div>
        <div className="stat"><span className="k">Now paying</span><span className="v">{stats.converted}</span><span className="caption">{stats.used ? Math.round((stats.converted / stats.used) * 100) + '% of codes used' : 'After their free month'}</span></div>
      </section>

      <section className="sec" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '16px 0', borderBottom: '1px solid var(--hairline, #e2e2e7)', flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <b>New sign-ups get a code</b>
          <p className="caption" style={{ margin: '4px 0 0' }}>{settings.welcome_auto ? `On since ${day(settings.auto_since)}. Everyone who signs up gets their code by email straight away.` : 'Off. People can sign up but don’t get a code. Turn it on at launch, together with “Send codes to everyone”.'}</p>
        </div>
        <button className={'btn ' + (settings.welcome_auto ? 'btn-ghost' : 'btn-primary')} disabled={busy} aria-pressed={settings.welcome_auto}
          onClick={() => act({ action: 'auto', on: !settings.welcome_auto }, () => (settings.welcome_auto ? 'Welcome codes switched off for new sign-ups' : 'Welcome codes switched on for new sign-ups'))}>
          {settings.welcome_auto ? 'Turn off' : 'Turn on'}
        </button>
      </section>

      {codes.length ? (
        <div className="tablewrap" style={{ marginTop: 16 }}>
          <table className="tbl">
            <thead><tr><th>Code</th><th>Made</th><th>Emailed</th><th>Use by</th><th>Status</th></tr></thead>
            <tbody>{codes.map((c) => { const [t, k] = status(c); return (
              <tr key={c.user_id}><td><code>{c.code}</code></td><td className="num">{day(c.created_at)}</td><td className="num">{day(c.emailed_at)}</td><td className="num">{day(c.expires_at)}</td><td><span className={'ii-pill ' + k}>{t}</span></td></tr>
            ); })}</tbody>
          </table>
          {codes.length === 100 && <p className="caption">Showing the latest 100 codes.</p>}
        </div>
      ) : <div className="state"><p>No codes yet. They’re made when you send codes to everyone, or when someone signs up while new sign-ups are switched on.</p></div>}

      {confirm && <>
        <div className="scrim" onClick={() => setConfirm(false)} />
        <aside className="panel" role="dialog" aria-modal="true" aria-label="Send codes to everyone">
          <div className="sec">
            <h2 style={{ marginTop: 0 }}>Send codes to everyone?</h2>
            <p>{without} {without === 1 ? 'person' : 'people'} without a code will each get their own code by email now. Their 30 days to use it start today, so do this at launch.</p>
            <div className="actions" style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn btn-primary" disabled={busy} onClick={() => { setConfirm(false); act({ action: 'send_all' }, (r) => `${r.issued} codes made, ${r.sent} emails sent`); }}><Icon n="mail" />Send {without} codes</button>
              <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
            </div>
          </div>
        </aside>
      </>}
    </main>
  );
}
