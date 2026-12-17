// The web pages (design 12): Discover with filters, Saved, Inbox with the chat beside the
// list, Sell, Profile with your listings, and the listing detail dialog.

const GZX_LUM = {};
function useDarkTop(src) {
  const [dk, setDk] = useState(() => src ? GZX_LUM[src] : false);
  useEffect(() => {
    if (!src) { setDk(false); return; }
    if (src in GZX_LUM) { setDk(GZX_LUM[src]); return; }
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { try { const c = document.createElement('canvas'); c.width = 24; c.height = 24; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 24, 24); const pick = (y0, y1) => { const d = x.getImageData(0, y0, 24, y1 - y0).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return s / (d.length / 4); }; GZX_LUM[src] = { top: pick(0, 4) < 140, bot: pick(20, 24) < 140 }; } catch (e) { GZX_LUM[src] = { top: false, bot: false }; } setDk(GZX_LUM[src]); };
    im.src = src;
  }, [src]);
  return dk || { top: false, bot: false };
}

function useShownSrc(it, ph) {
  const sid = gzSlotId(it, ph), base = it.img && (ph === 0 || !it.photos || it.photos < 2) ? it.img : null;
  const [src, setSrc] = useState(base);
  useEffect(() => {
    if (base) { setSrc(base); return; }
    const read = () => { const el = document.getElementById(sid); const im = el && el.shadowRoot && el.shadowRoot.querySelector('img'); const s = im && im.src && im.style.display !== 'none' ? im.src : null; setSrc((o) => o === s ? o : s); };
    read(); const t = setInterval(read, 500); return () => clearInterval(t);
  }, [sid, base]);
  return src;
}

function GzxCard({ it, app, S }) {
  const now = app.now, exp = it.exp <= now, sv = app.saved.includes(it.id), th = app.threads.find((t) => t.itemId === it.id), asked = app.relistReq.includes(it.id);
  const open = () => { if (!exp) app.setSheet({ type: 'detail', item: it }); };
  const n = Math.max(1, it.photos || 1), [ph, setPh] = useState(0);
  const lum = useDarkTop(useShownSrc(it, ph));
  const scrub = (e) => { if (n < 2 || exp) return; const r = e.currentTarget.getBoundingClientRect(); setPh(Math.min(n - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * n)))); };
  const save = (e) => { e.stopPropagation(); S.toggleSave(it); app.toast({ msg: sv ? 'Removed from saved' : "Saved. We'll remind you before it ends.", icon: 'heart' }); };
  return (
    <div className={'gzx-card' + (exp ? ' exp' : '')} role="button" tabIndex={exp ? -1 : 0} aria-label={it.title} onClick={open} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>
      <div className="gzx-card-ph" onMouseMove={scrub} onMouseLeave={() => setPh(0)}>
        <Photo key={'p' + ph} item={it} idx={ph} />
        {n > 1 && !exp && <div className={'gzx-card-dots' + (lum.bot ? ' dk' : '')} aria-hidden="true">{Array.from({ length: n }, (_, k) => <i key={k} className={k === ph ? 'on' : ''}></i>)}</div>}
        {exp && <div className="gzx-ended"><span className="gz-badge" style={{ background: '#fff', border: '1px solid var(--hairline-light)' }}>Ended</span></div>}
        <div className="gzx-card-top">{!exp ? <Left exp={it.exp} now={now} pill /> : <span></span>}<button className={'gzx-heart' + (sv ? ' on' : '')} aria-label={sv ? 'Remove from saved' : 'Save'} aria-pressed={sv} onClick={save}><Ic n="heart" fill={sv} /></button></div>
      </div>
      <div className="gzx-card-b">
        <div className="gzx-price">{gzNaira(it.price)}</div>
        <div className="gzx-ttl">{it.title}</div>
        <div className="gzx-meta">{it.km} km · {(it.area || '').split(',')[0]}</div>
        {(th || exp) && <div style={{ marginTop: 8 }}>{th ? <StatusBadge s={th.status} /> : asked ? <span className="gz-badge dead"><Ic n="check" s={12} />Relist requested</span> : <button className="gz-btn ghost gzx-sm-btn" onClick={(e) => { e.stopPropagation(); app.askRelist(it); }}>Ask to relist</button>}</div>}
      </div>
    </div>
  );
}

