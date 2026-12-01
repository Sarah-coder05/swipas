// Swipas offline screen (design: Swipas App Prototype (8), 20 Nov 2026).
// Built by scripts/build-app.mjs into:
//   mobile/www/offline.html  the phone app shows it when it can't reach www.swipas.com
//                            (capacitor.config.json "errorPath"); <body data-mode="app">
//   public/offline.html      the website's service worker (public/sw.js) shows it when a
//                            page is opened with no internet; <body data-mode="web">
import * as React from 'react';
import { createRoot } from 'react-dom/client';

const MODE = document.body.dataset.mode === 'app' ? 'app' : 'web';
const APP_URL = 'https://www.swipas.com/app-live';
/** Small file used to test the connection (never cached). */
const PING = MODE === 'app' ? 'https://www.swipas.com/robots.txt' : '/robots.txt';

const OF_ITEMS = [
  { img: 'washer-samsung', title: 'Samsung washer', price: 180000 },
  { img: 'sneakers-court', title: 'Court sneakers', price: 28000 },
  { img: 'ac-hisense', title: 'Hisense AC', price: 210000 },
  { img: 'slides-navy', title: 'Navy slides', price: 9000 },
  { img: 'clogs-suede', title: 'Suede clogs', price: 18000 },
  { img: 'tv-lg50', title: 'LG 50″ UHD TV', price: 240000 },
  { img: 'clogs-boston', title: 'Boston clogs', price: 22000 },
];
const ofNaira = (n) => '₦' + Math.round(n).toLocaleString('en-NG');
const ofImg = (k) => `/assets/listings/${k}.jpg`;
const OF_LOGO = '/assets/swipas-logo-white.svg';
// December: a Santa hat on the logo, like the website and app (Nigeria's date).
const OF_XMAS = new Date().toLocaleString('en-GB', { timeZone: 'Africa/Lagos', month: 'numeric' }) === '12';
function OfHat({ className }) {
  if (!OF_XMAS) return null;
  return (
    <svg className={'of-hat ' + className} viewBox="0 0 64 48" aria-hidden="true" focusable="false">
      <path d="M7 36 C8 21 20 10 36 9 C46 8.5 54 11.5 57.5 16.5 C50 15.5 45 19 43.5 25 L45 35 Z" fill="#c92a37" />
      <path d="M36 9 C46 8.5 54 11.5 57.5 16.5 C51 14 45 15 41 19 C40 14 38 11 36 9 Z" fill="#000" opacity=".14" />
      <rect x="2" y="29.5" width="47" height="12" rx="6" transform="rotate(-6 25 35.5)" fill="#fff" stroke="#dedee6" strokeWidth="1" />
      <circle cx="57.5" cy="17" r="6" fill="#fff" stroke="#dedee6" strokeWidth="1" />
    </svg>
  );
}
const OF_RETRY = 8;

