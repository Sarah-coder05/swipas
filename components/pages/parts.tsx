'use client';
// Building blocks shared by the info pages: page shell (top bar + footer), coloured hero,
// animated icon stack, cards and photo placeholders.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { NavBar } from '../ds';
import { GwFooter, GwLang } from '../site/chrome';
import { GWP_LOOK, type Look } from '@/lib/pages-data';
import { useT } from '@/lib/i18n';
// Info-page styles load only on the info pages (not the homepage).
import '@/app/styles/pages.css';

/** Website page frame: the top bar, the page, and the footer (`foot` swaps in a different one). */
export function GwpShell({ children, foot }: { children: ReactNode; foot?: ReactNode }) {
  const t = useT().nav;
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const r = () => setNarrow(innerWidth <= 900);
    r(); addEventListener('resize', r);
    return () => removeEventListener('resize', r);
  }, []);
  const home = (h = '') => { location.href = '/' + h; };
  return (
    <div className="gwp">
      <div className="gzw-navwrap">
        <NavBar
          brand={<img src="/assets/swipas-logo.svg" alt="Swipas" width={103} height={24} style={{ height: 24, width: 'auto', display: 'block' }} />}
          links={narrow ? [] : [t.how, t.sell]}
          cta={t.join}
          onCta={() => home('#get')}
          globe={<GwLang />}
          onNav={(l) => home(l === 'home' ? '' : l === t.how ? '#how' : '#get')}
        />
      </div>
      <main>{children}</main>
      {foot ?? <GwFooter />}
    </div>
  );
}

/** The little stack of icon cards in the hero that swipes left/right every 2 seconds. */
function GwpSwipe({ items }: { items: [string, string][] }) {
  const [n, setN] = useState(0), [out, setOut] = useState(false);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let t2: ReturnType<typeof setTimeout>;
    const t = setInterval(() => { setOut(true); t2 = setTimeout(() => { setN((v) => v + 1); setOut(false); }, 520); }, 2000);
    return () => { clearInterval(t); clearTimeout(t2); };
  }, []);
  const len = items.length, dir = n % 2 ? -1 : 1;
  return (
    <div className="gwp-stks" aria-hidden="true">
      {items.map(([ic, c], i) => {
        const pos = (i - (n % len) + len) % len;
        let tr: string, op = 1;
        if (pos === 0 && out) { tr = `translate(${dir * 150}%, -4%) rotate(${dir * 22}deg)`; op = 0; }
        else { const e = out ? pos - 1 : pos; tr = `translateY(${e * 18}px) scale(${1 - e * 0.07})`; op = e > 2 ? 0 : 1; }
        return (
          <span key={ic} className={'gwp-stk' + (pos === 0 ? ' top' : '')} style={{ background: c, transform: tr, opacity: op, zIndex: len - pos }}>
            <i className={'ph-fill ph-' + ic}></i>
            {pos === 0 && <b className={'gwp-stamp ' + (dir > 0 ? 'r' : 'l')} style={{ opacity: out ? 1 : 0 }}><i className={'ph-bold ph-' + (dir > 0 ? 'heart' : 'x')}></i></b>}
          </span>
        );
      })}
    </div>
  );
}

export function GwpHead({ look, title, lede, meta, children, pre, noStack, below }: {
  look: Look; title: string; lede?: string; meta?: ReactNode; children?: ReactNode; pre?: ReactNode; noStack?: boolean; below?: ReactNode;
}) {
  const L = GWP_LOOK[look], d = L.d;
  return (
    <header className="gwp-hero" style={{ '--gzw-top': d.top, '--gzw-base': d.base } as CSSProperties}>
      <div className="gzw-dream" aria-hidden="true">
        <span style={{ background: d.c[0], width: '58vw', height: '46vh', left: '-12vw', top: '-14vh' }}></span>
        <span style={{ background: d.c[1], width: '44vw', height: '42vh', right: '-10vw', top: '-6vh', animationDelay: '-7s', animationDuration: '26s' }}></span>
        <span style={{ background: d.c[2], width: '30vw', height: '48vh', left: '38%', top: '4vh', animationDelay: '-13s', animationDuration: '30s' }}></span>
        <span style={{ background: d.c[3], width: '52vw', height: '30vh', left: '-6vw', top: '38vh', animationDelay: '-4s', animationDuration: '24s' }}></span>
        <span className="streak" style={{ left: '32%', top: '-10vh' }}></span>
      </div>
      <div className={'gwp-wrap gwp-hero-in' + (noStack ? ' solo' : '')}>
        <div className="gwp-hero-copy">
          {pre}
          <h1 className="gwp-h1">{title}</h1>
          {lede && <p className="gwp-lede">{lede}</p>}
          {meta && <div className="gwp-meta">{meta}</div>}
          {children}
        </div>
        {!noStack && <GwpSwipe items={L.k} />}
      </div>
      {below}
    </header>
  );
}

export function GwpCard({ icon, title, body, no, items, tint }: { icon: string; title: string; body?: string; no?: boolean; items?: string[]; tint?: string }) {
  return (
    <div className={'gwp-card' + (no ? ' no' : '')}>
      <span className="gwp-ico" style={tint ? { background: tint, color: '#fff' } : undefined}><i className={'ph ph-' + icon}></i></span>
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {items && <ul className="gwp-list">{items.map((t) => <li key={t}><i className="ph-bold ph-check"></i><span>{t}</span></li>)}</ul>}
    </div>
  );
}

/** Stand-in for a photo (the design has empty photo slots): a soft colour with an icon or initials. */
export function GwpPh({ bg, icon, text, color }: { bg: string; icon?: string; text?: string; color?: string }) {
  return (
    <span className="gwp-ph" style={{ background: bg, color: color || 'rgba(25,28,31,.35)' }}>
      {icon ? <i className={'ph-fill ph-' + icon}></i> : <b>{text}</b>}
    </span>
  );
}

