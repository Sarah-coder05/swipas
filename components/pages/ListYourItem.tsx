'use client';
// www.swipas.com/list-your-item: people tell us what they'd sell, and we email them at launch
// (design: "Swipas List Your Item", 11 Dec 2026). Saved through /api/item-interest.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { HatLogo } from '@/components/site/SantaHat';
import { II_CATS, II_CITIES, II_CONDS, II_CONSENT, II_HEARD, II_MAX_COUNT, II_WHEN, iiEmailOk, iiPhoneOk } from '@/lib/item-interest';
import './list-your-item.css';

type Answers = { count: string; cats: string[]; catOther: string; conds: string[]; when: string };
type Errs = Record<string, boolean>;
const blank = (): Answers => ({ count: '', cats: [], catOther: '', conds: [], when: '' });
const plural = (n: number) => (n === 1 ? '1 item' : `${n} items`);
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

type TS = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void; remove: (id?: string) => void };
function useTurnstile(on: boolean) {
  const box = useRef<HTMLDivElement>(null), id = useRef<string | null>(null);
  const [token, setToken] = useState('');
  useEffect(() => {
    if (!on || !SITE_KEY || !box.current) return;
    const draw = () => {
      const t = (window as unknown as { turnstile?: TS }).turnstile;
      if (!t || !box.current || id.current) return;
      id.current = t.render(box.current, { sitekey: SITE_KEY, callback: setToken, 'expired-callback': () => setToken(''), 'error-callback': () => setToken(''), theme: 'light', size: 'flexible' });
    };
    if ((window as unknown as { turnstile?: TS }).turnstile) draw();
    else if (!document.getElementById('cf-ts')) {
      const s = document.createElement('script');
      s.id = 'cf-ts'; s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; s.onload = draw;
      document.head.appendChild(s);
    } else document.getElementById('cf-ts')!.addEventListener('load', draw);
    return () => { const t = (window as unknown as { turnstile?: TS }).turnstile; if (t && id.current) t.remove(id.current); id.current = null; setToken(''); };
  }, [on]);
  const reset = () => { const t = (window as unknown as { turnstile?: TS }).turnstile; if (t && id.current) t.reset(id.current); setToken(''); };
  return { box, token, ready: !SITE_KEY || !!token, reset };
}

