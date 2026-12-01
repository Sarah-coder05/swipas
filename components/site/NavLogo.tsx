'use client';
// The Swipas logo in the website's top bar. Through December it wears a Santa hat on the "S"
// (Nigeria's date decides, so it switches on 1 December and off after the 31st by itself).
import { useEffect, useState } from 'react';

const isDecember = () => new Date().toLocaleString('en-GB', { timeZone: 'Africa/Lagos', month: 'numeric' }) === '12';

function SantaHat() {
  return (
    <svg className="gw-hat" viewBox="0 0 64 48" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="gw-hat-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e8414f" />
          <stop offset="1" stopColor="#a8141f" />
        </linearGradient>
      </defs>
      <path d="M7 36 C8 21 20 10 36 9 C46 8.5 54 11.5 57.5 16.5 C50 15.5 45 19 43.5 25 L45 35 Z" fill="url(#gw-hat-red)" />
      <path d="M36 9 C46 8.5 54 11.5 57.5 16.5 C51 14 45 15 41 19 C40 14 38 11 36 9 Z" fill="#000" opacity=".12" />
      <rect x="2" y="29.5" width="47" height="12" rx="6" transform="rotate(-6 25 35.5)" fill="#fff" stroke="#dedee6" strokeWidth="1" />
      <circle cx="57.5" cy="17" r="6" fill="#fff" stroke="#dedee6" strokeWidth="1" />
    </svg>
  );
}

export function NavLogo() {
  const [hat, setHat] = useState(false);
  useEffect(() => { setHat(isDecember()); }, []);
  return (
    <span className="gw-navlogo">
      <img src="/assets/swipas-logo.svg" alt="Swipas" width={103} height={24} style={{ height: 24, width: 'auto', display: 'block' }} />
      {hat && <SantaHat />}
    </span>
  );
}
