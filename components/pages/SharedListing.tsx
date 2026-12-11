'use client';
// The page a shared listing link opens (design 10's share card): photo, price and the time
// left, with a way to join Swipas and make an offer.
import { useEffect, useState } from 'react';
import type { ListingCard } from '@/lib/listing-card';
import './shared-listing.css';

const H = 3600e3;
const p2 = (n: number) => String(n).padStart(2, '0');

export function SharedListing({ l }: { l: ListingCard }) {
  // A Pro listing kept up until it sells has no end time (expires_at 'infinity').
  const keep = l.expires_at === 'infinity', end = keep ? Infinity : Date.parse(l.expires_at);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (l.status !== 'live') return;
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [l.status]);
  const ms = now == null ? null : Math.max(0, end - now);
  const live = l.status === 'live' && (ms == null || ms > 0);
  const urgent = !keep && ms != null && ms < 3 * H;
  return (
    <section className="gwl">
      <div className="gwl-card">
        <div className="gwl-ph">
          {l.photo && <img src={l.photo} alt={l.title} width={480} height={300} fetchPriority="high" decoding="async" />}
          <span className={'gwl-live' + (live ? (urgent ? ' warn' : '') : ' off')}><i />{live ? 'Live now' : l.status === 'sold' ? 'Sold' : 'Ended'}</span>
        </div>
        <div className="gwl-body">
          <div className="gwl-top">
            <div><h1>{l.title}</h1><p>{l.condition} · {l.area}</p></div>
            <div className="gwl-price">₦{l.price.toLocaleString('en-NG')}</div>
          </div>
          {live && keep && <div className="gwl-timer"><span>Up until it sells</span></div>}
          {live && !keep && (
            <div className={'gwl-timer' + (urgent ? ' warn' : '')}>
              <span>Gone in</span>
              <b>{ms == null ? '--:--:--' : `${p2(Math.floor(ms / H))}:${p2(Math.floor((ms % H) / 60e3))}:${p2(Math.floor((ms % 60e3) / 1000))}`}</b>
              <span className="gwl-bar"><span style={{ width: ms == null ? '100%' : Math.min(100, (ms / (24 * H)) * 100) + '%' }} /></span>
            </div>
          )}
          <a className="gwl-cta" href="/#get">{live ? 'Join Swipas to make an offer' : 'Find more on Swipas'} →</a>
        </div>
      </div>
      <p className="gwl-note">{live ? 'Everything on Swipas is gone in 24 hours. Pay safely through escrow and meet in a public place.' : 'New things are listed in Abuja every day, each for 24 hours.'}</p>
    </section>
  );
}
