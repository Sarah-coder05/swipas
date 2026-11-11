'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, SubNavPill, TextInput } from '../ds';
import { GwSwipeCap, type CapState } from './GwSwipeCap';
import { EMAIL_RE, NAME_RE, type JoinResult, type Role } from '@/lib/waitlist';

interface Signup { name: string; email: string; role?: Role; already?: boolean }
interface Errors { name?: string; email?: string; cap?: string | null; submit?: string }

/** Remembers the signup on this device so returning visitors see the confirmation.
 *  v2: earlier versions only saved locally (never reached the database), so those
 *  records are ignored and the visitor is asked again. */
const STORE_KEY = 'swipas-waitlist-v2';

const loadSignup = (): Signup | null => {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { return null; }
};

export function GwWaitlist() {
  const [done, setDone] = useState<Signup | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('Buy');
  const [err, setErr] = useState<Errors>({});
  const [hp, setHp] = useState(''); // honeypot
  const [cap, setCap] = useState<CapState>('idle');
  const [sending, setSending] = useState(false);
  const t0 = useRef(0);

  useEffect(() => { setDone(loadSignup()); t0.current = Date.now(); }, []);

  const nOk = NAME_RE.test(name.trim().replace(/\s+/g, ' ')), mOk = EMAIL_RE.test(email.trim()), ready = nOk && mOk;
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
    if (!n) x.name = 'Enter your full name.';
    else if (!/^[A-Za-z][A-Za-z' -]*$/.test(n)) x.name = 'Use letters only.';
    else if (!NAME_RE.test(n.replace(/\s+/g, ' '))) x.name = 'Add your first and last name.';
    if (!m) x.email = 'Enter your email.';
    else if (!EMAIL_RE.test(m)) x.email = 'Check your email address.';
    if (cap !== 'ok' && !x.name && !x.email) x.cap = 'Pull the heart back to confirm you’re human.';
    if (hp) { setDone({ name: n || 'there', email: m }); return; }
    setErr(x);
    if (Object.keys(x).length) return;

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
      if (res.error === 'invalid_name') setErr({ name: 'Add your first and last name.' });
      else if (res.error === 'invalid_email') setErr({ email: 'Check your email address.' });
      else setErr({ submit: 'Something went wrong on our side. Please try again in a moment.' });
      return;
    }
    const rec: Signup = { name: n, email: m, role, already: res.status === 'already_joined' };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(rec)); } catch { /* storage unavailable */ }
    setDone(rec);
  };

  const reset = () => {
    try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
    setDone(null); setName(''); setEmail(''); setRole('Buy'); setCap('idle'); setErr({}); setHp(''); t0.current = Date.now();
  };

  return (
    <section className="gzw-close gzw-wl" id="get">
      <h2>Be first to swipe.</h2>
      <p>Swipas launches soon. Join the waitlist and we’ll tell you the day it goes live.</p>
      {done ? (
        <div className="gzw-wl-done" role="status">
          <i className="ph ph-check-circle"></i>
          <h3>{done.already ? 'You’re already on the list' : 'You’re on the list'}, {String(done.name).split(' ')[0]}.</h3>
          <p>We’ll email {done.email} when Swipas opens.</p>
          <button type="button" className="gzw-wl-link" onClick={reset}>Use a different email</button>
        </div>
      ) : (
        <form className="gzw-wl-form" onSubmit={submit} noValidate>
          <div className="gzw-wl-row">
            <TextInput label="Full name" placeholder="Ada Okafor" value={name} onChange={(e) => setName(e.target.value)} error={err.name} />
            <TextInput label="Email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={err.email} />
          </div>
          <div className="gzw-wl-role">
            <span>I want to</span>
            <div className="gzw-wl-pills">
              {(['Buy', 'Sell', 'Both'] as const).map((r) => <SubNavPill key={r} tone="light" active={role === r} onClick={() => setRole(r)}>{r}</SubNavPill>)}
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
          <Button variant="dark" type="submit" disabled={sending} style={{ width: '100%' }}>{sending ? 'Joining…' : 'Join waitlist'}</Button>
          <p className="gzw-wl-note">No spam. One email when we launch.</p>
        </form>
      )}
      <div className="gzw-wl-soon">
        <span className="gzw-wl-soon-k">Apps coming soon</span>
        <div className="gzw-tiles">
          {[['apple-logo', 'App Store'], ['google-play-logo', 'Google Play']].map(([i, l]) => (
            <div key={l} className="gzw-wl-tile" aria-disabled="true"><i className={'ph-fill ph-' + i}></i><span><small>Coming soon to</small><b>{l}</b></span></div>
          ))}
        </div>
      </div>
    </section>
  );
}
