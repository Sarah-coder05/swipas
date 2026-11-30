const GZ_MINE_X = [
  ['Office chair, mesh back', 32000, 1.2, 'office-chair', 200, 140, 2, 11], ['Rice cooker, 1.8 L', 14000, 0.6, 'cooking-pot', 30, 66, 1, 4], ['Nike running shoes, UK 8', 28000, 15.5, 'sneaker', 0, 89, 0, 6],
  ['Study desk lamp', 6500, 20.1, 'lamp', 50, 23, 0, 2], ['Samsung Galaxy A14', 85000, 11.2, 'device-mobile', 220, 201, 4, 19], ['Wall mirror, 60 cm', 12000, 3.1, 'frame-corners', 180, 37, 0, 3],
  ['Electric kettle', 9000, 18.4, 'coffee', 20, 41, 1, 2], ['HP laptop charger', 11000, 9.9, 'plug', 210, 58, 0, 5], ['Bookshelf, 4 tier', 26000, 22.3, 'books', 35, 74, 2, 9],
  ['Bluetooth earbuds', 13500, 5.6, 'headphones', 270, 122, 3, 14], ['Football boots, UK 9', 19000, 13.0, 'soccer-ball', 120, 31, 0, 1], ['Gas cylinder, 6 kg', 16000, 1.7, 'fire', 10, 52, 1, 3],
  ['Wooden stool', 7000, 17.8, 'chair', 40, 12, 0, 0], ['Iron, steam', 8000, 8.3, 't-shirt', 300, 19, 0, 1], ['Ceiling fan', 24000, 4.4, 'fan', 190, 47, 1, 4],
  ['Microwave, 20 L', 45000, -1.5, 'oven', 15, 96, 0, 7], ['Duvet set, double', 18000, -5, 'bed', 330, 61, 0, 5], ['Calculus textbook', 5000, -9, 'book-open', 100, 15, 0, 1],
  ['Gaming mouse', 9500, -0.6, 'mouse', 260, 88, 0, 9], ['Standing mirror', 21000, -14, 'frame-corners', 170, 33, 0, 2], ['Water dispenser', 38000, -20, 'drop', 200, 44, 0, 3],
  ['Mini fridge', 95000, -30, 'snowflake', 190, 150, 0, 12],
  ['Plastic chairs, set of 4', 20000, -40, 'chair', 0, 70, 0, 0, 19000], ['Blender, 3 speed', 15000, -50, 'cooking-pot', 30, 81, 0, 0, 14000], ['Phone tripod', 6000, -60, 'camera', 330, 29, 0, 0, 6000],
  ['Router, 4G', 22000, -70, 'wifi-high', 220, 54, 0, 0, 20000], ['Sandals, size 42', 9000, -80, 'sneaker', 40, 22, 0, 0, 8500], ['Curtains, 2 panels', 11000, -90, 'house-line', 300, 18, 0, 0, 10000],
].map(([title, price, hrs, icon, hue, views, xo, saves, sold], i) => ({ ...gzItem({ id: 'mx' + i, title, price, hrs, icon, hue }), views, xo, saves, ...(sold ? { sold } : {}) }));

const gzOffersFor = (app, m) => app.sellOffers.filter((o) => o.mineId === m.id && o.status === 'new').length;
const gzLStatus = (m, now) => m.sold ? 'sold' : m.exp <= now ? 'expired' : m.exp - now < 2 * GZ_H ? 'ending' : 'live';
const GZ_LTABS = [['all', 'All'], ['live', 'Live'], ['ending', 'Ending soon'], ['expired', 'Expired'], ['sold', 'Sold']];
const GZ_LSORTS = ['Ending soonest', 'Most offers', 'Most views', 'Highest price'];