/** true if www.swipas.com answers within 6 seconds. */
async function ping() {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    await fetch(PING + '?t=' + Date.now(), { cache: 'no-store', mode: MODE === 'app' ? 'no-cors' : 'same-origin', signal: ctrl.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

/** Retries every OF_RETRY seconds (and as soon as the phone says it's back online). */
function useConnection() {
  const [status, setStatus] = React.useState('offline');
  const [left, setLeft] = React.useState(OF_RETRY);
  const [fails, setFails] = React.useState(0);
  const busy = React.useRef(false);
  const check = React.useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setStatus('checking');
    // Keep "Checking" on screen long enough to read, even when the answer is instant.
    const [ok] = await Promise.all([ping(), new Promise((r) => setTimeout(r, 1300))]);
    busy.current = false;
    if (ok) setStatus('online');
    else { setStatus('offline'); setLeft(OF_RETRY); setFails((f) => f + 1); }
  }, []);
  React.useEffect(() => {
    if (status !== 'offline') return;
    const id = setInterval(() => setLeft((l) => { if (l <= 1) { clearInterval(id); check(); return 0; } return l - 1; }), 1000);
    return () => clearInterval(id);
  }, [status, fails, check]);
  React.useEffect(() => {
    addEventListener('online', check);
    return () => removeEventListener('online', check);
  }, [check]);
  return { status, left, fails, retry: check };
}

/** Back online: the app reopens Swipas; the website reloads the page the visitor asked for. */
const resume = () => { if (MODE === 'app') location.href = APP_URL; else location.reload(); };

function OfHero({ status, left, fails, retry }) {
  const off = status !== 'online';
  return (
    <div className="of-hero">
      <div className="of-pile" key={off ? 'off' : 'on'}>
        {OF_ITEMS.slice(0, 3).map((it, i) => (
          <div key={it.img} className={'of-pile-card ' + (off ? 'of-drop' : 'of-hop')} style={{ '--i': i, '--r': [-12, 6, 14][i] + 'deg', '--x': [-70, 0, 70][i] + 'px' }}>
            <img src={ofImg(it.img)} alt="" />
          </div>
        ))}
        <div className={'of-signal ' + (status === 'checking' ? 'of-checking' : '') + (off ? '' : ' of-on')}>
          <i className={off ? 'ph ph-wifi-slash' : 'ph ph-wifi-high'}></i>
        </div>
        {!off && <div className="of-stamp">Back online</div>}
      </div>
      <h1 className="of-h1">{off ? 'You’re offline. Your deals aren’t.' : 'And we’re back.'}</h1>
      <p className="of-sub">{off ? 'Every 24-hour timer keeps running. Swipe a few for fun while we reconnect.' : 'Happy swiping.'}</p>
      <div className="of-actions" key={fails} style={{ animation: fails ? 'of-shake .45s' : 'none' }}>
        {off ? (
          <button className="of-btn of-btn-dark" disabled={status === 'checking'} onClick={retry}>
            {status === 'checking' ? <><span className="of-spin"></span>Checking</> : <><i className="ph ph-arrow-clockwise"></i>Try again</>}
          </button>
        ) : (
          <button className="of-btn of-btn-dark" onClick={resume}><i className="ph ph-hand-swipe-right"></i>Start swiping</button>
        )}
        {off && <span className="of-meta" aria-live="polite">{status === 'checking' ? 'Looking for a connection…' : `Retrying in ${left}s`}{fails > 0 && status !== 'checking' ? ` · tried ${fails}×` : ''}</span>}
      </div>
      {off && <div className="of-bar"><div className="of-bar-fill" key={fails + '-' + (status === 'checking')} style={{ animationDuration: status === 'checking' ? '0s' : OF_RETRY + 's' }}></div></div>}
    </div>
  );
}

/** Memory game: peek at three pairs of deals, watch them shuffle, then match them. */
function OfMatch() {
  const N = 3, COLS = 3, ROWS = 2;
  const pickItems = (prev = []) => { const pool = OF_ITEMS.filter((it) => !prev.includes(it.img)); const src = pool.length >= N ? pool : OF_ITEMS; return [...src].sort(() => Math.random() - 0.5).slice(0, N); };
  const deal = (prev) => pickItems(prev).flatMap((it, i) => [{ id: i * 2, k: i, ...it }, { id: i * 2 + 1, k: i, ...it }]);
  const [cards, setCards] = React.useState(() => deal());
  const [pos, setPos] = React.useState(() => cards.map((_, i) => i));
  const [phase, setPhase] = React.useState('peek');
  const [open, setOpen] = React.useState([]);
  const [done, setDone] = React.useState([]);
  const [moves, setMoves] = React.useState(0);
  const [round, setRound] = React.useState(0);
  const [pop, setPop] = React.useState(null);
  React.useEffect(() => {
    setPhase('peek'); setOpen([]); setDone([]); setMoves(0);
    const ts = [setTimeout(() => setPhase('close'), 2200), setTimeout(() => setPhase('swap'), 2800)];
    for (let s = 0; s < 4; s++) ts.push(setTimeout(() => setPos((p) => {
      const a = [...p];
      for (let j = 0; j < 2; j++) { const x = Math.floor(Math.random() * a.length), y = Math.floor(Math.random() * a.length); [a[x], a[y]] = [a[y], a[x]]; }
      return a;
    }), 2900 + s * 480));
    ts.push(setTimeout(() => setPhase('play'), 2900 + 4 * 480 + 200));
    return () => ts.forEach(clearTimeout);
  }, [round]);
  const flip = (c) => {
    if (phase !== 'play' || open.length === 2 || open.includes(c.id) || done.includes(c.k)) return;
    const o = [...open, c.id];
    setOpen(o);
    if (o.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = o.map((id) => cards.find((x) => x.id === id));
      if (a.k === b.k) {
        setTimeout(() => { setDone((d) => { const nd = [...d, a.k]; if (nd.length === N) setPhase('won'); return nd; }); setOpen([]); setPop({ k: a.k, t: Date.now() }); }, 380);
      } else setTimeout(() => setOpen([]), 850);
    }
  };
  const up = (c) => phase === 'peek' || phase === 'won' || open.includes(c.id) || done.includes(c.k);
  const hint = { peek: 'Memorise the cards…', close: 'Closing…', swap: 'Swapping…', play: 'Tap two cards to find a match', won: `All matched in ${moves} moves` }[phase];
  const again = () => { setCards((c) => deal(c.map((x) => x.img))); setPos((p) => p.map((_, i) => i)); setRound((r) => r + 1); };
  return (
    <div className="of-game">
      <div className="of-game-head">
        <span><b>Match the deals.</b> {hint}</span>
        <span className="of-score">{done.length}/{N} · {moves} moves</span>
      </div>
      <div className={'of-board' + (phase === 'swap' ? ' is-swapping' : '')}>
        {cards.map((c, i) => {
          const p = pos[i], col = p % COLS, row = Math.floor(p / COLS);
          const matched = done.includes(c.k);
          return (
            <button key={round + '-' + c.id} className={'of-mc' + (up(c) ? ' is-up' : '') + (matched ? ' is-matched' : '') + (pop && pop.k === c.k ? ' is-pop' : '')}
              style={{ left: `calc(${col} * (100% + 12px) / ${COLS})`, top: `calc(${row} * (100% + 12px) / ${ROWS})`, '--d': (i * 0.03) + 's' }} onClick={() => flip(c)} aria-label={up(c) ? c.title : 'Hidden card'}>
              <span className="of-mc-in">
                <span className="of-mc-back"><span className="of-mc-logo"><img src={OF_LOGO} alt="Swipas" draggable="false" /><OfHat className="card" /></span><span className="of-mc-24">24h</span></span>
                <span className="of-mc-front"><img src={ofImg(c.img)} alt="" draggable="false" /><em>{ofNaira(c.price)}</em></span>
              </span>
            </button>
          );
        })}
        {phase === 'won' && <div className="of-win"><div className="of-win-stamp">Matched!</div><button className="of-btn of-btn-dark" onClick={again}><i className="ph ph-shuffle"></i>Play again</button></div>}
      </div>
    </div>
  );
}

function OfflineView() {
  const conn = useConnection();
  const wide = MODE === 'web';
  const view = (
    <div className={'of-view ' + (wide ? 'of-wide' : 'of-narrow') + ' is-' + conn.status}>
      <div className="of-glow" aria-hidden="true"><span className="g1"></span><span className="g2"></span><span className="g3"></span></div>
      <OfHero {...conn} />
      <div className="of-panel"><OfMatch /></div>
    </div>
  );
  if (!wide) return view;
  const on = conn.status === 'online';
  return (
    <div className="of-web">
      <div className="of-site-nav"><span className="of-navlogo"><img src={OF_LOGO} alt="Swipas" /><OfHat className="nav" /></span><span className={'of-net ' + (on ? 'ok' : '')}>{on ? 'Online' : 'Offline'}</span></div>
      {view}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<OfflineView />);
