'use client';
import { useEffect, useState, type HTMLAttributes } from 'react';
import { GZ_SELLERS, gzNaira, type Item } from '@/lib/data';
import { Ic, Left, Photo, SellerLine, Sheet } from './ui';

export function GzStory({ n, i, still, paused }: { n: number; i: number; still?: boolean; paused?: boolean }) {
  return (
    <div className={'gz-dots' + (still || n < 2 ? ' still' : '') + (paused ? ' paused' : '')}>
      {Array.from({ length: n }).map((_, k) => <i key={k + (k === i ? 'on' + i : '')} className={k < i ? 'done' : k === i ? 'on' : ''}></i>)}
    </div>
  );
}

export interface Drag { x: number; y: number; active: boolean }

export interface SwipeCardProps {
  item: Item;
  now: number;
  top?: boolean;
  fly?: 'left' | 'right' | null;
  pinch?: 'left' | 'right' | null;
  drag: Drag;
  photo?: number;
  handlers?: HTMLAttributes<HTMLDivElement>;
  /** 0..1 progress of the card behind rising to the top. */
  behindP?: number;
}

export function SwipeCard({ item, now, top, fly, pinch, drag, photo = 0, handlers, behindP = 0 }: SwipeCardProps) {
  const s = GZ_SELLERS[item.seller];
  let tf: string, tr = 'transform 300ms var(--ease-out)';
  if (!top) {
    const p = behindP, q = 1 - p;
    tf = `translateY(${-16 * q}px) scale(${0.92 + 0.08 * p})`;
    tr = drag.active ? 'none' : tr;
  } else if (fly === 'right') {
    tf = `translateX(${drag.x + 620}px) rotate(18deg)`; tr = 'transform 320ms cubic-bezier(.55,0,.8,.2)';
  } else if (fly === 'left') {
    tf = `translateX(${drag.x - 620}px) rotate(-18deg)`; tr = 'transform 320ms cubic-bezier(.55,0,.8,.2)';
  } else if (pinch) {
    const k = pinch === 'right' ? 1 : -1;
    tf = `translate(${drag.x + k * 10}px, ${drag.y}px) rotate(${drag.x / 18 + k * 3}deg) scale(.97)`; tr = 'transform 140ms ease-out';
  } else {
    tf = drag.y ? `translateY(${drag.y * 0.6}px)` : `translateX(${drag.x}px) rotate(${drag.x / 18}deg)`;
    if (drag.active) tr = 'none';
  }
  const so = top ? Math.max(0, Math.min(1, drag.x / 90)) : 0;
  const po = top ? Math.max(0, Math.min(1, -drag.x / 90)) : 0;
  const oo = top ? Math.max(0, Math.min(1, -drag.y / 90)) : 0;
  return (
    <div className={'gz-card' + (top ? '' : ' behind')} style={{ transform: tf, transition: tr, zIndex: top ? 2 : 1, '--veil': top ? 0 : 0.6 * (1 - behindP) }} {...(top ? handlers : {})}>
      <Photo key={top ? 'p' + photo : 'p0'} item={item} idx={top ? photo : 0} className={top && photo > 0 ? 'slide' : ''} style={top ? { cursor: 'pointer' } : undefined}>
        <GzStory n={item.photos} i={top ? photo : 0} still={!top} paused={drag.active} />
        <div className="gz-photo-top">
          <Left exp={item.exp} now={now} pill />
          <span className="gz-pill"><Ic n="map-pin" s={14} />{item.km} km</span>
        </div>
        <span className="gz-photo-lbl">photo {(top ? photo : 0) + 1} of {item.photos}</span>
        {top && (
          <>
            <span className="gz-stamp" style={{ left: 20, color: 'var(--success)', opacity: so, transform: 'rotate(-12deg)' }}>Save</span>
            <span className="gz-stamp" style={{ right: 20, color: 'var(--danger)', opacity: po, transform: 'rotate(12deg)' }}>Pass</span>
            <span className="gz-stamp" style={{ left: '50%', top: 'auto', bottom: 40, color: 'var(--cobalt-400)', opacity: oo, transform: 'translateX(-50%)' }}>Make offer</span>
          </>
        )}
      </Photo>
      <div className="gz-info">
        <div className="gz-between">
          <div style={{ minWidth: 0 }}>
            <div className="gz-display" style={{ fontSize: 21, lineHeight: 1.25 }}>{item.title}</div>
            <div className="gz-sm gz-mute" style={{ marginTop: 2 }}>{item.cond} · {item.area}</div>
          </div>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div className="gz-display" style={{ fontSize: 24, lineHeight: 1.2 }}>{gzNaira(item.price)}</div>
            <div className="gz-cap gz-mute">{item.nego ? 'Open to offers' : 'Final price'}</div>
          </div>
        </div>
        <SellerLine s={s} compact />
      </div>
    </div>
  );
}

