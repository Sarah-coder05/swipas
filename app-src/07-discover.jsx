function GzStory({ n, i, still, paused }) {
  return <div className={'gz-dots' + (still || n < 2 ? ' still' : '') + (paused ? ' paused' : '')}>{Array.from({ length: n }).map((_, k) => <i key={k + (k === i ? 'on' + i : '')} className={k < i ? 'done' : k === i ? 'on' : ''}></i>)}</div>;
}
function SwipeCard({ item, now, top, fly, pinch, drag, photo, handlers, behindP }) {
  const s = GZ_SELLERS[item.seller];
  let tf, tr = 'transform 300ms var(--ease-out)';
  if (!top) { const p = behindP, q = 1 - p; tf = `translateY(${-16 * q}px) scale(${0.92 + 0.08 * p})`; tr = drag.active ? 'none' : tr; }
  else if (fly === 'right') { tf = `translateX(${drag.x + 620}px) rotate(18deg)`; tr = 'transform 320ms cubic-bezier(.55,0,.8,.2)'; }
  else if (fly === 'left') { tf = `translateX(${drag.x - 620}px) rotate(-18deg)`; tr = 'transform 320ms cubic-bezier(.55,0,.8,.2)'; }
  else if (pinch) { const k = pinch === 'right' ? 1 : -1; tf = `translate(${drag.x + k * 10}px, ${drag.y}px) rotate(${drag.x / 18 + k * 3}deg) scale(.97)`; tr = 'transform 140ms ease-out'; }
  else { tf = drag.y ? `translateY(${drag.y * 0.6}px)` : `translateX(${drag.x}px) rotate(${drag.x / 18}deg)`; if (drag.active) tr = 'none'; }
  const so = top ? Math.max(0, Math.min(1, drag.x / 90)) : 0;
  const po = top ? Math.max(0, Math.min(1, -drag.x / 90)) : 0;
  const oo = top ? Math.max(0, Math.min(1, -drag.y / 90)) : 0;
  return (
    <div className={'gz-card' + (top ? '' : ' behind')} style={{ transform: tf, transition: tr, zIndex: top ? 2 : 1, '--veil': top ? 0 : 0.6 * (1 - behindP) }} {...(top ? handlers : {})}>
      <Photo key={top ? 'p' + photo : 'p0'} item={item} idx={top ? photo : 0} size={150} className={top && photo > 0 ? 'slide' : ''} style={top ? { cursor: 'pointer' } : undefined}>
        <GzStory n={item.photos} i={top ? photo : 0} still={!top} paused={drag && drag.active} />
        <div className="gz-photo-top">
          <Left exp={item.exp} now={now} pill />
          <span className="gz-pill"><Ic n="map-pin" s={14} />{item.km} km</span>
        </div>
        <span className="gz-photo-lbl">photo {(top ? photo : 0) + 1} of {item.photos}</span>
        {top && <>
          <span className="gz-stamp" style={{ left: 20, color: 'var(--success)', opacity: so, transform: 'rotate(-12deg)' }}>Save</span>
          <span className="gz-stamp" style={{ right: 20, color: 'var(--danger)', opacity: po, transform: 'rotate(12deg)' }}>Pass</span>
          <span className="gz-stamp" style={{ left: '50%', top: 'auto', bottom: 40, color: 'var(--cobalt-400)', opacity: oo, transform: 'translateX(-50%)' }}>Make offer</span>
        </>}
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

function GrabHand({ side, reach, stage, dx }) {
  const r = side === 'right', col = r ? 'var(--success)' : 'var(--danger)';
  const edge = Math.max(70, 84 - Math.abs(dx));
  const vis = stage === 'pull' ? -620 : stage ? edge : reach * 54;
  const tr = stage === 'pull' ? 'transform 320ms cubic-bezier(.55,0,.8,.2)' : stage === 'reach' ? 'transform 200ms cubic-bezier(.2,1.2,.4,1)' : stage === 'close' ? 'none' : 'transform 120ms ease-out';
  const closed = stage === 'close' || stage === 'pull';
  return (
    <div className={'gz-hand ' + side} style={{ transform: `translateX(${r ? -vis : vis}px)`, transition: tr }}>
      <span className="gz-palm" style={{ color: col, transform: `rotate(${r ? -90 : 90}deg)${r ? '' : ' scaleX(-1)'}` }}>
        <span key={closed ? 'c' : 'o'} style={{ display: 'flex', animation: closed ? 'gzClench 180ms ease-out both' : undefined }}><Ic n={closed ? 'hand-grabbing' : 'hand'} fill s={96} /></span>
      </span>
    </div>
  );
}

function Deck({ items, now, onDecide, onOffer, onOpen, onUndo, canUndo, showHint, onWiden, nextKm, km }) {
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [fly, setFly] = useState(null);
  const [photo, setPhoto] = useState(0);
  const [hit, setHit] = useState(null);
  const [grab, setGrab] = useState(null);
  const st = useRef(null);
  const top = items[0], next = items[1];
  useEffect(() => setPhoto(0), [top && top.id]);
  // The card on top has been seen: counts as a view for the seller.
  useEffect(() => { if (GZ_LIVE && top) gzLiveView(top.id); }, [top && top.id]);
  useEffect(() => { if (!top || top.photos < 2 || drag.active || fly) return; const t = setTimeout(() => setPhoto((p) => (p + 1) % top.photos), 3000); return () => clearTimeout(t); }, [photo, top && top.id, drag.active, fly]);
  const reset = () => setDrag({ x: 0, y: 0, active: false });
  const busy = useRef(false);
  const go = (dir, swiped) => {
    if (!top || fly || grab || busy.current) return;
    if (dir === 'up') { reset(); onOffer(top); return; }
    busy.current = true;
    if (swiped) {
      setDrag((d) => ({ ...d, active: false })); setFly(dir);
      setTimeout(() => { onDecide(top, dir === 'right' ? 'save' : 'pass'); setFly(null); reset(); busy.current = false; }, 320);
      return;
    }
    const n = Date.now(); setHit({ dir, n }); setTimeout(() => setHit((h) => h && h.n === n ? null : h), 650);
    setGrab({ dir, stage: 'reach' });
    setTimeout(() => setGrab({ dir, stage: 'close' }), 200);
    setTimeout(() => { setGrab({ dir, stage: 'pull' }); setFly(dir); }, 360);
    setTimeout(() => { onDecide(top, dir === 'right' ? 'save' : 'pass'); setFly(null); setGrab(null); reset(); busy.current = false; }, 700);
  };
  const handlers = {
    onDragStart: (e) => e.preventDefault(),
    onPointerDown: (e) => { if (busy.current || fly || grab || e.button > 0) return; st.current = { x: e.clientX, y: e.clientY, sc: e.currentTarget.getBoundingClientRect().width / e.currentTarget.offsetWidth || 1, moved: false, vx: 0, vy: 0, lx: e.clientX, ly: e.clientY, lt: e.timeStamp }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} },
    onPointerMove: (e) => {
      const c = st.current; if (!c) return;
      const k = c.sc, dx = (e.clientX - c.x) / k, dy = (e.clientY - c.y) / k;
      const dt = Math.max(1, e.timeStamp - c.lt); c.vx = 0.7 * c.vx + 0.3 * ((e.clientX - c.lx) / k / dt); c.vy = 0.7 * c.vy + 0.3 * ((e.clientY - c.ly) / k / dt); c.lx = e.clientX; c.ly = e.clientY; c.lt = e.timeStamp;
      if (!c.moved && Math.hypot(dx, dy) >= 8) c.moved = true;
      if (c.axis !== 'x' && c.axis !== 'up') { c.axis = Math.hypot(dx, dy) < 14 ? null : dy < 0 && -dy >= Math.abs(dx) ? 'up' : Math.abs(dx) > Math.abs(dy) ? 'x' : null; if (!c.axis) return; }
      if (c.axis === 'x') setDrag({ x: dx, y: 0, active: true });
      else if (c.axis === 'up') setDrag({ x: 0, y: Math.min(0, dy), active: true });
    },
    onPointerUp: (e) => {
      if (!st.current) return;
      const c = st.current, k = c.sc, dx = (e.clientX - c.x) / k, dy = (e.clientY - c.y) / k, vx = e.timeStamp - c.lt > 80 ? 0 : c.vx, vy = e.timeStamp - c.lt > 80 ? 0 : c.vy;
      st.current = null;
      if (!c.moved) {
        reset();
        const ph = e.target.closest('.gz-photo');
        if (ph) { const r = ph.getBoundingClientRect(); const back = e.clientX - r.left < r.width * 0.25; setPhoto((p) => (p + (back ? top.photos - 1 : 1)) % top.photos); }
        else onOpen(top);
        return;
      }
      if (!c.axis) c.axis = dy < 0 && -dy >= Math.abs(dx) ? 'up' : Math.abs(dx) > Math.abs(dy) ? 'x' : null;
      if (c.axis === 'x') { const f = Math.abs(vx) > 0.6 && Math.abs(dx) > 40; if (dx > 100 || (f && vx > 0)) return go('right', true); if (dx < -100 || (f && vx < 0)) return go('left', true); }
      else if (c.axis === 'up' && (dy < -100 || (vy < -0.6 && dy < -40))) return go('up');
      reset();
    },
    onPointerCancel: () => { if (!st.current) return; st.current = null; reset(); },
  };
  const so = fly ? 0 : Math.max(0, Math.min(1, drag.x / 110)), po = fly ? 0 : Math.max(0, Math.min(1, -drag.x / 110));
  const hs = hit && hit.dir === 'right', hp = hit && hit.dir === 'left';
  const bp = fly ? 1 : Math.min(1, Math.max(Math.abs(drag.x), -drag.y, 0) / 120);
  return (
    <>
      <div className="gz-deck">
        {!top && km != null && <GzxDeckEnd km={km} nextKm={nextKm} canUndo={canUndo} onUndo={onUndo} onWiden={onWiden} />}
        {!top && km == null && (
          <div style={{ position: 'absolute', inset: 0, borderRadius: 20, border: '1px dashed rgba(25,28,31,.2)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32, textAlign: 'center' }}>
            <Ic n="check-circle" s={44} style={{ color: 'var(--text-secondary)' }} />
            <div className="gz-display" style={{ fontSize: 22 }}>You've seen everything nearby</div>
            <div className="gz-sm gz-mute">New listings appear all day. Widen your distance to see more.</div>
            <div className="gz-row" style={{ marginTop: 8, flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
              {canUndo && <button className="gz-btn outline" style={{ whiteSpace: 'nowrap', flexShrink: 0, padding: '0 20px' }} onClick={onUndo}>Undo last</button>}
              {nextKm ? <button className="gz-btn primary" style={{ whiteSpace: 'nowrap', flexShrink: 0, padding: '0 20px', minWidth: 'max-content' }} onClick={onWiden}>{nextKm >= gzStateKm() ? 'Widen to all of Abuja' : `Widen to ${nextKm} km`}</button> : <button className="gz-btn primary" style={{ whiteSpace: 'nowrap', flexShrink: 0, padding: '0 20px', minWidth: 'max-content' }} disabled>Showing all of Abuja</button>}
            </div>
          </div>
        )}
        {next && <SwipeCard key={next.id} item={next} now={now} drag={drag} behindP={bp} />}
        {top && <SwipeCard key={top.id} item={top} now={now} top fly={fly} pinch={grab && grab.stage === 'close' ? grab.dir : null} drag={drag} photo={photo} handlers={handlers} />}
        <GrabHand side="right" reach={so} dx={drag.x} stage={grab && grab.dir === 'right' ? grab.stage : null} />
        <GrabHand side="left" reach={po} dx={drag.x} stage={grab && grab.dir === 'left' ? grab.stage : null} />
      </div>
      <div className="gz-actions">
        <button className="gz-act sm" disabled={!canUndo} onClick={onUndo} aria-label="Undo"><Ic n="arrow-counter-clockwise" /></button>
        <button className="gz-act md" disabled={!top} onClick={() => go('left')} aria-label="Pass" style={{ color: 'var(--danger)', transform: `scale(${1 + 0.08 * po})` }}>
          <span key={hp ? hit.n : 0} style={{ display: 'flex', animation: hp ? 'gzPop 240ms ease-out' : undefined }}><Ic n="x" /></span>
        </button>
        <button className="gz-act lg" disabled={!top} onClick={() => go('up')} aria-label="Make offer"><Ic n="hand-coins" /></button>
        <button className="gz-act md" disabled={!top} onClick={() => go('right')} aria-label="Save" style={{ color: 'var(--success)', transform: `scale(${1 + 0.08 * so})` }}>
          <span key={hs ? hit.n : 0} style={{ display: 'flex', animation: hs ? 'gzPop 240ms ease-out' : undefined }}><Ic n="heart" fill /></span>
        </button>
        <button className="gz-act sm" disabled={!top} onClick={() => top && onOpen(top)} aria-label="Details"><Ic n="info" /></button>
      </div>
      {showHint && top && <div className="gz-hint">Swipe right to save, left to pass, up to make an offer</div>}
    </>
  );
}

function DetailSheet({ item, now, onClose, onOffer, onSave, saved, onReport, onShare }) {
  useEffect(() => { if (GZ_LIVE && item && item.seller !== 'me') gzLiveView(item.id); }, [item && item.id]);
  const [ph, setPh] = useState(0);
  useEffect(() => { if (item.photos < 2) return; const t = setTimeout(() => setPh((p) => (p + 1) % item.photos), 5000); return () => clearTimeout(t); }, [ph, item.photos]);
  const s = GZ_SELLERS[item.seller];
  return (
    <Sheet onClose={onClose}>
      <div style={{ borderRadius: 20, overflow: 'hidden', height: 240, display: 'flex' }} onClick={() => setPh((ph + 1) % item.photos)}>
        <Photo key={ph} item={item} idx={ph} size={120} className={ph > 0 ? 'slide' : ''}>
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
      {item.why && <><div className="gz-label" style={{ marginTop: 16 }}>Reason for selling</div><p style={{ margin: '4px 0 0', fontSize: 15, lineHeight: 1.5 }}>{item.why}</p></>}
      {item.desc && <><div className="gz-label" style={{ marginTop: 16 }}>Item details</div><p style={{ margin: '4px 0 0', fontSize: 15, lineHeight: 1.5 }}>{item.desc}</p></>}
      <div className="gz-label" style={{ marginTop: 20 }}>Meetup</div>
      <div className="gz-row gz-sm" style={{ marginTop: 6 }}><Ic n="map-pin" s={18} />{item.area}</div>
      <div className="gz-cap gz-mute" style={{ marginTop: 2, marginLeft: 26 }}>Exact public spot is agreed after reservation</div>
      <div className="gz-row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 10 }}>{item.windows.map((w) => <span key={w} className="gz-badge">{w}</span>)}</div>
      <div style={{ background: 'rgba(25,28,31,.05)', borderRadius: 20, padding: 16, marginTop: 20 }}><SellerLine s={s} />{GZ_LIVE && s && s.id && s.id !== 'me' && <SellerReviews id={s.id} />}</div>
      <button className="gz-row gz-cap gz-mute" style={{ justifyContent: 'center', margin: '8px auto 0', gap: 6, height: 44, padding: '0 12px' }} onClick={() => onReport && onReport(item)}><Ic n="flag" s={14} />Report this listing</button>
      <div className="gz-row" style={{ position: 'sticky', bottom: -32, zIndex: 2, margin: '12px -20px -32px', padding: '12px 20px 34px', background: 'var(--white)', borderTop: '1px solid var(--hairline-light)' }}>
        <button className="gz-btn outline" style={{ height: 56, width: 56, padding: 0 }} onClick={() => onSave(item)} aria-label="Save"><Ic n="heart" fill={saved} s={22} /></button>
        {onShare && <button className="gz-btn outline" style={{ height: 56, width: 56, padding: 0 }} onClick={() => onShare(item)} aria-label="Share listing"><Ic n="share-network" s={22} /></button>}
        <button className="gz-btn primary block" style={{ flex: 1 }} onClick={() => onOffer(item)}>Make an offer</button>
      </div>
    </Sheet>
  );
}

function OfferSheet({ item, now, onClose, onSend }) {
  const [amt, setAmt] = useState(item.nego ? Math.round(item.price * 0.9 / 1000) * 1000 : item.price);
  const [msg, setMsg] = useState(0);
  const msgs = ['I can collect today', 'Can we meet this afternoon?', 'Is the price flexible?'];
  const step = item.price > 100000 ? 5000 : 1000;
  // Live deals start at the ₦2,000 minimum price (an older listing may ask less).
  const minOffer = GZ_LIVE ? Math.min(GZ_MIN_PRICE, item.price) : 100;
  const quick = (item.nego ? [1, 0.9, 0.8] : [1]).filter((q) => q === 1 || Math.round(item.price * q / 1000) * 1000 >= minOffer);
  return (
    <Sheet onClose={onClose} title="Make an offer">
      <div className="gz-row" style={{ gap: 12 }}>
        <Thumb item={item} size={52} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{item.title}</div>
          <div className="gz-cap gz-mute">Asking {gzNaira(item.price)} · <Left exp={item.exp} now={now} /></div>
        </div>
      </div>
      <div className="gz-row" style={{ justifyContent: 'space-between', margin: '28px 0 20px' }}>
        <button className="gz-iconbtn" style={{ width: 52, height: 52 }} onClick={() => setAmt(Math.max(0, amt - step))} disabled={!item.nego || amt <= step} aria-label="Lower"><Ic n="minus" /></button>
        <label className="gz-display gz-amt" style={{ fontSize: 48, lineHeight: 1, letterSpacing: '-0.48px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flex: 1, minWidth: 0, cursor: 'text', textAlign: 'center', alignSelf: 'center' }}>
          <span style={{ display: 'block', lineHeight: 1 }}>₦</span>
          <span style={{ display: 'inline-grid', alignItems: 'center' }}><span aria-hidden="true" style={{ gridArea: '1 / 1', visibility: 'hidden', whiteSpace: 'pre' }}>{amt ? amt.toLocaleString('en-US') : '0'}</span><input size={1} inputMode="numeric" aria-label="Offer amount" readOnly={!item.nego} value={amt ? amt.toLocaleString('en-US') : ''} onChange={(e) => { const v = parseInt(e.target.value.replace(/\D/g, '') || '0', 10); setAmt(Math.min(v, item.price)); }} onFocus={(e) => e.target.select()} style={{ font: 'inherit', letterSpacing: 'inherit', color: 'inherit', border: 0, outline: 'none', background: 'transparent', padding: 0, width: '100%', minWidth: 0, textAlign: 'center', gridArea: '1 / 1' }} /></span>
        </label>
        <button className="gz-iconbtn" style={{ width: 52, height: 52 }} onClick={() => setAmt(Math.min(item.price, amt + step))} disabled={amt >= item.price} aria-label="Raise"><Ic n="plus" /></button>
      </div>
      <div className="gz-row" style={{ justifyContent: 'center', gap: 8 }}>
        {quick.map((q) => { const v = Math.round(item.price * q / 1000) * 1000; return <button key={q} className={'gz-chip' + (amt === v ? ' on' : '')} onClick={() => setAmt(v)}>{q === 1 ? 'Asking price' : `${Math.round((1 - q) * 100)}% off`}</button>; })}
      </div>
      {!item.nego && <div className="gz-cap gz-mute" style={{ textAlign: 'center', marginTop: 8 }}>This seller has set a final price</div>}
      {item.nego && amt > 0 && amt < minOffer && <div style={{ display: 'flex', justifyContent: 'center' }}><GzErr msg={`Minimum offer is ${gzNaira(minOffer)}`} /></div>}
      {item.nego && amt >= minOffer && amt < item.price * 0.5 && <div className="gz-cap gz-mute gz-row" style={{ justifyContent: 'center', gap: 6, marginTop: 8 }}><Ic n="info" s={14} />Offers under half the asking price are usually declined</div>}
      <div className="gz-label" style={{ marginTop: 24, marginBottom: 8 }}>Add a note</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {msgs.map((m, i) => <button key={m} className={'gz-opt' + (msg === i ? ' on' : '')} onClick={() => setMsg(i)}><span className="gz-radio"></span><span className="gz-sm">{m}</span></button>)}
      </div>
      <div className="gz-row gz-cap gz-mute" style={{ margin: '20px 0 16px', alignItems: 'flex-start' }}><Ic n="shield-check" fill s={18} style={{ flexShrink: 0, color: 'var(--success, #428619)' }} />You pay in person at a public meetup. Swipas will never ask you to pay in advance.</div>
      <button className="gz-btn primary block" disabled={amt < minOffer} onClick={() => onSend(item, amt, msgs[msg])}>Send offer</button>
    </Sheet>
  );
}

const GZ_AREAS = ['Wuse 2', 'Jabi', 'Maitama', 'Garki', 'Asokoro', 'Utako', 'Gwarinpa', 'Lugbe'];

/* ── Distance: never further than the edge of Abuja (FCT) ─────────────────── */
// Rough outline of the Federal Capital Territory, [lat, lng].
const GZ_FCT = [[9.35, 7.30], [9.27, 7.55], [9.05, 7.63], [8.80, 7.60], [8.55, 7.40], [8.38, 7.00], [8.55, 6.78], [8.85, 6.74], [9.10, 6.95], [9.30, 7.10]];
const gzKmBetween = ([a, b], [c, d]) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
/** Where the person is: their phone's location in the app, central Abuja in the preview. */
const gzMyLL = () => (GZ_LIVE && window.gzLive ? (gzLive.loc || (gzLive.profile && gzLive.profile.lat != null ? [gzLive.profile.lat, gzLive.profile.lng] : null)) : null) || [9.0765, 7.4794];
/** The furthest you can search: to the far edge of Abuja from where you are (rounded up to 5 km). */
const gzStateKm = () => Math.ceil(Math.max(...GZ_FCT.map((p) => gzKmBetween(gzMyLL(), p))) / 5) * 5;
const gzKmLabel = (km) => (km >= gzStateKm() ? 'All of Abuja' : `${km} km`);

// The slider is stretched so short distances get more room: 1→10 km takes the first 30%.
function gzKmScale(max) {
  const pts = [[1, 0], [10, 0.3], [50, 0.68], [max, 1]].filter(([k], i, a) => i === 0 || k > a[i - 1][0]);
  const toPos = (km) => { for (let i = 1; i < pts.length; i++) if (km <= pts[i][0]) { const [k0, p0] = pts[i - 1], [k1, p1] = pts[i]; return p0 + (p1 - p0) * (km - k0) / (k1 - k0); } return 1; };
  const toKm = (pos) => { for (let i = 1; i < pts.length; i++) if (pos <= pts[i][1]) { const [k0, p0] = pts[i - 1], [k1, p1] = pts[i]; const k = k0 + (k1 - k0) * (pos - p0) / (p1 - p0); return k < 10 ? Math.round(k) : Math.round(k / 5) * 5 || 1; } return max; };
  return { toPos, toKm, ticks: [1, 10, 50, max].filter((k, i, a) => a.indexOf(k) === i && k <= max) };
}

/** Distance picker: slider, "All" (all of Abuja), and tap the number to type it. */
// "Around 8 min by car" under the distance (design 12).
const gzKmHint = (k, all) => {
  if (all) return 'Listings from anywhere in Abuja';
  if (k <= 3) return `Around ${Math.round(k * 12)} min on foot, roughly ${(Math.round(k * 13) * 100).toLocaleString('en-NG')} steps`;
  const m = Math.round(k * 1.5);
  return m < 60 ? `Around ${m} min by car` : `Around ${(Math.round(m / 6) / 10).toString()} hr by car`;
};

function DistancePicker({ km, setKm, onDrag }) {
  const max = gzStateKm(), sc = gzKmScale(max), val = Math.min(Math.max(1, km), max);
  const [typing, setTyping] = useState(false), [txt, setTxt] = useState(String(val)), [note, setNote] = useState('');
  const done = () => {
    const n = parseInt(txt, 10);
    setTyping(false);
    if (!n || n < 1) { setNote(''); return; }
    if (n > max) { setKm(max); setNote(`Abuja ends about ${max} km from you, so that's as far as Swipas looks.`); return; }
    setKm(n); setNote('');
  };
  const t = sc.toPos(val), all = val >= max, [drag, setDrag] = useState(false);
  const ends = (x) => { setDrag(x); onDrag && onDrag(x); };
  const N = 34;
  return (
    <div className="gz-field"><div className="gz-between" style={{ alignItems: 'center' }}>
      <span className="gz-label">Distance</span>
      <span className="gz-row" style={{ gap: 8 }}>
        {typing ? (
          <span className="gz-row" style={{ gap: 6, fontWeight: 600 }}>Within<input className="gz-kmin" autoFocus inputMode="numeric" aria-label="Distance in km" value={txt} onChange={(e) => setTxt(e.target.value.replace(/\D/g, '').slice(0, 3))} onBlur={done} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />km</span>
        ) : (
          <button className="gz-kmval" onClick={() => { setTxt(String(val)); setTyping(true); }} aria-label="Type a distance">{val >= max ? 'All of Abuja' : `Within ${val} km`}<Ic n="pencil-simple" s={14} /></button>
        )}
        <button className={'gz-chip gz-chip-soft' + (val >= max ? ' on' : '')} onClick={() => { setKm(max); setNote(''); }}>All</button>
      </span>
    </div>
      <div className={'gz-kmbars' + (all ? ' all' : '') + (drag ? ' drag' : '')}>
        <div className="gz-kmbars-track" aria-hidden="true">{Array.from({ length: N }, (_, i) => { const x = i / (N - 1), on = all || x <= t + 0.0001; return <i key={i} className={on ? 'on' : ''} style={{ height: on ? Math.round(16 + 30 * x * (0.55 + 0.45 * t)) : 14, transitionDelay: Math.abs(x - t) * 120 + 'ms' }}></i>; })}</div>
        {!all && <span className="gz-kmbars-thumb" style={{ left: `calc(10px + (100% - 20px) * ${t})` }} aria-hidden="true"></span>}
        <input type="range" min={0} max={1000} step={1} value={Math.round(t * 1000)} aria-label="Distance" aria-valuetext={gzKmLabel(val)}
          onPointerDown={() => ends(true)} onPointerUp={() => ends(false)} onPointerCancel={() => ends(false)} onBlur={() => ends(false)}
          onChange={(e) => { setKm(sc.toKm(+e.target.value / 1000)); setNote(''); }} />
        <div className="gz-km-ticks">{sc.ticks.map((k) => <button key={k} style={{ left: sc.toPos(k) * 100 + '%' }} className={val === k ? 'on' : ''} onClick={() => { setKm(k); setNote(''); }}>{k === max ? 'All' : k}</button>)}</div>
      </div>
      <div className="gz-km-hint" aria-live="polite"><Ic n={val >= max ? 'globe-hemisphere-west' : val <= 3 ? 'person-simple-walk' : 'car-simple'} s={14} />{gzKmHint(val, val >= max)}</div>
      {note && <div className="gz-cap gz-mute">{note}</div>}
    </div>
  );
}
// Range map: your location, the reach, and listings popping in as the distance reaches them.
// Shown over Browse while the distance changes (web) and at the end of the swipe deck (both).
const GZX_MAP_AREAS = [['Wuse 2', 20, 0.1], ['Jabi', 200, 0.32], ['Utako', 150, 0.44], ['Maitama', 300, 0.52], ['Garki', 95, 0.6], ['Asokoro', 35, 0.74], ['Gwarinpa', 240, 0.84], ['Lugbe', 125, 0.92]];
// Map scale: the first 10 km fill three quarters of the radius; 10 km to the edge of Abuja fill the rest.
const gzxMapR = (k, max) => k <= 10 ? 0.75 * Math.sqrt(Math.max(k, 0) / 10) : 0.75 + 0.25 * Math.log(k / 10) / Math.log(Math.max(11, max) / 10);
const GZX_PIN_COLS = ['#f6cc55', '#c3cf5d', '#e17aa5', '#7f9cf5', '#f59e6b', '#6cc4b0'];
const gzxAng = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 3600; return h / 10; };
function GzxRangeMap({ km, items, foot }) {
  const st = useRef(null), [R, setR] = useState(180);
  useEffect(() => { const el = st.current; if (!el || !window.ResizeObserver) return; const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; setR(Math.max(90, Math.min(180, w / 2 - 24, h / 2 - 20))); }); ro.observe(el); return () => ro.disconnect(); }, []);
  const max = gzStateKm(), all = km >= max, t = all ? 1.04 : gzxMapR(km, max), r = Math.max(24, t * R);
  const pins = items.filter((i) => !String(i.id).includes('~')).slice(0, 14);
  const inN = all ? items.length : items.filter((i) => i.km <= km).length;
  const where = all ? 'across Abuja' : `within ${km} km`;
  return (
    <div className="gzx-map" role="img" aria-label={`Map: ${inN} listings ${all ? 'across Abuja' : 'within ' + km + ' km of you'}`}>
      <div className="gzx-map-stage" ref={st}>
        <span className="gzx-map-roads" aria-hidden="true"><i style={{ top: '38%', transform: 'rotate(-14deg)' }}></i><i style={{ top: '66%', transform: 'rotate(9deg)' }}></i><i className="v" style={{ left: '32%', transform: 'rotate(12deg)' }}></i><i className="v" style={{ left: '70%', transform: 'rotate(-8deg)' }}></i><i className="thin" style={{ top: '18%', transform: 'rotate(4deg)' }}></i><i className="thin" style={{ top: '84%', transform: 'rotate(-5deg)' }}></i></span>
        {[0.25, 0.5, 0.75, 1].map((x) => <span key={x} className="gzx-map-guide" style={{ width: x * R * 2, height: x * R * 2 }} aria-hidden="true"></span>)}
        {GZX_MAP_AREAS.map(([n, a, d]) => <span key={n} className="gzx-map-area" style={{ left: `calc(50% + ${(Math.cos(a * Math.PI / 180) * d * R).toFixed(1)}px)`, top: `calc(50% + ${(Math.sin(a * Math.PI / 180) * d * R).toFixed(1)}px)` }} aria-hidden="true">{n}</span>)}
        <span className="gzx-map-range" style={{ width: r * 2, height: r * 2 }} aria-hidden="true"></span>
        {pins.map((it, n) => { const on = all || it.km <= km, a = ((n * 137.5 + gzxAng(it.id) % 25) % 360) * Math.PI / 180, d = Math.min(R - 8, Math.max(34, gzxMapR(Math.min(it.km, max), max) * R)); return (
          <span key={it.id} className={'gzx-map-pin' + (on ? ' on' : '')} style={{ '--pin': GZX_PIN_COLS[n % GZX_PIN_COLS.length], left: `calc(50% + ${(Math.cos(a) * d).toFixed(1)}px)`, top: `calc(50% + ${(Math.sin(a) * d).toFixed(1)}px)`, transitionDelay: on ? (gzxAng(it.id) % 4) * 40 + 'ms' : '0ms' }} aria-hidden="true">
            <span className="drop"><span className="ph">{it.img ? <img src={it.img} alt="" /> : <Ic n={it.icon || 'tag'} s={12} />}</span></span>
          </span>
        ); })}
        <span className="gzx-map-me" aria-hidden="true"><i className="pulse"></i><i className="pulse two"></i><i className="dot"></i></span>
      </div>
      {foot ? <>
        <span className="gzx-map-badge" aria-hidden="true"><b key={inN}>{inN}</b>{where}</span>
        {foot}
      </> : <div className="gzx-map-foot">
        <span key={inN} className="gzx-map-n">{inN}</span>
        <span className="gzx-map-cap"><b>{inN === 1 ? 'listing' : 'listings'} {all ? 'across Abuja' : 'in range'}</b><em>{all ? 'Everything live today' : `Within ${km} km of ${GZ_ME.area.split(',')[0]}`}</em></span>
      </div>}
    </div>
  );
}

// End of the swipe deck: the range map with the "seen everything" message built in. Widen grows the range before the new listings load.
function GzxDeckEnd({ km, nextKm, canUndo, onUndo, onWiden }) {
  const [grow, setGrow] = useState(null), tm = useRef(null);
  useEffect(() => () => clearTimeout(tm.current), []);
  const max = gzStateKm(), items = GZ_ALL.filter((i) => !String(i.id).includes('~'));
  const widen = () => { if (!nextKm || grow) return; setGrow(nextKm); tm.current = setTimeout(() => { onWiden(); setGrow(null); }, 950); };
  return (
    <div className="gzx-deckend">
      <GzxRangeMap km={grow || km} items={items} foot={
        <div className="gzx-deckend-copy">
          <div className="gz-display" style={{ fontSize: 22, lineHeight: 1.15 }}>{grow ? (grow >= max ? 'Looking across all of Abuja…' : `Looking further, up to ${grow} km…`) : "You've seen everything nearby"}</div>
          <div className="gz-sm gz-mute">{grow ? 'New listings will appear in a moment.' : 'New listings appear all day. Widen your distance to see more.'}</div>
          <div className="gz-row" style={{ marginTop: 6, gap: 8, flexWrap: 'wrap' }}>
            {canUndo && <button className="gz-btn outline" style={{ flex: 1, whiteSpace: 'nowrap', padding: '0 18px' }} onClick={onUndo} disabled={!!grow}>Undo last</button>}
            {nextKm ? <button className="gz-btn primary" style={{ flex: 1.4, whiteSpace: 'nowrap', padding: '0 18px' }} onClick={widen} disabled={!!grow}><Ic n="arrows-out-simple" s={18} />{nextKm >= max ? 'Widen to all of Abuja' : `Widen to ${nextKm} km`}</button> : <button className="gz-btn primary" style={{ flex: 1.4, whiteSpace: 'nowrap', padding: '0 18px' }} disabled>Showing all of Abuja</button>}
          </div>
        </div>
      } />
    </div>
  );
}

function LocationSheet({ f, setF, onClose }) {
  const cur = GZ_ME.area.split(',')[0];
  const [a, setA] = useState(cur), [km, setKm] = useState(f.km), [q, setQ] = useState(''), [gps, setGps] = useState(false);
  const ql = q.trim().toLowerCase(), list = ql ? GZ_AREAS.filter((x) => x.toLowerCase().includes(ql)) : GZ_AREAS;
  const locate = () => { setGps(true); setTimeout(() => { setGps(false); setA('Wuse 2'); setQ(''); }, 900); };
  const apply = () => { GZ_ME.area = a + ', Abuja'; setF({ ...f, km }); onClose(); };
  return (
    <Sheet onClose={onClose} title="Location">
      <div style={{ position: 'relative' }}>
        <input className="gz-input" style={{ paddingLeft: 44, marginBottom: 24 }} placeholder="Search areas in Abuja" value={q} onChange={(e) => setQ(e.target.value)} />
        <Ic n="magnifying-glass" s={18} style={{ position: 'absolute', left: 16, top: 17, color: 'var(--stone)' }} />
      </div>
      <button className="gz-opt" style={{ marginBottom: 16 }} onClick={locate} disabled={gps}><Ic n={gps ? 'circle-notch' : 'navigation-arrow'} s={20} style={gps ? { animation: 'gzSpin 800ms linear infinite' } : undefined} /><span style={{ flex: 1, textAlign: 'left', fontSize: 15, fontWeight: 600 }}>{gps ? 'Finding you…' : 'Use my current location'}</span></button>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 248, overflowY: 'auto' }}>
        {list.length ? list.map((x) => <button key={x} className={'gz-opt' + (a === x ? ' on' : '')} onClick={() => setA(x)}><span className="gz-radio"></span><span style={{ flex: 1, textAlign: 'left', fontSize: 15 }}>{x}</span></button>) : <span className="gz-mute gz-sm" style={{ padding: '8px 2px' }}>No areas match "{q}"</span>}
      </div>
      <div style={{ marginTop: 16 }}><DistancePicker km={km} setKm={setKm} /></div>
      <button className="gz-btn primary block" onClick={apply}>Show listings near {a}</button>
    </Sheet>
  );
}
function FilterSheet({ f, setF, onClose, count }) {
  const [d, setD] = useState(f);
  return (
    <Sheet onClose={onClose} title="Filters">
      <DistancePicker km={d.km} setKm={(km) => setD({ ...d, km })} />
      <div className="gz-field"><span className="gz-label">Sort by</span>
        <div className="gz-seg">{['Nearest', 'Ending soon', 'Lowest price'].map((k) => <button key={k} className={d.sort === k ? 'on' : ''} onClick={() => setD({ ...d, sort: k })}>{k}</button>)}</div></div>
      <div className="gz-field"><span className="gz-label">Condition</span>
        <div className="gz-seg">{['Any', 'Like new', 'Good', 'Fair'].map((k) => <button key={k} className={d.cond === k ? 'on' : ''} onClick={() => setD({ ...d, cond: k })}>{k}</button>)}</div></div>
      <button className="gz-btn primary block" style={{ marginTop: 8 }} onClick={() => { setF(d); onClose(); }}>Show {count(d)} listings</button>
    </Sheet>
  );
}

function DiscoverScreen({ app }) {
  const { deck, now, f, setF, setSheet, decide, undo, decided, swipes } = app;
  // Out of items: offer the next 5 km step, up to the edge of Abuja.
  const maxKm = gzStateKm(), wideKm = f.km >= maxKm ? null : Math.min(maxKm, (Math.floor(f.km / 5) + 1) * 5);
  const active = (f.km !== 5 ? 1 : 0) + (f.cond !== 'Any' ? 1 : 0) + (f.sort !== 'Nearest' ? 1 : 0);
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
        <div style={{ flex: 1, display: 'flex' }}><GzLogo h={22} /></div>
        <button className="gz-loc" onClick={() => setSheet({ type: 'loc' })}><Ic n="map-pin" fill s={16} />{GZ_ME.area.split(',')[0]} · {gzKmLabel(f.km)}</button>
        <button className="gz-iconbtn" style={{ position: 'relative' }} onClick={() => setSheet({ type: 'filter' })} aria-label="Filters"><Ic n="sliders-horizontal" />{active ? <span className="gz-dot" style={{ top: 4, right: 4 }}>{active}</span> : null}</button>
      </div>
      <div className="gz-chips" style={{ paddingBottom: 24 }}>
        {GZ_CATS.map((c) => <button key={c} className={'gz-chip' + (f.cat === c ? ' on' : '')} onClick={() => setF({ ...f, cat: c })}>{c}</button>)}
      </div>
      <Deck items={deck} now={now} canUndo={decided.length > 0} showHint={swipes < 2}
        onDecide={decide} onUndo={undo}
        onOffer={(it) => setSheet({ type: 'offer', item: it })}
        onOpen={(it) => setSheet({ type: 'detail', item: it })}
        km={f.km} nextKm={wideKm} onWiden={() => wideKm && setF({ ...f, km: wideKm })} />
    </>
  );
}
Object.assign(window, { GzxRangeMap, GzxDeckEnd, SwipeCard, Deck, DetailSheet, OfferSheet, FilterSheet, LocationSheet, DiscoverScreen });

const GZ_REPORT = [
  { id: 'scam', t: 'Looks like a scam', d: 'Asks for payment upfront or off the app', icon: 'warning-octagon' },
  { id: 'fake', t: 'Fake or misleading', d: "Photos or details don't match the item", icon: 'image-broken' },
  { id: 'banned', t: 'Prohibited item', d: 'Weapons, drugs, counterfeit or stolen goods', icon: 'prohibit' },
  { id: 'price', t: 'Price is wrong', d: 'Bait price or different price in chat', icon: 'currency-ngn' },
  { id: 'sold', t: 'Already sold', d: 'Item is no longer available', icon: 'tag' },
  { id: 'abuse', t: 'Offensive content', d: 'Rude, hateful or inappropriate', icon: 'chat-circle-slash' },
];
function ReportSheet({ item, onClose, onSubmit }) {
  const s = GZ_SELLERS[item.seller], first = s.name.split(' ')[0];
  const [step, setStep] = useState(0), [why, setWhy] = useState(null), [note, setNote] = useState(''), [block, setBlock] = useState(false), [busy, setBusy] = useState(false);
  const r = GZ_REPORT.find((x) => x.id === why);
  const send = () => { setBusy(true); setTimeout(() => { setBusy(false); setStep(2); }, 900); };
  return (
    <Sheet onClose={onClose}>
      {step < 2 && (
        <div className="gz-row" style={{ gap: 8, marginBottom: 16 }}>
          {step === 1 && <button className="gz-iconbtn" onClick={() => setStep(0)} aria-label="Back"><Ic n="caret-left" s={20} /></button>}
          <div style={{ flex: 1 }}>
            <div className="gz-display" style={{ fontSize: 22, lineHeight: 1.2 }}>{step === 0 ? 'Report this listing' : r.t}</div>
            <div className="gz-sm gz-mute" style={{ marginTop: 2 }}>{step === 0 ? `What's wrong with ${item.title.toLowerCase()}?` : 'Details help us check faster.'}</div>
          </div>
        </div>
      )}
      {step === 0 && (
        <div key="s0" style={{ display: 'flex', flexDirection: 'column', gap: 8, animation: 'gzFade 180ms var(--ease-out)' }}>
          {GZ_REPORT.map((x) => (
            <button key={x.id} className={'gz-opt' + (why === x.id ? ' on' : '')} onClick={() => setWhy(x.id)}>
              <Ic n={x.icon} s={22} />
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 }}><span style={{ fontWeight: 600, fontSize: 15 }}>{x.t}</span><span className="gz-cap gz-mute">{x.d}</span></span>
              <span className="gz-radio"></span>
            </button>
          ))}
          <button className="gz-btn primary block" style={{ marginTop: 12 }} disabled={!why} onClick={() => setStep(1)}>Continue</button>
        </div>
      )}
      {step === 1 && (
        <div key="s1" style={{ animation: 'gzFade 180ms var(--ease-out)' }}>
          <div className="gz-field">
            <span className="gz-label">Details (optional)</span>
            <textarea className="gz-input" rows={4} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={why === 'scam' ? 'e.g. Seller asked me to send money before meeting' : 'Tell us what you noticed'} style={{ height: 'auto', padding: '12px 16px', resize: 'none', lineHeight: 1.45 }}></textarea>
            <span className="gz-cap gz-mute" style={{ alignSelf: 'flex-end' }}>{note.length}/300</span>
          </div>
          <button className={'gz-opt' + (block ? ' on' : '')} onClick={() => setBlock(!block)} style={{ marginBottom: 16 }}>
            <span className="gz-check" style={{ background: block ? 'var(--ink)' : 'transparent', color: '#fff', borderColor: block ? 'var(--ink)' : undefined }}>{block && <Ic n="check" s={14} />}</span>
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 }}><span style={{ fontWeight: 600, fontSize: 15 }}>Also block {first}</span><span className="gz-cap gz-mute">You won't see their listings or messages</span></span>
          </button>
          {why === 'scam' && <div className="gz-row gz-cap" style={{ gap: 8, padding: 12, borderRadius: 12, background: 'var(--surface-soft)', marginBottom: 16, alignItems: 'flex-start' }}><Ic n="shield-check" s={16} /><span>Never pay before you see the item. Swipas holds payment until you confirm pickup.</span></div>}
          <button className="gz-btn primary block" disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Send report'}</button>
          <div className="gz-cap gz-mute" style={{ textAlign: 'center', marginTop: 10 }}>{first} won't know who reported this.</div>
        </div>
      )}
      {step === 2 && (
        <div key="s2" style={{ textAlign: 'center', padding: '16px 0 4px', animation: 'gzFade 200ms var(--ease-out)' }}>
          <span style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--success, #428619)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', animation: 'gzPop 320ms var(--ease-out)' }}><Ic n="check" s={30} /></span>
          <div className="gz-display" style={{ fontSize: 22, margin: '14px 0 6px' }}>Thanks for reporting</div>
          <div className="gz-sm gz-mute" style={{ margin: '0 auto 20px', maxWidth: 290 }}>Our team reviews reports within 24 hours. We've hidden this listing from your deck{block ? ` and blocked ${first}` : ''}.</div>
          <button className="gz-btn primary block" onClick={() => onSubmit({ item, why, note, block })}>Done</button>
        </div>
      )}
    </Sheet>
  );
}
Object.assign(window, { ReportSheet });
