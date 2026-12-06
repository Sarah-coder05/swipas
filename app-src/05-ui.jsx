const { useState, useEffect, useRef, useMemo, useCallback } = React;

function Ic({ n, fill, s, style }) {
  return <i className={(fill ? 'ph-fill' : 'ph') + ' ph-' + n} style={{ fontSize: s, ...style }}></i>;
}
function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return now;
}
const gzTint = (hue, k = 0) => ({ bg: `oklch(${0.93 - k * 0.025} 0.035 ${hue})`, ink: `oklch(0.52 0.12 ${hue})` });

const gzSlotId = (item, idx = 0) => item.slots && item.slots.length ? item.slots[idx % item.slots.length] : `ph-${item.id}-${idx}`;
function Photo({ item, idx = 0, children, style, className }) {
  const t = gzTint(item.hue, idx), sid = gzSlotId(item, idx);
  return (
    <div className={'gz-photo' + (className ? ' ' + className : '')} style={{ background: t.bg, color: t.ink, ...style }}>
      {item.imgs && item.imgs.length ? <img className="gz-ph-img" src={item.imgs[idx % item.imgs.length]} alt={item.title} /> : item.img && (idx === 0 || !item.photos || item.photos < 2) ? <img className="gz-ph-img" src={item.img} alt={item.title} /> : <image-slot key={sid} id={sid} shape="rect" placeholder={item.title ? `${item.title}, photo ${idx + 1}` : `Photo ${idx + 1}`}></image-slot>}
      {children}
    </div>
  );
}
function Thumb({ item, size = 64, dim }) {
  const t = gzTint(item.hue), sid = gzSlotId(item, 0);
  return (
    <div className="gz-thumb" style={{ width: size, height: size, background: t.bg, color: t.ink, fontSize: typeof size === 'number' ? size * 0.4 : 24, opacity: dim ? 0.45 : 1 }}>
      <Ic n={item.icon || 'image'} />
      {item.img ? <img className="gz-ph-img" src={item.img} alt="" /> : <image-slot key={sid} id={sid} shape="rect" placeholder=" "></image-slot>}
    </div>
  );
}
function useMyPhoto() {
  const [src, setSrc] = useState(() => localStorage.getItem('gz-me-photo') || '');
  useEffect(() => { const h = () => setSrc(localStorage.getItem('gz-me-photo') || ''); addEventListener('gz-me-photo', h); return () => removeEventListener('gz-me-photo', h); }, []);
  return src;
}
const gzSetMyPhoto = (v) => { try { if (v) localStorage.setItem('gz-me-photo', v); else localStorage.removeItem('gz-me-photo'); } catch (_) { return false; } dispatchEvent(new Event('gz-me-photo')); return true; };
function Avatar({ name, size = 36 }) {
  const ini = name.split(' ').map((p) => p[0]).join('').slice(0, 2);
  const mine = useMyPhoto(), src = name === GZ_ME.name ? mine : '';
  return <div className="gz-av" style={{ width: size, height: size, fontSize: size * 0.36, overflow: 'hidden', flexShrink: 0 }}>{src ? <img src={src} alt="" onError={() => gzSetMyPhoto(null)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : ini}</div>;
}
function Left({ exp, now, pill }) {
  const ms = exp - now, txt = gzLeft(exp, now), warn = ms > 0 && ms < 3 * GZ_H;
  if (pill) return <span className={'gz-pill' + (warn ? ' warn' : '')}><Ic n="timer" s={14} />{txt}</span>;
  return <span style={{ color: ms <= 0 ? 'var(--stone)' : warn ? 'var(--warning)' : 'var(--text-secondary)' }}>{txt}</span>;
}
function SellerLine({ s, compact }) {
  return (
    <div className="gz-row" style={{ gap: 10 }}>
      <Avatar name={s.name} size={compact ? 28 : 36} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="gz-row gz-sm" style={{ gap: 4, fontWeight: 600 }}>
          {s.name}
          {s.verified && <Ic n="seal-check" fill s={16} style={{ color: 'var(--blue-link)' }} />}
          {s.pro && <span className="gz-badge" style={{ height: 18, fontSize: 11, padding: '0 6px' }}>Pro</span>}
        </div>
        {!compact && <div className="gz-cap gz-mute">{gzRatingText(s) + (s.rating && s.reply ? ' · ' + s.reply : '')}</div>}
      </div>
    </div>
  );
}
/** "4.8 rating · 3 sales", or "New on Swipas" before anyone has rated them. */
function gzRatingText(p) {
  if (!p) return 'New on Swipas';
  const sales = p.sales ? `${p.sales} ${p.sales === 1 ? 'sale' : 'sales'}` : '';
  return p.rating ? `${p.rating} rating${sales ? ' · ' + sales : ''}` : 'New on Swipas' + (sales ? ' · ' + sales : '');
}
function Sheet({ onClose, children, title, stack }) {
  const sh = useRef(null), sc = useRef(null), body = useRef(null), g = useRef(null), drag = useRef(false), [out, setOut] = useState(false);
  const close = () => { if (out) return; setOut(true); const el = sh.current; if (el) { const desk = el.closest('.gzx:not(.m)'); if (desk) { el.style.transition = 'transform 240ms cubic-bezier(0.32,0.72,0,1), opacity 200ms ease-out'; el.style.transform = 'translateY(24px) scale(.96)'; el.style.opacity = 0; } else { el.style.transition = 'transform 260ms cubic-bezier(0.32,0.72,0,1)'; el.style.transform = 'translateY(100%)'; } } if (sc.current) { sc.current.style.transition = 'opacity 260ms'; sc.current.style.opacity = 0; } setTimeout(onClose, 250); };
  const down = (e) => { if (out || e.button > 0 || e.target.closest('input,textarea,select')) return; const inBody = body.current && body.current.contains(e.target); if (inBody && body.current.scrollTop > 0) return; g.current = { y: e.clientY, t: Date.now(), dy: 0, on: false, inBody, id: e.pointerId }; };
  const move = (e) => { const s = g.current; if (!s) return; const dy = e.clientY - s.y; if (!s.on) { if (Math.abs(dy) < 6) return; if (dy < 0 && s.inBody) { g.current = null; return; } s.on = true; try { sh.current.setPointerCapture(s.id); } catch (er) {} sh.current.style.transition = 'none'; }
    const h = sh.current.offsetHeight; s.dy = Math.max(0, dy); const ty = dy >= 0 ? h * (1 - 1 / (dy * 0.85 / h + 1)) : -18 * (1 - 1 / (-dy / 60 + 1)); sh.current.style.transform = `translateY(${ty}px)`; sh.current.style.transformOrigin = 'bottom'; if (sc.current) sc.current.style.opacity = 1 - Math.min(1, Math.max(0, ty) / h) * 0.9; };
  const up = () => { const s = g.current; g.current = null; if (!s || !s.on) return; drag.current = true; setTimeout(() => { drag.current = false; }, 0); const v = s.dy / Math.max(1, Date.now() - s.t); if (s.dy > sh.current.offsetHeight * 0.28 || v > 0.6) { close(); return; }
    sh.current.style.transition = 'transform 520ms cubic-bezier(0.34,1.56,0.64,1)'; sh.current.style.transform = 'translateY(0)'; if (sc.current) { sc.current.style.transition = 'opacity 320ms'; sc.current.style.opacity = 1; } };
  const clickCap = (e) => { if (drag.current) { e.stopPropagation(); e.preventDefault(); } };
  return (
    <>
      <div className={'gz-scrim' + (stack ? ' stack' : '')} ref={sc} onClick={close}></div>
      <div className={'gz-sheet' + (stack ? ' stack' : '')} ref={sh} role="dialog" aria-modal="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={clickCap} onKeyDown={(e) => { if (e.key === 'Escape') close(); }} style={{ touchAction: 'pan-y' }}>
        <button className="gz-grab" onClick={close} aria-label="Drag down or tap to close" style={{ border: 0, padding: 0, cursor: 'grab' }}></button>
        {title && <div className="gz-between" style={{ padding: '4px 20px 8px', alignItems: 'center', cursor: 'grab' }}>
          <h3 className="gz-display" style={{ margin: 0, fontSize: 22 }}>{title}</h3>
          <button className="gz-iconbtn" style={{ width: 36, height: 36, fontSize: 18, background: 'rgba(25,28,31,.08)' }} onClick={close} aria-label="Close"><Ic n="x" /></button>
        </div>}
        <div className="gz-sheet-body" ref={body} style={{ overscrollBehavior: 'contain' }}>{typeof children === 'function' ? children(close) : children}</div>
      </div>
    </>
  );
}
function Toast({ t, onAct }) {
  if (!t) return null;
  return (
    <div className="gz-toast" key={t.k}>
      {t.icon && <Ic n={t.icon} fill s={20} />}
      <span style={{ flex: 1 }}>{t.msg}</span>
      {t.act && <button className="act" onClick={onAct}>{t.act}</button>}
    </div>
  );
}
const GZ_TABS = [
  { id: 'discover', label: 'Discover', icon: 'cards' },
  { id: 'saved', label: 'Saved', icon: 'heart' },
  { id: 'sell', label: 'Sell', icon: 'plus-circle' },
  { id: 'inbox', label: 'Inbox', icon: 'chat-circle' },
  { id: 'profile', label: 'Profile', icon: 'user-circle' },
];
function TabBar({ platform, tab, setTab, badges }) {
  const ios = platform === 'ios';
  const [wave, setWave] = useState({ n: 0, o: GZ_TABS.findIndex((x) => x.id === tab) });
  const ai = GZ_TABS.findIndex((x) => x.id === tab);
  useEffect(() => { setWave((w) => w.o === ai ? w : { n: w.n + 1, o: ai }); }, [ai]);
  return (
    <nav className={ios ? 'gz-tabs-ios' : 'gz-tabs-md'}>
      {GZ_TABS.map((t, i) => {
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
function Header({ title, left, right, sub }) {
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
Object.assign(window, { useMyPhoto, gzSetMyPhoto, gzSlotId, useState, useEffect, useRef, useMemo, useCallback, Ic, useNow, gzTint, Photo, Thumb, Avatar, Left, SellerLine, Sheet, Toast, TabBar, Header, GZ_TABS });

// The Swipas logo. Through December (Nigeria's date) it wears a Santa hat on the "S", like the website.
const GZ_XMAS = new Date().toLocaleString('en-GB', { timeZone: 'Africa/Lagos', month: 'numeric' }) === '12';
function GzLogo({ h = 22, white, style }) {
  return (
    <span className="gz-logo" style={{ position: 'relative', display: 'inline-block', lineHeight: 0, ...style }}>
      <img src={gzAsset(white ? 'assets/swipas-logo-white.svg' : 'assets/swipas-logo.svg')} alt="Swipas" style={{ height: h, width: 'auto', display: 'block' }} />
      {GZ_XMAS && <svg className="gz-hat" viewBox="0 0 64 48" aria-hidden="true" focusable="false" style={{ width: h * 1.25, left: -h * 0.3, top: -h * 0.55 }}>
        <path d="M7 36 C8 21 20 10 36 9 C46 8.5 54 11.5 57.5 16.5 C50 15.5 45 19 43.5 25 L45 35 Z" fill="#c92a37" />
        <path d="M36 9 C46 8.5 54 11.5 57.5 16.5 C51 14 45 15 41 19 C40 14 38 11 36 9 Z" fill="#000" opacity=".14" />
        <rect x="2" y="29.5" width="47" height="12" rx="6" transform="rotate(-6 25 35.5)" fill="#fff" stroke="#dedee6" strokeWidth="1" />
        <circle cx="57.5" cy="17" r="6" fill="#fff" stroke="#dedee6" strokeWidth="1" />
      </svg>}
    </span>
  );
}