export function ListYourItem() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [a, setA] = useState<Answers>(blank);
  const [errs, setErrs] = useState<Errs>({});
  const [c, setC] = useState({ name: '', email: '', phone: '', city: '', cityOther: '', area: '', heard: '', heardOther: '', consent: false });
  const [cErr, setCErr] = useState<Errs>({});
  const [busy, setBusy] = useState(false), [fail, setFail] = useState(''), [toast, setToast] = useState('');
  const [done, setDone] = useState<{ name: string; email: string; a: Answers } | null>(null);
  const ts = useTurnstile(step === 2);
  const top = useRef<HTMLElement>(null);

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); }, [toast]);
  const upd = (ch: Partial<Answers>) => {
    setA((x) => ({ ...x, ...ch }));
    setErrs((e) => ({ ...e, ...Object.fromEntries(Object.keys(ch).map((k) => [k === 'catOther' ? 'cats' : k, false])) }));
  };
  const toggleCond = (c: string) => upd({ conds: a.conds.includes(c) ? a.conds.filter((x) => x !== c) : [...a.conds, c] });
  const toggleCat = (c: string) => upd({ cats: a.cats.includes(c) ? a.cats.filter((x) => x !== c) : [...a.cats, c], ...(c === 'Other' && a.cats.includes(c) ? { catOther: '' } : {}) });
  const scrollTop = () => { window.scrollTo({ top: 0, behavior: 'smooth' }); };

  function next(e: FormEvent) {
    e.preventDefault();
    const n = +a.count;
    const bad: Errs = { count: !Number.isInteger(n) || n < 1 || n > II_MAX_COUNT, cats: !a.cats.length || (a.cats.includes('Other') && a.catOther.trim().length < 2), conds: !a.conds.length, when: !a.when };
    setErrs(bad);
    const k = Object.entries(bad).find(([, v]) => v)?.[0];
    if (k) { const f = document.getElementById('f-' + k); f?.scrollIntoView({ behavior: 'smooth', block: 'center' }); f?.querySelector<HTMLElement>('input,button')?.focus({ preventScroll: true }); return; }
    setStep(2); scrollTop();
    setTimeout(() => document.getElementById('ii-name')?.focus({ preventScroll: true }), 50);
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    setFail('');
    const name = c.name.trim(), email = c.email.trim().toLowerCase(), phone = c.phone.replace(/\s/g, ''), city = c.city === 'Other' ? c.cityOther.trim() : c.city;
    const bad = { name: name.replace(/[^A-Za-z]/g, '').length < 2, email: !iiEmailOk(email), phone: !iiPhoneOk(phone), city: city.length < 2, consent: !c.consent };
    setCErr(bad);
    const k = Object.entries(bad).find(([, v]) => v)?.[0];
    if (k) { (document.querySelector<HTMLElement>(`#f-${k} input.other:not([hidden])`) ?? document.querySelector<HTMLElement>(`#f-${k} input, #f-${k} select`))?.focus(); return; }
    if (!ts.ready) { setFail('Please wait for the security check to finish, then send again.'); return; }
    setBusy(true);
    const heard = c.heard === 'Other' ? (c.heardOther.trim() ? 'Other: ' + c.heardOther.trim() : 'Other') : c.heard;
    const data = {
      first_name: name, email, phone: phone || null, city, area: c.area.trim() || null, heard_from: heard || null, consent: true,
      item_count: +a.count, categories: a.cats, category_other: a.cats.includes('Other') ? a.catOther.trim() : null, conditions: a.conds, timing: a.when,
    };
    try {
      const r = await fetch('/api/item-interest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: ts.token, data }) });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!j.ok) {
        ts.reset();
        setFail(j.error === 'too_many' ? 'Too many sign-ups from this connection. Try again in an hour.' : j.error === 'bot_check' ? 'The security check didn’t pass. Tick it again and send.' : 'That didn’t send. Check your connection and try again.');
        setBusy(false); return;
      }
      const first = name.charAt(0).toUpperCase() + name.slice(1);
      setDone({ name: first, email, a });
      setStep(3); scrollTop();
    } catch {
      setFail('No connection. Check your internet and try again.');
    }
    setBusy(false);
  }

  function again() {
    setA(blank()); setErrs({}); setC({ name: '', email: '', phone: '', city: '', cityOther: '', area: '', heard: '', heardOther: '', consent: false }); setCErr({});
    setDone(null); setStep(1); scrollTop();
  }
  const link = typeof location === 'undefined' ? 'https://www.swipas.com/list-your-item' : location.href.split('#')[0];
  const msg = 'Got stuff at home you could sell? Tell Swipas and list it first when they launch: ' + link;
  const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => setToast('Link copied'), () => setToast(link));

  return (
    <div className="lyi">
      <div className="lyi-dream" aria-hidden="true">
        <span style={{ background: '#c3d0f4', width: 520, height: 340, left: -140, top: -80 }} />
        <span style={{ background: '#a9b2ee', width: 420, height: 320, right: -100, top: 40, animationDelay: '-6s' }} />
        <span style={{ background: '#b7a6ea', width: 300, height: 360, left: '44%', top: 120, animationDelay: '-10s' }} />
        <span style={{ background: '#dfe6f8', width: 480, height: 220, left: -60, top: 420, animationDelay: '-3s' }} />
      </div>
      <header className="lyi-nav">
        <a href="/" aria-label="Swipas home"><HatLogo h={30} /></a>
        <a className="lyi-back" href="/"><i className="ph ph-arrow-left" aria-hidden="true" />Back to site</a>
      </header>

      <main className="lyi-wrap" ref={top}>
        <section className="lyi-intro">
          <h1>Got something you&rsquo;d sell?</h1>
          <p>That fridge in the corner, the phone in the drawer, the shoes you never wear. Tell us what&rsquo;s sitting at home and we&rsquo;ll email you the moment Swipas launches, so you can list it first.</p>
          <ul className="lyi-perks">
            <li><i className="ph-fill ph-timer" aria-hidden="true" /><span><b>Sold in 24 hours.</b> Every listing runs for a day, so buyers act fast.</span></li>
            <li><i className="ph-fill ph-lock-simple" aria-hidden="true" /><span><b>Paid safely.</b> Buyers pay into escrow before you meet. No fake alerts.</span></li>
            <li><i className="ph-fill ph-rocket-launch" aria-hidden="true" /><span><b>First in line.</b> Early sellers get a head start on launch day.</span></li>
          </ul>
        </section>

        <section className="lyi-card" aria-live="polite">
          {step === 1 && (
            <form onSubmit={next} noValidate>
              <div className="lyi-steps" aria-hidden="true"><span className="on" /><span /></div>
              <div className="lyi-kicker">Step 1 of 2</div>
              <h2>What would you sell?</h2>
              <p className="lyi-sub">A rough idea is fine, you can change everything when you list.</p>
              <div className={'lyi-field' + (errs.count ? ' err' : '')} id="f-count">
                <label htmlFor="ii-count">How many second-hand items do you have to sell?</label>
                <input type="text" id="ii-count" inputMode="numeric" pattern="[0-9]*" maxLength={2} placeholder="e.g. 3" autoComplete="off" value={a.count} aria-invalid={!!errs.count} aria-describedby="ii-count-m" onChange={(e) => upd({ count: e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 2) })} />
                <span className="lyi-msg" id="ii-count-m">Enter a number from 1 to {II_MAX_COUNT}.</span>
              </div>
              <div className={'lyi-field' + (errs.cats ? ' err' : '')} id="f-cats">
                <span className="lyi-lbl">Categories <span className="lyi-opt">(pick all that apply)</span></span>
                <div className="lyi-chips" role="group" aria-label="Categories, pick all that apply">
                  {II_CATS.map(([t, ic]) => <button key={t} type="button" className="lyi-chip" aria-pressed={a.cats.includes(t)} onClick={() => toggleCat(t)}><i className={'ph ph-' + ic} aria-hidden="true" />{t}</button>)}
                </div>
                {a.cats.includes('Other') && <input type="text" className="other" maxLength={40} placeholder="Type the category, e.g. Musical instruments" aria-label="Other category" value={a.catOther} onChange={(e) => upd({ catOther: e.target.value.replace(/^\s+/, '').replace(/\s{2,}/g, ' ') })} />}
                <span className="lyi-msg">{a.cats.includes('Other') && a.catOther.trim().length < 2 ? 'Type the other category.' : 'Pick at least one category.'}</span>
              </div>
              <div className={'lyi-field' + (errs.conds ? ' err' : '')} id="f-conds">
                <span className="lyi-lbl">What condition are they in? <span className="lyi-opt">(pick all that apply)</span></span>
                <div className="lyi-chips" role="group" aria-label="Condition, pick all that apply">{II_CONDS.map((t) => <button key={t} type="button" className="lyi-chip" aria-pressed={a.conds.includes(t)} onClick={() => toggleCond(t)}>{t}</button>)}</div>
                <span className="lyi-msg">Pick at least one condition.</span>
              </div>
              <div className={'lyi-field' + (errs.when ? ' err' : '')} id="f-when">
                <span className="lyi-lbl">When would you sell them?</span>
                <div className="lyi-chips" role="group" aria-label="When you'd sell">{II_WHEN.map((t) => <button key={t} type="button" className="lyi-chip" aria-pressed={a.when === t} onClick={() => upd({ when: t })}>{t}</button>)}</div>
                <span className="lyi-msg">Pick one.</span>
              </div>
              <div className="lyi-actions"><button type="submit" className="lyi-btn dark">Continue<i className="ph-bold ph-arrow-right" aria-hidden="true" /></button></div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={send} noValidate>
              <div className="lyi-steps" aria-hidden="true"><span className="on" /><span className="on" /></div>
              <div className="lyi-kicker">Step 2 of 2</div>
              <h2>Where should we reach you?</h2>
              <p className="lyi-sub">We&rsquo;ll use this to tell you when you can list on Swipas, and to send you news about Swipas.</p>
              <div className={'lyi-field' + (cErr.name ? ' err' : '')} id="f-name"><label htmlFor="ii-name">First name</label><input type="text" id="ii-name" autoComplete="given-name" maxLength={40} aria-invalid={!!cErr.name} value={c.name} onChange={(e) => { setC({ ...c, name: e.target.value.replace(/[^A-Za-zÀ-ɏ' -]/g, '').replace(/^[\s'-]+/, '').replace(/\s{2,}/g, ' ') }); setCErr({ ...cErr, name: false }); }} /><span className="lyi-msg">Enter your first name.</span></div>
              <div className={'lyi-field' + (cErr.email ? ' err' : '')} id="f-email"><label htmlFor="ii-email">Email</label><input type="email" id="ii-email" autoComplete="email" maxLength={254} aria-invalid={!!cErr.email} value={c.email} onChange={(e) => { setC({ ...c, email: e.target.value }); setCErr({ ...cErr, email: false }); }} /><span className="lyi-msg">Enter a valid email, like ada@gmail.com.</span></div>
              <div className={'lyi-field' + (cErr.phone ? ' err' : '')} id="f-phone"><label htmlFor="ii-phone">WhatsApp number <span className="lyi-opt">(optional)</span></label><input type="tel" id="ii-phone" autoComplete="tel" inputMode="tel" placeholder="0803 123 4567" aria-invalid={!!cErr.phone} value={c.phone} onChange={(e) => {
                let d = e.target.value.replace(/\D/g, ''); if (d.startsWith('234')) d = '0' + d.slice(3); d = d.slice(0, 11);
                setC({ ...c, phone: d.replace(/^(\d{4})(\d{0,3})(\d{0,4}).*/, (_m, a, b, x) => [a, b, x].filter(Boolean).join(' ')) }); setCErr({ ...cErr, phone: false });
              }} /><span className="lyi-msg">Enter a Nigerian mobile number, like 0803 123 4567.</span></div>
              <div className="lyi-row2">
                <div className={'lyi-field' + (cErr.city ? ' err' : '')} id="f-city"><label htmlFor="ii-city">City</label>
                  <select id="ii-city" aria-invalid={!!cErr.city} value={c.city} onChange={(e) => { setC({ ...c, city: e.target.value, cityOther: '' }); setCErr({ ...cErr, city: false }); }}><option value="">Choose…</option>{II_CITIES.map((x) => <option key={x}>{x}</option>)}</select>
                  <input type="text" className="other" maxLength={40} placeholder="Type your city" aria-label="Your city" hidden={c.city !== 'Other'} value={c.cityOther} onChange={(e) => { setC({ ...c, cityOther: e.target.value }); setCErr({ ...cErr, city: false }); }} />
                  <span className="lyi-msg">{c.city === 'Other' ? 'Type your city.' : 'Choose your city.'}</span></div>
                <div className="lyi-field"><label htmlFor="ii-area">Area <span className="lyi-opt">(optional)</span></label><input type="text" id="ii-area" placeholder="e.g. Wuse 2" maxLength={40} value={c.area} onChange={(e) => setC({ ...c, area: e.target.value })} /></div>
              </div>
              <div className="lyi-field"><label htmlFor="ii-heard">How did you hear about this? <span className="lyi-opt">(optional)</span></label>
                <select id="ii-heard" value={c.heard} onChange={(e) => setC({ ...c, heard: e.target.value, heardOther: '' })}><option value="">Choose…</option>{II_HEARD.map((x) => <option key={x}>{x}</option>)}</select>
                <input type="text" className="other" maxLength={60} placeholder="Tell us where" aria-label="Where you heard about Swipas" hidden={c.heard !== 'Other'} value={c.heardOther} onChange={(e) => setC({ ...c, heardOther: e.target.value })} /></div>
              <div className={'lyi-field' + (cErr.consent ? ' err' : '')} id="f-consent"><label className="lyi-check"><input type="checkbox" checked={c.consent} aria-invalid={!!cErr.consent} onChange={(e) => { setC({ ...c, consent: e.target.checked }); setCErr({ ...cErr, consent: false }); }} /><span>{II_CONSENT}</span></label><span className="lyi-msg">Tick this so we can email you at launch.</span></div>
              {SITE_KEY && <div className="lyi-ts" ref={ts.box} />}
              {fail && <p className="lyi-fail" role="alert">{fail}</p>}
              <div className="lyi-actions"><button type="button" className="lyi-btn light" onClick={() => setStep(1)}><i className="ph-bold ph-arrow-left" aria-hidden="true" />Back</button><button type="submit" className="lyi-btn dark" disabled={busy}>{busy ? 'Sending…' : 'Send my items'}</button></div>
              <p className="lyi-fine">By sending, you agree to our <a href="/terms">Terms</a> and <a href="/privacy">Privacy policy</a>.</p>
            </form>
          )}

          {step === 3 && done && (
            <div className="lyi-done">
              <div className="tick"><i className="ph-bold ph-check" aria-hidden="true" /></div>
              <h2>You&rsquo;re on the list, {done.name}</h2>
              <p className="lyi-sub" style={{ margin: '0 auto', maxWidth: 380 }}>We&rsquo;ll email <b>{done.email}</b> as soon as Swipas launches, so you can list your items before anyone else.</p>
              <div className="lyi-recap">
                <div><span>Items to sell</span><b>{plural(+done.a.count)}</b></div>
                <div><span>{done.a.cats.length > 1 ? 'Categories' : 'Category'}</span><b>{done.a.cats.map((c) => (c === 'Other' && done.a.catOther.trim() ? done.a.catOther.trim() : c)).join(', ')}</b></div>
                <div><span>Condition</span><b>{II_CONDS.filter((c) => done.a.conds.includes(c)).join(', ')}</b></div>
              </div>
              <p className="lyi-sub" style={{ margin: '24px 0 0' }}>Know someone with stuff to clear out? Send them this form.</p>
              <div className="lyi-share">
                <a href={'https://wa.me/?text=' + encodeURIComponent(msg)} target="_blank" rel="noopener noreferrer"><i className="ph-fill ph-whatsapp-logo" style={{ color: '#1a7f45', fontSize: 18 }} aria-hidden="true" />WhatsApp</a>
                <a href={'https://x.com/intent/post?text=' + encodeURIComponent(msg)} target="_blank" rel="noopener noreferrer"><i className="ph-fill ph-x-logo" style={{ fontSize: 18 }} aria-hidden="true" />Post on X</a>
                <button type="button" onClick={copy}><i className="ph ph-link" style={{ fontSize: 18 }} aria-hidden="true" />Copy link</button>
              </div>
              <button type="button" className="lyi-btn light" style={{ marginTop: 20, width: '100%' }} onClick={again}>Send another</button>
            </div>
          )}
        </section>
      </main>
      <div className={'lyi-toast' + (toast ? ' on' : '')} role="status">{toast}</div>
    </div>
  );
}
