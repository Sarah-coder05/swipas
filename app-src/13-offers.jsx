const GZ_BUYERS = { bisi: { name: 'Bisi K.', verified: true, rating: 4.9 }, emeka: { name: 'Emeka N.', verified: false, rating: 4.4 }, zainab: { name: 'Zainab Y.', verified: true, rating: 4.7 } };
const GZ_OFF_ST = { new: { t: 'New offer', c: 'cobalt' }, countered: { t: 'Countered', c: 'warn' }, accepted: { t: 'Accepted', c: 'ok' }, booked: { t: 'Inspection booked', c: 'cobalt' }, confirmed: { t: 'Meetup confirmed', c: 'warn' }, paid: { t: 'Paid', c: 'ok' }, sold: { t: 'Sold', c: 'ok' }, declined: { t: 'Declined', c: 'dead' }, withdrawn: { t: 'Withdrawn', c: 'dead' }, cancelled: { t: 'Meetup cancelled', c: 'dead' } };
const GZ_RESCHED_WINS = ['Today 4–6 pm', 'Tomorrow 10 am–12 pm', 'Tomorrow 2–4 pm'];
const GZ_PROMO_HRS = [2, 6, 12];
const GZ_OFF_LIVE = ['accepted', 'booked', 'confirmed', 'paid'];
const gzPct = (a, b) => Math.round((1 - a / b) * 100);

function CounterSheet({ o, m, onClose, onSend }) {
  const [amt, setAmt] = useState(Math.round((o.amt + m.price) / 2 / 500) * 500);
  const ok = amt > o.amt && amt <= m.price;
  return (
    <Sheet onClose={onClose}>
      <div className="gz-display" style={{ fontSize: 24, marginBottom: 4 }}>Counter {o.buyer.name.split(' ')[0]}'s offer</div>
      <div className="gz-sm gz-mute" style={{ marginBottom: 20 }}>They offered {gzNaira(o.amt)}. Your price is {gzNaira(m.price)}.</div>
      <div className="gz-row" style={{ justifyContent: 'center', gap: 6, margin: '8px 0 8px' }}><span className="gz-display" style={{ fontSize: 44 }}>₦</span><input autoFocus inputMode="numeric" aria-label="Counter amount" value={amt ? amt.toLocaleString('en-NG') : ''} onChange={(e) => setAmt(+e.target.value.replace(/\D/g, '').slice(0, 7))} className="gz-display" style={{ fontSize: 44, width: 200, border: 0, outline: 'none', background: 'transparent', padding: 0, borderBottom: '2px solid var(--ink)' }} /></div>
      <div className="gz-cap" style={{ textAlign: 'center', marginBottom: 20, color: amt && !ok ? 'var(--danger-text)' : 'var(--text-secondary)' }}>{amt && !ok ? `Pick between ${gzNaira(o.amt + 1)} and ${gzNaira(m.price)}` : 'They can accept, or offer again'}</div>
      <button className="gz-btn primary block" disabled={!ok} onClick={() => onSend(amt)}>Send counter-offer</button>
    </Sheet>
  );
}

function PromoSheet({ m, savers, onClose, onSend }) {
  const [pct, setPct] = useState(10), [hrs, setHrs] = useState(6);
  const amt = Math.round(m.price * (1 - pct / 100) / 100) * 100;
  return (
    <Sheet onClose={onClose}>
      <div className="gz-display" style={{ fontSize: 24, marginBottom: 4 }}>Offer a discount</div>
      <div className="gz-sm gz-mute" style={{ marginBottom: 20 }}>{savers} people saved this. They'll be notified of your new price.</div>
      <div className="gz-label" style={{ marginBottom: 8 }}>Discount</div>
      <div className="gz-seg" style={{ marginBottom: 16 }}>{[5, 10, 15, 20].map((p) => <button key={p} className={pct === p ? 'on' : ''} onClick={() => setPct(p)}>{p}% off</button>)}</div>
      <div className="gz-label" style={{ marginBottom: 8 }}>Offer ends in</div>
      <div className="gz-row" style={{ gap: 8, marginBottom: 20 }}>{GZ_PROMO_HRS.map((h) => <button key={h} className={'gz-chip' + (hrs === h ? ' on' : '')} onClick={() => setHrs(h)}>{h} hours</button>)}</div>
      <div style={{ ...acctCard, display: 'flex', gap: 12, alignItems: 'center', marginBottom: 20 }}>
        <Thumb item={m} size={48} />
        <div style={{ flex: 1, minWidth: 0 }}><div className="gz-cap gz-mute">What buyers see</div><div className="gz-sm" style={{ fontWeight: 600 }}>{m.title} is now {gzNaira(amt)}</div><div className="gz-cap gz-mute"><s>{gzNaira(m.price)}</s> · ends in {hrs} hours</div></div>
      </div>
      <button className="gz-btn primary block" onClick={() => onSend({ amt, pct, hrs })}>Send to {savers} buyers</button>
    </Sheet>
  );
}

