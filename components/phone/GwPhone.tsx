'use client';
// The animated phone on the landing page. Everything is driven by `p`, the scroll
// progress through the story section (0..6, one unit per viewport height).
import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { GZ_CATS, GZ_SELLERS, gzFind, gzNaira } from '@/lib/data';
import { gwCl, gwEi, gwEo, gwSeg } from '@/lib/anim';
import { Avatar, Header, Ic, Left, Photo, Sheet, TabBar, Thumb, useNow } from '../ui';
import { DetailSheet, SwipeCard } from '../discover';
import { IOSStatusBar } from './IOSStatusBar';

const GW_DESK = gzFind('desk');
const GW_DECK = ['chair', 'bike', 'desk', 'tv', 'books'].map(gzFind);
const GW_SWIPES = [{ a: 1.05, d: -1 }, { a: 1.35, d: -1 }, { a: 1.65, d: 1 }];
const GW_SL = 0.28;
const GW_MINUS = [3.12, 3.17, 3.22, 3.27, 3.32];
const GW_STARS = [5.12, 5.18, 5.24, 5.3, 5.36];
const GW_TAGS = [5.45, 5.5, 5.55];
const GW_TAPS: { p: number; sel: string }[] = [
  { p: 1.97, sel: '.gz-tabs-ios button:nth-child(2)' },
  { p: 2.24, sel: '[data-tap="desk"]' },
  { p: 2.95, sel: '.gz-sheet .gz-btn.primary' },
  ...GW_MINUS.map((p) => ({ p, sel: '[data-tap="minus"]' })),
  { p: 3.37, sel: '[data-tap="send"]' },
  { p: 4.15, sel: '[data-tap="chk0"]' },
  { p: 4.22, sel: '[data-tap="chk1"]' },
  { p: 4.3, sel: '[data-tap="transfer"]' },
  { p: 4.94, sel: '[data-tap="rate"]' },
  ...GW_STARS.map((p, i) => ({ p, sel: `[data-tap="star${i + 1}"]` })),
  ...GW_TAGS.map((p, i) => ({ p, sel: `[data-tap="tag${i}"]` })),
  { p: 5.86, sel: '[data-tap="post"]' },
];

const noop = () => {};

function GwHand({ side, vis, closed }: { side: 'left' | 'right'; vis: number; closed: boolean }) {
  const r = side === 'right';
  return (
    <div className={'gz-hand ' + side} style={{ transform: `translateX(${r ? -vis : vis}px)` }}>
      <span className="gz-palm" style={{ color: r ? 'var(--success)' : 'var(--danger)', transform: `rotate(${r ? -90 : 90}deg)${r ? '' : ' scaleX(-1)'}` }}>
        <span key={closed ? 'c' : 'o'} style={{ display: 'flex', animation: closed ? 'gzClench 180ms ease-out both' : undefined }}><Ic n={closed ? 'hand-grabbing' : 'hand'} fill s={96} /></span>
      </span>
    </div>
  );
}

