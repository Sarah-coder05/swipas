'use client';
import { useEffect, useRef, useState } from 'react';
import { gwCl, gwEo, gwSeg } from '@/lib/anim';
import { ensureAC, currentAC, setSoundPref, SOUND_EVENT, swoosh } from '@/lib/sound';
import { Button, DownloadTile, NavBar } from '../ds';
import { GwPhone } from '../phone/GwPhone';
import { GwWaitlist } from './GwWaitlist';

const GW_CH = [
  { word: 'Swipe.', sub: 'Right to save. Left to pass.', body: 'Every card is something a neighbour wants gone today. Save what you like and skip the rest.' },
  { word: 'Pick.', sub: 'See the full story.', body: "Photos, condition, why it's for sale and when the seller can meet." },
  { word: 'Chat.', sub: 'Make an offer.', body: 'Agree a price and a public meeting spot. Your number stays private.' },
  { word: 'Pay.', sub: 'Inspect, then release.', body: 'Your money waits in escrow. Check the item at the meetup, then release payment to the seller.' },
  { word: 'Rate.', sub: 'Close the deal.', body: 'Rate the meetup so the next buyer knows who to trust.' },
];
/** Scroll progress at which each chapter (hero + 5) becomes active. */
const GW_AT = [0, 0.6, 1.95, 2.97, 3.97, 4.97];
/** Where the rail / nav jumps to for each chapter. */
const GW_JUMP = [0, 0.75, 1.97, 2.97, 3.97, 4.97];
const GW_STICK = [
  { x: -252, y: -250, r: -10, c: 'var(--teal)', i: 'couch' },
  { x: 257, y: -170, r: 12, c: 'var(--pink)', i: 'television-simple' },
  { x: -247, y: 210, r: 9, c: 'var(--orange)', i: 'bicycle' },
  { x: 252, y: 280, r: -14, c: 'var(--light-blue)', i: 't-shirt' },
];
/** Desktop phone sizing: nav height, gap above/below the phone, max scale (1 = 410×864). */
const NAV_H = 64, PHONE_GAP = 56, PHONE_MAX = 1.0;
/** Sticker tile size in px (keep in sync with .gzw-sticker in site.css). */
const STICKER = 92;
const GW_DREAM = [
  { top: '#e4e9f8', base: '#f1f2f6', c: ['#c3d0f4', '#a9b2ee', '#b7a6ea', '#dfe6f8'] },
  { top: '#e2f3ee', base: '#f1f6f4', c: ['#bfe8dc', '#a6dccd', '#c7e3f2', '#e3f4ee'] },
  { top: '#fbeee6', base: '#faf4f1', c: ['#f8d3c4', '#f4bfae', '#f6d9e4', '#fbe9df'] },
  { top: '#f6e7f1', base: '#f8f2f6', c: ['#f1c6dc', '#dcbdf0', '#f6d3e6', '#f3e3f2'] },
  { top: '#edf5e4', base: '#f4f8ef', c: ['#cfe8b9', '#b9dfb0', '#e3efbf', '#eef6e1'] },
  { top: '#fbf3df', base: '#fbf8ef', c: ['#f7e3a8', '#f4cf9c', '#f9e9c4', '#fbf3dc'] },
];
const GW_ICONS = ['cards', 'hand-tap', 'chat-circle-dots', 'credit-card', 'star'];

function GwRail({ idx, go, narrow }: { idx: number; go: (q: number) => void; narrow: boolean }) {
  const dc = GW_DREAM[idx] || GW_DREAM[0];
  const a = Math.max(0, idx - 1), S = narrow ? 48 : 56, G = narrow ? 10 : 14, d = a * (S + G);
  const t = `translateX(${d}px)`;
  return (
    <div className={'gzw-rail gzw-liquid' + (idx === 0 ? ' off' : '')} style={{ '--s': S + 'px', '--g': G + 'px', '--gzw-t1': dc.c[0], '--gzw-t2': dc.c[1] }}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id="gzw-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
          <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" />
        </filter>
      </svg>
      <div className="gzw-goo" aria-hidden="true">
        {['head', 'mid', 'tail', 'drip'].map((k) => <span key={k} className={'gzw-drop ' + k} style={{ transform: t }}></span>)}
      </div>
      {GW_CH.map((c, i) => {
        const label = c.word.replace('.', '');
        return (
          <button key={c.word} className={'gzw-ico' + (a === i && idx > 0 ? ' on' : '')} onClick={() => go(GW_JUMP[i + 1])} aria-label={label} title={label}>
            <i className={'ph' + (a === i ? '-fill' : '') + ' ph-' + GW_ICONS[i]}></i>
          </button>
        );
      })}
    </div>
  );
}