export interface DetailSheetProps {
  item: Item;
  now: number;
  saved?: boolean;
  onClose: () => void;
  onOffer: (item: Item) => void;
  onSave: (item: Item) => void;
  onReport?: (item: Item) => void;
}

export function DetailSheet({ item, now, onClose, onOffer, onSave, saved, onReport }: DetailSheetProps) {
  const [ph, setPh] = useState(0);
  useEffect(() => {
    if (item.photos < 2) return;
    const t = setTimeout(() => setPh((p) => (p + 1) % item.photos), 5000);
    return () => clearTimeout(t);
  }, [ph, item.photos]);
  const s = GZ_SELLERS[item.seller];
  return (
    <Sheet onClose={onClose}>
      <div style={{ borderRadius: 20, overflow: 'hidden', height: 240, display: 'flex' }} onClick={() => setPh((ph + 1) % item.photos)}>
        <Photo key={ph} item={item} idx={ph} className={ph > 0 ? 'slide' : ''}>
          <GzStory n={item.photos} i={ph} />
          <div className="gz-photo-top"><Left exp={item.exp} now={now} pill /></div>
        </Photo>
      </div>
      <div className="gz-between" style={{ marginTop: 16 }}>
        <div className="gz-display" style={{ fontSize: 20, lineHeight: 1.2 }}>{item.title}</div>
        <div className="gz-display" style={{ fontSize: 24, lineHeight: 1.2, flexShrink: 0 }}>{gzNaira(item.price)}</div>
      </div>
      <div className="gz-row" style={{ flexWrap: 'wrap', marginTop: 10, gap: 6 }}>
        <span className="gz-badge ok">Available</span>
        <span className="gz-badge">{item.cond}</span>
        <span className="gz-badge">{item.nego ? 'Negotiable' : 'Final price'}</span>
        <span className="gz-badge">{item.km} km away</span>
      </div>
      <p className="gz-sm" style={{ margin: '16px 0 4px', color: 'var(--text-secondary)' }}>Reason for selling: {item.why}</p>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{item.desc}</p>
      <div className="gz-label" style={{ marginTop: 20 }}>Meetup</div>
      <div className="gz-row gz-sm" style={{ marginTop: 6 }}><Ic n="map-pin" s={18} />{item.area}</div>
      <div className="gz-cap gz-mute" style={{ marginTop: 2, marginLeft: 26 }}>Exact public spot is agreed after reservation</div>
      <div className="gz-row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 10 }}>{item.windows.map((w) => <span key={w} className="gz-badge">{w}</span>)}</div>
      <div style={{ background: 'rgba(25,28,31,.05)', borderRadius: 20, padding: 16, marginTop: 20 }}><SellerLine s={s} /></div>
      <button className="gz-row gz-cap gz-mute" style={{ justifyContent: 'center', margin: '8px auto 0', gap: 6, height: 44, padding: '0 12px' }} onClick={() => onReport?.(item)}><Ic n="flag" s={14} />Report this listing</button>
      <div className="gz-row" style={{ position: 'sticky', bottom: -32, zIndex: 2, margin: '12px -20px -32px', padding: '12px 20px 34px', background: 'var(--white)', borderTop: '1px solid var(--hairline-light)' }}>
        <button className="gz-btn outline" style={{ height: 56, width: 56, padding: 0 }} onClick={() => onSave(item)} aria-label="Save"><Ic n="heart" fill={saved} s={22} /></button>
        <button className="gz-btn primary block" style={{ flex: 1 }} onClick={() => onOffer(item)}>Make an offer</button>
      </div>
    </Sheet>
  );
}
