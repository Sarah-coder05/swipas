'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, SubNavPill, TextInput } from '../ds';
import { GwSwipeCap, type CapState } from './GwSwipeCap';
import { EMAIL_RE, NAME_RE, normEmail, type JoinResult, type Role } from '@/lib/waitlist';
import { useT } from '@/lib/i18n';

interface Signup { name: string; email: string; role?: Role; /** Already on the list (shown, never saved). */ dup?: boolean }

interface Errors { name?: string; email?: string; cap?: string | null; submit?: string }

/** Remembers the signup on this device so returning visitors see the confirmation.
 *  v2: earlier versions only saved locally (never reached the database), so those
 *  records are ignored and the visitor is asked again. */
const STORE_KEY = 'swipas-waitlist-v2';

const loadSignup = (): Signup | null => {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { return null; }
};

export function GwWaitlist() {
  const T = useT(), t = T.wl, DUP_MSG = t.dup;
  const [done, setDone] = useState<Signup | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('Buy');
  const [err, setErr] = useState<Errors>({});
  const [hp, setHp] = useState(''); // honeypot
  const [cap, setCap] = useState<CapState>('idle');
  const [sending, setSending] = useState(false);
  /** Normalised email the server told us is already on the list. */
  const [taken, setTaken] = useState<string | null>(null);
  const t0 = useRef(0);

  useEffect(() => { setDone(loadSignup()); t0.current = Date.now(); }, []);

  const nOk = NAME_RE.test(name.trim().replace(/\s+/g, ' ')), mOk = EMAIL_RE.test(email.trim());
  const emailNorm = normEmail(email), emailTaken = mOk && taken === emailNorm;
  const ready = nOk && mOk && !emailTaken;

  // As soon as a valid email is typed (after a short pause), ask the server whether it's
  // already on the waitlist, so the visitor finds out before doing the human check.
  useEffect(() => {
    if (!mOk || taken === emailNorm) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch('/api/waitlist?email=' + encodeURIComponent(emailNorm), { signal: ctrl.signal, cache: 'no-store' });
        const d = await r.json();
        if (d && d.ok && d.exists) setTaken(emailNorm);
      } catch { /* offline or aborted: the submit step re-checks anyway */ }
    }, 450);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [emailNorm, mOk, taken]);
  useEffect(() => {
    if (ready) t0.current = Date.now();
    else setCap((c) => (c !== 'idle' ? 'idle' : c));
  }, [ready]);

  const check = (dur: number) => {
    if (cap === 'ok') return;
    setErr((e) => ({ ...e, cap: null }));
    setCap(Date.now() - t0.current < 1500 || dur < 60 ? 'fail' : 'ok');
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (sending) return;
    const n = name.trim(), m = email.trim();
    const x: Errors = {};
    if (!n) x.name = t.errName;
    else if (!/^[A-Za-z][A-Za-z' -]*$/.test(n)) x.name = t.errLetters;
    else if (!NAME_RE.test(n.replace(/\s+/g, ' '))) x.name = t.errFull;
    if (!m) x.email = t.errEmail;
    else if (!EMAIL_RE.test(m)) x.email = t.errEmailBad;
    if (cap !== 'ok' && !x.name && !x.email && !emailTaken) x.cap = t.errCap;
    setErr(x);
    if (Object.keys(x).length) return;
    // Already on the list: nothing to send, just say so.
    if (emailTaken) { setDone({ name: n, email: m, role, dup: true }); return; }

    setSending(true);
    let res: JoinResult;
    try {
      const r = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: n, email: m, role, swp_trap: hp }),
      });
      res = await r.json();
    } catch {
      res = { ok: false, error: 'server_error' };
    }
    setSending(false);

    if (!res.ok) {
      if (res.error === 'invalid_name') setErr({ name: t.errFull });
      else if (res.error === 'invalid_email') setErr({ email: t.errEmailBad });
      else setErr({ submit: t.errServer });
      return;
    }
    if (res.status === 'already_joined') {
      setTaken(normEmail(m));
      setDone({ name: n, email: m, role, dup: true });
      return;
    }
    const rec: Signup = { name: n, email: m, role };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(rec)); } catch { /* storage unavailable */ }
    setDone(rec);
  };

  const reset = () => {
    try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
    setDone(null); setName(''); setEmail(''); setRole('Buy'); setCap('idle'); setErr({}); setHp(''); t0.current = Date.now();
  };

  return (
    <section className="gzw-close gzw-wl" id="get">
      <h2>{t.h}</h2>
      <p>{t.p}</p>
      {done ? (
        <div className="gzw-wl-done" role="status">
          {done.dup
            ? <span className="gzw-wl-love gzw-wl-emoji gzw-wl-mad" aria-hidden="true">😡</span>
            : <span className="gzw-wl-love gzw-wl-emoji" aria-hidden="true">😍</span>}
          <h3>{(done.dup ? t.dupH : t.doneH)(String(done.name).split(' ')[0])}</h3>
          <p>{(done.dup ? t.dupP : t.doneP)(done.email)}</p>
          <button type="button" className="gzw-wl-link" onClick={reset}>{t.other}</button>
        </div>
      ) : (
        <form className="gzw-wl-form" onSubmit={submit} noValidate>
          <div className="gzw-wl-row">
            <TextInput label={t.name} placeholder={t.namePh} value={name} onChange={(e) => setName(e.target.value)} error={err.name} />
            <TextInput label={t.email} type="email" placeholder={t.emailPh} value={email} onChange={(e) => { setEmail(e.target.value); if (err.email) setErr((x) => ({ ...x, email: undefined })); }} error={err.email || (emailTaken ? DUP_MSG : undefined)} />
          </div>
          <div className="gzw-wl-role">
            <span>{t.iWant}</span>
            <div className="gzw-wl-pills">
              {(['Buy', 'Sell', 'Both'] as const).map((r) => <SubNavPill key={r} tone="light" active={role === r} onClick={() => setRole(r)}>{t.roles[r]}</SubNavPill>)}
            </div>
          </div>
          {/* Bot trap: hidden from people. Named so browser/password-manager autofill never fills it. */}
          <div className="gzw-wl-hp" aria-hidden="true">
            <input type="text" name="swp_trap" tabIndex={-1} autoComplete="off" data-lpignore="true" data-1p-ignore="true" data-bwignore="true" data-form-type="other" value={hp} onChange={(e) => setHp(e.target.value)} />
          </div>
          <div className="gzw-wl-cap-wrap">
            <GwSwipeCap state={cap} err={!!err.cap} onDone={check} disabled={!ready} />
            {err.cap && <div className="gzw-wl-err">{err.cap}</div>}
          </div>
          {err.submit && <div className="gzw-wl-err" role="alert">{err.submit}</div>}
          <Button variant="dark" type="submit" disabled={sending} style={{ width: '100%' }}>{sending ? t.joining : t.join}</Button>
          <p className="gzw-wl-note">{t.note}</p>
        </form>
      )}
      <div className="gzw-wl-soon">
        <span className="gzw-wl-soon-k">{T.dl.soon}</span>
        <div className="gzw-tiles">
          {[['apple-logo', T.dl.apple], ['google-play-logo', T.dl.google]].map(([i, l]) => (
            <div key={l} className="gzw-wl-tile" aria-disabled="true"><i className={'ph-fill ph-' + i}></i><span><small>{T.dl.soonK}</small><b>{l}</b></span></div>
          ))}
        </div>
      </div>
    </section>
  );
}