function GwDiscover({ p, now }: { p: number; now: number }) {
  let done = 0;
  let cur: { t: number; d: number } | null = null;
  for (let i = 0; i < GW_SWIPES.length; i++) {
    const s = GW_SWIPES[i];
    if (p >= s.a + GW_SL) done = i + 1;
    else { if (p >= s.a) cur = { t: (p - s.a) / GW_SL, d: s.d }; break; }
  }
  const top = GW_DECK[done], next = GW_DECK[done + 1];
  let x = 0, vis = 0, closed = false;
  if (cur) {
    const { t, d } = cur;
    if (t < 0.45) x = d * 120 * gwEo(t / 0.45);
    else if (t < 0.55) x = d * (120 + ((t - 0.45) / 0.1) * 8);
    else x = d * (128 + 620 * gwEi((t - 0.55) / 0.45));
    vis = t < 0.18 ? 0 : t < 0.45 ? 82 * gwEo((t - 0.18) / 0.27) : t < 0.55 ? 82 : 82 - (Math.abs(x) - 128);
    closed = t >= 0.45;
  }
  const drag = { x, y: 0, active: true };
  const so = gwCl(x / 110), po = gwCl(-x / 110);
  return (
    <>
      <div className="gz-dream" aria-hidden="true">
        <span style={{ background: '#c3d0f4', width: 340, height: 220, left: -80, top: -40 }}></span>
        <span style={{ background: '#a9b2ee', width: 260, height: 200, right: -60, top: 10, animationDelay: '-5s' }}></span>
        <span style={{ background: '#b7a6ea', width: 170, height: 240, left: '46%', top: 40, animationDelay: '-9s' }}></span>
        <span className="streak" style={{ left: '30%', top: -20 }}></span>
        <span style={{ background: '#dfe6f8', width: 300, height: 140, left: -40, top: 190, animationDelay: '-3s' }}></span>
      </div>
      <div className="gz-head">
        <div style={{ flex: 1, display: 'flex' }}><img src="/assets/swipas-logo.svg" alt="Swipas" width={94} height={22} style={{ height: 22, width: 'auto', display: 'block' }} /></div>
        <span className="gz-loc"><Ic n="map-pin" fill s={16} />Wuse 2 · 5 km</span>
        <span className="gz-iconbtn"><Ic n="sliders-horizontal" /></span>
      </div>
      <div className="gz-chips" style={{ paddingBottom: 24 }}>
        {GZ_CATS.map((c) => <span key={c} className={'gz-chip' + (c === 'All' ? ' on' : '')}>{c}</span>)}
      </div>
      <div className="gz-deck">
        {next && <SwipeCard key={next.id} item={next} now={now} drag={drag} behindP={gwCl(Math.abs(x) / 120)} />}
        {top && <SwipeCard key={top.id} item={top} now={now} top drag={drag} photo={0} />}
        {cur && <GwHand side={cur.d > 0 ? 'right' : 'left'} vis={vis} closed={closed} />}
      </div>
      <div className="gz-actions">
        <span className="gz-act sm"><Ic n="arrow-counter-clockwise" /></span>
        <span className="gz-act md" style={{ color: 'var(--danger)', transform: `scale(${1 + 0.1 * po})` }}><Ic n="x" /></span>
        <span className="gz-act lg"><Ic n="hand-coins" /></span>
        <span className="gz-act md" style={{ color: 'var(--success)', transform: `scale(${1 + 0.1 * so})` }}><Ic n="heart" fill /></span>
        <span className="gz-act sm"><Ic n="info" /></span>
      </div>
      <div className="gz-hint" style={{ opacity: p < 1.05 ? 1 : 0 }}>Swipe right to save, left to pass, up to make an offer</div>
    </>
  );
}

