'use client';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { GZ_H, GZ_ME, gzLeft, type Item, type Seller } from '@/lib/data';

/** Phosphor icon. */
export function Ic({ n, fill, s, style }: { n: string; fill?: boolean; s?: number; style?: CSSProperties }) {
  return <i className={(fill ? 'ph-fill' : 'ph') + ' ph-' + n} style={{ fontSize: s, ...style }}></i>;
}

/** Current time, ticking every second. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export const gzTint = (hue: number, k = 0) => ({ bg: `oklch(${0.93 - k * 0.025} 0.035 ${hue})`, ink: `oklch(0.52 0.12 ${hue})` });

/** Fallback when a listing has no image: its category icon on the tinted background. */
function NoImage({ item, size }: { item: Item; size?: number }) {
  return (
    <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Ic n={item.icon || 'image'} s={size} />
    </span>
  );
}

export function Photo({ item, idx = 0, children, style, className }: { item: Item; idx?: number; children?: ReactNode; style?: CSSProperties; className?: string }) {
  const t = gzTint(item.hue, idx);
  return (
    <div className={'gz-photo' + (className ? ' ' + className : '')} style={{ background: t.bg, color: t.ink, ...style }}>
      {item.img ? <img className="gz-ph-img" src={item.img} alt={item.title} /> : <NoImage item={item} size={64} />}
      {children}
    </div>
  );
}

export function Thumb({ item, size = 64, dim }: { item: Item; size?: number; dim?: boolean }) {
  const t = gzTint(item.hue);
  return (
    <div className="gz-thumb" style={{ width: size, height: size, background: t.bg, color: t.ink, fontSize: size * 0.4, opacity: dim ? 0.45 : 1 }}>
      <Ic n={item.icon || 'image'} />
      {item.img && <img className="gz-ph-img" src={item.img} alt="" />}
    </div>
  );
}

const PHOTO_KEY = 'gz-me-photo';
export function useMyPhoto() {
  const [src, setSrc] = useState('');
  useEffect(() => {
    const read = () => {
      try { setSrc(localStorage.getItem(PHOTO_KEY) || ''); } catch { setSrc(''); }
    };
    read();
    addEventListener(PHOTO_KEY, read);
    return () => removeEventListener(PHOTO_KEY, read);
  }, []);
  return src;
}

export const gzSetMyPhoto = (v: string | null) => {
  try {
    if (v) localStorage.setItem(PHOTO_KEY, v);
    else localStorage.removeItem(PHOTO_KEY);
  } catch {
    return false;
  }
  dispatchEvent(new Event(PHOTO_KEY));
  return true;
};

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const ini = name.split(' ').map((p) => p[0]).join('').slice(0, 2);
  const mine = useMyPhoto(), src = name === GZ_ME.name ? mine : '';
  return (
    <div className="gz-av" style={{ width: size, height: size, fontSize: size * 0.36, overflow: 'hidden', flexShrink: 0 }}>
      {src ? <img src={src} alt="" onError={() => gzSetMyPhoto(null)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : ini}
    </div>
  );
}

/** Time-left label; turns orange in the final 3 hours. */
export function Left({ exp, now, pill }: { exp: number; now: number; pill?: boolean }) {
  const ms = exp - now, txt = gzLeft(exp, now), warn = ms > 0 && ms < 3 * GZ_H;
  if (pill) return <span className={'gz-pill' + (warn ? ' warn' : '')}><Ic n="timer" s={14} />{txt}</span>;
  return <span style={{ color: ms <= 0 ? 'var(--stone)' : warn ? 'var(--warning)' : 'var(--text-secondary)' }}>{txt}</span>;
}

