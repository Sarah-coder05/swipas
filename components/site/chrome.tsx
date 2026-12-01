'use client';
// Shared site chrome: the language picker in the top bar and the footer. Used by the
// homepage (GwSite) and the info pages (About, Press, Safety, …).
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { LANGS, useLang, useT } from '@/lib/i18n';
import { HatLogo, SantaHat, useDecember } from './SantaHat';

/** Swipas social accounts: [icon, name, link]. */
export const SOCIALS = [
  ['instagram-logo', 'Instagram', 'https://www.instagram.com/swipas_24hr/'],
  ['tiktok-logo', 'TikTok', 'https://www.tiktok.com/@swipas_24hr'],
  ['x-logo', 'X', 'https://x.com/Swipas_24hr'],
  ['facebook-logo', 'Facebook', 'https://www.facebook.com/profile.php?id=61596453635015'],
] as const;

/** Footer pages: [text key, address]. The visible names come from the current language. */
export const FOOT_LINKS = [
  ['about', '/about'],
  ['press', '/press'],
  ['safety', '/safety'],
  ['prohibited', '/prohibited'],
  ['terms', '/terms'],
  ['privacy', '/privacy'],
] as const;

export function GwLang() {
  const [open, setOpen] = useState(false);
  const { lang, setLang } = useLang();
  const t = useT();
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
      <button className="gzw-lang-btn" aria-haspopup="listbox" aria-expanded={open} aria-label={t.nav.language} onClick={() => setOpen((o) => !o)}>
        <i className="ph ph-globe"></i><span>{lang}</span><i className={'ph ph-caret-down gzw-lang-caret' + (open ? ' up' : '')}></i>
      </button>
      {open && (
        <ul className="gzw-lang-menu" role="listbox">
          {LANGS.map(([k, l]) => (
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
  const t = useT();
  return (
    <footer className="gzw-foot">
      <div className="gzw-foot-in">
        <div className="gzw-foot-main">
          <Link className="gzw-foot-brand" href="/" aria-label="Swipas home" onClick={(e) => {
            // Already on the homepage: glide back to the top instead of reloading.
            if (location.pathname !== '/') return;
            e.preventDefault();
            if (location.hash) history.replaceState(null, '', '/');
            scrollTo({ top: 0, behavior: 'smooth' });
          }}><HatLogo h={34} white /></Link>
          <p className="gzw-foot-legal">{t.foot.tag}</p>
          <div className="gzw-foot-copy">{t.foot.copy}</div>
        </div>
        <nav className="gzw-foot-links" aria-label="Footer">{FOOT_LINKS.map(([k, h]) => <Link key={k} href={h}>{t.foot.links[k]}</Link>)}</nav>
        <div className="gzw-foot-contact">
          <address>{t.foot.address[0]}<br />{t.foot.address[1]}</address>
          <a href="mailto:support@swipas.com">support@swipas.com</a>
          {/* Phone hidden until we have a real number: <a href="tel:+2348000000000">+234 800 000 0000</a> */}
          <div className="gzw-foot-social">
            {SOCIALS.map(([i, l, h]) => <a key={i} href={h} target="_blank" rel="noopener noreferrer" aria-label={'Swipas on ' + l}><i className={'ph ph-' + i}></i></a>)}
          </div>
        </div>
      </div>
      <FootMark />
    </footer>
  );
}

/** The big "Swipas" at the bottom. Its shine only runs while it's on screen (it repaints every frame). */
function FootMark() {
  const ref = useRef<HTMLDivElement>(null);
  const dec = useDecember();
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle('run', e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
      <div ref={ref} className="gzw-foot-mark" aria-hidden="true" onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--mx', e.clientX - r.left + 'px');
        e.currentTarget.style.setProperty('--my', e.clientY - r.top + 'px');
      }}>
        <span className="base"><span className="gzw-foot-s">S{dec && <SantaHat className="gzw-foot-hat" />}</span>wipas</span><span className="glow">Swipas</span>
      </div>
  );
}