function ListingsSummary({ app }) {
  const { mine, now } = app;
  const c = { live: 0, ending: 0, expired: 0, sold: 0 };
  mine.forEach((m) => { c[gzLStatus(m, now)]++; });
  const att = mine.filter((m) => !m.sold).map((m) => {
    const st = gzLStatus(m, now), o = gzOffersFor(app, m);
    if (o && st !== 'expired') return { m, p: 0, why: `${o} new offer${o > 1 ? 's' : ''}`, act: 'Review' };
    if (st === 'ending') return { m, p: 1, why: `Ends in ${gzClock(m.exp - now)}`, act: 'View' };
    if (st === 'expired' && m.saves) return { m, p: 2, why: `Expired · ${m.saves} people saved it`, act: 'Relist' };
    return null;
  }).filter(Boolean).sort((a, b) => a.p - b.p || a.m.exp - b.m.exp);
  const tiles = [['live', 'Live', c.live + c.ending], ['ending', 'Ending soon', c.ending], ['expired', 'Expired', c.expired], ['sold', 'Sold', c.sold]];
  return (
    <>
      <div className="gz-between" style={{ alignItems: 'baseline', margin: '24px 16px 10px' }}>
        <span className="gz-display" style={{ fontSize: 20 }}>Your listings</span>
        <button className="gz-sm" style={{ fontWeight: 600 }} onClick={() => app.setListMgr({ tab: 'all' })}>See all {mine.length}</button>
      </div>
      <div className="gz-lsum">
        {tiles.map(([k, l, n]) => <button key={k} className={'gz-lsum-t' + (k === 'ending' && n ? ' warn' : '') + (k === 'expired' && n ? ' exp' : '') + (k === 'live' && n ? ' live' : '')} onClick={() => app.setListMgr({ tab: k })}><span className="gz-display" style={{ fontSize: 22, lineHeight: 1 }}>{n}</span><span className="gz-cap">{l}</span></button>)}
      </div>
      {att.length > 0 && (
        <div style={{ margin: '14px 16px 0', background: 'var(--surface-soft)', borderRadius: 20, padding: '6px 14px' }}>
          <div className="gz-between" style={{ padding: '10px 0 4px' }}><span className="gz-label">Needs attention</span><span className="gz-cap gz-mute">{att.length}</span></div>
          {att.slice(0, 3).map(({ m, why, act }, i) => (
            <div key={m.id} className="gz-row" style={{ gap: 12, padding: '10px 0', borderTop: i ? '1px solid var(--hairline-light)' : 'none' }}>
              <Thumb item={m} size={44} dim={m.exp <= now} />
              <button style={{ flex: 1, minWidth: 0, textAlign: 'left' }} onClick={() => app.setListing(m.id)}>
                <div style={{ fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.title}</div>
                <div className="gz-cap" style={{ color: act === 'Review' ? 'var(--ink)' : act === 'View' ? 'var(--warning)' : 'var(--danger-text)', fontWeight: 600 }}>{why}</div>
              </button>
              <button className={'gz-btn ' + (act === 'View' ? 'outline' : 'primary')} style={{ height: 36, padding: '0 14px', fontSize: 14, flexShrink: 0 }} onClick={() => act === 'Relist' ? app.setRelist(m.id) : app.setListing(m.id)}>{act}</button>
            </div>
          ))}
          {att.length > 3 && <button className="gz-sm" style={{ fontWeight: 600, padding: '10px 0 12px', width: '100%', textAlign: 'left', borderTop: '1px solid var(--hairline-light)' }} onClick={() => app.setListMgr({ tab: 'all' })}>{att.length - 3} more need attention</button>}
        </div>
      )}
    </>
  );
}

function ListingRow({ app, m, sel, onSel, selecting }) {
  const { now } = app, st = gzLStatus(m, now), o = gzOffersFor(app, m);
  const right = st === 'sold' ? <span className="gz-cap" style={{ color: 'var(--success)', fontWeight: 600 }}>Sold {gzNaira(m.sold)}</span>
    : st === 'expired' ? <span className="gz-exp-tag">Expired</span>
    : <span className="gz-display" style={{ fontSize: 14, color: st === 'ending' ? 'var(--warning)' : 'var(--ink)' }}>{gzClock(m.exp - now)}</span>;
  return (
    <div className={'gz-lrow' + (sel ? ' on' : '') + (st === 'expired' ? ' exp' : '')} role="button" tabIndex={0} onClick={() => selecting ? onSel() : app.setListing(m.id)}>
      {selecting && <span className={'gz-lcheck' + (sel ? ' on' : '')} role="checkbox" aria-checked={sel}><Ic n="check" s={14} /></span>}
      <Thumb item={m} size={48} dim={st === 'expired' || st === 'sold'} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.title}</div>
        <div className="gz-cap gz-mute gz-row" style={{ gap: 6 }}>{gzNaira(m.price)} · <b style={{ fontWeight: 600 }}>{m.views} views</b>{o > 0 && st !== 'sold' && <span className="gz-lofr">{`${o} offer${o > 1 ? 's' : ''}`}</span>}</div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>{right}</div>
      {!selecting && st === 'expired' && <button className="gz-iconbtn" style={{ width: 36, height: 36, background: 'var(--white)', border: '1px solid var(--hairline-light)' }} aria-label="Relist" onClick={(e) => { e.stopPropagation(); app.setRelist(m.id); }}><Ic n="arrow-clockwise" s={16} /></button>}
    </div>
  );
}