export function SellerLine({ s, compact }: { s: Seller; compact?: boolean }) {
  return (
    <div className="gz-row" style={{ gap: 10 }}>
      <Avatar name={s.name} size={compact ? 28 : 36} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="gz-row gz-sm" style={{ gap: 4, fontWeight: 600 }}>
          {s.name}
          {s.verified && <Ic n="seal-check" fill s={16} style={{ color: 'var(--blue-link)' }} />}
          {s.pro && <span className="gz-badge" style={{ height: 18, fontSize: 11, padding: '0 6px' }}>Pro</span>}
        </div>
        {!compact && <div className="gz-cap gz-mute">{s.rating} rating · {s.sales} sales · {s.reply}</div>}
      </div>
    </div>
  );
}

export function Sheet({ onClose, children, title }: { onClose: () => void; children: ReactNode; title?: string }) {
  return (
    <>
      <div className="gz-scrim" onClick={onClose}></div>
      <div className="gz-sheet">
        <div className="gz-grab"></div>
        {title && (
          <div className="gz-between" style={{ padding: '4px 20px 8px', alignItems: 'center' }}>
            <h3 className="gz-display" style={{ margin: 0, fontSize: 22 }}>{title}</h3>
            <button className="gz-iconbtn" style={{ width: 36, height: 36, fontSize: 18, background: 'rgba(25,28,31,.08)' }} onClick={onClose} aria-label="Close"><Ic n="x" /></button>
          </div>
        )}
        <div className="gz-sheet-body">{children}</div>
      </div>
    </>
  );
}

export const GZ_TABS = [
  { id: 'discover', label: 'Discover', icon: 'cards' },
  { id: 'saved', label: 'Saved', icon: 'heart' },
  { id: 'sell', label: 'Sell', icon: 'plus-circle' },
  { id: 'inbox', label: 'Inbox', icon: 'chat-circle' },
  { id: 'profile', label: 'Profile', icon: 'user-circle' },
] as const;
export type TabId = (typeof GZ_TABS)[number]['id'];

export function TabBar({ platform, tab, setTab, badges }: { platform: 'ios' | 'md'; tab: TabId; setTab: (t: TabId) => void; badges: Partial<Record<TabId, number>> }) {
  const ios = platform === 'ios';
  const ai = GZ_TABS.findIndex((x) => x.id === tab);
  const [wave, setWave] = useState({ n: 0, o: ai });
  useEffect(() => { setWave((w) => (w.o === ai ? w : { n: w.n + 1, o: ai })); }, [ai]);
  return (
    <nav className={ios ? 'gz-tabs-ios' : 'gz-tabs-md'}>
      {GZ_TABS.map((t) => {
        const on = tab === t.id, b = badges[t.id];
        const anim = wave.n === 0 || !on ? undefined : 'gzGrow 220ms var(--ease-out) both';
        const icon = <span key={wave.n} style={{ position: 'relative', display: 'flex', animation: anim, transformOrigin: '50% 80%' }}><Ic n={t.icon} fill={on} />{b ? <span className="gz-dot">{b}</span> : null}</span>;
        if (t.id === 'sell') return (
          <button key={t.id} className={'gz-sell-tab' + (on ? ' on' : '')} onClick={() => setTab(t.id)} aria-label="Sell">
            <span className="gz-sell-pill" key={wave.n} style={{ animation: anim }}><Ic n="plus" s={22} /></span>
          </button>
        );
        return (
          <button key={t.id} className={on ? 'on' : ''} onClick={() => setTab(t.id)}>
            {ios ? icon : <span className="ind" key={on ? 'on' + wave.n : 'off'} style={on && wave.n ? { animation: 'gzPill 200ms var(--ease-out) both' } : undefined}>{icon}</span>}
            {t.label}
          </button>
        );
      })}
    </nav>
  );
}

export function Header({ title, left, right, sub }: { title: string; left?: ReactNode; right?: ReactNode; sub?: string }) {
  return (
    <div className="gz-head">
      {left}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h1 className="gz-title">{title}</h1>
        {sub && <div className="gz-cap gz-mute">{sub}</div>}
      </div>
      {right}
    </div>
  );
}