/** Share a listing (design 10): a card with the countdown, then WhatsApp, X, Facebook, copy or the phone's share menu. */
function ShareListingSheet({ app, m, onClose }) {
  const { now, toast } = app, ms = Math.max(0, m.exp - now), urgent = ms < 3 * GZ_H;
  const hh = Math.floor(ms / GZ_H), mm = Math.floor(ms % GZ_H / GZ_M), ss = Math.floor(ms % GZ_M / 1000), p2 = (n) => String(n).padStart(2, '0');
  const url = 'https://www.swipas.com/l/' + m.id + (GZ_ME.code ? '?ref=' + GZ_ME.code : '');
  const left = hh ? `${hh}h ${mm}m` : `${mm} min`;
  const txt = `${m.title} for ${gzNaira(m.price)} on Swipas. Only ${left} left before it's gone. Join Swipas to make an offer: ${url}`;
  const copy = () => { navigator.clipboard && navigator.clipboard.writeText(url).catch(() => {}); toast({ msg: 'Link copied', icon: 'link-simple' }); onClose(); };
  const go = (u) => { window.open(u, '_blank', 'noopener'); onClose(); };
  const T = [
    ['whatsapp-logo', 'WhatsApp', () => go('https://wa.me/?text=' + encodeURIComponent(txt))],
    ['x-logo', 'X', () => go('https://twitter.com/intent/tweet?text=' + encodeURIComponent(txt))],
    ['facebook-logo', 'Facebook', () => go('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url))],
    ['link-simple', 'Copy link', copy],
    ['dots-three', 'More', () => { if (navigator.share) navigator.share({ title: m.title, text: txt, url }).catch(() => {}); else copy(); onClose(); }],
  ];
  return (
    <Sheet onClose={onClose} title="Share listing" stack>
      <div className="gz-share-card">
        <div className="gz-share-ph"><Photo item={m} style={{ height: '100%' }} />
          <span className={'gz-share-live' + (urgent ? ' warn' : '')}><i></i>Live now</span>
        </div>
        <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="gz-between" style={{ alignItems: 'flex-start', gap: 12 }}>
            <div style={{ minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 16 }}>{m.title}</div><div className="gz-cap" style={{ color: 'rgba(255,255,255,.72)' }}>{m.cond || 'Good'} · {(m.area || GZ_ME.area || 'Abuja').split(',')[0]}</div></div>
            <div className="gz-display" style={{ fontSize: 22, whiteSpace: 'nowrap' }}>{gzNaira(m.price)}</div>
          </div>
          <div className={'gz-share-timer' + (urgent ? ' warn' : '')}>
            <span className="gz-cap" style={{ fontWeight: 600 }}>Gone in</span>
            <span className="gz-display" style={{ fontSize: 26, fontVariantNumeric: 'tabular-nums', letterSpacing: '0.5px' }}>{p2(hh)}:{p2(mm)}:{p2(ss)}</span>
            <span className="gz-share-bar"><span style={{ width: Math.min(100, ms / (24 * GZ_H) * 100) + '%' }}></span></span>
          </div>
          <div className="gz-share-cta">Join Swipas to make an offer<Ic n="arrow-right" s={16} /></div>
        </div>
      </div>
      {!GZ_LIVE && <div className="gz-cap gz-mute" style={{ textAlign: 'center', margin: '10px 0 0' }}>Friends who join with your link get ₦1,000 off their first buy.</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 4, margin: '16px 0 8px' }}>
        {T.map(([ic, l, fn]) => <button key={l} onClick={fn} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '4px 0' }}><span style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--surface-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ic n={ic} s={24} fill={ic.endsWith('-logo')} /></span><span className="gz-cap">{l}</span></button>)}
      </div>
    </Sheet>
  );
}