function ListingsManager({ app, init }) {
  const { mine, now, setMine, toast, platform } = app;
  const [tab, setTab] = useState(init.tab || 'all'), [q, setQ] = useState(''), [sort, setSort] = useState(GZ_LSORTS[0]);
  const [sortOpen, setSortOpen] = useState(false), [selecting, setSelecting] = useState(false), [sel, setSel] = useState([]);
  const counts = { all: mine.length, live: 0, ending: 0, expired: 0, sold: 0 };
  mine.forEach((m) => { const s = gzLStatus(m, now); counts[s]++; if (s === 'ending') counts.live++; });
  const inTab = (m) => { const s = gzLStatus(m, now); return tab === 'all' || s === tab || (tab === 'live' && s === 'ending'); };
  const ql = q.trim().toLowerCase();
  let list = mine.filter((m) => inTab(m) && (!ql || m.title.toLowerCase().includes(ql)));
  const rank = { ending: 0, live: 1, expired: 2, sold: 3 };
  const cmp = { 'Ending soonest': (a, b) => rank[gzLStatus(a, now)] - rank[gzLStatus(b, now)] || (gzLStatus(a, now) === 'expired' || a.sold ? b.exp - a.exp : a.exp - b.exp), 'Most offers': (a, b) => gzOffersFor(app, b) - gzOffersFor(app, a), 'Most views': (a, b) => b.views - a.views, 'Highest price': (a, b) => b.price - a.price }[sort];
  list = [...list].sort(cmp);
  const grouped = tab === 'all' && sort === 'Ending soonest' && !ql;
  const groups = grouped ? [['ending', 'Ending soon'], ['live', 'Live'], ['expired', 'Expired'], ['sold', 'Sold']].map(([k, l]) => [l, list.filter((m) => gzLStatus(m, now) === k)]).filter(([, a]) => a.length) : [[null, list]];
  const selM = mine.filter((m) => sel.includes(m.id)), selExp = selM.filter((m) => gzLStatus(m, now) === 'expired');
  const toggle = (id) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);
  const exitSel = () => { setSelecting(false); setSel([]); };
  const bulkRelist = () => { const ids = selExp.map((m) => m.id); setMine((ms) => ms.map((x) => ids.includes(x.id) ? { ...x, exp: Date.now() + 24 * GZ_H, views: 0, offers: 0, xo: 0 } : x)); toast({ msg: `${ids.length} listing${ids.length > 1 ? 's' : ''} relisted for 24 hours`, icon: 'arrow-clockwise' }); exitSel(); };
  const bulkRemove = () => { const ids = [...sel], prev = mine; setMine((ms) => ms.filter((x) => !ids.includes(x.id))); toast({ msg: `${ids.length} removed`, icon: 'trash', act: 'Undo', onAct: () => setMine(prev) }); exitSel(); };
  const selectable = list.filter((m) => !m.sold);
  return (
    <div className="gz-full">
      <Header title="Your listings" sub={`${counts.all} listings · ${counts.live} live`}
        left={<button className="gz-iconbtn" onClick={() => selecting ? exitSel() : app.setListMgr(null)} aria-label={selecting ? 'Cancel selection' : 'Back'}><Ic n={selecting ? 'x' : platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>}
        right={<button className="gz-sm" style={{ fontWeight: 600, padding: '0 8px', minHeight: 44 }} onClick={() => selecting ? setSel(sel.length === selectable.length ? [] : selectable.map((m) => m.id)) : setSelecting(true)}>{selecting ? (sel.length === selectable.length && sel.length ? 'Clear' : 'Select all') : 'Select'}</button>} />
      <div className="gz-lbar">
        <div style={{ position: 'relative' }}>
          <Ic n="magnifying-glass" s={18} style={{ position: 'absolute', left: 14, top: 13, color: 'var(--stone)' }} />
          <input className="gz-input" style={{ height: 44, paddingLeft: 40 }} placeholder={`Search ${counts.all} listings`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search listings" />
        </div>
        <div className="gz-ltabs">{GZ_LTABS.map(([k, l]) => <button key={k} className={'gz-chip' + (tab === k ? ' on' : '') + (k === 'expired' ? ' exp' : '')} onClick={() => { setTab(k); setSel([]); }}>{l}<span className="gz-ltab-n">{counts[k]}</span></button>)}</div>
        <div className="gz-between">
          <span className="gz-cap gz-mute">{list.length} {list.length === 1 ? 'listing' : 'listings'}</span>
          <button className="gz-row gz-cap" style={{ gap: 4, fontWeight: 600, minHeight: 32 }} onClick={() => setSortOpen(true)}><Ic n="sort-ascending" s={16} />{sort}</button>
        </div>
      </div>
      <div className="gz-body"><div style={{ padding: '0 16px 24px' }}>
        {tab === 'expired' && counts.expired > 0 && !selecting && (
          <div className="gz-row" style={{ gap: 12, background: 'var(--surface-soft)', borderRadius: 16, padding: '12px 14px', margin: '4px 0 8px' }}>
            <Ic n="arrow-clockwise" s={20} />
            <div className="gz-sm" style={{ flex: 1 }}>{counts.expired} expired. Relist them together for another 24 hours.</div>
            <button className="gz-btn primary" style={{ height: 36, padding: '0 14px', fontSize: 14, flexShrink: 0 }} onClick={() => { setSelecting(true); setSel(mine.filter((m) => gzLStatus(m, now) === 'expired').map((m) => m.id)); }}>Relist all</button>
          </div>
        )}
        {groups.map(([label, arr]) => (
          <div key={label || 'flat'}>
            {label && <div className="gz-between" style={{ padding: '16px 0 6px' }}><span className="gz-label">{label}</span><span className="gz-cap gz-mute">{arr.length}</span></div>}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {arr.map((m) => <ListingRow key={m.id} app={app} m={m} selecting={selecting && !m.sold} sel={sel.includes(m.id)} onSel={() => toggle(m.id)} />)}
            </div>
          </div>
        ))}
        {!list.length && <div style={{ textAlign: 'center', padding: '56px 16px' }}><div style={{ fontWeight: 600, marginBottom: 4 }}>{ql ? `No listings match "${q}"` : 'Nothing here yet'}</div><div className="gz-sm gz-mute">{ql ? 'Try another word or clear the search.' : 'Listings move here as their status changes.'}</div>{ql && <button className="gz-btn outline" style={{ marginTop: 16, height: 40 }} onClick={() => setQ('')}>Clear search</button>}</div>}
      </div></div>
      {selecting && (
        <div className="gz-lsel">
          <span className="gz-sm" style={{ fontWeight: 600, flex: 1 }}>{sel.length} selected</span>
          <button className="gz-btn outline" style={{ height: 44, padding: '0 16px', fontSize: 15, color: 'var(--danger)' }} disabled={!sel.length} onClick={bulkRemove}>Remove</button>
          {selExp.length > 0 && <button className="gz-btn primary" style={{ height: 44, padding: '0 16px', fontSize: 15 }} onClick={bulkRelist}>Relist {selExp.length} expired</button>}
        </div>
      )}
      {sortOpen && (
        <Sheet title="Sort by" onClose={() => setSortOpen(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{GZ_LSORTS.map((s) => <button key={s} className={'gz-opt' + (sort === s ? ' on' : '')} onClick={() => { setSort(s); setSortOpen(false); }}><span className="gz-radio"></span><span style={{ fontSize: 15 }}>{s}</span></button>)}</div>
        </Sheet>
      )}
    </div>
  );
}

/** Edit a live listing (design 10). Saving keeps the 24-hour timer running; the price is locked during a deal. */
function EditListingView({ app, m }) {
  const { now, setEditId, updateListing, sellOffers, setRelist } = app;
  const pics = m.pics || [m.hue];
  const init = { title: m.title, price: String(m.price), cond: m.cond || 'Good', cat: m.cat, why: m.why || '', photos: m.imgs ? m.imgs.map((_, i) => i) : pics, imgs: m.imgs, slots: m.slots || pics.map((_, i) => `ph-${m.id}-${i}`), nego: m.nego !== false, icon: m.icon };
  const [d, setD] = useState(init);
  const [tell, setTell] = useState(true), [busy, setBusy] = useState(false);
  const up = (k, v) => setD((x) => ({ ...x, [k]: v }));
  const left = m.exp - now, ended = left <= 0, warn = !ended && left < 2 * GZ_H;
  const deal = sellOffers.find((o) => o.mineId === m.id && GZ_OFF_LIVE.includes(o.status));
  const changed = ['title', 'price', 'cond', 'why', 'nego'].some((k) => d[k] !== init[k]);
  const drop = +d.price < m.price, savers = m.saves || 0;
  const valid = d.title.trim().length >= 3 && +d.price >= GZ_MIN_PRICE;
  const close = () => setEditId(null);
  const save = () => {
    const patch = { title: d.title.trim(), cond: d.cond, why: d.why.trim(), nego: d.nego };
    if (!deal && +d.price !== m.price) patch.price = +d.price;
    setBusy(true);
    updateListing(m.id, patch, !GZ_LIVE && tell && drop && savers > 0).then((ok) => { setBusy(false); if (ok) close(); });
  };
  return (
    <div className="gz-full">
      <Header title="Edit listing" sub={m.title} left={<button className="gz-iconbtn" onClick={close} aria-label="Back"><Ic n={app.platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>} />
      <div className="gz-body">
        <div style={{ padding: '4px 16px 0' }}>
          <div className="gz-row" style={{ gap: 12, padding: '12px 14px', borderRadius: 12, background: 'var(--surface-soft)', marginBottom: 12, alignItems: 'flex-start' }}>
            <Ic n="timer" s={22} style={{ flexShrink: 0, color: ended ? 'var(--stone)' : warn ? 'var(--warning)' : undefined }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="gz-display" style={{ fontSize: 20, fontVariantNumeric: 'tabular-nums', color: ended ? 'var(--stone)' : warn ? 'var(--warning)' : undefined }}>{ended ? 'Listing ended' : gzClock(left) + ' left'}</div>
              <div className="gz-cap gz-mute">{ended ? 'This listing ran out while you were editing. Relist it to go live again.' : 'Saving keeps the timer running. It won’t restart at 24 hours.'}</div>
            </div>
          </div>
          <ListingPreview d={d} now={now} exp={m.exp} height={440} />
        </div>
        <div className="gz-section">Details</div>
        <div style={{ padding: '0 16px' }}>
          <div className="gz-field"><span className="gz-label">Title</span><input className="gz-input" maxLength={60} value={d.title} onChange={(e) => up('title', e.target.value.replace(/^\s+/, '').replace(/\s{2,}/g, ' ').slice(0, 60))} />{d.title.trim().length < 3 && <GzErr msg="Use at least 3 characters" />}</div>
          <div className="gz-field"><span className="gz-label">Price</span>
            {deal ? (
              <div className="gz-row gz-cap" style={{ gap: 8, padding: '12px 14px', borderRadius: 12, background: 'var(--surface-soft)', alignItems: 'flex-start' }}><Ic n="lock-simple" s={16} style={{ flexShrink: 0 }} /><span>{gzNaira(m.price)}. Price is locked while your deal with {deal.buyer.name.split(' ')[0]} is in progress.</span></div>
            ) : <>
              <div style={{ position: 'relative' }}><span style={{ position: 'absolute', left: 16, top: 16, color: 'var(--text-secondary)' }}>₦</span><input className="gz-input" inputMode="numeric" style={{ paddingLeft: 34 }} aria-invalid={+d.price > 0 && +d.price < GZ_MIN_PRICE} value={d.price ? (+d.price).toLocaleString('en-NG') : ''} onChange={(e) => up('price', e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8))} /></div>
              <GzFeeBox price={d.price} />
            </>}
            <div className="gz-between" style={{ alignItems: 'center', marginTop: 4 }}><span className="gz-sm">Open to offers</span><button className={'gz-toggle' + (d.nego ? ' on' : '')} onClick={() => up('nego', !d.nego)} aria-label="Open to offers"></button></div></div>
          <div className="gz-field"><span className="gz-label">Condition</span>
            <div className="gz-seg">{['New', 'Like new', 'Good', 'Fair', 'Old'].map((c) => <button key={c} className={d.cond === c ? 'on' : ''} onClick={() => up('cond', c)}>{c}</button>)}</div></div>
          <div className="gz-field"><span className="gz-label">Reason for selling <span className="gz-mute" style={{ fontWeight: 400 }}>(optional)</span></span><input className="gz-input" maxLength={80} placeholder="e.g. Moving out this month" value={d.why} onChange={(e) => up('why', e.target.value.slice(0, 80))} /></div>
          {!GZ_LIVE && drop && savers > 0 && !deal && <div className="gz-between" style={{ alignItems: 'center', gap: 12, marginBottom: 16 }}><span className="gz-sm" style={{ flex: 1 }}>Tell the {savers} {savers === 1 ? 'person' : 'people'} who saved it the new price is {gzNaira(+d.price)}</span><button className={'gz-toggle' + (tell ? ' on' : '')} onClick={() => setTell(!tell)} aria-label="Notify people who saved it"></button></div>}
          {ended
            ? <button className="gz-btn primary block" onClick={() => { close(); setRelist(m.id); }}>Relist instead</button>
            : <button className="gz-btn primary block" disabled={!changed || !valid || busy} onClick={save}>{busy && GZ_LIVE ? gzBusy('Saving') : 'Save changes'}</button>}
          <div style={{ height: app.platform === 'ios' ? 40 : 20 }}></div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { EditListingView, GZ_MINE_X, ListingsSummary, ListingsManager, gzOffersFor });
