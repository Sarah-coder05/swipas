'use client';
// The 404 page (design: Swipas App Prototype (11)). The "0" in 404 is a listing timer that runs
// out and gets stamped Expired, then refills and gets stamped Sold next time round.
import { useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import Link from 'next/link';
import { GwpShell } from './parts';
import { useT } from '@/lib/i18n';
import './not-found.css';

const START = 7, HOLD = 2600, R = 90, C = 2 * Math.PI * R;
const p2 = (n: number) => String(n).padStart(2, '0');
const hms = (s: number) => `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}`;

function NfRing({ onOut }: { onOut: () => void }) {
  const t = useT().notFound;
  const [p, setP] = useState(1);
  const [out, setOut] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0, hold: ReturnType<typeof setTimeout> | undefined, t0: number | null = null;
    setOut(false); setP(1);
    const step = (ts: number) => {
      if (t0 == null) t0 = ts + 900;
      const k = Math.max(0, 1 - Math.max(0, ts - t0) / (START * 1000));
      setP(k);
      if (k > 0) raf = requestAnimationFrame(step);
      else { setOut(true); onOut(); hold = setTimeout(() => setN((x) => x + 1), HOLD); }
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); clearTimeout(hold); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  const sold = n % 2 === 1;
  return (
    <span className={'nf-ring' + (p < 0.45 ? ' low' : '') + (out ? ' out' : '') + (p === 1 && n > 0 ? ' refill' : '')} aria-hidden="true">
      <svg viewBox="0 0 200 200"><circle className="trk" cx="100" cy="100" r={R} /><circle className="arc" cx="100" cy="100" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - p)} /></svg>
      {!out && <span className="nf-time" key={'t' + n}>{hms(Math.ceil(p * START))}<small>{t.left}</small></span>}
      {out && <span className={'nf-stamp' + (sold ? ' sold' : '')} key={'s' + n}>{sold ? t.sold : t.expired}</span>}
    </span>
  );
}

function NfFoot() {
  const f = useT().foot;
  return (
    <footer className="nf-foot"><div className="nf-foot-in">
      <span>© 2026 Swipas. {f.tag}.</span>
      <nav aria-label="Footer"><Link href="/safety">{f.links.safety}</Link><Link href="/terms">{f.links.terms}</Link><Link href="/about">{f.links.about}</Link></nav>
    </div></footer>
  );
}

export function NotFound() {
  const t = useT().notFound;
  const [shake, setShake] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const move = (e: MouseEvent<HTMLElement>) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    setTilt({ x: ((e.clientX - r.left) / r.width - 0.5) * 16, y: ((e.clientY - r.top) / r.height - 0.5) * 12 });
  };
  return (
    <GwpShell foot={<NfFoot />}>
      <div className="nf-band">
        <div className="gzw-dream" aria-hidden="true">
          <span style={{ background: '#c3d0f4', width: '58vw', height: '46vh', left: '-12vw', top: '-14vh' }}></span>
          <span style={{ background: '#a9b2ee', width: '44vw', height: '42vh', right: '-10vw', top: '-6vh', animationDelay: '-7s', animationDuration: '26s' }}></span>
          <span style={{ background: '#b7a6ea', width: '30vw', height: '48vh', left: '38%', top: '4vh', animationDelay: '-13s', animationDuration: '30s' }}></span>
          <span style={{ background: '#dfe6f8', width: '52vw', height: '30vh', left: '-6vw', top: '38vh', animationDelay: '-4s', animationDuration: '24s' }}></span>
          <span className="streak" style={{ left: '32%', top: '-10vh' }}></span>
        </div>
        <section className="nf-hero" onMouseMove={move} onMouseLeave={() => setTilt({ x: 0, y: 0 })}>
          <div className={'nf-digits' + (shake ? ' nf-shake' : '')} style={{ transform: `translate(${tilt.x}px,${tilt.y}px)` }} role="img" aria-label="404">
            <span className="nf-d" style={{ '--i': 0, '--r': '-8deg' } as CSSProperties}>4</span>
            <NfRing onOut={() => { setShake(false); setTimeout(() => setShake(true), 20); }} />
            <span className="nf-d" style={{ '--i': 2, '--r': '8deg' } as CSSProperties}>4</span>
          </div>
          <div className="nf-copy">
            <h1 className="nf-h1 nf-in" style={{ '--dl': '.3s' } as CSSProperties}>{t.h1}</h1>
            <p className="nf-sub nf-in" style={{ '--dl': '.4s' } as CSSProperties}>{t.sub}</p>
            <div className="nf-in" style={{ '--dl': '.7s' } as CSSProperties}>
              <Link className="nf-btn" href="/"><i className="ph ph-arrow-left"></i>{t.back}</Link>
            </div>
          </div>
        </section>
      </div>
    </GwpShell>
  );
}
