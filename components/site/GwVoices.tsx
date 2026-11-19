'use client';
// "Neighbours are talking": a swipeable stack of example buyer and seller stories.
// The stories are illustrative (Swipas hasn't launched), and each card says so.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { GW_PLATFORMS, GW_VOICES } from '@/lib/site';
import { swoosh } from '@/lib/sound';
import { useT } from '@/lib/i18n';

type Platform = (typeof GW_PLATFORMS)[number];
const GW_PLAT: Record<Platform, string> = { TikTok: 'tiktok-logo', Instagram: 'instagram-logo', X: 'x-logo', Facebook: 'facebook-logo' };
/** Avatar colours (the homepage's background tints). */
const GW_AV = ['#a9b2ee', '#a6dccd', '#f4bfae', '#dcbdf0', '#b9dfb0', '#f4cf9c'];
const naira = (n: number) => '₦' + n.toLocaleString('en-NG');

export function GwVoices() {
  const t = useT().home.vo;
  const [f, setF] = useState<'All' | Platform>('All');
  const list = GW_VOICES.map((v, k) => ({ ...v, k })).filter((v) => f === 'All' || v.p === f);
  const [i, setI] = useState(0), [dx, setDx] = useState(0), [out, setOut] = useState(0);
  const [liked, setLiked] = useState<Record<string, true>>({});
  const drag = useRef<{ x: number } | null>(null), busy = useRef(false);

  const swipe = (dir: number) => {
    if (busy.current || !list.length) return;
    busy.current = true;
    if (dir > 0) { const id = list[i % list.length].id; setLiked((l) => ({ ...l, [id]: true })); }
    setOut(dir);
    swoosh(dir < 0, (i + 1) % 6);
    setTimeout(() => { setI((n) => n + 1); setOut(0); setDx(0); busy.current = false; }, 280);
  };
  const pick = (p: 'All' | Platform) => { setF(p); setI(0); setDx(0); };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!list.length || e.button > 0) return;
    drag.current = { x: e.clientX };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => { if (drag.current) setDx(e.clientX - drag.current.x); };
  const up = () => {
    if (!drag.current) return;
    drag.current = null;
    if (Math.abs(dx) > 90) swipe(Math.sign(dx)); else setDx(0);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); swipe(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); swipe(-1); }
  };
  const cur = list.length ? i % list.length : 0;
  const n = Object.keys(liked).length;

  return (
    <section className="gzw-vo" id="voices">
      <div className="gzw-vo-in">
        <div className="gzw-vo-copy">
          <h2>{t.h}</h2>
          <p>{t.p}</p>
          <div className="gzw-vo-f" role="tablist" aria-label={t.filter}>
            {(['All', ...GW_PLATFORMS] as const).map((p) => (
              <button key={p} role="tab" aria-selected={f === p} className={f === p ? 'on' : ''} onClick={() => pick(p)}>
                {p !== 'All' && <i className={'ph ph-' + GW_PLAT[p]}></i>}{p === 'All' ? t.all : p}
              </button>
            ))}
          </div>
          {n > 0 && <div className="gzw-vo-n"><i className="ph-fill ph-heart"></i>{t.helpful(n)}</div>}
        </div>
        <div className="gzw-vo-play">
          <div className="gzw-vo-stack" tabIndex={0} onKeyDown={key} aria-label={t.aria} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            {[0, 1, 2].slice(0, list.length).map((k) => {
              const v = list[(i + k) % list.length], c = t.cards[v.k], sold = v.kind === 'Sold';
              const top = k === 0, x = top ? (out ? out * 640 : dx) : 0;
              const tf = top ? `translateX(${x}px) rotate(${x / 22}deg)` : `translateY(${k * 14}px) scale(${1 - k * 0.04})`;
              return (
                <article key={v.id + '-' + (i + k)} className={'gzw-vo-card' + (top && !drag.current ? ' anim' : '')} style={{ zIndex: 3 - k, transform: tf, opacity: top && out ? 0 : 1 }} aria-hidden={!top}>
                  {top && <span className="gzw-vo-stamp yes" style={{ opacity: Math.max(0, Math.min(1, dx / 90)) }}><i className="ph-fill ph-heart"></i></span>}
                  {top && <span className="gzw-vo-stamp no" style={{ opacity: Math.max(0, Math.min(1, -dx / 90)) }}><i className="ph-bold ph-x"></i></span>}
                  <header>
                    <span className="gzw-vo-av" style={{ background: GW_AV[v.k % GW_AV.length] }}>{v.name[0]}</span>
                    <span className="gzw-vo-who"><b>{v.name}</b><small>{v.area}, Abuja</small></span>
                    <i className={'ph ph-' + GW_PLAT[v.p] + ' gzw-vo-pl'} aria-label={v.p}></i>
                  </header>
                  <blockquote>{c.t}</blockquote>
                  <div className="gzw-vo-item">
                    <img src={v.img} alt="" draggable="false" loading="lazy" decoding="async" width="52" height="52" />
                    <span><b>{c.item}</b><small>{naira(v.price)}</small></span>
                    <em className={sold ? 'sold' : ''}><i className={'ph-bold ph-' + (sold ? 'timer' : 'map-pin')}></i>{sold ? t.soldIn(v.n) : t.away(v.n)}</em>
                  </div>
                  <footer><span>{t.story(sold)}</span>{liked[v.id] && <i className="ph-fill ph-heart"></i>}</footer>
                </article>
              );
            })}
          </div>
          <div className="gzw-vo-ctrl">
            <button className="gzw-vo-btn" onClick={() => swipe(-1)} aria-label={t.next}><i className="ph-bold ph-x"></i></button>
            <span className="gzw-vo-count">{t.count(cur + 1, list.length)}</span>
            <button className="gzw-vo-btn yes" onClick={() => swipe(1)} aria-label={t.yes}><i className="ph-fill ph-heart"></i></button>
          </div>
        </div>
      </div>
    </section>
  );
}