function GwSound({ idx }: { idx: number }) {
  // Sound is on by default (as in the design). Browsers only start audio after the
  // visitor's first click/tap/keypress, so the first swoosh plays after that.
  const [on, setOn] = useState(true);
  const prev = useRef(idx);
  useEffect(() => { setSoundPref(true); }, []);
  useEffect(() => {
    // Browsers only allow audio after a user gesture.
    const unlock = () => { if (on) void ensureAC().resume(); };
    // Several events, because browsers differ in which one counts as a "user gesture"
    // (iOS Safari only unlocks audio on touchend/click, not touchstart).
    const evs = ['pointerdown', 'pointerup', 'mousedown', 'click', 'keydown', 'touchstart', 'touchend'] as const;
    evs.forEach((e) => addEventListener(e, unlock));
    return () => evs.forEach((e) => removeEventListener(e, unlock));
  }, [on]);
  useEffect(() => {
    if (idx !== prev.current) { if (on) swoosh(idx < prev.current, idx); prev.current = idx; }
  }, [idx, on]);
  const toggle = () => {
    const n = !on;
    setOn(n);
    setSoundPref(n);
    dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: n }));
    if (n) void ensureAC().resume().then(() => swoosh(false, idx));
    else void currentAC()?.suspend();
  };
  return (
    <button className="gzw-sound" onClick={toggle} aria-pressed={on} aria-label={on ? 'Mute swipe sounds' : 'Turn on swipe sounds'} title={on ? 'Sound on' : 'Sound off'}>
      <i className={'ph ph-speaker-' + (on ? 'high' : 'slash')}></i>
    </button>
  );
}

const GW_LANGS = [['ENG', 'English'], ['FRA', 'Français'], ['SPA', 'Español'], ['CHI', '中文']] as const;

