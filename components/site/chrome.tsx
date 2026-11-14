'use client';
// Shared site chrome: the language picker in the top bar and the footer. Used by the
// homepage (GwSite) and the info pages (About, Press, Safety, …).
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export const FOOT_LINKS = [
  ['About', '/about'],
  ['Press', '/press'],
  ['Safety centre', '/safety'],
  ['Prohibited items', '/prohibited'],
  ['Terms', '/terms'],
  ['Privacy', '/privacy'],
] as const;

const GW_LANGS = [['ENG', 'English'], ['FRA', 'Français'], ['SPA', 'Español'], ['CHI', '中文']] as const;

export function GwLang() {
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

export function GwFooter() {
  return (
    <footer className="gzw-foot">
      <div className="gzw-foot-in">
        <div className="gzw-foot-main">
          <div className="gzw-foot-brand"><img src="/assets/swipas-logo-white.svg" alt="Swipas" style={{ height: 34, width: 'auto', display: 'block' }} /></div>
          <p className="gzw-foot-legal">Connecting buyers and sellers near you</p>
          <div className="gzw-foot-badges">{['Licence badge', 'Partner badge', 'Security badge'].map((b) => <span key={b} className="gzw-foot-badge">{b}</span>)}</div>
          <div className="gzw-foot-copy">© Swipas, 2026. All rights reserved.</div>
        </div>
        <nav className="gzw-foot-links" aria-label="Footer">{FOOT_LINKS.map(([l, h]) => <Link key={l} href={h}>{l}</Link>)}</nav>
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