function GzxDiscover({ app, S, mobile }) {
  const [view, setView] = useState(() => localStorage.getItem('gzx-view2') || 'swipe');
  useEffect(() => { localStorage.setItem('gzx-view2', view); }, [view]);
  const [q, setQ] = useState('');
  const qq = q.trim().toLowerCase();
  const [condMore, setCondMore] = useState(false);
  const swRef = useRef(null), [swH, setSwH] = useState(null);
  // While the distance changes, the range map pops up over Browse, then fades 1.8 s after you let go.
  const [mapOn, setMapOn] = useState(false), [mapDrag, setMapDrag] = useState(false), mapT = useRef(null), mapFirst = useRef(true);
  useEffect(() => { if (mapFirst.current) { mapFirst.current = false; return; } setMapOn(true); clearTimeout(mapT.current); if (!mapDrag) mapT.current = setTimeout(() => setMapOn(false), 1800); return () => clearTimeout(mapT.current); }, [app.f.km, mapDrag]);
  useEffect(() => {
    if (!mobile || view !== 'swipe') return;
    const fit = () => { const el = swRef.current; if (!el) return; const sc = el.closest('.gzx-mscroll'); const cTop = sc ? sc.getBoundingClientRect().top : 0, cH = sc ? sc.clientHeight : window.innerHeight, st = sc ? sc.scrollTop : window.scrollY; const top = el.getBoundingClientRect().top - cTop + st; const nav = document.querySelector('.gzx-bnav'); setSwH(Math.max(420, Math.round(cH - (nav ? nav.offsetHeight : 68) - top - 8))); };
    fit(); const t = setTimeout(fit, 120); window.addEventListener('resize', fit); return () => { clearTimeout(t); window.removeEventListener('resize', fit); };
  }, [mobile, view, qq]);
  const [batches, setBatches] = useState(0), [loading, setLoading] = useState(false), moreRef = useRef(null);
  const headRef = useRef(null), [stuck, setStuck] = useState(false);
  useEffect(() => {
    const h = () => { const el = headRef.current; if (!el) return; const rc = el.getBoundingClientRect(), top = mobile ? 56 : 64; const p = Math.min(1, Math.max(0, (top - rc.top) / Math.max(1, rc.height))); el.style.opacity = String(1 - p); el.style.transform = `translateY(${-p * 16}px)`; setStuck(p > 0.98); };
    document.addEventListener('scroll', h, true); window.addEventListener('resize', h); h();
    return () => { document.removeEventListener('scroll', h, true); window.removeEventListener('resize', h); };
  }, [mobile, view]);
  const f = app.f, setF = app.setF;
  const hidden = app.decided.filter((d) => d.act === 'report').map((d) => d.id);
  const items = S.filterFn(f).filter((i) => !hidden.includes(i.id) && (!qq || (i.title + ' ' + i.cat + ' ' + i.area).toLowerCase().includes(qq)));
  const active = (f.km !== 5 ? 1 : 0) + (f.cond !== 'Any' ? 1 : 0) + (f.sort !== 'Nearest' ? 1 : 0);
  const seg = <div className="gzx-viewseg" role="tablist" aria-label="View">{[['swipe', 'Swipe', 'cards'], ['grid', 'Grid', 'squares-four']].map(([k, l, ic]) => <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => setView(k)}><Ic n={ic} s={16} />{l}</button>)}</div>;
  const search = <div className="gzx-search"><Ic n="magnifying-glass" s={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search listings" aria-label="Search listings" />{q && <button onClick={() => setQ('')} aria-label="Clear search" style={{ display: 'flex' }}><Ic n="x-circle" fill s={18} /></button>}</div>;
  const sort = <label className="gzx-selwrap"><select value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} aria-label="Sort by">{['Nearest', 'Ending soon', 'Lowest price'].map((s) => <option key={s}>{s}</option>)}</select><Ic n="caret-down" /></label>;
  const sub = `${items.length} live listing${items.length === 1 ? '' : 's'} ${f.km >= gzStateKm() ? 'across Abuja' : `within ${f.km} km of ${GZ_ME.area.split(',')[0]}`}. Each one is up for 24 hours.`;
  const extra = [];
  for (let b = 1; b <= batches; b++) items.forEach((it, k) => { const id = it.id + '~' + b; let c = GZ_ALL.find((x) => x.id === id); if (!c) { c = { ...it, id, km: +(it.km + b * 0.7).toFixed(1), exp: it.exp + (b * 3 + k) * 36e5 }; GZ_ALL.push(c); } extra.push(c); });
  const canMore = !GZ_LIVE && batches < 3 && items.length > 0;
  useEffect(() => {
    const el = moreRef.current; if (!el || !canMore || loading) return;
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { setLoading(true); setTimeout(() => { setBatches((n) => n + 1); setLoading(false); }, 1200); } }, { rootMargin: '200px' });
    io.observe(el); return () => io.disconnect();
  }, [canMore, loading, view, items.length]);
  useEffect(() => { setBatches(0); }, [f.cat, f.km, f.cond, f.sort, qq]);
  const grid = items.length ? <><div className="gzx-grid">{[...items, ...extra].map((it) => <GzxCard key={it.id} it={it} app={app} S={S} />)}{loading && Array.from({ length: 4 }, (_, i) => <div key={'sk' + i} className="gzx-skel" aria-hidden="true"><div className="gzx-skel-ph"></div><i style={{ width: '40%' }}></i><i style={{ width: '80%' }}></i><i style={{ width: '55%' }}></i></div>)}</div>{canMore ? <div ref={moreRef} className="gzx-more" aria-live="polite">{loading ? 'Loading more listings' : ''}</div> : <div className="gzx-more end"><div className="gzx-widen"><span className="gzx-widen-i" aria-hidden="true"><Ic n="map-trifold" s={22} /></span><b>{f.km >= gzStateKm() ? "You've seen everything across Abuja" : `You've seen everything within ${f.km} km`}</b><span>{f.km >= gzStateKm() ? 'New listings go up all day. Check back soon or try another area.' : 'Go further to see more listings.'}</span><div className="gzx-widen-row">{[10, 20, gzStateKm()].filter((k) => f.km < gzStateKm() && k > f.km && k <= gzStateKm()).map((k) => <button key={k} className="gz-chip" onClick={() => { setF({ ...f, km: k }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Ic n="arrows-out-simple" s={14} />{gzKmLabel(k)}</button>)}<button className="gz-chip" onClick={() => app.setSheet({ type: 'loc' })}><Ic n="map-pin" s={14} />Change area</button></div></div></div>}</>
    : <div className="gzx-empty"><Ic n="magnifying-glass" s={32} /><b>Nothing live matches that</b><span>Try a wider distance or another category.</span><button className="gz-btn primary" onClick={() => { setQ(''); setF({ ...f, km: 10, cat: 'All', cond: 'Any' }); }}>Widen search</button></div>;
  const soon = S.filterFn({ ...f, km: gzStateKm(), cat: 'All', cond: 'Any' }).filter((i) => !hidden.includes(i.id) && i.exp > app.now).sort((a, b) => a.exp - b.exp).slice(0, 3);
  const showSpot = view === 'grid' && f.cat === 'All' && !qq && soon.length > 0;
  const spot = showSpot && <div className="gzx-spot-sticky"><div className="gzx-spot">
    <div className="gzx-dream" aria-hidden="true"><span style={{ background: '#c3d0f4', width: '40%', height: '180%', left: '-8%', top: '-60%' }}></span><span style={{ background: '#a9b2ee', width: '34%', height: '160%', right: '-6%', top: '-40%', animationDelay: '-7s', animationDuration: '26s' }}></span><span style={{ background: '#b7a6ea', width: '24%', height: '170%', left: '36%', top: '-30%', animationDelay: '-13s', animationDuration: '30s' }}></span><span className="streak" style={{ left: '28%', top: '-60%', height: '220%' }}></span></div>
    <div className="gzx-spot-copy"><span className="gzx-spot-tag"><Ic n="timer" s={16} />Ending soon</span><h2>Last call nearby</h2><p>These listings come down in the next few hours. Make an offer before they go.</p><button className="gzx-spot-btn" onClick={() => setF({ ...f, km: gzStateKm(), sort: 'Ending soon' })}>See all ending soon<Ic n="arrow-right" s={16} /></button></div>
    <div className="gzx-spot-row">{soon.map((it) => <button key={it.id} className="gzx-spot-card" onClick={() => app.setSheet({ type: 'detail', item: it })} aria-label={it.title}><div className="gzx-spot-ph"><Photo item={it} /><div className="t"><Left exp={it.exp} now={app.now} pill /></div></div><div className="b"><b>{gzNaira(it.price)}</b><span>{it.title}</span><em><Left exp={it.exp} now={app.now} /></em></div></button>)}</div>
  </div></div>;
  const rangeMap = <GzxRangeMap km={f.km} items={S.filterFn({ ...f, km: gzStateKm() }).filter((i) => !hidden.includes(i.id))} />;
  const swipe = <div className="gzx-swipewrap">
    {qq && !app.deck.some((i) => (i.title + ' ' + i.cat + ' ' + i.area).toLowerCase().includes(qq)) ? <div className="gzx-empty" style={{ flex: 1 }}><Ic n="magnifying-glass" s={32} /><b>Nothing live matches that</b><span>Try another word or clear your search.</span><button className="gz-btn primary" onClick={() => setQ('')}>Clear search</button></div> : <div className="gz web gzx-swipe" ref={swRef} style={mobile && swH ? { height: swH } : undefined}>{!mobile && <div className={'gzx-mapin' + (mapOn ? ' on' : '')} aria-hidden={!mapOn}>{rangeMap}</div>}<DiscoverScreen app={qq ? { ...app, deck: app.deck.filter((i) => (i.title + ' ' + i.cat + ' ' + i.area).toLowerCase().includes(qq)) } : app} /></div>}
    {!mobile && <div className="gzx-howto">
      {[['arrow-right', 'Save', 'Drag the card right or press the heart.'], ['arrow-left', 'Pass', 'Drag left or press the cross.'], ['arrow-up', 'Make an offer', 'Drag up or press the offer button.'], ['cursor-click', 'See details', 'Click the card for photos and the seller.']].map(([ic, t, d]) => <div key={t}><span className="k"><Ic n={ic} /></span><span><b>{t}</b>{d}</span></div>)}
    </div>}
  </div>;
  if (mobile) return (
    <div className="gzx-page gzx-mswipe">
      {<div className="gz-dream gzx-mdream" aria-hidden="true"><span style={{ background: '#c3d0f4', width: 340, height: 220, left: -80, top: -40 }}></span><span style={{ background: '#a9b2ee', width: 260, height: 200, right: -60, top: 10, animationDelay: '-5s' }}></span><span style={{ background: '#b7a6ea', width: 170, height: 240, left: '46%', top: 40, animationDelay: '-9s' }}></span><span style={{ background: '#dfe6f8', width: 300, height: 160, left: -40, top: 260, animationDelay: '-3s' }}></span><span style={{ background: '#c3d0f4', width: 280, height: 200, right: -60, top: 440, animationDelay: '-11s' }}></span></div>}
      <div className="gzx-phead gzx-mhead" ref={headRef}><div style={{ flex: 1, minWidth: 0 }}><h1 className="gzx-h1">{f.cat === 'All' ? 'Secondhand near you' : f.cat}</h1><p className="gzx-msub"><span className="live"><i></i>{items.length} live</span><span>{f.km >= gzStateKm() ? 'Across Abuja' : `${f.km} km of ${GZ_ME.area.split(',')[0]}`}</span><span>24h each</span></p></div><div className="gzx-viewseg icon" role="tablist" aria-label="View">{[['swipe', 'Swipe', 'cards'], ['grid', 'Grid', 'squares-four']].map(([k, l, ic]) => <button key={k} role="tab" aria-selected={view === k} aria-label={l} className={view === k ? 'on' : ''} onClick={() => setView(k)}><Ic n={ic} s={18} /></button>)}</div></div>
      {<div className={'gzx-stool' + (stuck ? ' stuck' : '')}><div className="gzx-mbar">{search}<button className="gzx-fbtn" onClick={() => app.setSheet({ type: 'filter' })} aria-label="Filters and sort"><Ic n="sliders-horizontal" />{active ? <span className="gzx-n">{active}</span> : null}</button></div></div>}
      <div className="gzx-chips">{GZ_CATS.map((c) => <button key={c} className={'gz-chip' + (f.cat === c ? ' on' : '')} onClick={() => setF({ ...f, cat: c })}>{c}</button>)}</div>
      {spot}
      {view === 'grid' ? grid : swipe}
    </div>
  );
  return (
    <div className="gzx-page gzx-disc">
      <aside className="gzx-filters" aria-label="Filters">
        <div className="gzx-fg"><h4>Location</h4><button className="gzx-locbtn" onClick={() => app.setSheet({ type: 'loc' })}><Ic n="map-pin" fill s={18} /><span>{gzxLoc(f)}</span><Ic n="caret-right" s={14} /></button></div>
        <div className="gzx-fg"><h4>Category</h4><div className="gzx-catlist">{GZ_CATS.map((c) => <button key={c} className={f.cat === c ? 'on' : ''} aria-pressed={f.cat === c} onClick={() => setF({ ...f, cat: c })}>{c === 'All' ? 'All categories' : c}<span className="n">{S.filterFn({ ...f, cat: c }).filter((i) => !hidden.includes(i.id)).length}</span></button>)}</div></div>
        <div className="gzx-fg"><DistancePicker km={f.km} setKm={(km) => setF({ ...f, km })} onDrag={setMapDrag} /></div>
        {view === 'grid' && <div className={'gzx-mapfloat' + (mapOn ? ' on' : '')} aria-hidden={!mapOn}>{rangeMap}</div>}
        <div className="gzx-fg"><h4>Condition</h4><div className="gzx-condl">{['Any', 'Like new', 'Good', 'Fair'].slice(0, condMore || ['Good', 'Fair'].includes(f.cond) ? 4 : 2).map((c) => <button key={c} className={f.cond === c ? 'on' : ''} aria-pressed={f.cond === c} onClick={() => setF({ ...f, cond: c })}>{c}</button>)}</div>{!['Good', 'Fair'].includes(f.cond) && <button className="gzx-link" style={{ marginTop: 8 }} onClick={() => setCondMore(!condMore)} aria-expanded={condMore}><span>{condMore ? 'Show less' : 'Show more'}</span><Ic n={condMore ? 'caret-up' : 'caret-down'} s={14} /></button>}</div>
        {(active > 0 || f.cat !== 'All') && <button className="gzx-link" style={{ alignSelf: 'flex-start' }} onClick={() => setF({ cat: 'All', km: 5, sort: 'Nearest', cond: 'Any' })}><Ic n="arrow-counter-clockwise" s={16} /><span>Reset filters</span></button>}
      </aside>
      <section style={{ minWidth: 0 }}>
        <div className="gzx-phead" ref={headRef}><div><h1 className="gzx-h1">{f.cat === 'All' ? 'Secondhand near you' : f.cat}</h1><p className="gzx-sub">{sub}</p></div></div>
        <div className={'gzx-stool' + (stuck ? ' stuck' : '')}><div className="gzx-tool">{search}{sort}{seg}</div></div>
        {spot}
        {view === 'grid' ? grid : swipe}
      </section>
    </div>
  );
}

function GzxGallery({ it }) {
  const n = Math.max(1, it.photos || 1), [ph, setPh] = useState(0), [hold, setHold] = useState(false);
  const lum = useDarkTop(useShownSrc(it, ph));
  useEffect(() => { setPh(0); }, [it.id]);
  useEffect(() => { if (n < 2 || hold) return; const t = setTimeout(() => setPh((i) => (i + 1) % n), 3000); return () => clearTimeout(t); }, [ph, n, hold]);
  useEffect(() => { if (n < 2) return; const k = (e) => { if (e.key === 'ArrowRight') setPh((i) => (i + 1) % n); if (e.key === 'ArrowLeft') setPh((i) => (i + n - 1) % n); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [n]);
  const go = (d) => (e) => { e.stopPropagation(); setPh((i) => (i + d + n) % n); };
  const tap = (e) => { if (n < 2) return; const r = e.currentTarget.getBoundingClientRect(); setPh((i) => (i + (e.clientX - r.left > r.width / 2 ? 1 : n - 1)) % n); };
  return (
    <div className={'gzx-dph' + (lum.top ? ' dk' : '')} onClick={tap} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} style={{ cursor: n > 1 ? 'pointer' : undefined }}>
      <Photo key={'p' + ph} item={it} idx={ph} className={ph > 0 ? 'slide' : ''}><GzStory n={n} i={ph} paused={hold} /></Photo>
      {n > 1 && <><button className="gzx-gal prev" onClick={go(-1)} aria-label="Previous photo"><Ic n="caret-left" s={18} /></button><button className="gzx-gal next" onClick={go(1)} aria-label="Next photo"><Ic n="caret-right" s={18} /></button><span className="gzx-gal-n">{ph + 1} / {n}</span></>}
    </div>
  );
}

function GzxDetail({ it, app, S, mobile }) {
  useEffect(() => { if (GZ_LIVE && it && it.seller !== 'me') gzLiveView(it.id); }, [it && it.id]);
  const now = app.now, s = GZ_SELLERS[it.seller], ms = it.exp - now, exp = ms <= 0, warn = !exp && ms < 3 * GZ_H;
  const sv = app.saved.includes(it.id), th = app.threads.find((t) => t.itemId === it.id);
  const close = () => app.setSheet(null);
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') close(); }; addEventListener('keydown', k); const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { removeEventListener('keydown', k); document.body.style.overflow = o; }; }, []);
  const openChat = () => { close(); S.setTab('inbox'); app.setThread(th.id); };
  return (
    <div className="gzx-modal" role="dialog" aria-modal="true" aria-label={it.title}>
      {!mobile && <div className="gzx-scrim" onClick={close}></div>}
      <div className="gzx-dpanel">
        <button className="gzx-close" onClick={close} aria-label="Close"><Ic n={mobile ? 'arrow-left' : 'x'} /></button>
        <GzxGallery it={it} />
        <div className="gzx-dinfo">
          <div className={'gzx-timer' + (warn ? ' warn' : '')}>
            <div className="gz-between" style={{ alignItems: 'baseline' }}><span className="gz-sm" style={{ fontWeight: 600 }}><Ic n="timer" s={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />{exp ? 'Listing ended' : 'Ends in'}</span><span className="gzx-disp" style={{ fontSize: 22, fontVariantNumeric: 'tabular-nums' }}>{exp ? '00:00:00' : gzClock(ms)}</span></div>
            <div className="bar"><i style={{ width: Math.max(0, Math.min(1, ms / (24 * GZ_H))) * 100 + '%' }}></i></div>
          </div>
          <div>
            <h1>{it.title}</h1>
            <div className="gz-row" style={{ gap: 12, marginTop: 10, flexWrap: 'wrap' }}><span className="gzx-disp" style={{ fontSize: 32, letterSpacing: '-.5px' }}>{gzNaira(it.price)}</span><span className="gz-badge">{it.nego ? 'Open to offers' : 'Fixed price'}</span>{th && <StatusBadge s={th.status} />}</div>
          </div>
          <div className="gzx-facts">{[['sparkle', 'Condition', it.cond], ['tag', 'Category', it.cat], ['navigation-arrow', 'Distance', it.km + ' km away'], ['map-pin', 'Area', (it.area || '').split(',')[0]]].map(([ic, l, v]) => <div key={l}><span className="i"><Ic n={ic} s={18} /></span><span className="t"><span>{l}</span><b>{v}</b></span></div>)}</div>
          {it.why && <div><h3>Reason for selling</h3><p>{it.why}</p></div>}
          {it.desc && <div><h3>Item details</h3><p>{it.desc}</p></div>}
          {it.windows && it.windows.length > 0 && <div><h3>Meetup times</h3><div className="gzx-wins">{it.windows.map((w) => <span key={w}><Ic n="calendar-blank" s={14} />{w}</span>)}</div></div>}
          <div style={{ padding: '16px 0', borderTop: '1px solid var(--hairline-light)', borderBottom: '1px solid var(--hairline-light)' }}><SellerLine s={s} />{GZ_LIVE && s && s.id && s.id !== 'me' && <SellerReviews id={s.id} />}</div>
          <div className="gzx-note"><Ic n="shield-check" fill s={22} style={{ flexShrink: 0, color: 'var(--success, #428619)' }} /><span>Pay through Swipas. Your money is held in escrow until you've inspected the item at the meetup.</span></div>
          <div className="gz-row" style={{ gap: 20, flexWrap: 'wrap' }}>
            <button className="gzx-link" onClick={() => app.setSheet({ type: 'report', item: it })}><Ic n="flag" s={16} /><span>Report listing</span></button>
          </div>
          <div className="gzx-dbar">
            <button className="gz-btn outline" style={{ width: 52, padding: 0, flexShrink: 0 }} onClick={() => app.setShareId(it.id)} aria-label="Share listing"><Ic n="share-network" s={20} /></button>
            <button className={'gz-btn ' + (sv ? 'primary' : 'outline')} style={{ width: 52, padding: 0, flexShrink: 0 }} onClick={() => S.toggleSave(it)} aria-label={sv ? 'Remove from saved' : 'Save'} aria-pressed={sv}><Ic n="heart" fill={sv} s={20} /></button>
            {exp ? (app.relistReq.includes(it.id) ? <button className="gz-btn ghost" style={{ flex: 1 }} disabled>Relist requested</button> : <button className="gz-btn primary" style={{ flex: 1 }} onClick={() => app.askRelist(it)}>Ask seller to relist</button>)
              : th ? <button className="gz-btn primary" style={{ flex: 1 }} onClick={openChat}><Ic n="chat-circle" s={18} />Open chat</button>
              : <button className="gz-btn cobalt" style={{ flex: 1 }} onClick={() => app.setSheet({ type: 'offer', item: it })}>Make an offer</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

function GzxSaved({ app, S }) {
  const items = app.saved.map(gzFind).filter(Boolean);
  const live = items.filter((i) => i.exp > app.now).length;
  return (
    <div className="gzx-page">
      <div className="gzx-phead"><div><h1 className="gzx-h1">Saved</h1>{items.length > 0 && <p className="gzx-sub">{live} still available. We'll remind you before each one ends.</p>}</div></div>
      {items.length ? <div className="gzx-grid">{items.map((it) => <GzxCard key={it.id} it={it} app={app} S={S} />)}</div>
        : <div className="gzx-empty"><Ic n="heart" s={32} /><b>Nothing saved yet</b><span>Press the heart on any listing to keep it here.</span></div>}
    </div>
  );
}

function GzxInbox({ app, S, mobile }) {
  const [box, setBox] = useState('Buying');
  const nSell = gzNewOffers(app.sellOffers), nBuy = app.threads.filter((x) => x.unread > 0).length;
  const list = box === 'Selling' ? <div className="gz web gzx-inline"><SellingInbox app={app} /></div>
    : !app.threads.length ? <div className="gzx-tempty" style={{ position: 'static', padding: 40 }}>Offers and conversations appear here.</div>
    : app.threads.map((t) => {
      const it = gzFind(t.itemId), s = GZ_SELLERS[t.seller], last = t.msgs[t.msgs.length - 1];
      return (
        <button key={t.id} className={'gzx-irow' + (S.th && S.th.id === t.id ? ' on' : '')} onClick={() => app.setThread(t.id)}>
          <div style={{ position: 'relative' }}><Thumb item={it} size={56} /><div style={{ position: 'absolute', right: -4, bottom: -4 }}><Avatar name={s.name} size={24} /></div></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="gz-between" style={{ alignItems: 'center' }}><span style={{ fontWeight: 600, fontSize: 15 }}>{s.name}</span>{t.unread ? <span className="gzx-n">{t.unread}</span> : null}</div>
            <div className="gzx-meta" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.title} · {last.txt}</div>
            <div style={{ marginTop: 6 }}><StatusBadge s={t.status} /></div>
          </div>
        </button>
      );
    });
  return (
    <div className="gzx-inbox">
      <section className="gzx-ilist">
        <div className="gzx-ilist-h"><h1 className="gzx-h1" style={{ fontSize: mobile ? 32 : 36 }}>Inbox</h1><div className="gz-seg">{[['Buying', nBuy], ['Selling', nSell]].map(([x, n]) => <button key={x} className={box === x ? 'on' : ''} onClick={() => setBox(x)}>{x}{n ? ` (${n})` : ''}</button>)}</div></div>
        <div className="gzx-ilist-b">{list}</div>
      </section>
      {!mobile && <section className="gz web gzx-tpane">{S.th ? <ThreadView key={S.th.id} app={app} t={S.th} /> : <div className="gzx-tempty"><Ic n="chat-circle" s={40} /><b>{box === 'Selling' ? 'Offers on your listings' : 'Your conversations'}</b><span>{box === 'Selling' ? 'Choose an offer to accept, counter or decline.' : 'Choose a chat to agree a price, book a meetup and pay.'}</span></div>}</section>}
    </div>
  );
}

function GzxSell({ app, mobile }) {
  if (mobile) return <div className="gz web gzx-sellpane"><SellScreen app={app} /></div>;
  return (
    <div className="gzx-page gzx-sell">
      <div style={{ paddingTop: 8 }}>
        <button className="gzx-link" style={{ marginBottom: 20 }} onClick={() => app.goBack()}><Ic n="arrow-left" s={16} /><span>Back</span></button>
        <h1 className="gzx-h1">Sell it today</h1>
        <p className="gzx-sub" style={{ maxWidth: 520 }}>Your listing goes live for 24 hours. People nearby save it, send offers and meet you to collect.</p>
        <ol className="gzx-steps">
          <li><span className="gzx-sti cam" aria-hidden="true"><Ic n="camera" s={24} /><i className="flash"></i></span><span><b>Add photos and a price</b>Up to five photos or a short video. Say why you're selling.</span></li>
          <li><span className="gzx-sti tmr" aria-hidden="true"><Ic n="timer" s={24} /></span><span><b>{gzIsPro(app) ? 'Live until it sells' : 'Live for 24 hours'}</b>{gzIsPro(app) ? 'You\u2019re on Swipas Pro, so you can skip the countdown. Your listing stays up until it sells.' : <>Buyers see the countdown, so offers come in fast. Relist with one click if it doesn't sell. <button className="gzx-link" style={{ display: 'inline-flex', marginTop: 4 }} onClick={() => app.setAcct('pro')}><Ic n="crown-simple" fill s={14} /><span>Pro listings stay up until they sell</span></button></>}</span></li>
          <li><span className="gzx-sti pay" aria-hidden="true"><Ic n="handshake" s={24} /><i className="coin"><Ic n="check" s={10} /></i></span><span><b>Meet and get paid</b>The buyer pays into escrow before the meetup. Hand the item over once they release payment.</span></li>
        </ol>
        <div className="gzx-note"><Ic n="receipt" s={22} style={{ flexShrink: 0 }} /><span>Listing is free. When it sells, Swipas takes {Math.round(GZ_FEE_RATE * 100)}% (minimum {gzNaira(GZ_FEE_MIN)}).</span></div>
      </div>
      <div className="gz web gzx-sellpane"><SellScreen app={app} /></div>
    </div>
  );
}

function GzxListRow({ m, app }) {
  const now = app.now, live = !m.sold && m.exp > now, o = app.sellOffers.filter((x) => x.mineId === m.id && x.status === 'new').length;
  const st = m.sold ? 'Sold for ' + gzNaira(m.sold) : m.exp <= now ? 'Expired' : gzLeft(m.exp, now);
  return (
    <div className="gzx-lr">
      <Thumb item={m} size={56} dim={!live && !m.sold} />
      <div style={{ minWidth: 0 }}><div className="gzx-ttl">{m.title}</div><div className="gzx-meta">{gzNaira(m.price)} · <span style={{ color: m.exp <= now && !m.sold ? 'var(--danger-text)' : undefined }}>{st}</span></div></div>
      <div className="st gzx-meta">{`${m.views || 0} views · ${m.saves || 0} saves`}</div>
      <div className="acts">
        {live && <button className="gz-btn ghost gzx-sm-btn" onClick={() => app.setListing(m.id)}>Offers{o ? <span className="gzx-n">{o}</span> : null}</button>}
        {!live && !m.sold && <button className="gz-btn primary gzx-sm-btn" onClick={() => app.setRelist(m.id)}>Relist</button>}
        {m.sold && <button className="gz-btn ghost gzx-sm-btn" onClick={() => app.setListing(m.id)}>View</button>}
        {live && <button className="gzx-icb" style={{ width: 36, height: 36, fontSize: 18 }} onClick={() => app.setEditId(m.id)} aria-label={'Edit ' + m.title}><Ic n="pencil-simple" /></button>}
      </div>
    </div>
  );
}

function GzxProfile({ app, S, mobile }) {
  const menu = [['crown-simple', 'Swipas Pro', app.acctState.pro ? 'Active' : gzNaira(GZ_PRO_PRICE) + '/mo', 'pro'], ['wallet', 'Wallet', gzNaira(app.wallet.bal), 'wallet'], ['gift', 'Referral centre', 'Get ' + gzNaira(1000), 'referral'], ['identification-card', 'Verification', { done: 'Verified seller', review: 'In review', todo: 'Verify ID' }[app.acctState.id], 'verify'], ['shield-check', 'Safety centre', '', 'safety'], ['bell', 'Notifications', '', 'notif'], ['prohibit', 'Blocked users', app.acctState.blocked.length ? String(app.acctState.blocked.length) : '', 'blocked'], ['question', 'Help', '', 'help']];
  const sold = GZ_SOLD.length, earned = GZ_SOLD.reduce((n, r) => n + r.sold, 0), avg = GZ_SOLD.reduce((n, r) => n + r.hrs, 0) / Math.max(1, sold);
  return (
    <div className="gzx-page gzx-prof">
      <aside>
        <div className="gzx-pcard">
          <div className="gz web gzx-inline gzx-portal"><ProfilePhoto app={app} /></div>
          <div className="gzx-disp" style={{ fontSize: 24, display: 'flex', gap: 6, alignItems: 'center', marginTop: 6 }}>{GZ_ME.name}<Ic n="seal-check" fill s={22} style={{ color: 'var(--blue-link)' }} />{gzIsPro(app) && <ProBadge />}</div>
          <div className="gzx-meta" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 4 }}>{GZ_ME.area} · {GZ_ME.rating ? <Ic n="star" fill s={14} style={{ color: '#ec7e00' }} /> : null}{gzRatingText(GZ_ME)}</div>
        </div>
        <div className="gz web gzx-inline" style={{ marginTop: 16 }}><ProPromo app={app} style={{ width: '100%' }} /></div>
        <div className="gzx-menu">{menu.map(([i, l, v, k]) => <button key={k} onClick={() => app.setAcct(k)}><Ic n={i} s={22} />{l}{v ? <span className="v">{v}</span> : <span className="v"></span>}<Ic n="caret-right" s={16} style={{ color: 'var(--stone)' }} /></button>)}</div>
        <button className="gz-btn outline block" style={{ color: 'var(--danger)', marginTop: 16 }} onClick={() => app.setSheet({ type: 'logout' })}><Ic n="sign-out" s={18} />Log out</button>
        <button className="gz-btn ghost block" style={{ marginTop: 8, height: 44, fontSize: 14, color: 'var(--danger-text)' }} onClick={() => app.setSheet({ type: 'delete' })}>Delete account</button>
      </aside>
      <section style={{ minWidth: 0 }}>
        <div className="gzx-sect" style={{ marginTop: mobile ? 32 : 0 }}><h2>Your listings</h2><button className="gzx-link" onClick={() => app.setListMgr({ tab: 'all' })}><span>Manage all {app.mine.length}</span><Ic n="arrow-right" s={14} /></button></div>
        <div className="gz web gzx-inline gzx-lsumw"><ListingsSummary app={app} /></div>
        <div className="gzx-lrows">{app.mine.slice(0, 6).map((m) => <GzxListRow key={m.id} m={m} app={app} />)}</div>
        <div className="gzx-sect"><h2>Sales history</h2><button className="gzx-link" onClick={() => app.setHistory(true)}><span>See all</span><Ic n="arrow-right" s={14} /></button></div>
        <div className="gzx-stats">{[[sold, 'Items sold'], [gzNaira(earned), 'Earned'], [gzHrs(avg), 'Average time to sell']].map(([v, l]) => <button key={l} className="gzx-stat" onClick={() => app.setHistory(true)}><span className="gzx-disp">{v}</span><span className="gzx-meta">{l}</span></button>)}</div>
      </section>
    </div>
  );
}
Object.assign(window, { GzxCard, GzxDiscover, GzxDetail, GzxSaved, GzxInbox, GzxSell, GzxProfile });