function GwLang() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState('ENG');
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('pointerdown', off); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', off); removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="gzw-lang" ref={ref}>
      <button className="gzw-lang-btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <i className="ph ph-globe"></i><span>{lang}</span><i className={'ph ph-caret-down gzw-lang-caret' + (open ? ' up' : '')}></i>
      </button>
      {open && (
        <ul className="gzw-lang-menu" role="listbox">
          {GW_LANGS.map(([k, l]) => (
            <li key={k} role="option" aria-selected={k === lang} className={k === lang ? 'on' : ''} onClick={() => { setLang(k); setOpen(false); }}>
              <span className="gzw-lang-k">{k}</span><span>{l}</span>{k === lang && <i className="ph ph-check"></i>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function GwFooter() {
  return (
    <footer className="gzw-foot">
      <div className="gzw-foot-in">
        <div className="gzw-foot-main">
          <div className="gzw-foot-brand"><img src="/assets/swipas-logo-white.svg" alt="Swipas" style={{ height: 34, width: 'auto', display: 'block' }} /></div>
          <p className="gzw-foot-legal">Connecting buyers and sellers near you</p>
          <div className="gzw-foot-badges">{['Licence badge', 'Partner badge', 'Security badge'].map((b) => <span key={b} className="gzw-foot-badge">{b}</span>)}</div>
          <div className="gzw-foot-copy">© Swipas, 2026. All rights reserved.</div>
        </div>
        <nav className="gzw-foot-links" aria-label="Footer">{['Press', 'Safety centre', 'Prohibited items', 'Terms', 'Privacy'].map((l) => <a key={l} href="#">{l}</a>)}</nav>
        <div className="gzw-foot-contact">
          <address>12 Admiralty Way,<br />Lekki Phase 1, Lagos, Nigeria.</address>
          <a href="mailto:hello@swipas.app">hello@swipas.app</a>
          <a href="tel:+2348000000000">+234 800 000 0000</a>
          <div className="gzw-foot-social">
            {[['instagram-logo', 'Instagram'], ['tiktok-logo', 'TikTok'], ['x-logo', 'X'], ['facebook-logo', 'Facebook']].map(([i, l]) => <a key={i} href="#" aria-label={l}><i className={'ph ph-' + i}></i></a>)}
          </div>
        </div>
      </div>
      <div className="gzw-foot-mark" aria-hidden="true" onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--mx', e.clientX - r.left + 'px');
        e.currentTarget.style.setProperty('--my', e.clientY - r.top + 'px');
      }}>
        <span className="base" style={{ width: 1200, height: 295 }}>Swipas</span><span className="glow">Swipas</span>
      </div>
    </footer>
  );
}

export interface GwSiteProps {
  /** true: pre-launch waitlist page. false: live page with app-store links. */
  wait: boolean;
  /** Called once after the first render (used to dismiss the loader). */
  onReady?: () => void;
}

export default function GwSite({ wait, onReady }: GwSiteProps) {
  useEffect(() => { onReady?.(); }, [onReady]);
  const CTA = wait ? 'Join waitlist' : 'Start swiping';
  const story = useRef<HTMLElement>(null);
  const [p, setP] = useState(0);
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));

  // p = how many viewport heights we've scrolled into the story section (0..6).
  useEffect(() => {
    let raf = 0;
    const read = () => { raf = 0; const el = story.current; if (!el) return; setP(gwCl(-el.getBoundingClientRect().top / innerHeight, 0, 6)); };
    const onS = () => { if (!raf) raf = requestAnimationFrame(read); };
    const onR = () => { setVp({ w: innerWidth, h: innerHeight }); onS(); };
    addEventListener('scroll', onS, { passive: true }); addEventListener('resize', onR); read();
    return () => { removeEventListener('scroll', onS); removeEventListener('resize', onR); cancelAnimationFrame(raf); };
  }, []);

  const go = (q: number) => {
    const el = story.current; if (!el) return;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY + q * innerHeight + 2, behavior: 'smooth' });
  };
  const toEnd = () => {
    const el = document.getElementById('get');
    if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 64, behavior: 'smooth' });
  };

  const narrow = vp.w <= 900;
  const colRef = useRef<HTMLDivElement>(null);
  const [cb, setCb] = useState(0);
  useEffect(() => {
    const el = colRef.current; if (!el) return;
    const m = () => setCb(el.offsetTop + el.offsetHeight);
    m();
    const ro = new ResizeObserver(m); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const s = narrow
    ? Math.max(0.3, Math.min(1, (vp.h - (cb || 470) - 32) / 864, (vp.w - 48) / 410))
    : Math.max(0.4, Math.min(PHONE_MAX, (vp.h - NAV_H - 2 * PHONE_GAP) / 864));
  let idx = 0;
  GW_AT.forEach((a, i) => { if (p >= a) idx = i; });
  const W = 410 * s, H = 864 * s;
  // Desktop: centre the phone in the space below the nav. The grid's padding (136px top,
  // 24px bottom) is sized for the copy column, so pull the phone up and let it use
  // negative margins when it is taller than the grid row.
  const rowH = vp.h - 160, overflow = narrow ? 0 : Math.max(0, H - rowH);
  const phoneboxPos = narrow ? {} : { top: -(136 - 24 - NAV_H) / 2, marginBlock: -overflow / 2 };
  const h = gwEo(gwSeg(p, 0.15, 0.9)) || 0;
  const cls = (i: number) => 'gzw-ch' + (i === idx ? '' : ' off' + (i < idx ? ' past' : ''));
  const dream = GW_DREAM[idx];

  return (
    <div className="gzw">
      <div className="gzw-navwrap">
        <NavBar
          style={{ background: 'transparent' }}
          brand={<img src="/assets/swipas-logo.svg" alt="Swipas" style={{ height: 24, width: 'auto', display: 'block' }} />}
          links={narrow ? [] : ['How it works', 'Sell']}
          cta={CTA}
          onCta={toEnd}
          globe={<GwLang />}
          onNav={(l) => (l === 'home' ? scrollTo({ top: 0, behavior: 'smooth' }) : l === 'How it works' ? go(GW_JUMP[1]) : l === 'Safety' ? go(GW_JUMP[4]) : toEnd())}
        />
      </div>
      <section className="gzw-story" ref={story}>
        <div className="gzw-stage">
          <div className="gzw-dream" aria-hidden="true" style={{ '--gzw-top': dream.top, '--gzw-base': dream.base }}>
            <span style={{ background: dream.c[0], width: '58vw', height: '46vh', left: '-12vw', top: '-14vh' }}></span>
            <span style={{ background: dream.c[1], width: '44vw', height: '42vh', right: '-10vw', top: '-6vh', animationDelay: '-7s', animationDuration: '26s' }}></span>
            <span style={{ background: dream.c[2], width: '30vw', height: '48vh', left: '38%', top: '4vh', animationDelay: '-13s', animationDuration: '30s' }}></span>
            <span style={{ background: dream.c[3], width: '52vw', height: '30vh', left: '-6vw', top: '38vh', animationDelay: '-4s', animationDuration: '24s' }}></span>
            <span className="streak" style={{ left: '32%', top: '-10vh' }}></span>
          </div>
          <div className="gzw-inner">
            <div className="gzw-copycol" ref={colRef}>
              <GwRail idx={idx} go={go} narrow={narrow} />
              <GwSound idx={idx} />
              <div className="gzw-copy">
                <div className={cls(0)}>
                  <h1 className="gzw-word">Gone in <span style={{ whiteSpace: 'nowrap' }}>24 hours.</span></h1>
                  <p className="gzw-body">Swipe deals nearby. Every listing ends in 24 hours.</p>
                  <div className="gzw-btns">
                    <Button variant="dark" onClick={toEnd}>{CTA}</Button>
                    <Button variant="outline-light" onClick={() => go(GW_JUMP[1])}>How it works</Button>
                  </div>
                </div>
                {GW_CH.map((c, i) => (
                  <div key={c.word} className={cls(i + 1)}>
                    <h2 className="gzw-word">{c.word}</h2>
                    <h3 className="gzw-sub">{c.sub}</h3>
                    <p className="gzw-body">{c.body}</p>
                    {i === 4 && <Button variant="dark" onClick={toEnd}>{CTA}</Button>}
                  </div>
                ))}
              </div>
            </div>
            <div className="gzw-phonebox" style={{ width: W, height: H, ...phoneboxPos }}>
              {GW_STICK.map((k) => (
                <span key={k.i} className="gzw-sticker" style={{ background: k.c, left: W / 2 + k.x * s - STICKER / 2, top: H / 2 + k.y * s - STICKER / 2, opacity: 1 - h, transform: `translate(${-k.x * s * h}px, ${-k.y * s * h}px) rotate(${k.r * (1 + 2 * h)}deg) scale(${s * (1 - 0.6 * h)})` }}>
                  <i className={'ph-fill ph-' + k.i}></i>
                </span>
              ))}
              <div className="gzw-phone" style={{ transform: `scale(${s})` }}><GwPhone p={p} /></div>
            </div>
            <div className="gzw-cue" style={{ opacity: 1 - gwSeg(p, 0, 0.3) }}>
              <i className="ph ph-arrow-down"></i><span style={{ fontSize: 15, whiteSpace: 'nowrap' }}>Scroll to explore</span>
            </div>
          </div>
        </div>
      </section>
      {wait ? (
        <GwWaitlist />
      ) : (
        <section className="gzw-close" id="get">
          <h2>Start swiping.</h2>
          <p>New listings every day. Each one gone in 24 hours.</p>
          <div className="gzw-tiles"><DownloadTile store="apple" /><DownloadTile store="google" /></div>
        </section>
      )}
      <GwFooter />
    </div>
  );
}
