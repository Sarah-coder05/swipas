'use client';
// Through December the Swipas logo wears a Santa hat on the "S", everywhere it appears.
// Nigeria's date decides, so it switches on 1 December and off after the 31st by itself.
// (The phone app and app.swipas.com have their own copy: GzLogo in app-src/05-ui.jsx.)
import { useEffect, useState, type CSSProperties } from 'react';

const isDecember = () => new Date().toLocaleString('en-GB', { timeZone: 'Africa/Lagos', month: 'numeric' }) === '12';

/** True in December. Decided after the page loads, so the server and browser agree. */
export function useDecember() {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(isDecember()); }, []);
  return on;
}

/** The hat itself. Position it with `style` (it's absolutely placed over the "S"). */
export function SantaHat({ style, className = '' }: { style?: CSSProperties; className?: string }) {
  return (
    <svg className={'gw-hat ' + className} viewBox="0 0 64 48" aria-hidden="true" focusable="false" style={style}>
      <path d="M7 36 C8 21 20 10 36 9 C46 8.5 54 11.5 57.5 16.5 C50 15.5 45 19 43.5 25 L45 35 Z" fill="#c92a37" />
      <path d="M36 9 C46 8.5 54 11.5 57.5 16.5 C51 14 45 15 41 19 C40 14 38 11 36 9 Z" fill="#000" opacity=".14" />
      <rect x="2" y="29.5" width="47" height="12" rx="6" transform="rotate(-6 25 35.5)" fill="#fff" stroke="#dedee6" strokeWidth="1" />
      <circle cx="57.5" cy="17" r="6" fill="#fff" stroke="#dedee6" strokeWidth="1" />
    </svg>
  );
}

/** The Swipas logo image, `h` pixels tall, with the December hat sized to match. */
export function HatLogo({ h, white, alt = 'Swipas', style }: { h: number; white?: boolean; alt?: string; style?: CSSProperties }) {
  const dec = useDecember();
  return (
    <span className="gw-hatlogo" style={style}>
      <img src={white ? '/assets/swipas-logo-white.svg' : '/assets/swipas-logo.svg'} alt={alt} width={Math.round(h * 4.28)} height={h} loading={white ? 'lazy' : undefined} style={{ height: h, width: 'auto', display: 'block' }} />
      {dec && <SantaHat style={{ width: h * 1.25, left: -h * 0.3, top: -h * 0.55 }} />}
    </span>
  );
}