function GwSaved({ now }: { now: number }) {
  const rows = [GW_DESK, gzFind('pot')];
  return (
    <div className="gz-body">
      <Header title="Saved" sub="2 items, both still available" />
      <div className="gz-list">
        {rows.map((it, i) => (
          <div key={it.id} className="gz-li" data-tap={i === 0 ? 'desk' : undefined} style={i === 0 ? { animation: 'gzRise 300ms var(--ease-out)' } : undefined}>
            <Thumb item={it} size={64} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{it.title}</div>
              <div className="gz-sm" style={{ marginTop: 2 }}>{gzNaira(it.price)}</div>
              <div className="gz-cap"><Left exp={it.exp} now={now} /></div>
            </div>
            <Ic n="heart" fill s={22} style={{ color: 'var(--success)' }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function GwOffer({ p, now }: { p: number; now: number }) {
  const n = GW_MINUS.filter((t) => p >= t + 0.008).length, amt = GW_DESK.price - n * 1000;
  return (
    <Sheet onClose={noop} title="Make an offer">
      <div className="gz-row" style={{ gap: 12 }}>
        <Thumb item={GW_DESK} size={52} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{GW_DESK.title}</div>
          <div className="gz-cap gz-mute">Asking {gzNaira(GW_DESK.price)} · <Left exp={GW_DESK.exp} now={now} /></div>
        </div>
      </div>
      <div className="gz-row" style={{ justifyContent: 'space-between', margin: '28px 0 12px' }}>
        <span className="gz-iconbtn" data-tap="minus" style={{ width: 52, height: 52 }}><Ic n="minus" /></span>
        <div key={amt} className="gz-display" style={{ fontSize: 48, lineHeight: 1, letterSpacing: '-0.48px', animation: n ? 'gzPop 200ms ease-out' : undefined }}>{gzNaira(amt)}</div>
        <span className="gz-iconbtn" style={{ width: 52, height: 52 }}><Ic n="plus" /></span>
      </div>
      <div className="gz-cap" style={{ textAlign: 'center', minHeight: 18, color: 'var(--success)', fontWeight: 600 }}>{n ? `${gzNaira(n * 1000)} under asking` : ''}</div>
      <div className="gz-label" style={{ marginTop: 20, marginBottom: 8 }}>Add a note</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {['I can collect today', 'Can we meet this afternoon?'].map((m, i) => <span key={m} className={'gz-opt' + (i === 0 ? ' on' : '')}><span className="gz-radio"></span><span className="gz-sm">{m}</span></span>)}
      </div>
      <div className="gz-row gz-cap gz-mute" style={{ margin: '20px 0 16px', alignItems: 'flex-start' }}><Ic n="shield-check" s={18} style={{ flexShrink: 0 }} />You pay in person at a public meetup. Swipas will never ask you to pay in advance.</div>
      <span className="gz-btn primary block" data-tap="send">Send offer</span>
    </Sheet>
  );
}

function GwChat({ p, now }: { p: number; now: number }) {
  const s = GZ_SELLERS.ada, rise: CSSProperties = { animation: 'gzRise 300ms var(--ease-out)' };
  const acc = p >= 3.58, res = p >= 3.86;
  const typing = (p >= 3.5 && p < 3.58) || (p >= 3.72 && p < 3.78);
  return (
    <div className="gz-full">
      <div className="gz-head" style={{ borderBottom: '1px solid var(--hairline-light)' }}>
        <span className="gz-iconbtn"><Ic n="caret-left" /></span>
        <Avatar name={s.name} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="gz-row" style={{ gap: 4, fontWeight: 600 }}>{s.name}<Ic n="seal-check" fill s={16} style={{ color: 'var(--blue-link)' }} /></div>
          <div className="gz-cap gz-mute">{typing ? 'Typing…' : s.reply}</div>
        </div>
        <span className="gz-iconbtn"><Ic n="dots-three" /></span>
      </div>
      <div className="gz-row" style={{ padding: '12px 16px', gap: 12, borderBottom: '1px solid var(--hairline-light)' }}>
        <Thumb item={GW_DESK} size={44} />
        <div style={{ flex: 1, minWidth: 0 }}><div className="gz-sm" style={{ fontWeight: 600 }}>{GW_DESK.title}</div><div className="gz-cap gz-mute">{gzNaira(GW_DESK.price)} · <Left exp={GW_DESK.exp} now={now} /></div></div>
        <span key={res ? 'r' : acc ? 'a' : 'p'} className={'gz-badge' + (res ? ' cobalt' : acc ? ' ok' : '')} style={{ animation: 'gzPop 240ms ease-out' }}>{res ? 'Reserved' : acc ? 'Accepted' : 'Offer sent'}</span>
      </div>
      <div className="gz-body" data-autoscroll="1" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 16 }}>
        <div className="gz-offer" style={rise}>
          <div className="gz-between" style={{ alignItems: 'center' }}><span className="gz-sm gz-mute">Your offer</span><span className="gz-display" style={{ fontSize: 24 }}>{gzNaira(40000)}</span></div>
          {acc ? <div className="gz-cap" style={{ color: 'var(--success)', fontWeight: 600 }}>Accepted by Ada</div> : <div className="gz-cap gz-mute">Waiting for Ada to respond</div>}
        </div>
        {p >= 3.45 && <div className="gz-msg me" style={rise}>I can collect today</div>}
        {p >= 3.58 && <div className="gz-msg them" style={rise}>Deal. I&apos;m moving on Friday so today is perfect.</div>}
        {p >= 3.65 && <div className="gz-msg me" style={rise}>Jabi Lake Mall main entrance, 2 pm?</div>}
        {p >= 3.78 && <div className="gz-msg them" style={rise}>See you there. I&apos;ll bring the legs separately.</div>}
        {typing && <div className="gz-msg them" style={rise}><span className="gzw-typing"><i></i><i></i><i></i></span></div>}
        {res && (
          <div className="gz-offer" style={{ marginTop: 8, ...rise }}>
            <div className="gz-row"><Ic n="map-pin" fill s={20} /><div><div style={{ fontWeight: 600 }}>Jabi Lake Mall, main entrance</div><div className="gz-cap gz-mute">Today, 6:00 pm</div></div></div>
            <div className="gz-cap gz-mute">Inspect the item before you pay. Meet in daylight where possible.</div>
          </div>
        )}
      </div>
      <div className="gz-row" style={{ padding: '8px 16px 34px', borderTop: '1px solid var(--hairline-light)' }}>
        <span className="gz-input" style={{ height: 44, borderRadius: 22, display: 'flex', alignItems: 'center', color: 'var(--stone)' }}>Message</span>
        <span className="gz-iconbtn"><Ic n="paper-plane-right" fill /></span>
      </div>
    </div>
  );
}

const GW_CONF = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2, r = 110 + (i % 3) * 40;
  return { dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.8 + 60, rot: (i % 2 ? 1 : -1) * (180 + i * 20), c: ['#00a87e', '#e61e49', '#ec7e00', '#007bc2', '#b09000', '#494fdf'][i % 6] };
});

function GwPay({ p }: { p: number }) {
  const c0 = p >= 4.16, c1 = p >= 4.23, tr = p >= 4.31, k = gwEo(gwSeg(p, 4.4, 4.72)), paid = p >= 4.76;
  const chk = (on: boolean) => <span className={'gz-check' + (on ? ' on' : '')} style={{ color: '#fff' }}>{on && <Ic n="check" s={15} style={{ animation: 'gzPop 200ms ease-out' }} />}</span>;
  return (
    <div className="gz-full">
      <div className="gz-head">
        <span className="gz-iconbtn"><Ic n="caret-left" /></span>
        <div style={{ flex: 1, minWidth: 0 }}><h1 className="gz-title" style={{ fontSize: 24 }}>Meetup</h1><div className="gz-cap gz-mute">Jabi Lake Mall, main entrance · Today, 6:00 pm</div></div>
      </div>
      {!paid ? (
        <div className="gz-body" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="gz-panel gz-row" style={{ gap: 12 }}>
            <Avatar name="Ada O." size={44} />
            <div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>Ada is here</div><div className="gz-cap gz-mute">Arrived 5:58 pm</div></div>
            <span className="gz-badge ok">Live</span>
          </div>
          <div className="gz-row" style={{ gap: 12, padding: '16px 16px 0' }}>
            <Thumb item={GW_DESK} size={56} />
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{GW_DESK.title}</div><div className="gz-cap gz-mute">Agreed price</div></div>
            <div className="gz-display" style={{ fontSize: 24 }}>{gzNaira(40000)}</div>
          </div>
          <div className="gz-section">Before you pay</div>
          <div className="gz-list">
            <div className="gz-li" data-tap="chk0">{chk(c0)}<span style={{ fontSize: 15 }}>I&apos;ve inspected the sneakers</span></div>
            <div className="gz-li" data-tap="chk1">{chk(c1)}<span style={{ fontSize: 15 }}>It matches the listing</span></div>
          </div>
          <div className="gz-section">How you&apos;re paying</div>
          <div style={{ padding: '0 16px' }}>
            <div className="gz-seg"><button className={tr ? 'on' : ''} data-tap="transfer">Transfer</button><button>Cash</button></div>
            <div className="gz-cap gz-mute" style={{ marginTop: 10 }}>Pay Ada directly. Swipas doesn&apos;t hold or move your money.</div>
          </div>
          <div style={{ marginTop: 'auto', padding: '20px 16px 34px' }}>
            <div className="gzw-slide" style={{ opacity: c1 && tr ? 1 : 0.35 }}>
              <span style={{ opacity: 1 - k }}>Slide once you&apos;ve paid</span>
              <span className="gzw-knob" data-tap="knob" style={{ transform: `translateX(${k * 294}px)` }}><Ic n="arrow-right" /></span>
            </div>
          </div>
        </div>
      ) : (
        <div className="gz-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '40px 20px 34px', position: 'relative' }}>
          {GW_CONF.map((c, i) => <span key={i} className="gzw-conf" style={{ background: c.c, '--dx': c.dx + 'px', '--dy': c.dy + 'px', '--r': c.rot + 'deg', animationDelay: (i % 4) * 40 + 'ms' }}></span>)}
          <div style={{ width: 104, height: 104, borderRadius: '50%', background: 'var(--success)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'gzwPopIn 320ms var(--ease-out) both', marginTop: 40 }}><Ic n="check" s={56} /></div>
          <div className="gz-display" style={{ fontSize: 40, lineHeight: 1.2, letterSpacing: '-0.4px', marginTop: 24 }}>{gzNaira(40000)} paid</div>
          <div className="gz-sm gz-mute" style={{ marginTop: 8, maxWidth: 280 }}>Ada confirmed she got it. The sneakers are yours.</div>
          <div className="gz-panel" style={{ alignSelf: 'stretch', margin: '28px 0 0', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[['Asking price', gzNaira(45000)], ['You paid', gzNaira(40000)]].map(([a, b]) => <div key={a} className="gz-between gz-sm"><span className="gz-mute">{a}</span><span style={{ fontWeight: 600 }}>{b}</span></div>)}
            <div className="gz-between gz-sm"><span className="gz-mute">You saved</span><span style={{ fontWeight: 600, color: 'var(--success-text)' }}>{gzNaira(5000)}</span></div>
          </div>
          <span className="gz-btn primary block" data-tap="rate" style={{ marginTop: 'auto', alignSelf: 'stretch' }}>Rate Ada</span>
        </div>
      )}
    </div>
  );
}

const GW_FACE_D: { e: string[]; m: string; red?: boolean; fill?: boolean }[] = [
  { e: ['M30 40 L43 46 L30 52', 'M70 40 L57 46 L70 52'], m: 'M36 73 Q50 61 64 73' },
  { e: ['M30 45 Q37 52 44 45', 'M56 45 Q63 52 70 45'], m: 'M41 70 Q50 64 59 70' },
  { e: ['M33 47 H41', 'M59 47 H67'], m: 'M40 66 H60', red: true },
  { e: ['M30 49 Q37 41 44 49', 'M56 49 Q63 41 70 49'], m: 'M34 61 Q50 77 66 61' },
  { e: ['M30 47 Q37 39 44 47', 'M56 47 Q63 39 70 47'], m: 'M32 58 Q50 88 68 58 Z', fill: true },
];

function GwFace({ k, on, size = 58, style }: { k: number; on: boolean; size?: number; style?: CSSProperties }) {
  const d = GW_FACE_D[k], id = 'gzf' + k + (on ? 'y' : 'g');
  const ink = on ? '#6b4618' : '#6e6563';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={'gzw-face' + (on ? ' on' : '')} style={style} aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="38%" cy="30%" r="75%">
          {on ? <><stop offset="0" stopColor="#ffe27a" /><stop offset="1" stopColor="#f6bf33" /></> : <><stop offset="0" stopColor="#e6e0de" /><stop offset="1" stopColor="#c8bfbc" /></>}
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill={'url(#' + id + ')'} />
      <g className="gzw-face-eyes" stroke={ink} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none">{d.e.map((e) => <path key={e} d={e} />)}</g>
      <path className="gzw-face-mouth" d={d.m} stroke={d.red && on ? '#e8584c' : ink} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill={d.fill ? ink : 'none'} />
    </svg>
  );
}

const GW_REVIEW = 'Sneakers are spotless. Ada was right on time.';
const RATE_TAGS = ['On time', 'As described', 'Friendly', 'Easy to find'];
const RATE_LABELS = ['', 'Not great', 'Could be better', 'Okay', 'Good', 'Brilliant'];

function GwRate({ p }: { p: number }) {
  const n = GW_STARS.filter((t) => p >= t + 0.008).length;
  const ton = GW_TAGS.filter((t) => p >= t + 0.008).length;
  const txt = GW_REVIEW.slice(0, Math.floor(GW_REVIEW.length * gwSeg(p, 5.6, 5.8)));
  if (p >= 5.89) return (
    <div className="gz-full">
      <div className="gz-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '24px 20px 34px' }}>
        <div style={{ position: 'relative', alignSelf: 'stretch', height: 380, borderRadius: 20, overflow: 'hidden', display: 'flex' }}>
          <Photo item={GW_DESK} idx={0}><div className="gz-photo-top"><span className="gz-pill"><Ic n="check-circle" fill s={14} />Collected 6:12 pm</span></div></Photo>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}><span className="gz-stamp" style={{ position: 'static', fontSize: 56, padding: '6px 28px', color: 'var(--ink)', animation: 'gzwStamp 300ms var(--ease-out) both' }}>Gone</span></div>
        </div>
        <div className="gz-display" style={{ fontSize: 32, lineHeight: 1.19, letterSpacing: '-0.32px', marginTop: 24 }}>It&apos;s yours.</div>
        <div className="gz-sm gz-mute" style={{ marginTop: 6 }}>Review posted. Ada&apos;s listing is now closed.</div>
        <div style={{ marginTop: 14 }}><GwFace k={4} on size={44} style={{ width: 60, height: 64 }} /></div>
        <span className="gz-btn outline block" style={{ marginTop: 'auto', alignSelf: 'stretch' }}>Back to Discover</span>
      </div>
    </div>
  );
  return (
    <div className="gz-full">
      <div className="gz-head"><span className="gz-iconbtn"><Ic n="x" /></span><div style={{ flex: 1 }}></div></div>
      <div className="gz-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '8px 20px 34px' }}>
        <Avatar name="Ada O." size={80} />
        <div className="gz-display" style={{ fontSize: 26, lineHeight: 1.25, marginTop: 16 }}>How was it with Ada?</div>
        <div className="gz-sm gz-mute" style={{ marginTop: 4 }}>{GW_DESK.title} · {gzNaira(40000)}</div>
        <div className="gz-row" style={{ gap: 2, marginTop: 20, justifyContent: 'center' }}>
          {[1, 2, 3, 4, 5].map((i) => <span key={i + (i === n ? 'on' : '')} data-tap={'star' + i} className={'gzw-face-slot' + (i === n ? ' on' : '')}><GwFace k={i - 1} on={i === n} /></span>)}
        </div>
        <div className="gz-sm" style={{ fontWeight: 600, minHeight: 20, marginTop: 8 }}>{RATE_LABELS[n]}</div>
        <div className="gz-row" style={{ flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 20 }}>
          {RATE_TAGS.map((t, i) => <span key={t} data-tap={'tag' + i} className={'gz-chip' + (i < ton ? ' on' : '')}>{i < ton && <Ic n="check" s={14} />}{t}</span>)}
        </div>
        <div className="gz-input" style={{ height: 96, padding: 14, marginTop: 20, textAlign: 'left', fontSize: 15, lineHeight: 1.4, color: txt ? 'var(--ink)' : 'var(--stone)' }}>
          {txt || 'Add a few words (optional)'}
          {txt && txt.length < GW_REVIEW.length && <span style={{ borderRight: '2px solid var(--ink)', marginLeft: 1 }}></span>}
        </div>
        <span className="gz-btn primary block" data-tap="post" style={{ marginTop: 'auto', alignSelf: 'stretch', opacity: n ? 1 : 0.4 }}>Post review</span>
      </div>
    </div>
  );
}

export function GwPhone({ p }: { p: number }) {
  const now = useNow();
  const root = useRef<HTMLDivElement>(null), dot = useRef<HTMLDivElement>(null);
  const tab = p < 2 ? 'discover' : 'saved';

  // Sync scroll positions inside the phone and move the fake "touch" dot onto
  // whichever element is being tapped at this point in the story.
  useLayoutEffect(() => {
    const r = root.current, d = dot.current;
    if (!r || !d) return;
    const b = r.querySelector<HTMLElement>('.gz-sheet .gz-sheet-body');
    if (b && p >= 2.28 && p < 3) b.scrollTop = gwSeg(p, 2.5, 2.88) * (b.scrollHeight - b.clientHeight);
    r.querySelectorAll<HTMLElement>('[data-autoscroll]').forEach((e) => { e.scrollTop = e.scrollHeight; });
    let sel: string | null = null, o = 0, sc = 1;
    if (p >= 4.38 && p < 4.75) { sel = '[data-tap="knob"]'; o = 1; sc = 0.85; }
    else for (const t of GW_TAPS) {
      const dd = Math.abs(p - t.p);
      if (dd < 0.03) { sel = t.sel; o = 1 - dd / 0.03; sc = 0.8 + 0.2 * (dd / 0.03); break; }
    }
    const el = sel ? r.querySelector(sel) : null;
    if (!el) { d.style.opacity = '0'; return; }
    const sr = r.getBoundingClientRect(), er = el.getBoundingClientRect(), k = sr.width / 390;
    d.style.opacity = String(o);
    d.style.transform = `translate(${(er.left + er.width / 2 - sr.left) / k}px, ${(er.top + er.height / 2 - sr.top) / k}px) scale(${sc})`;
  });

  return (
    <div className="gzw-screen" ref={root}>
      <div className="gz ios">
        {p < 2 ? <GwDiscover p={p} now={now} /> : <GwSaved now={now} />}
        <TabBar platform="ios" tab={tab} setTab={noop} badges={{ saved: p >= 1.93 && p < 2 ? 1 : 0 }} />
        {p >= 2.28 && p < 3 && <DetailSheet item={GW_DESK} now={now} saved onClose={noop} onOffer={noop} onSave={noop} />}
        {p >= 3 && p < 3.4 && <GwOffer p={p} now={now} />}
        {p >= 3.4 && p < 4 && <GwChat p={p} now={now} />}
        {p >= 4 && p < 5 && <GwPay p={p} />}
        {p >= 5 && <GwRate p={p} />}
      </div>
      <div className="gzw-status"><IOSStatusBar /></div>
      <span className="gzw-island"></span>
      <div className="gzw-homebar"></div>
      <div className="gzw-touch" ref={dot}></div>
    </div>
  );
}