/** The ⋯ menu on a listing's offers page: numbers, then edit, relist or share. */
function ListingMoreSheet({ app, m, offers, onClose }) {
  const { now } = app, exp = m.exp <= now, live = !exp && !m.sold;
  const views = m.views || 0, saves = m.saves || 0, rate = views ? Math.round(saves / views * 100) : 0;
  const stats = [['eye', views, 'Views', 'How many people have seen this listing in Discover or opened it.'], ['bookmark-simple', saves, 'Saves', 'How many people saved it by swiping right or tapping the heart.'], ['tag', offers, 'Offers', 'How many offers buyers have sent you on this listing.'], ['percent', rate + '%', 'Save rate', 'Saves divided by views. ' + rate + '% means about ' + rate + ' in every 100 viewers saved it.']];
  // Web only for now: an info icon on each number explains it in one line under the tiles.
  const info = app.platform === 'web', [tip, setTip] = useState(null), tipStat = stats.find((x) => x[2] === tip);
  const acts = [
    live && ['pencil-simple', 'Edit listing', 'Timer keeps running', () => { onClose(); app.setEditId(m.id); }],
    exp && !m.sold && ['arrow-clockwise', 'Relist', 'Live for another 24 hours', () => { onClose(); app.setListing(null); app.setRelist(m.id); }],
    live && ['share-network', 'Share listing', 'Send the link on WhatsApp or anywhere', () => { onClose(); app.setShareId(m.id); }],
  ].filter(Boolean);
  return (
    <Sheet onClose={onClose} title={m.title}>
      <div className="gz-between" style={{ alignItems: 'center', marginBottom: 12 }}>
        <span className="gz-display" style={{ fontSize: 22 }}>{gzNaira(m.price)}</span>
        <span className="gz-cap" style={{ fontWeight: 600, color: m.sold ? 'var(--success)' : exp ? 'var(--stone)' : 'var(--text-secondary)' }}>{m.sold ? 'Sold for ' + gzNaira(m.sold) : exp ? 'Expired' : gzClock(m.exp - now) + ' left'}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))`, gap: 8, marginBottom: 20 }}>
        {stats.map(([ic, v, l]) => <div key={l} style={{ position: 'relative', background: 'var(--surface-soft)', borderRadius: 12, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: 4, boxShadow: tip === l ? 'inset 0 0 0 1.5px var(--ink)' : 'none' }}><Ic n={ic} s={18} style={{ color: 'var(--text-secondary)' }} />{info && <button onClick={() => setTip(tip === l ? null : l)} aria-label={'What does ' + l + ' mean?'} aria-expanded={tip === l} style={{ position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: tip === l ? 'var(--ink)' : 'var(--text-secondary)' }}><Ic n="info" s={16} fill={tip === l} /></button>}<span className="gz-display" style={{ fontSize: 20, fontVariantNumeric: 'tabular-nums' }}>{v}</span><span className="gz-cap gz-mute">{l}</span></div>)}
      </div>
      {info && tipStat && <div role="status" className="gz-row" style={{ gap: 10, alignItems: 'flex-start', marginTop: -8, marginBottom: 20, padding: '12px 14px', borderRadius: 12, border: '1px solid var(--hairline-light)', fontSize: 14, lineHeight: 1.45 }}><Ic n="info" fill s={18} style={{ marginTop: 1, flexShrink: 0 }} /><span><b style={{ fontWeight: 600 }}>{tipStat[2]}: </b>{tipStat[3]}</span></div>}
      {m.edited && <div className="gz-cap gz-mute gz-row" style={{ gap: 6, marginTop: -8, marginBottom: 16 }}><Ic n="clock-counter-clockwise" s={14} />Last edited {gzClock(now - m.edited)} ago</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 }}>
        {acts.map(([ic, t, d, fn]) => <button key={t} className="gz-opt" onClick={fn}><Ic n={ic} s={22} /><span style={{ flex: 1, textAlign: 'left' }}><span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>{t}</span><span className="gz-cap gz-mute">{d}</span></span><Ic n="caret-right" s={16} style={{ color: 'var(--stone)' }} /></button>)}
      </div>
    </Sheet>
  );
}

function ListingOffersView({ app, m }) {
  const { now, sellOffers, setSellOffers, promos, setPromos, toast, setListing } = app;
  const [counter, setCounter] = useState(null), [promo, setPromo] = useState(false), [more, setMore] = useState(false), [resched, setResched] = useState(null), [cxl, setCxl] = useState(null);
  const mq = gzMeetQuota(app.meetLog, now);
  const list = sellOffers.filter((o) => o.mineId === m.id).sort((a, b) => b.amt - a.amt);
  const P = promos[m.id] && promos[m.id].end > now ? promos[m.id] : null;
  const savers = m.saves || 0, exp = m.exp <= now, accepted = list.find((o) => GZ_OFF_LIVE.includes(o.status));
  const upd = (id, ch) => setSellOffers((xs) => xs.map((x) => x.id === id ? { ...x, ...ch } : x));
  const [busy, setBusy] = useState(false);
  const act = (id, a, extra, msg) => { setBusy(true); return app.liveAct(id, a, extra, msg).then((ok) => { setBusy(false); return ok; }); };
  const chat = (o) => { setListing(null); app.setThread(o.id); };
  return (
    <div className="gz-full">
      <Header title="Offers" sub={m.title} right={<button className="gz-iconbtn" onClick={() => setMore(true)} aria-label="More"><Ic n={app.platform === 'ios' ? 'dots-three' : 'dots-three-vertical'} /></button>} left={<button className="gz-iconbtn" onClick={() => setListing(null)} aria-label="Back"><Ic n={app.platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>} />
      <div className="gz-body"><div style={{ padding: '4px 16px 40px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="gz-row" style={{ gap: 14, ...acctCard }}>
          <Thumb item={m} size={56} dim={exp} />
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{m.title}</div><div className="gz-cap gz-mute">Your price {gzNaira(m.price)}{P ? ` · now ${gzNaira(P.amt)} for savers` : ''}</div><div className="gz-cap" style={{ marginTop: 2 }}>{m.sold ? <span style={{ color: 'var(--success)', fontWeight: 600 }}>Sold for {gzNaira(m.sold)}</span> : exp ? 'Expired' : <span className="gz-display" style={{ fontSize: 15 }}>{gzClock(m.exp - now)} left</span>}</div></div>
        </div>
        {!exp && !m.sold && <button className="gz-btn outline block" style={{ height: 44, fontSize: 15 }} onClick={() => app.setEditId(m.id)}><Ic n="pencil-simple" s={18} />Edit listing</button>}
        <div className="gz-label" style={{ marginTop: 12 }}>Offers from buyers{list.length ? ` (${list.length})` : ''}</div>
        {!list.length && <div className="gz-sm gz-mute">{exp ? 'No offers. Relist the item to get new offers.' : 'No offers yet. Send an offer to people who saved it to get things moving.'}</div>}
        {list.map((o) => { const fn = o.buyer.name.split(' ')[0], st = GZ_OFF_ST[o.status], deal = GZ_OFF_LIVE.includes(o.status) && o.counter ? o.counter : o.amt, off = gzPct(deal, m.price); return (
          <div key={o.id} style={{ border: '1px solid var(--hairline-light)', borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, opacity: o.status === 'declined' || o.status === 'cancelled' ? 0.55 : 1 }}>
            <div className="gz-row" style={{ gap: 12 }}>
              <Avatar name={o.buyer.name} size={40} />
              <div style={{ flex: 1, minWidth: 0 }}><div className="gz-row" style={{ gap: 6, fontWeight: 600, fontSize: 15 }}>{o.buyer.name}{o.buyer.verified && <Ic n="seal-check" fill s={16} style={{ color: 'var(--cobalt)' }} />}</div><div className="gz-cap gz-mute">{o.buyer.rating ? o.buyer.rating + ' rating' : 'New on Swipas'} · {o.when}</div></div>
              <span className={'gz-badge ' + st.c}>{st.t}</span>
            </div>
            <div className="gz-between" style={{ alignItems: 'baseline' }}><span className="gz-display" style={{ fontSize: 28 }}>{gzNaira(deal)}</span><span className="gz-cap gz-mute">{deal !== o.amt ? `Offered ${gzNaira(o.amt)} · ` : ''}{off > 0 ? off + '% below your price' : 'Your full price'}</span></div>
            {o.msg && <div className="gz-msg them" style={{ alignSelf: 'flex-start', margin: 0 }}>{o.msg}</div>}
            {o.sold && <div className="gz-cap gz-mute">Closed automatically. The item sold to another buyer.</div>}
            {o.status === 'countered' && <div className="gz-cap gz-mute">You countered at {gzNaira(o.counter)}. Waiting for {fn}.</div>}
            {['booked', 'confirmed'].includes(o.status) && o.meet && <div className="gz-row" style={{ gap: 10, padding: '10px 12px', borderRadius: 12, background: 'var(--surface-soft)', alignItems: 'flex-start' }}><Ic n="map-pin" fill s={20} style={{ flexShrink: 0 }} /><div><div className="gz-sm" style={{ fontWeight: 600 }}>{o.meet.spot}</div><div className="gz-cap gz-mute">{o.meet.when}</div><div className="gz-row gz-cap" style={{ gap: 6, marginTop: 6, color: 'var(--success)' }}><Ic n="shield-check" fill s={14} /><span>{gzNaira(deal)} secured in escrow</span></div></div></div>}
            {['booked', 'confirmed'].includes(o.status) && o.meet && (!o.live || (o.escrow && o.escrow.state === 'held' && !o.escrow.handedOver)) && <>
              <MeetQuotaNote q={mq} />
              <div className="gz-row" style={{ gap: 8 }}>
                <button className="gz-btn outline" style={{ flex: 1, height: 44, fontSize: 15 }} disabled={!mq.left || busy} onClick={() => setResched({ o, spot: Math.max(0, GZ_SPOTS.indexOf(o.meet.spot)), win: 0 })}><Ic n="calendar-dots" s={18} />Reschedule</button>
                <button className="gz-btn outline" style={{ flex: 1, height: 44, fontSize: 15 }} disabled={!mq.left || busy} onClick={() => setCxl(o)}><Ic n="x-circle" s={18} />Cancel meetup</button>
              </div>
            </>}
            {o.status === 'cancelled' && <div className="gz-cap gz-mute">You cancelled this meetup. {fn} has been refunded {gzNaira(deal)} from escrow.</div>}
            {o.status === 'booked' && <button className="gz-btn primary block" style={{ height: 44, fontSize: 15 }} onClick={() => app.sellerConfirm(o.id)}>Confirm meetup</button>}
            {o.status === 'confirmed' && <div className="gz-cap gz-mute">{o.live ? `Meet ${fn}, let them check the item, and get paid. Then mark it as sold.` : `Waiting for ${fn} to inspect the item and release payment. Only hand it over once you see it released.`}</div>}
            {o.status === 'paid' && <div className="gz-row gz-cap" style={{ gap: 8, padding: '10px 12px', borderRadius: 12, background: 'var(--surface-soft)', alignItems: 'flex-start' }}><Ic n="check-circle" fill s={18} style={{ flexShrink: 0, color: 'var(--success)' }} /><span>{fn} released {gzNaira(deal)} from escrow. Your payout is on its way to your bank account.</span></div>}
            {o.status === 'paid' && <button className="gz-btn outline block" style={{ height: 44, fontSize: 15 }} onClick={() => app.setReceipt(gzSaleReceipt(o, m))}><Ic n="receipt" s={18} />View receipt</button>}
            {o.status === 'accepted' && <div className="gz-row gz-cap" style={{ gap: 8, padding: '10px 12px', borderRadius: 12, background: 'var(--surface-soft)', alignItems: 'flex-start' }}><Ic n="calendar-check" s={18} style={{ flexShrink: 0 }} /><span>{o.live ? `${fn} will pick a meetup spot and time. You'll be notified.` : `${fn} will book an inspection and secure ${gzNaira(o.counter || o.amt)} in escrow. You'll be notified.`}</span></div>}
            {o.live && o.status === 'sold' && <div className="gz-row gz-cap" style={{ gap: 8, padding: '10px 12px', borderRadius: 12, background: 'var(--surface-soft)', alignItems: 'flex-start' }}><Ic n="check-circle" fill s={18} style={{ flexShrink: 0, color: 'var(--success)' }} /><span>Sold to {fn} for {gzNaira(deal)}.</span></div>}
            {o.live && ['accepted', 'booked', 'confirmed'].includes(o.status) && <button className="gz-btn outline block" style={{ height: 44, fontSize: 15 }} disabled={busy} onClick={() => act(o.id, 'sold', {}, `Marked as sold to ${fn}`)}><Ic n="seal-check" s={18} />Mark as sold</button>}
            {o.live && o.status !== 'withdrawn' && <button className="gz-btn ghost block" style={{ height: 40, fontSize: 14 }} onClick={() => chat(o)}><Ic n="chat-circle-text" s={18} />Message {fn}{o.unread ? ` (${o.unread} new)` : ''}</button>}
            {o.status === 'new' && !accepted && (
              <div className="gz-row" style={{ gap: 8 }}>
                <button className="gz-btn outline" style={{ flex: 1, height: 44, fontSize: 15 }} disabled={busy} onClick={() => { if (o.live) return act(o.id, 'decline', {}, `Declined ${fn}'s offer`); upd(o.id, { status: 'declined' }); toast({ msg: `Declined ${fn}'s offer`, icon: 'x-circle' }); }}>Decline</button>
                <button className="gz-btn outline" style={{ flex: 1, height: 44, fontSize: 15 }} onClick={() => setCounter(o)}>Counter</button>
                <button className="gz-btn primary" style={{ flex: 1, height: 44, fontSize: 15 }} disabled={busy} onClick={() => { if (o.live) return act(o.id, 'accept', {}, `Accepted ${gzNaira(o.amt)} from ${fn}`); upd(o.id, { status: 'accepted' }); toast({ msg: `Accepted ${gzNaira(o.amt)} from ${fn}`, icon: 'check-circle' }); }}>Accept</button>
              </div>
            )}
          </div>
        ); })}
        {accepted && !m.sold && list.some((o) => o.status === 'new') && <div className="gz-cap gz-mute">Other offers are on hold while your deal with {accepted.buyer.name.split(' ')[0]} is in progress.</div>}
        {!GZ_LIVE && <div className="gz-label" style={{ marginTop: 12 }}>Your offer to savers</div>}
        {GZ_LIVE ? null : P ? (
          <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="gz-row" style={{ gap: 10 }}><Ic n="megaphone" s={22} /><div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 15 }}>{gzNaira(P.amt)} sent to {P.sent} buyers</div><div className="gz-cap gz-mute">{P.pct}% off · ends in {gzClock(P.end - now)}</div></div></div>
            <button className="gz-btn outline block" style={{ height: 44, fontSize: 15 }} onClick={() => { setPromos((x) => { const n = { ...x }; delete n[m.id]; return n; }); toast({ msg: 'Offer to savers cancelled', icon: 'x-circle' }); }}>Cancel offer</button>
          </div>
        ) : (
          <div style={{ ...acctCard, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="gz-sm">{savers ? <><b>{savers} people</b> saved this. Send them a lower price for a few hours.</> : 'Nobody has saved this yet. Once they do, you can send them a lower price.'}</div>
            <button className="gz-btn primary block" style={{ height: 44, fontSize: 15 }} disabled={!savers || exp || !!accepted || !!m.sold} onClick={() => setPromo(true)}><Ic n="megaphone" s={18} />Send an offer</button>
            {exp && savers > 0 && <div className="gz-cap gz-mute">Relist the item to send an offer.</div>}
          </div>
        )}
      </div></div>
      {counter && <CounterSheet o={counter} m={m} onClose={() => setCounter(null)} onSend={(amt) => { if (counter.live) { const id = counter.id; setCounter(null); act(id, 'counter', { amount: amt }, `Countered at ${gzNaira(amt)}`); return; } upd(counter.id, { status: 'countered', counter: amt }); toast({ msg: `Countered at ${gzNaira(amt)}`, icon: 'arrows-left-right' }); const id = counter.id; setCounter(null); setTimeout(() => { upd(id, { status: 'accepted' }); toast({ msg: `${counter.buyer.name.split(' ')[0]} accepted ${gzNaira(amt)}`, icon: 'check-circle' }); }, 4000); }} />}
      {resched && (() => { const o = resched.o, fn = o.buyer.name.split(' ')[0], wins = m.windows && m.windows.length ? m.windows : GZ_RESCHED_WINS; return (
        <Sheet onClose={() => setResched(null)}>
          <div className="gz-display" style={{ fontSize: 22, marginBottom: 4 }}>Reschedule meetup</div>
          <p className="gz-sm gz-mute" style={{ margin: '0 0 14px' }}>Pick a new place and time. {fn} will be told straight away, and the payment stays in escrow.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>{GZ_SPOTS.map((p, i) => <button key={p} className={'gz-opt' + (resched.spot === i ? ' on' : '')} onClick={() => setResched({ ...resched, spot: i })}><span className="gz-radio"></span><span className="gz-sm">{p}</span></button>)}</div>
          <div className="gz-row" style={{ flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>{wins.map((w, i) => <button key={w} className={'gz-chip' + (resched.win === i ? ' on' : '')} onClick={() => setResched({ ...resched, win: i })}>{w}</button>)}</div>
          <MeetQuotaNote q={mq} style={{ marginBottom: 12 }} />
          <div className="gz-cap gz-mute" style={{ marginBottom: 12 }}>You can change or cancel meetups {GZ_MEET_MAX} times in 24 hours.{mq.left ? ` ${mq.left} left.` : ''}</div>
          <button className="gz-btn primary block" disabled={!mq.left || busy} onClick={() => {
            if (!app.meetChange()) return;
            const meet = { spot: GZ_SPOTS[resched.spot], when: wins[resched.win] };
            setResched(null);
            if (o.live) return act(o.id, 'reschedule', meet, `Meetup moved. ${fn} has been told.`);
            upd(o.id, { meet, status: 'booked' }); toast({ msg: `Meetup moved. ${fn} has been told.`, icon: 'calendar-dots' });
          }}>Update meetup</button>
        </Sheet>
      ); })()}
      {cxl && (() => { const o = cxl, fn = o.buyer.name.split(' ')[0], amt = o.counter || o.amt, holder = o.live && o.escrow ? gzHolder(o.escrow.method) : ''; return (
        <Sheet onClose={() => setCxl(null)}>
          <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
            <span className="gz-iconbtn" style={{ width: 56, height: 56, margin: '0 auto 12px', background: 'var(--surface-soft)', color: 'var(--danger-text)' }}><Ic n="x-circle" s={26} /></span>
            <div className="gz-display" style={{ fontSize: 22, marginBottom: 6 }}>Cancel this meetup?</div>
            <p className="gz-sm gz-mute" style={{ margin: '0 auto 16px', maxWidth: 300 }}>{holder ? `${holder} will review it and refund ${fn} ${gzNaira(amt)} from escrow.` : `${fn} will be refunded ${gzNaira(amt)} from escrow and your listing goes back to taking offers.`} Frequent cancellations can limit your account.</p>
            <MeetQuotaNote q={mq} style={{ marginBottom: 16, textAlign: 'left' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="gz-btn primary block" disabled={!mq.left || busy} onClick={async () => {
                if (!app.meetChange()) return;
                setCxl(null);
                if (!o.live) { upd(o.id, { status: 'cancelled' }); toast({ msg: `Meetup cancelled. ${fn} has been refunded.`, icon: 'x-circle' }); return; }
                setBusy(true); const r = await gzPayApi('refund', { paymentId: o.escrow.id, reason: 'Seller cancelled the meetup' }); setBusy(false);
                toast(r.ok ? { msg: holder ? `Meetup cancelled. ${holder} will review it and refund ${fn}.` : `Meetup cancelled. ${fn} has been refunded.`, icon: 'x-circle' } : { msg: gzPayErr(r), icon: 'warning-circle' });
                app.liveOffers();
              }}>Cancel meetup</button>
              <button className="gz-btn block" onClick={() => setCxl(null)}>Keep meetup</button>
            </div>
          </div>
        </Sheet>
      ); })()}
      {more && <ListingMoreSheet app={app} m={m} offers={list.length} onClose={() => setMore(false)} />}
      {promo && <PromoSheet m={m} savers={savers} onClose={() => setPromo(false)} onSend={({ amt, pct, hrs }) => { setPromos((x) => ({ ...x, [m.id]: { amt, pct, sent: savers, end: Date.now() + hrs * GZ_H } })); setPromo(false); toast({ msg: `Offer sent to ${savers} buyers`, icon: 'megaphone' }); }} />}
    </div>
  );
}

function SellingInbox({ app }) {
  const { sellOffers, mine, promos, now, setListing } = app;
  const held = (o) => sellOffers.some((x) => x.mineId === o.mineId && GZ_OFF_LIVE.includes(x.status));
  const rows = [...sellOffers].sort((a, b) => (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1));
  const live = mine.filter((m) => promos[m.id] && promos[m.id].end > now);
  if (!rows.length && !live.length) return <div className="gz-sm gz-mute" style={{ padding: '40px 32px', textAlign: 'center' }}>Offers on your listings appear here.</div>;
  return (
    <div className="gz-list">
      {live.map((m) => { const P = promos[m.id]; return (
        <button key={'p' + m.id} className="gz-li" onClick={() => setListing(m.id)}>
          <div style={{ position: 'relative' }}><Thumb item={m} size={56} /><span style={{ position: 'absolute', right: -4, bottom: -4, width: 24, height: 24, borderRadius: '50%', background: 'var(--ink)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ic n="megaphone" s={13} /></span></div>
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 15 }}>Your offer to {P.sent} savers</div><div className="gz-sm gz-mute">{m.title} · {gzNaira(P.amt)} for {gzClock(P.end - now)}</div><div style={{ marginTop: 6 }}><span className="gz-badge">Sent</span></div></div>
        </button>
      ); })}
      {rows.map((o) => { const m = mine.find((x) => x.id === o.mineId); if (!m) return null; const st = GZ_OFF_ST[o.status]; return (
        <button key={o.id} className="gz-li" onClick={() => { app.seenOffers(o.id); setListing(m.id); }}>
          <div style={{ position: 'relative' }}><Thumb item={m} size={56} /><div style={{ position: 'absolute', right: -4, bottom: -4 }}><Avatar name={o.buyer.name} size={24} /></div></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="gz-between" style={{ alignItems: 'center' }}><span style={{ fontWeight: 600, fontSize: 15 }}>{o.buyer.name}</span>{((o.status === 'new' && !o.seen && !held(o)) || o.unread > 0) && <span className="gz-dot" style={{ position: 'static' }}>{o.unread || 1}</span>}</div>
            <div className="gz-sm gz-mute" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{GZ_OFF_LIVE.includes(o.status) && o.counter ? `Agreed at ${gzNaira(o.counter)} (offered ${gzNaira(o.amt)})` : `Offered ${gzNaira(o.amt)}`} on {m.title}</div>
            <div style={{ marginTop: 6 }}><span className={'gz-badge ' + st.c}>{st.t}</span></div>
          </div>
        </button>
      ); })}
    </div>
  );
}
const gzNewOffers = (xs) => xs.filter((o) => o.status === 'new' && !o.seen && !xs.some((x) => x.mineId === o.mineId && GZ_OFF_LIVE.includes(x.status))).length;
Object.assign(window, { ShareListingSheet, ListingMoreSheet, ListingOffersView, SellingInbox, GZ_BUYERS, gzNewOffers, GZ_OFF_LIVE });
