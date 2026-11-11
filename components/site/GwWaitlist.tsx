'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, SubNavPill, TextInput } from '../ds';
import { GwSwipeCap, type CapState } from './GwSwipeCap';

type Role = 'Buy' | 'Sell' | 'Both';
interface Signup { name: string; email: string; role?: Role }
interface Errors { name?: string; email?: string; cap?: string | null }

const STORE_KEY = 'swipas-waitlist';
const NAME_RE = /^[A-Za-z'-]{2,}( +[A-Za-z'-]{2,})+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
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
    const rec: Signup = { name: n, email: m, role };
    // TODO: send `rec` to your backend / mailing-list provider.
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
          <h3>You’re on the list, {String(done.name).split(' ')[0]}.</h3>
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
          <input className="gzw-wl-hp" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} />
          <div className="gzw-wl-cap-wrap">
            <GwSwipeCap state={cap} err={!!err.cap} onDone={check} disabled={!ready} />
            {err.cap && <div className="gzw-wl-err">{err.cap}</div>}
          </div>
          <Button variant="dark" type="submit" style={{ width: '100%' }}>Join waitlist</Button>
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
