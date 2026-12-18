const GZ_STATUS = {
  pending: { t: 'Offer sent', c: '' }, accepted: { t: 'Accepted', c: 'cobalt' },
  countered: { t: 'Counter-offer', c: 'warn' }, declined: { t: 'Declined', c: 'dead' },
  reserved: { t: 'Reserved', c: 'warn' }, done: { t: 'Completed', c: 'ok' }, expired: { t: 'Expired', c: 'dead' }, cancelled: { t: 'Cancelled', c: 'dead' },
};
function StatusBadge({ s }) { const m = GZ_STATUS[s]; return <span className={'gz-badge ' + m.c}>{m.t}</span>; }

function SavedScreen({ app }) {
  const { saved, now, setSheet, threads, relistReq, askRelist } = app;
  const items = saved.map(gzFind);
  return (
    <div className="gz-body">
      <Header title="Saved" sub={items.length ? `${items.filter((i) => i.exp > now).length} still available` : null} />
      {!items.length && <div className="gz-sm gz-mute" style={{ padding: '40px 32px', textAlign: 'center' }}>Swipe right on a listing to save it here. We'll remind you before it expires.</div>}
      <div className="gz-list">
        {items.map((it) => {
          const exp = it.exp <= now, th = threads.find((t) => t.itemId === it.id);
          return (
            <button key={it.id} className="gz-li" onClick={() => !exp && setSheet({ type: 'detail', item: it })}>
              <Thumb item={it} dim={exp} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 15, color: exp ? 'var(--stone)' : undefined }}>{it.title}</div>
                <div className="gz-sm gz-mute">{gzNaira(it.price)} · {it.km} km</div>
                <div className="gz-cap" style={{ marginTop: 2 }}>{exp ? <span style={{ color: 'var(--stone)' }}>{relistReq.includes(it.id) ? `Asked ${GZ_SELLERS[it.seller].name.split(' ')[0]} to relist` : 'Expired. No longer available'}</span> : <Left exp={it.exp} now={now} />}</div>
              </div>
              {exp ? (relistReq.includes(it.id) ? <span className="gz-badge dead"><Ic n="check" s={12} />Requested</span> :
                <span className="gz-btn ghost" style={{ height: 36, padding: '0 14px', fontSize: 14 }} onClick={(e) => { e.stopPropagation(); askRelist(it); }}>Ask to relist</span>) : th ? <StatusBadge s={th.status} /> :
                <span className="gz-btn ghost" style={{ height: 36, padding: '0 14px', fontSize: 14 }} onClick={(e) => { e.stopPropagation(); setSheet({ type: 'offer', item: it }); }}>Offer</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function InboxScreen({ app }) {
  const { threads, setThread, sellOffers } = app;
  const [box, setBox] = useState('Buying');
  const buying = threads.filter((x) => x.role !== 'seller');
  const nSell = gzNewOffers(sellOffers) + sellOffers.filter((o) => o.unread > 0).length, nBuy = buying.filter((x) => x.unread > 0).length;
  return (
    <div className="gz-body">
      <Header title="Inbox" />
      <div style={{ padding: '0 16px 8px' }}><div className="gz-seg">{[['Buying', nBuy], ['Selling', nSell]].map(([x, n]) => <button key={x} className={box === x ? 'on' : ''} onClick={() => setBox(x)}>{x}{n ? ` (${n})` : ''}</button>)}</div></div>
      {box === 'Selling' ? <SellingInbox app={app} /> : <>
      {!buying.length && <div className="gz-sm gz-mute" style={{ padding: '40px 32px', textAlign: 'center' }}>Offers and conversations appear here.</div>}
      <div className="gz-list">
        {buying.map((t) => {
          const it = gzFind(t.itemId), s = GZ_SELLERS[t.seller], last = t.msgs[t.msgs.length - 1] || { txt: '' };
          if (!it || !s) return null;
          return (
            <button key={t.id} className="gz-li" onClick={() => setThread(t.id)}>
              <div style={{ position: 'relative' }}><Thumb item={it} size={56} /><div style={{ position: 'absolute', right: -4, bottom: -4 }}><Avatar name={s.name} size={24} /></div></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="gz-between" style={{ alignItems: 'center' }}><span style={{ fontWeight: 600, fontSize: 15 }}>{s.name}</span>{t.unread ? <span className="gz-dot" style={{ position: 'static' }}>{t.unread}</span> : null}</div>
                <div className="gz-sm gz-mute" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.title} · {last.txt}</div>
                <div style={{ marginTop: 6 }}><StatusBadge s={t.status} /></div>
              </div>
            </button>
          );
        })}
      </div></>}
    </div>
  );
}

// Chat message time: "19:11" today, "18 Nov, 19:11" on earlier days.
const gzMsgTime = (at) => {
  const d = new Date(at); if (isNaN(d)) return '';
  const hm = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? hm : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + hm;
};
const GZ_REPLY_AT = 64; // px to drag a message right before letting go starts a reply

/** One chat message: time underneath, any quoted message inside, and swipe right to reply. */
function GzMsg({ m, who, onReply }) {
  const [dx, setDx] = useState(0), g = useRef(null);
  const down = (e) => { if (e.button > 0) return; g.current = { x: e.clientX, y: e.clientY, on: false, id: e.pointerId }; };
  const move = (e) => {
    const s = g.current; if (!s) return;
    const x = e.clientX - s.x, y = e.clientY - s.y;
    if (!s.on) {
      if (Math.abs(y) > 10 && Math.abs(y) > Math.abs(x)) { g.current = null; return; } // scrolling, not swiping
      if (x < 8) return;
      s.on = true; try { e.currentTarget.setPointerCapture(s.id); } catch (er) {}
    }
    const v = Math.max(0, x);
    setDx(v > GZ_REPLY_AT ? GZ_REPLY_AT + (v - GZ_REPLY_AT) * 0.25 : v);
    if (!s.buzz && v >= GZ_REPLY_AT) { s.buzz = true; if (navigator.vibrate) navigator.vibrate(10); }
  };
  const up = () => { const s = g.current; g.current = null; if (s && s.on && dx >= GZ_REPLY_AT) onReply(m); setDx(0); };
  const k = Math.min(1, dx / GZ_REPLY_AT), side = m.me ? 'me' : 'them';
  return (
    <div className={'gz-msgrow ' + side} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <span className="gz-msg-hint" aria-hidden="true" style={{ opacity: k, transform: `scale(${0.6 + 0.4 * k})` }}><Ic n="arrow-bend-up-left" s={18} /></span>
      <div className={'gz-msg ' + side} style={{ transform: dx ? `translateX(${dx}px)` : undefined, transition: g.current && g.current.on ? 'none' : undefined }}>
        {m.re && <div className="gz-msg-quote"><b>{m.re.me ? 'You' : who}</b><span>{m.re.txt}</span></div>}
        {m.txt}
      </div>
      {m.at && <time className="gz-msg-time" dateTime={m.at}>{gzMsgTime(m.at)}</time>}
    </div>
  );
}

function ThreadView({ app, t }) {
  const { setThread, updateThread, now, toast, setSheet, deleteThread, blockSeller } = app;
  const [menu, setMenu] = useState(null), [pay, setPay] = useState(false), [fund, setFund] = useState(null);
  const it = gzFind(t.itemId), s = GZ_SELLERS[t.seller];
  const buyer = t.role !== 'seller', wins = it.windows && it.windows.length ? it.windows : ['Today 12–4 pm', 'Tomorrow 12–4 pm'];
  const [busy, setBusy] = useState(false);
  const mq = gzMeetQuota(app.meetLog, app.now);
  const act = (a, extra, msg) => { setBusy(true); app.liveAct(t.id, a, extra, msg).then(() => setBusy(false)); };
  const [spot, setSpot] = useState(0), [win, setWin] = useState(0), [draft, setDraft] = useState(''), [stars, setStars] = useState(t.myStars || 0);
  // Rating: pick stars, add an optional message, submit. One rating per deal, then it's locked.
  const [note, setNote] = useState(''), [ratedNow, setRatedNow] = useState(null);
  const mine = t.myStars ? { stars: t.myStars, note: t.myNote || '' } : ratedNow;
  const rated = !!mine;
  const submitRating = async () => {
    if (!stars || rated || busy) return;
    const msg = note.trim().slice(0, 300);
    if (t.live) {
      setBusy(true);
      const r = await gzLiveRate(t.id, t.seller, stars, msg);
      setBusy(false);
      if (!r.ok) { toast({ msg: r.msg, icon: 'warning-circle' }); return; }
      app.liveOffers();
    }
    setRatedNow({ stars, note: msg });
    toast({ msg: `Thanks for rating ${s.name.split(' ')[0]}.`, icon: 'star' });
  };
  const end = useRef(null), inp = useRef(null), [reply, setReply] = useState(null);
  useEffect(() => { if (end.current) end.current.parentNode.scrollTop = 1e5; }, [t.msgs.length, t.status]);
  const startReply = (m) => { setReply(m); if (inp.current) inp.current.focus(); };
  const send = () => {
    if (!draft.trim()) return;
    const txt = draft.trim(), re = reply;
    updateThread(t.id, { msgs: [...t.msgs, { me: true, txt, at: new Date().toISOString(), re: re ? { me: re.me, txt: re.txt } : null }] }); setDraft(''); setReply(null);
    if (GZ_LIVE) gzLiveSendMsg(t.id, txt, re && re.id).then((ok) => { if (ok !== true) toast({ msg: ok && ok.err ? `Message not sent (${ok.err})` : 'Message not sent. Check your connection.', icon: 'warning-circle' }); app.liveOffers(); });
  };
  return (
    <div className="gz-full">
      <div className="gz-head" style={{ borderBottom: '1px solid var(--hairline-light)' }}>
        <button className="gz-iconbtn" onClick={() => setThread(null)} aria-label="Back"><Ic n={app.platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>
        <Avatar name={s.name} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="gz-row" style={{ gap: 4, fontWeight: 600 }}>{s.name}{s.verified && <Ic n="seal-check" fill s={16} style={{ color: 'var(--blue-link)' }} />}</div>
          <div className="gz-cap gz-mute">{s.reply}</div>
        </div>
        <button className="gz-iconbtn" aria-label="More" aria-haspopup="dialog" onClick={() => setMenu('menu')}><Ic n="dots-three" /></button>
      </div>
      <button className="gz-row gz-itembar" aria-label={`View listing: ${it.title}`} onClick={() => { if (buyer) setSheet({ type: 'detail', item: it }); else { setThread(null); app.setListing(t.itemId); } }} style={{ padding: '12px 16px', gap: 12, borderBottom: '1px solid var(--hairline-light)', width: '100%', textAlign: 'left' }}>
        <Thumb item={it} size={44} />
        <div style={{ flex: 1, minWidth: 0 }}><div className="gz-sm" style={{ fontWeight: 600 }}>{it.title}</div><div className="gz-cap gz-mute">{gzNaira(it.price)} · <Left exp={it.exp} now={now} /></div></div>
        <StatusBadge s={t.status} />
        <Ic n="caret-right" s={16} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
      </button>
      <div className="gz-body" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 16 }}>
        <div className="gz-offer">
          <div className="gz-between" style={{ alignItems: 'center' }}><span className="gz-sm gz-mute">{buyer ? 'Your offer' : `${s.name.split(' ')[0]}'s offer`}</span><span className="gz-display" style={{ fontSize: 24 }}>{gzNaira(t.live ? t.deal : t.offer)}</span></div>
          {t.live && t.counter && t.status !== 'countered' && <div className="gz-cap gz-mute">Agreed at {gzNaira(t.counter)} (offered {gzNaira(t.offer)})</div>}
          {t.live && !buyer && <button className="gz-btn outline" style={{ height: 40, fontSize: 14 }} onClick={() => { setThread(null); app.setListing(t.itemId); }}>{t.status === 'pending' ? 'Accept, counter or decline' : 'View offer'}</button>}
          {t.status === 'pending' && buyer && <div className="gz-cap gz-mute">Waiting for {s.name.split(' ')[0]} to respond</div>}
          {t.live && t.status === 'countered' && buyer && (
            <>
              <div className="gz-cap" style={{ color: 'var(--warn-text, var(--text-primary))' }}>{s.name.split(' ')[0]} countered at <b>{gzNaira(t.counter)}</b></div>
              <div className="gz-row" style={{ gap: 8 }}>
                <button className="gz-btn outline" style={{ flex: 1, height: 44, fontSize: 15 }} disabled={busy} onClick={() => setSheet({ type: 'offer', item: it })}>New offer</button>
                <button className="gz-btn primary" style={{ flex: 1.3, height: 44, fontSize: 15 }} disabled={busy} onClick={() => act('accept_counter', {}, `Deal at ${gzNaira(t.counter)}. Pick a meetup next.`)}>Accept {gzNaira(t.counter)}</button>
              </div>
            </>
          )}
          {t.live && t.status === 'declined' && <div className="gz-cap gz-mute">{t.closedBySale ? 'This item sold to another buyer.' : buyer ? `${s.name.split(' ')[0]} declined. You can make a new offer while the listing is live.` : 'You declined this offer.'}</div>}
          {t.live && t.status === 'declined' && buyer && !t.closedBySale && it.exp > now && <button className="gz-btn outline" style={{ height: 40, fontSize: 14 }} onClick={() => setSheet({ type: 'offer', item: it })}>Make a new offer</button>}
          {t.live && t.status === 'cancelled' && <div className="gz-cap gz-mute">{buyer ? 'You cancelled this offer.' : `${s.name.split(' ')[0]} cancelled this offer.`}</div>}
          {!(t.live && ['countered', 'declined', 'cancelled'].includes(t.status)) && t.status !== 'pending' && t.status !== 'cancelled' && <div className="gz-cap" style={{ color: 'var(--success)' }}>{t.paid ? `Paid ${gzNaira(t.paid.amt)}` : t.escrow && t.escrow.state === 'held' ? `${gzNaira(t.escrow.amt)} in escrow` : t.live && t.status === 'done' ? 'Sold' : buyer ? 'Accepted by ' + s.name.split(' ')[0] : 'You accepted'}</div>}
        </div>
        {t.msgs.map((m, i) => <GzMsg key={m.id || i} m={m} who={s.name.split(' ')[0]} onReply={startReply} />)}
        {t.live && t.status === 'accepted' && !buyer && <div className="gz-cap gz-mute" style={{ textAlign: 'center', padding: '4px 0' }}>Waiting for {s.name.split(' ')[0]} to pick a meetup and pay into escrow. You'll see it here once the money is secured.</div>}
        {t.live && t.status === 'reserved' && !buyer && t.meet && <div className="gz-offer" style={{ marginTop: 8 }}><div className="gz-row"><Ic n="map-pin" fill s={20} /><div><div style={{ fontWeight: 600 }}>{t.meet.spot}</div><div className="gz-cap gz-mute">{t.meet.when}{t.confirmed ? ' · confirmed' : ''}</div></div></div>{!t.confirmed && <button className="gz-btn primary" disabled={busy} onClick={() => act('confirm', {}, 'Meetup confirmed. The buyer has been told.')}>Confirm meetup</button>}</div>}
        {t.live && !buyer && ['accepted', 'completed'].includes(t.raw) && (t.meet || t.escrow) && <LiveSellerPay app={app} t={t} s={s} />}
        {t.status === 'accepted' && buyer && (
          <div className="gz-offer" style={{ marginTop: 8 }}>
            <div style={{ fontWeight: 600 }}>Book an inspection</div>
            <div className="gz-cap gz-mute" style={{ marginTop: -8 }}>Pick where and when, then pay {gzNaira(t.live ? t.deal : t.offer)} into escrow to confirm. The inspection is only booked once the payment is secured.</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{GZ_SPOTS.map((p, i) => <button key={p} className={'gz-opt' + (spot === i ? ' on' : '')} onClick={() => setSpot(i)}><span className="gz-radio"></span><span className="gz-sm">{p}</span><Ic n="shield-check" s={16} style={{ marginLeft: 'auto', color: 'var(--text-secondary)' }} /></button>)}</div>
            <div className="gz-row" style={{ flexWrap: 'wrap', gap: 6 }}>{wins.map((w, i) => <button key={w} className={'gz-chip' + (win === i ? ' on' : '')} onClick={() => setWin(i)}>{w}</button>)}</div>
            {t.live && t.escrow && t.escrow.state === 'confirming' && <div className="gz-row gz-sm" style={{ gap: 10, padding: '10px 12px', borderRadius: 12, background: 'var(--surface-soft)', fontWeight: 600 }}><GzLogoSpin s={20} /><span>Checking your {gzNaira(t.escrow.amt)} payment with {gzHolder(t.escrow.method) || 'Paystack'}. Not booked yet. If you didn't finish paying, pay again below.</span></div>}
            {t.live ? (t.escrow && t.escrow.state === 'held'
              ? <><MeetQuotaNote q={mq} /><button className="gz-btn primary" disabled={busy || !mq.left} onClick={() => { if (!app.meetChange()) return; act('book', { spot: GZ_SPOTS[spot], when: wins[win] }, `Inspection moved. ${s.name.split(' ')[0]} has been told.`); }}>Update inspection</button></>
              : <button className="gz-btn primary" disabled={busy} onClick={() => setFund({ spot: GZ_SPOTS[spot], when: wins[win] })}><Ic n="lock-simple" s={18} />Pay into escrow to book</button>) : t.escrow && t.escrow.state === 'held' ? <><MeetQuotaNote q={mq} /><button className="gz-btn primary" disabled={!mq.left} onClick={() => { if (!app.meetChange()) return; updateThread(t.id, { status: 'reserved', meet: { spot: GZ_SPOTS[spot], when: it.windows[win] }, msgs: [...t.msgs, { me: true, txt: `Moved our inspection to ${GZ_SPOTS[spot]}, ${it.windows[win].toLowerCase()}.` }] }); app.meetupNotifs(t, { spot: GZ_SPOTS[spot], when: it.windows[win] }, t.escrow.amt, true); }}>Update inspection</button></> : <button className="gz-btn primary" onClick={() => setFund({ spot: GZ_SPOTS[spot], when: it.windows[win] })}><Ic n="lock-simple" s={18} />Pay into escrow to book</button>}
          </div>
        )}
        {t.status === 'reserved' && t.meet && buyer && (
          <div className="gz-offer" style={{ marginTop: 8 }}>
            <div className="gz-row"><Ic n="map-pin" fill s={20} /><div><div style={{ fontWeight: 600 }}>{t.meet.spot}</div><div className="gz-cap gz-mute">{t.meet.when}</div></div></div>
            {t.escrow && t.escrow.state === 'held' ? <div className="gz-row" style={{ gap: 10, padding: '10px 12px', borderRadius: 12, background: 'var(--surface-soft)', alignItems: 'flex-start' }}><Ic n="shield-check" fill s={20} style={{ color: 'var(--success)', flexShrink: 0 }} /><div><div className="gz-sm" style={{ fontWeight: 600 }}>{gzNaira(t.escrow.amt)} secured in escrow</div><div className="gz-cap gz-mute">Released to {s.name.split(' ')[0]} only when you confirm you've got the item.</div></div></div> : <div className="gz-cap gz-mute">{t.live ? (t.escrow && t.escrow.state === 'disputed' ? (gzHolder(t.escrow.method) ? `This deal is with ${gzHolder(t.escrow.method)} for review. ${gzNaira(t.escrow.amt)} stays in escrow until they refund you${t.escrow.method === 'payscrow' ? ' (to your Payscrow wallet)' : ''} or release it. ${gzHolder(t.escrow.method)} will email you.` : `You reported a problem. ${gzNaira(t.escrow.amt)} stays in escrow while Swipas support looks into it.`) : `${t.confirmed ? `${s.name.split(' ')[0]} confirmed. ` : `Waiting for ${s.name.split(' ')[0]} to confirm. `}Secure ${gzNaira(t.deal)} in escrow before you meet. ${s.name.split(' ')[0]} is only paid when you release it after checking the item.`) : 'Inspect the item before you pay. Meet in daylight where possible.'}</div>}
            {t.live && t.escrow && t.escrow.state === 'confirming' && <div className="gz-row gz-sm" style={{ gap: 10, padding: '10px 12px', borderRadius: 12, background: 'var(--surface-soft)', fontWeight: 600 }}><GzLogoSpin s={20} />Confirming your {gzNaira(t.escrow.amt)} payment with {gzHolder(t.escrow.method) || 'Paystack'}</div>}
            {t.live && !(t.escrow && ['held', 'disputed', 'confirming'].includes(t.escrow.state)) && <button className="gz-btn primary" onClick={() => setFund(t.meet)}><Ic n="shield-check" s={18} />Secure {gzNaira(t.deal)}</button>}
            {t.live ? (t.escrow && t.escrow.state === 'held'
              // Same as the design: Change (the meetup) and Release payment. After handover only Release.
              ? <>{!t.escrow.handedOver && <MeetQuotaNote q={mq} />}<div className="gz-row">{!t.escrow.handedOver && <button className="gz-btn outline" style={{ flex: 1 }} disabled={!mq.left} aria-disabled={!mq.left} onClick={() => updateThread(t.id, { status: 'accepted' })}>Change</button>}<button className="gz-btn primary" style={{ flex: 1.4, whiteSpace: 'nowrap', minWidth: 0 }} onClick={() => setPay(true)}>Release payment</button></div></>
              : !(t.escrow && ['disputed', 'confirming'].includes(t.escrow.state)) && <button className="gz-btn outline" onClick={() => updateThread(t.id, { status: 'accepted' })}>Change meetup</button>) : <><MeetQuotaNote q={mq} /><div className="gz-row"><button className="gz-btn outline" style={{ flex: 1 }} disabled={!mq.left} aria-disabled={!mq.left} onClick={() => updateThread(t.id, { status: 'accepted' })}>Change</button><button className="gz-btn primary" style={{ flex: 1.4, whiteSpace: 'nowrap', minWidth: 0 }} onClick={() => setPay(true)}>{t.escrow && t.escrow.state === 'held' ? 'Release payment' : 'Inspect and pay'}</button></div></>}
          </div>
        )}
        {t.status === 'done' && (
          <div className="gz-offer" style={{ marginTop: 8, alignItems: 'center', textAlign: 'center' }}>
            <div style={{ fontWeight: 600 }}>{rated ? 'Thanks for rating' : `How was your meetup with ${s.name.split(' ')[0]}?`}</div>
            {t.paid && <button className="gz-btn outline" style={{ height: 40, fontSize: 14, padding: '0 16px', order: 3 }} onClick={() => app.setReceipt(gzBuyReceipt(t, it, s))}><Ic n="receipt" s={16} />View receipt</button>}
            {rated ? <>
              <div className="gz-row" style={{ gap: 4 }} aria-label={`You gave ${mine.stars} stars`}>{[1, 2, 3, 4, 5].map((n) => <Ic key={n} n="star" fill={n <= mine.stars} s={28} style={{ color: n <= mine.stars ? 'var(--ink)' : 'var(--ash)' }} />)}</div>
              {mine.note && <div className="gz-sm gz-mute" style={{ fontStyle: 'italic' }}>“{mine.note}”</div>}
            </> : <>
              <div className="gz-row" style={{ gap: 4 }}>{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setStars(n)} aria-label={n + ' stars'} aria-pressed={n <= stars} style={{ fontSize: 32, color: n <= stars ? 'var(--ink)' : 'var(--ash)' }}><Ic n="star" fill={n <= stars} /></button>)}</div>
              {stars > 0 && <>
                <textarea className="gz-input" rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={`Add a message about ${s.name.split(' ')[0]} (optional)`} aria-label="Message with your rating" style={{ width: '100%', resize: 'none', textAlign: 'left', minHeight: 84, padding: 12 }} />
                <button className="gz-btn primary block" disabled={busy} onClick={submitRating}>{busy ? 'Saving' : 'Submit rating'}</button>
                <div className="gz-cap gz-mute">You can rate once for this deal, and it can't be changed.</div>
              </>}
            </>}
          </div>
        )}
        <div ref={end}></div>
      </div>
      {gzRisky(draft) && <div className="gz-cap gz-row" role="alert" style={{ gap: 6, padding: '10px 16px', color: 'var(--danger-text)', borderTop: '1px solid var(--hairline-light)', alignItems: 'flex-start' }}><Ic n="shield-warning" s={14} style={{ flexShrink: 0, marginTop: 1 }} />Never pay or share bank details outside Swipas. Only escrow payments are protected.</div>}
      {reply && (
        <div className="gz-replybar">
          <Ic n="arrow-bend-up-left" s={18} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="gz-cap" style={{ fontWeight: 600 }}>Replying to {reply.me ? 'yourself' : s.name.split(' ')[0]}</div>
            <div className="gz-cap gz-mute" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{reply.txt}</div>
          </div>
          <button className="gz-iconbtn" style={{ width: 36, height: 36, fontSize: 18 }} onClick={() => setReply(null)} aria-label="Cancel reply"><Ic n="x" /></button>
        </div>
      )}
      <div className="gz-row" style={{ padding: app.platform === 'ios' ? '8px 16px 34px' : '8px 16px 12px', borderTop: reply ? 0 : '1px solid var(--hairline-light)' }}>
        <input ref={inp} className="gz-input" maxLength={1000} style={{ height: 44, borderRadius: 22 }} placeholder="Message" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
        <button className="gz-iconbtn" style={{ background: draft ? 'var(--ink)' : undefined, color: draft ? 'var(--white)' : undefined }} onClick={send} aria-label="Send"><Ic n="paper-plane-right" fill /></button>
      </div>
      {pay && <PayFlow app={app} t={t} it={it} s={s} onExit={() => setPay(false)} onPaid={({ amt, method, escrow, refund }) => { updateThread(t.id, { status: 'done', paid: { amt, method }, paidAt: Date.now(), escrow: escrow ? { ...t.escrow, state: 'released', released: amt, refund } : t.escrow, msgs: [...t.msgs, { me: true, txt: escrow ? `Got it. Released ${gzNaira(amt)} from escrow.` : `Paid ${gzNaira(amt)} by ${method === 'card' ? 'card' : 'bank transfer'}. Thanks!` }, { me: false, txt: escrow ? 'Payment received. Enjoy it!' : 'Received. Enjoy it!' }] }); toast({ msg: escrow ? `${gzNaira(amt)} released to ${s.name.split(' ')[0]}` : 'Payment complete. Receipt saved.', icon: 'receipt' }); }} />}
      {fund && t.live && <LiveFund app={app} t={t} it={it} s={s} meet={fund} onExit={() => setFund(null)} />}
      {fund && !t.live && <EscrowFund app={app} t={t} it={it} s={s} meet={fund} onExit={() => setFund(null)} onFunded={({ amt, method, ref }) => { updateThread(t.id, { status: 'reserved', meet: fund, escrow: { amt, method, ref, state: 'held' }, msgs: [...t.msgs, { me: true, txt: `Booked an inspection at ${fund.spot}, ${fund.when.toLowerCase()}. ${gzNaira(amt)} is secured in escrow.` }] }); app.meetupNotifs(t, fund, amt); }} />}
      {menu && (() => {
        const fn = s.name.split(' ')[0], canCancel = buyer && (t.status === 'pending' || t.status === 'countered' || t.status === 'accepted' || t.status === 'reserved') && !(t.escrow && ['held', 'disputed'].includes(t.escrow.state)), close = () => setMenu(null);
        const Row = ({ ic, l, d, on, danger }) => <button className="gz-li" style={{ width: '100%', textAlign: 'left', color: danger ? 'var(--danger-text)' : undefined }} onClick={on}><span className="gz-iconbtn" style={{ width: 40, height: 40, background: 'var(--surface-soft)', color: 'inherit', flexShrink: 0 }}><Ic n={ic} s={20} /></span><span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>{l}</span>{d && <span className="gz-cap gz-mute">{d}</span>}</span></button>;
        const Confirm = ({ ic, h, p, cta, go }) => (
          <div style={{ textAlign: 'center', padding: '8px 0 4px', animation: 'gzFade 180ms var(--ease-out)' }}>
            <span className="gz-iconbtn" style={{ width: 56, height: 56, margin: '0 auto 12px', background: 'var(--surface-soft)', color: 'var(--danger-text)' }}><Ic n={ic} s={26} /></span>
            <div className="gz-display" style={{ fontSize: 22, marginBottom: 6 }}>{h}</div>
            <p className="gz-sm gz-mute" style={{ margin: '0 auto 20px', maxWidth: 290 }}>{p}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><button className="gz-btn primary block" onClick={go}>{cta}</button><button className="gz-btn block" onClick={() => setMenu('menu')}>Keep chat</button></div>
          </div>
        );
        return (
          <Sheet onClose={close}>
            {menu === 'menu' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, animation: 'gzFade 180ms var(--ease-out)' }}>
                <Row ic="tag" l="View listing" d={it.title} on={() => { close(); setSheet({ type: 'detail', item: it }); }} />
                <Row ic={t.muted ? 'bell-ringing' : 'bell-slash'} l={t.muted ? 'Unmute chat' : 'Mute chat'} d={t.muted ? "You'll get alerts again" : 'No alerts until you unmute'} on={() => { updateThread(t.id, { muted: !t.muted }); close(); toast({ msg: t.muted ? 'Chat unmuted' : 'Chat muted', icon: t.muted ? 'bell-ringing' : 'bell-slash' }); }} />
                {canCancel && <Row ic="x-circle" l="Cancel offer" d={`Withdraw your ${gzNaira(t.offer)} offer`} on={() => setMenu('cancel')} />}
                <Row ic="flag" l={`Report ${fn}`} d="Scams, fake items, rude messages" on={() => { close(); setSheet({ type: 'report', item: it }); }} danger />
                <Row ic="prohibit" l={`Block ${fn}`} d="They can't message you or see your listings" on={() => setMenu('block')} danger />
              </div>
            )}
            {menu === 'cancel' && <Confirm ic="x-circle" h="Cancel your offer?" p={`${fn} will be told you're no longer interested. ${t.status === 'reserved' ? 'The reservation and meetup will be released.' : ''}${t.escrow && t.escrow.state === 'held' ? ` Your ${gzNaira(t.escrow.amt)} in escrow will be refunded to your wallet.` : ''}`} cta="Cancel offer" go={() => { if (t.live) { close(); act('cancel', {}, 'Offer cancelled'); return; } const held = t.escrow && t.escrow.state === 'held'; if (held) app.walletTx('refund', t.escrow.amt, 'Refund · ' + it.title, { item: it.title, reason: 'Offer cancelled' }); updateThread(t.id, { status: 'cancelled', meet: null, escrow: held ? { ...t.escrow, state: 'refunded' } : t.escrow, msgs: [...t.msgs, { me: true, txt: held ? 'Offer withdrawn. Escrow refunded.' : 'Offer withdrawn.' }] }); close(); toast({ msg: held ? `Offer cancelled. ${gzNaira(t.escrow.amt)} refunded to your wallet` : 'Offer cancelled', icon: 'x-circle' }); }} />}
            {menu === 'block' && <Confirm ic="prohibit" h={`Block ${fn}?`} p="This chat will be removed and they won't be able to contact you. You can unblock them in Settings." cta={`Block ${fn}`} go={() => { close(); blockSeller(t.seller); }} />}
            {menu === 'delete' && <Confirm ic="trash" h="Delete this chat?" p="Messages and your offer history with this seller will be removed from your inbox." cta="Delete chat" go={() => { close(); deleteThread(t.id); toast({ msg: 'Chat deleted', icon: 'trash' }); }} />}
          </Sheet>
        );
      })()}
    </div>
  );
}

const GZ_CAT_ICON = { Furniture: 'armchair', Electronics: 'laptop', Home: 'house-line', Sports: 'basketball', Fashion: 't-shirt', Books: 'books', 'Phones and tablets': 'device-mobile', Computers: 'desktop', Appliances: 'washing-machine', Kitchen: 'cooking-pot', 'Baby and kids': 'baby', Beauty: 'drop', 'Musical instruments': 'guitar', Gaming: 'game-controller', Bikes: 'bicycle', 'Tools and DIY': 'wrench', Garden: 'plant', 'Office supplies': 'paperclip', 'Student essentials': 'student', 'Art and crafts': 'palette', 'Pet supplies': 'paw-print', 'Health and fitness': 'barbell', Toys: 'puzzle-piece', 'Bags and luggage': 'suitcase', 'Watches and jewellery': 'watch', Cameras: 'camera', 'Party and events': 'confetti', 'Car accessories': 'car' };
const GZ_SELL_CATS = Object.keys(GZ_CAT_ICON);
const GZ_CAT_EMOJI = { Furniture: '🛋️', Electronics: '💻', Home: '🏠', Sports: '🏀', Fashion: '👕', Books: '📚', 'Phones and tablets': '📱', Computers: '🖥️', Appliances: '🧺', Kitchen: '🍳', 'Baby and kids': '🍼', Beauty: '💄', 'Musical instruments': '🎸', Gaming: '🎮', Bikes: '🚲', 'Tools and DIY': '🔧', Garden: '🪴', 'Office supplies': '📎', 'Student essentials': '🎒', 'Art and crafts': '🎨', 'Pet supplies': '🐾', 'Health and fitness': '🏋️', Toys: '🧸', 'Bags and luggage': '🧳', 'Watches and jewellery': '⌚', Cameras: '📷', 'Party and events': '🎉', 'Car accessories': '🚗' };

const GZ_CAT_MAX = 5;
function CategoryPicker({ value = [], onChange }) {
  const [q, setQ] = useState('');
  const [custom, setCustom] = useState([]);
  const all = [...GZ_SELL_CATS, ...custom];
  const ql = q.trim().toLowerCase();
  let list = ql ? all.filter((c) => c.toLowerCase().includes(ql)) : all.slice(0, 8);
  if (!ql) list = [...value.filter((v) => !list.includes(v)), ...list];
  const exact = all.some((c) => c.toLowerCase() === ql);
  const full = value.length >= GZ_CAT_MAX;
  const toggle = (c) => { if (value.includes(c)) onChange(value.filter((x) => x !== c)); else if (!full) onChange([...value, c]); setQ(''); };
  const add = () => { if (full) return; const name = q.trim().replace(/^./, (m) => m.toUpperCase()); setCustom((c) => [...c, name]); onChange([...value, name]); setQ(''); };
  return (
    <>
      <div style={{ position: 'relative' }}>
        <Ic n="magnifying-glass" s={18} style={{ position: 'absolute', left: 16, top: 19, color: 'var(--stone)' }} />
        <input className="gz-input" style={{ paddingLeft: 44, height: 52 }} placeholder={`Search ${all.length} categories`} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { if (list[0]) toggle(list[0]); else if (ql) add(); } }} />
        {q && <button onClick={() => setQ('')} aria-label="Clear" style={{ position: 'absolute', right: 12, top: 14, width: 24, height: 24, borderRadius: 12, background: 'var(--faint)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ic n="x" s={12} /></button>}
      </div>
      <div className="gz-row" style={{ flexWrap: 'wrap', gap: 8 }}>
        {list.map((c) => { const on = value.includes(c), i = value.indexOf(c); return (
          <button key={c} className={'gz-chip' + (on ? ' on' : '')} aria-pressed={on} disabled={!on && full} style={!on && full ? { opacity: 0.4 } : undefined} onClick={() => toggle(c)}>
            {on ? <Ic n="check" s={16} /> : <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>{GZ_CAT_EMOJI[c] || '🏷️'}</span>}{c}{on && i === 0 && value.length > 1 && <span style={{ fontSize: 11, fontWeight: 600, opacity: 0.72 }}>Main</span>}
          </button>
        ); })}
        {ql && !exact && !full && <button className="gz-chip" style={{ borderStyle: 'dashed' }} onClick={add}><Ic n="plus" s={16} />Add "{q.trim()}"</button>}
      </div>
      <div className="gz-cap gz-mute">{value.length ? `${value.length} of ${GZ_CAT_MAX} selected. The first is your main category.` : `Pick up to ${GZ_CAT_MAX}. ${ql ? '' : `Showing 8 of ${all.length}, search to find more.`}`}</div>
    </>
  );
}
GZ_SELLERS.me = { id: 'me', name: GZ_ME.name, verified: true, rating: GZ_ME.rating, sales: GZ_ME.sales, reply: 'Usually replies in 15 min' };
// Swipas fee (same as public.swipas_fee in supabase/payscrow.sql): 5%, at least ₦200, no maximum,
// taken from the seller's payout only when it sells. The minimum price is ₦2,000 (the
// Policies; Payscrow's smallest escrow is ₦1,000, so every deal can be paid into escrow).
const GZ_MIN_PRICE = 2000, GZ_FEE_RATE = 0.05, GZ_FEE_MIN = 200;
const gzFee = (p) => Math.min(p, Math.max(GZ_FEE_MIN, Math.round(p * GZ_FEE_RATE)));
function GzFeeBox({ price }) {
  const p = +price || 0;
  if (p > 0 && p < GZ_MIN_PRICE) return <div className="gz-row" role="alert" style={{ gap: 10, alignItems: 'flex-start', background: 'var(--surface-soft)', borderRadius: 12, padding: '12px 14px', color: 'var(--danger-text)' }}><Ic n="warning-circle" s={18} style={{ flexShrink: 0, marginTop: 1 }} /><span className="gz-sm"><b>Price too low.</b> Items must be listed at {gzNaira(GZ_MIN_PRICE)} or more, the smallest amount escrow can hold.</span></div>;
  if (!p) return <div className="gz-cap gz-mute">Minimum price {gzNaira(GZ_MIN_PRICE)}. Listing fee 5%, minimum {gzNaira(GZ_FEE_MIN)}.</div>;
  const f = gzFee(p);
  return <div style={{ background: 'var(--surface-soft)', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
    <div className="gz-between gz-sm"><span className="gz-mute">Listing fee (5%{f === GZ_FEE_MIN ? ', minimum' : ''})</span><span>−{gzNaira(f)}</span></div>
    <div className="gz-between gz-sm" style={{ fontWeight: 600 }}><span>You receive</span><span>{gzNaira(p - f)}</span></div>
    <div className="gz-cap gz-mute">Only charged if it sells. Buyers see {gzNaira(p)}.</div>
  </div>;
}
const gzBlank = () => ({ draft: Date.now(), photos: [], sel: 0, title: '', cat: '', cats: [], cond: 'Good', price: '', nego: true, wins: ['Today 12–4 pm'], ok: false, desc: '', why: '' });

function ListingPreview({ d, now, exp, height = 500 }) {
  const [ph, setPh] = useState(0);
  const n = Math.max(1, d.photos.length);
  useEffect(() => { if (n < 2) return; const t = setTimeout(() => setPh((i) => (i + 1) % n), 5000); return () => clearTimeout(t); }, [ph, n]);
  const it = { id: 'preview', title: d.title || 'Untitled', price: +d.price || 0, cond: d.cond, cat: d.cat, km: 0.1, area: GZ_ME.area.split(',')[0] + ', within 3 km', exp, icon: d.icon || GZ_CAT_ICON[d.cat] || 'package', hue: d.photos[ph] || d.photos[0] || 200, slots: d.slots || d.photos.map((h) => `sell-${d.draft}-${h}`), imgs: d.files ? d.photos.map((h) => d.files[h] && d.files[h].url).filter(Boolean) : d.imgs, seller: 'me', photos: n, nego: d.nego };
  const onClick = (e) => { const p = e.target.closest('.gz-photo'); if (!p || n < 2) return; const r = p.getBoundingClientRect(); setPh((i) => (i + (e.clientX - r.left > r.width / 2 ? 1 : n - 1)) % n); };
  return <div className="gz-lprev" style={{ position: 'relative', height, cursor: n > 1 ? 'pointer' : undefined }} onClick={onClick}><SwipeCard item={it} now={now} top drag={{ x: 0, y: 0, active: false }} photo={ph} /></div>;
}

function SellScreen({ app }) {
  const { publish, now, setTab } = app;
  const [t0] = useState(Date.now());
  const [d, setD] = useState(gzBlank);
  const [stage, setStage] = useState('form');
  const [done, setDone] = useState(null);
  useEffect(() => { document.querySelectorAll('.gz-body, .gzx-mscroll').forEach((el) => { el.scrollTop = 0; }); window.scrollTo(0, 0); }, [stage, !!done]);
  const up = (k, v) => setD((x) => ({ ...x, [k]: v }));
  const hues = [200, 40, 280, 140, 10];
  const icon = GZ_CAT_ICON[d.cat] || 'package';
  const ready = d.photos.length && d.title.trim().length >= 3 && d.cat && (d.why || '').trim().length >= 3 && +d.price >= GZ_MIN_PRICE && d.ok;
  const el = Math.floor((now - t0) / 1000);
  const fileRef = useRef(null);
  const [pubBusy, setPubBusy] = useState(false), [pubErr, setPubErr] = useState('');
  const onFiles = async (e) => {
    const fs = Array.from(e.target.files || []).slice(0, 5 - d.photos.length); e.target.value = '';
    for (const f of fs) {
      const ph = await gzLivePhoto(f); if (!ph) continue;
      const k = Date.now() % 100000 + Math.floor(Math.random() * 1000);
      setD((x) => x.photos.length >= 5 ? x : ({ ...x, photos: [...x.photos, k], files: { ...(x.files || {}), [k]: ph }, sel: x.photos.length }));
    }
  };
  const doPublish = async () => {
    setPubBusy(true); setPubErr('');
    try { const it = await publish({ ...d, keep }); setDone({ ...it, d }); }
    catch (_) { setPubErr('Your listing did not publish. Check your connection and try again.'); }
    setPubBusy(false);
  };
  const addPhoto = () => { if (GZ_LIVE) { if (d.photos.length < 5 && fileRef.current) fileRef.current.click(); return; } if (d.photos.length >= 5) return; const h = hues.find((x) => !d.photos.includes(x)); setD((x) => ({ ...x, photos: [...x.photos, h], sel: x.photos.length })); };
  const delPhoto = (i) => setD((x) => { const p = x.photos.filter((_, j) => j !== i); return { ...x, photos: p, sel: Math.max(0, Math.min(x.sel, p.length - 1)) }; });
  const reset = () => { setDone(null); setStage('form'); setD(gzBlank()); };
  // Swipas Pro: the seller chooses per listing whether it stays up until it sells (on unless they switch it off).
  const pro = gzIsPro(app), keep = pro && d.keep !== false;
  const vp = useVideoPick((v) => setD((x) => ({ ...x, video: v, sel: 'v' })));
  const delVideo = () => { if (d.video) URL.revokeObjectURL(d.video.url); setD((x) => ({ ...x, video: null, sel: 0 })); };

  if (done) return (
    <div className="gz-body">
      <div style={{ padding: '16px 16px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 6 }}>
        <span className="gz-badge ok"><Ic n="check" s={13} />Live now</span>
        <div className="gz-display" style={{ fontSize: 40, letterSpacing: '-0.8px', lineHeight: 1.1 }}>{gzClock(done.exp - now)}</div>
        <div className="gz-sm gz-mute" style={{ maxWidth: 300 }}>{done.exp === Infinity ? 'It stays up until it sells. You can take it down any time. This is how buyers nearby see it.' : `Leaves Swipas at ${new Date(done.exp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} tomorrow. This is how buyers nearby see it.`}</div>
      </div>
      <div style={{ padding: '8px 16px' }}><ListingPreview d={done.d} now={now} exp={done.exp} height={470} /></div>
      <div className="gz-row" style={{ padding: '12px 16px 24px' }}>
        <button className="gz-btn outline" style={{ flex: 1 }} onClick={reset}>List another</button>
        <button className="gz-btn primary" style={{ flex: 1 }} onClick={() => setTab('profile')}>Manage listing</button>
      </div>
    </div>
  );

  if (stage === 'review') return (
    <div className="gz-body">
      <Header title="Review listing" sub="This is how buyers will see it" left={<button className="gz-iconbtn" onClick={() => setStage('form')} aria-label="Back"><Ic n={app.platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>} />
      <div style={{ padding: '4px 16px 0' }}><ListingPreview d={d} now={now} exp={keep ? Infinity : now + 24 * GZ_H} /></div>
      <div className="gz-list" style={{ marginTop: 12 }}>
        {[['Video', d.video ? gzDur(d.video.dur) : 'None'], [(d.cats && d.cats.length > 1) ? 'Categories' : 'Category', (d.cats && d.cats.length ? d.cats : [d.cat]).join(', ')], ['Condition', d.cond], ['Reason for selling', (d.why || '').trim()], ...((d.desc || '').trim() ? [['Item details', d.desc.trim()]] : []), ['Price', gzNaira(+d.price) + (d.nego ? ', open to offers' : ', final')], ['Listing fee', gzNaira(gzFee(+d.price)) + ' if it sells'], ['You receive', gzNaira(+d.price - gzFee(+d.price))], ['Meetup', GZ_ME.area.split(',')[0] + ', within 3 km'], ['Available', d.wins.join(', ') || 'Not set'], ['Duration', keep ? 'Until it sells' : GZ_LIVE ? '24 hours from publishing' : '24 hours from approval']].map(([k, v]) => (
          <div key={k} className="gz-li" style={{ padding: '12px 0' }}><span className="gz-sm gz-mute" style={{ width: 96 }}>{k}</span><span className="gz-sm" style={{ flex: 1, fontWeight: 600 }}>{v}</span></div>
        ))}
      </div>
      <div style={{ padding: '16px 16px 28px' }}>
        {pubErr && <GzErr msg={pubErr} />}
        {pro && <div className="gz-between" style={{ ...acctCard, alignItems: 'center', gap: 12, marginBottom: 12 }}><div style={{ minWidth: 0 }}><div className="gz-row" style={{ gap: 6, fontWeight: 600, fontSize: 15 }}>Keep it up until it sells<ProBadge s="sm" /></div><div className="gz-cap gz-mute">{keep ? 'No 24-hour countdown. Take it down any time.' : 'Ends in 24 hours, like a free listing.'}</div></div><button className={'gz-toggle' + (keep ? ' on' : '')} role="switch" aria-checked={keep} aria-label="Keep it up until it sells" onClick={() => setD((x) => ({ ...x, keep: !keep }))}></button></div>}
        <button className="gz-btn primary block" disabled={pubBusy} onClick={GZ_LIVE ? doPublish : () => setDone({ ...publish({ ...d, keep }), d })}>{pubBusy ? 'Publishing…' : keep ? 'Publish with no time limit' : 'Publish for 24 hours'}</button>
        {!pro && <button className="gz-row gz-cap" style={{ gap: 6, justifyContent: 'center', width: '100%', marginTop: 10, color: 'var(--cobalt-500)', fontWeight: 600 }} onClick={() => app.setAcct('pro')}><Ic n="crown-simple" fill s={14} />Want it up until it sells? Get Pro for {gzNaira(GZ_PRO_PRICE)}/month</button>}
        <button className="gz-btn block" style={{ marginTop: 6, height: 48, fontSize: 15 }} onClick={() => setStage('form')}>Edit details</button>
      </div>
    </div>
  );

  const cur = d.photos[d.sel];
  return (
    <div className="gz-body">
      <Header title="Sell an item" sub="Post it. Gone by tomorrow." right={<span className="gz-pill" style={{ background: 'var(--surface-soft)' }}><Ic n="timer" s={14} />{Math.floor(el / 60)}:{String(el % 60).padStart(2, '0')}</span>} />
      <div style={{ padding: '8px 16px 32px' }}>
        <div className="gz-field">
          {vp.input}
          {GZ_LIVE && <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onFiles} />}
          {d.sel === 'v' && d.video ? <VideoStage key={d.video.url} v={d.video} prog={vp.prog} onRemove={delVideo} /> : cur == null ? (
            <button onClick={addPhoto} style={{ aspectRatio: '4 / 3.4', width: '100%', borderRadius: 20, border: '1.5px dashed var(--faint)', background: 'var(--surface-soft)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Ic n="camera" s={44} />
              <span style={{ fontWeight: 600, fontSize: 16 }}>Add photos</span>
              <span className="gz-cap gz-mute" style={{ width: 306, height: 35 }}>Up to 5 photos and a 30 sec video. The first photo is your cover.</span>
            </button>
          ) : (
            <div key={d.sel + '-' + cur} style={{ aspectRatio: '4 / 3.4', borderRadius: 20, overflow: 'hidden', display: 'flex', position: 'relative', animation: 'gzFade 200ms var(--ease-out)' }}>
              <Photo item={{ hue: cur, icon, title: d.title || 'Your item', slots: [`sell-${d.draft}-${cur}`], img: d.files && d.files[cur] && d.files[cur].url }} idx={d.sel}>
                <div className="gz-photo-top">
                  {d.sel === 0 ? <span className="gz-pill"><Ic n="star" fill s={13} />Cover photo</span> : <span className="gz-pill">Photo {d.sel + 1} of {d.photos.length}</span>}
                  <button className="gz-pill" onClick={() => delPhoto(d.sel)} aria-label="Remove photo"><Ic n="trash" s={14} />Remove</button>
                </div>
                <span className="gz-photo-lbl">photo {d.sel + 1}</span>
              </Photo>
            </div>
          )}
          <div className="gz-slots">
            {d.photos.map((h, i) => <button key={h} className="gz-slot" style={{ padding: 0, background: 'transparent', outline: i === d.sel ? '2px solid var(--ink)' : 'none', outlineOffset: 2 }} onClick={() => up('sel', i)} aria-label={'Photo ' + (i + 1)}><Thumb item={{ hue: h, icon, slots: [`sell-${d.draft}-${h}`], img: d.files && d.files[h] && d.files[h].url }} size="100%" /></button>)}
            {d.photos.length < 5 && <button className="gz-slot add" onClick={addPhoto}><Ic n="plus" />Add</button>}
            {Array.from({ length: Math.max(0, 4 - d.photos.length) }).map((_, i) => <div key={'e' + i} className="gz-slot" style={{ background: 'transparent', border: '1px solid var(--hairline-light)' }}></div>)}
            {d.video
              ? <button className="gz-slot" style={{ padding: 0, position: 'relative', overflow: 'hidden', background: '#000', outline: d.sel === 'v' ? '2px solid var(--ink)' : 'none', outlineOffset: 2 }} onClick={() => up('sel', 'v')} aria-label="Video"><video src={d.video.url + '#t=0.5'} muted playsInline preload="metadata" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}></video><span style={{ position: 'absolute', left: 4, bottom: 4, display: 'flex', alignItems: 'center', gap: 2, padding: '1px 5px', borderRadius: 6, background: 'rgba(0,0,0,.6)', color: '#fff', fontSize: 10, fontWeight: 600 }}><Ic n="play" fill s={9} />{gzDur(d.video.dur)}</span></button>
              : GZ_LIVE ? null : <button className="gz-slot add" onClick={vp.open}><Ic n="video-camera" />Video</button>}
          </div>
          {vp.err && <div className="gz-cap gz-row" style={{ gap: 6, color: 'var(--danger-text)' }}><Ic n="warning-circle" s={14} />{vp.err}</div>}
        </div>
        <div className="gz-field"><span className="gz-label">Title</span><input className="gz-input" placeholder="What are you selling?" maxLength={60} value={d.title} onChange={(e) => up('title', e.target.value.replace(/^\s+/, '').replace(/\s{2,}/g, ' ').slice(0, 60))} />{d.title && d.title.trim().length < 3 && <GzErr msg="Use at least 3 characters" />}</div>
        <div className="gz-field"><span className="gz-label">Category</span>
          <CategoryPicker value={d.cats || (d.cat ? [d.cat] : [])} onChange={(cs) => setD((x) => ({ ...x, cats: cs, cat: cs[0] || '' }))} /></div>
        <div className="gz-field"><span className="gz-label">Condition</span>
          <div className="gz-seg">{['New', 'Like new', 'Good', 'Fair', 'Old'].map((c) => <button key={c} className={d.cond === c ? 'on' : ''} onClick={() => up('cond', c)}>{c}</button>)}</div></div>
        <div className="gz-field"><span className="gz-label">Reason for selling</span><input className="gz-input" placeholder="e.g. Moving house, upgraded" maxLength={80} value={d.why || ''} onChange={(e) => up('why', e.target.value.replace(/^\s+/, '').slice(0, 80))} /></div>
        <div className="gz-field"><span className="gz-label">Item details <span className="gz-mute" style={{ fontWeight: 400 }}>(optional)</span></span><textarea className="gz-input" rows={4} style={{ height: 'auto', minHeight: 104, padding: '14px 16px', resize: 'vertical', lineHeight: 1.45, fontFamily: 'inherit' }} placeholder="Size, colour, what's included, any marks or faults" maxLength={500} value={d.desc || ''} onChange={(e) => up('desc', e.target.value.replace(/^\s+/, '').slice(0, 500))} /><div className="gz-cap gz-mute" style={{ textAlign: 'right' }}>{(d.desc || '').length}/500</div></div>
        <div className="gz-field"><span className="gz-label">Price</span>
          <div style={{ position: 'relative' }}><span style={{ position: 'absolute', left: 16, top: 16, color: 'var(--text-secondary)' }}>₦</span><input className="gz-input" inputMode="numeric" style={{ paddingLeft: 34 }} placeholder="2,000" aria-invalid={+d.price > 0 && +d.price < GZ_MIN_PRICE} value={d.price ? (+d.price).toLocaleString('en-NG') : ''} onChange={(e) => up('price', e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8))} /></div><GzFeeBox price={d.price} />
          {d.cat && <div className="gz-cap gz-mute gz-row" style={{ gap: 6, flexWrap: 'nowrap', minWidth: 0 }}><Ic n="lightning" s={14} style={{ flexShrink: 0 }} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, letterSpacing: '-0.1px' }}>Similar Items nearby sold fastest at ₦20,000 to ₦60,000</span></div>}
          <div className="gz-between" style={{ alignItems: 'center', marginTop: 4 }}><span className="gz-sm">Open to offers</span><button className={'gz-toggle' + (d.nego ? ' on' : '')} onClick={() => up('nego', !d.nego)} aria-label="Open to offers"></button></div></div>
        <div className="gz-field"><span className="gz-label">Meetup</span>
          <div className="gz-li" style={{ background: 'var(--surface-soft)', borderRadius: 12, padding: '14px 16px', border: 0 }}><Ic n="map-pin" s={20} /><span className="gz-sm" style={{ flex: 1 }}>{GZ_ME.area.split(',')[0]}, within 3 km</span><Ic n="caret-right" s={16} style={{ color: 'var(--stone)' }} /></div>
          <div className="gz-row" style={{ flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>{['Today 9 am–12 pm', 'Today 12–4 pm', 'Tomorrow 9 am–12 pm', 'Tomorrow 12–4 pm'].map((w) => { const on = d.wins.includes(w), full = !on && d.wins.length >= 2; return <button key={w} className={'gz-chip' + (on ? ' on' : '')} aria-pressed={on} disabled={full} style={full ? { opacity: 0.4 } : undefined} onClick={() => up('wins', on ? d.wins.filter((x) => x !== w) : [...d.wins, w])}>{w}</button>; })}</div><div className="gz-cap gz-mute" style={{ marginTop: 8 }}>Pick up to 2. Meetups happen in daylight, between 9 am and 4 pm.</div></div>
        <button className="gz-row" role="checkbox" aria-checked={d.ok} style={{ alignItems: 'flex-start', gap: 12, textAlign: 'left', margin: '4px 0 24px' }} onClick={() => up('ok', !d.ok)}>
          <span className={'gz-check' + (d.ok ? ' on' : '')}>{d.ok && <Ic n="check" s={16} />}</span>
          <span className="gz-sm gz-mute">I own this item, it's described accurately, and it isn't on the prohibited items list.</span>
        </button>
        <button className="gz-btn primary block" disabled={!ready} onClick={() => setStage('review')}>Review listing</button>
        <div className="gz-cap gz-mute" style={{ textAlign: 'center', marginTop: 10 }}>{GZ_LIVE ? 'Your listing goes live straight away, for 24 hours.' : 'Listings are checked before going live. The countdown starts on approval.'}</div>
      </div>
    </div>
  );
}

const gzDur = (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
function useVideoPick(onPick) {
  const inp = useRef(null);
  const [err, setErr] = useState(''), [prog, setProg] = useState(1);
  const pick = (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    const url = URL.createObjectURL(f), probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      const dur = probe.duration, full = isFinite(dur) ? dur : 30, cut = full > 30.5;
      setErr(''); onPick({ url, dur: Math.min(full, 30), full, cut, name: f.name }); setProg(0);
      const t0 = Date.now(), tick = () => { const k = Math.min(1, (Date.now() - t0) / 1400); setProg(k); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    };
    probe.onerror = () => { URL.revokeObjectURL(url); setErr("We couldn't read that file. Try an MP4 or MOV."); };
    probe.src = url;
  };
  return { err, prog, open: () => inp.current && inp.current.click(), input: <input ref={inp} type="file" accept="video/*" hidden onChange={pick} /> };
}
const gzClip = (e) => { if (e.target.currentTime >= 30) { e.target.currentTime = 0; e.target.play(); } };
function VideoStage({ v, prog, onRemove }) {
  const vid = useRef(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => { const el = vid.current; if (!el) return; if (el.paused) { el.play(); setPlaying(true); } else { el.pause(); setPlaying(false); } };
  return (
    <div style={{ aspectRatio: '4 / 3.4', borderRadius: 20, overflow: 'hidden', position: 'relative', background: '#000', animation: 'gzFade 200ms var(--ease-out)' }}>
      <video ref={vid} src={v.url + '#t=0,30'} playsInline muted loop onClick={toggle} onTimeUpdate={gzClip} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}></video>
      {prog >= 1 && !playing && <button onClick={toggle} aria-label="Play video" style={{ position: 'absolute', left: '50%', top: '50%', width: 56, height: 56, margin: '-28px 0 0 -28px', borderRadius: '50%', background: 'rgba(255,255,255,.92)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ic n="play" fill s={22} /></button>}
      <div className="gz-photo-top">
        <span className="gz-pill"><Ic n="video-camera" fill s={13} />Video · {gzDur(v.dur)}</span>
        <button className="gz-pill" onClick={onRemove} aria-label="Remove video"><Ic n="trash" s={14} />Remove</button>
      </div>
      {prog < 1 ? (
        <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="gz-cap" style={{ color: '#fff', fontWeight: 600 }}>Uploading {Math.round(prog * 100)}%</span>
          <div style={{ height: 4, borderRadius: 4, background: 'rgba(255,255,255,.3)', overflow: 'hidden' }}><div style={{ height: '100%', width: prog * 100 + '%', background: '#fff' }}></div></div>
        </div>
      ) : v.cut && <span className="gz-pill" style={{ position: 'absolute', left: 12, bottom: 12 }}><Ic n="scissors" s={13} />Trimmed to first 30 sec of {gzDur(v.full)}</span>}
    </div>
  );
}

function RelistView({ app, m }) {
  const { now, relist, setRelist } = app;
  const pics = m.pics || [m.hue];
  const init = { title: m.title, price: String(m.price), cond: m.cond || 'Good', cat: m.cat, photos: m.imgs ? m.imgs.map((_, i) => i) : pics, imgs: m.imgs, slots: m.slots || pics.map((_, i) => `ph-${m.id}-${i}`), nego: m.nego !== false, icon: m.icon };
  const [d, setD] = useState(init);
  const [ok, setOk] = useState(false), [tell, setTell] = useState(true);
  const up = (k, v) => setD((x) => ({ ...x, [k]: v }));
  const changed = d.title !== init.title || d.price !== init.price || d.cond !== init.cond || d.nego !== init.nego;
  const low = Math.max(GZ_MIN_PRICE, Math.round(m.price * 0.8 / 1000) * 1000), hi = Math.max(GZ_MIN_PRICE, Math.round(m.price * 0.9 / 1000) * 1000);
  return (
    <div className="gz-full">
      <Header title="Relist item" sub="Review and update before it goes live again" left={<button className="gz-iconbtn" onClick={() => setRelist(null)} aria-label="Back"><Ic n={app.platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>} />
      <div className="gz-body">
        <div style={{ padding: '4px 16px 0' }}><ListingPreview d={d} now={now} exp={now + 24 * GZ_H} height={440} /></div>
        <div className="gz-section">Last 24 hours</div>
        <div className="gz-panel" style={{ background: 'var(--surface-soft)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="gz-row" style={{ gap: 0 }}>
            {[[m.views, 'views'], [m.offers, 'offers'], [m.saves || 0, 'saves']].map(([v, l]) => <div key={l} style={{ flex: 1 }}><div className="gz-display" style={{ fontSize: 24 }}>{v}</div><div className="gz-cap gz-mute">{l}</div></div>)}
          </div>
          <div className="gz-row gz-sm" style={{ alignItems: 'flex-start', gap: 8 }}><Ic n="lightbulb" s={18} style={{ flexShrink: 0, marginTop: 1 }} /><span>{m.offers ? 'You had interest but no sale. Replying faster and adding more meetup times can help.' : `No offers last time. Similar items nearby sold for ${gzNaira(low)} to ${gzNaira(hi)}.`}</span></div>
        </div>
        <div className="gz-section">Edit details</div>
        <div style={{ padding: '0 16px' }}>
          <div className="gz-field"><span className="gz-label">Title</span><input className="gz-input" maxLength={60} value={d.title} onChange={(e) => up('title', e.target.value.replace(/^\s+/, '').replace(/\s{2,}/g, ' ').slice(0, 60))} />{d.title.trim().length < 3 && <GzErr msg="Use at least 3 characters" />}</div>
          <div className="gz-field"><span className="gz-label">Price</span>
            <div style={{ position: 'relative' }}><span style={{ position: 'absolute', left: 16, top: 16, color: 'var(--text-secondary)' }}>₦</span><input className="gz-input" inputMode="numeric" style={{ paddingLeft: 34 }} aria-invalid={+d.price > 0 && +d.price < GZ_MIN_PRICE} value={d.price ? (+d.price).toLocaleString('en-NG') : ''} onChange={(e) => up('price', e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8))} /></div><GzFeeBox price={d.price} />
            {!m.offers && <div className="gz-row" style={{ gap: 8 }}>{[hi, low].map((v) => <button key={v} className={'gz-chip' + (+d.price === v ? ' on' : '')} onClick={() => up('price', String(v))}>Try {gzNaira(v)}</button>)}</div>}
            <div className="gz-between" style={{ alignItems: 'center', marginTop: 4 }}><span className="gz-sm">Open to offers</span><button className={'gz-toggle' + (d.nego ? ' on' : '')} onClick={() => up('nego', !d.nego)} aria-label="Open to offers"></button></div></div>
          <div className="gz-field"><span className="gz-label">Condition</span>
            <div className="gz-seg">{['New', 'Like new', 'Good', 'Fair', 'Old'].map((c) => <button key={c} className={d.cond === c ? 'on' : ''} onClick={() => up('cond', c)}>{c}</button>)}</div></div>
          <button className="gz-row" style={{ alignItems: 'flex-start', gap: 12, textAlign: 'left', margin: '4px 0 16px' }} onClick={() => setOk(!ok)}>
            <span className={'gz-check' + (ok ? ' on' : '')}>{ok && <Ic n="check" />}</span>
            <span className="gz-sm gz-mute">I still have this item and it's available to meet in the next 24 hours.</span>
          </button>
          {!GZ_LIVE && m.saves > 0 && <div className="gz-between" style={{ alignItems: 'center', gap: 12, marginBottom: 16 }}><span className="gz-sm" style={{ flex: 1 }}>Tell the {m.saves} {m.saves === 1 ? 'person' : 'people'} who saved it{+d.price < m.price ? ` the new price is ${gzNaira(+d.price)}` : ' it\'s back'}</span><button className={'gz-toggle' + (tell ? ' on' : '')} onClick={() => setTell(!tell)} aria-label="Notify people who saved it"></button></div>}
          {!changed && <div className="gz-row gz-cap gz-mute" style={{ gap: 6, marginBottom: 12 }}><Ic n="info" s={14} />Relisting without changes may show your item lower in the deck.</div>}
          <button className="gz-btn primary block" disabled={!ok || d.title.trim().length < 3 || !(+d.price >= GZ_MIN_PRICE)} onClick={() => { relist(m.id, { title: d.title.trim(), price: +d.price, cond: d.cond, nego: d.nego }, tell); setRelist(null); }}>Relist for 24 hours</button>
          <div style={{ height: app.platform === 'ios' ? 40 : 20 }}></div>
        </div>
      </div>
    </div>
  );
}

const GZ_SOLD = [
  { id: 's1', title: 'Wireless headphones', icon: 'headphones', hue: 230, listed: 38000, sold: 35000, who: 'Bisi T.', stars: 5, hrs: 3.5, date: '12 Oct' },
  { id: 's2', title: 'Study lamp', icon: 'lamp', hue: 70, listed: 9000, sold: 9000, who: 'Emeka N.', stars: 5, hrs: 1.2, date: '3 Oct' },
  { id: 's3', title: 'Electric kettle', icon: 'coffee', hue: 20, listed: 12000, sold: 10000, who: 'Zainab M.', stars: 4, hrs: 7.8, date: '21 Sep' },
  { id: 's4', title: 'Office desk', icon: 'desk', hue: 50, listed: 55000, sold: 48000, who: 'Ifeoma C.', stars: 5, hrs: 16.4, date: '9 Sep' },
];
const GZ_BOUGHT = [
  { id: 'b1', title: 'Rice cooker', icon: 'cooking-pot', hue: 15, listed: 18000, sold: 15000, who: 'Chidi A.', stars: 5, date: '28 Sep' },
];
const gzHrs = (h) => h < 1 ? Math.round(h * 60) + ' min' : (Math.round(h * 10) / 10) + ' hr';

function SalesHistoryView({ app }) {
  const { threads, setHistory } = app;
  const [tab, setTab] = useState('Sold');
  const bought = [...threads.filter((t) => t.status === 'done').map((t) => { const it = gzFind(t.itemId); return { id: t.id, title: it.title, icon: it.icon, hue: it.hue, listed: it.price, sold: t.offer, who: GZ_SELLERS[t.seller].name, date: 'Today' }; }), ...GZ_BOUGHT];
  const rows = tab === 'Sold' ? GZ_SOLD : bought;
  const total = rows.reduce((n, r) => n + r.sold, 0);
  const avg = GZ_SOLD.reduce((n, r) => n + r.hrs, 0) / GZ_SOLD.length;
  const stats = tab === 'Sold'
    ? [[GZ_SOLD.length, 'items sold'], [gzNaira(total), 'earned'], [gzHrs(avg), 'avg. time to sell']]
    : [[bought.length, 'items bought'], [gzNaira(total), 'spent'], [gzNaira(bought.reduce((n, r) => n + r.listed - r.sold, 0)), 'saved on offers']];
  return (
    <div className="gz-full">
      <Header title="Sales history" left={<button className="gz-iconbtn" onClick={() => setHistory(false)} aria-label="Back"><Ic n={app.platform === 'ios' ? 'caret-left' : 'arrow-left'} /></button>} />
      <div style={{ padding: '4px 16px 12px' }}><div className="gz-seg">{['Sold', 'Bought'].map((x) => <button key={x} className={tab === x ? 'on' : ''} onClick={() => setTab(x)}>{x}</button>)}</div></div>
      <div className="gz-body">
        <div className="gz-panel" style={{ background: 'var(--surface-soft)', display: 'flex' }}>
          {stats.map(([v, l]) => <div key={l} style={{ flex: 1, minWidth: 0 }}><div className="gz-display" style={{ fontSize: 20, whiteSpace: 'nowrap' }}>{v}</div><div className="gz-cap gz-mute">{l}</div></div>)}
        </div>
        <div className="gz-list" style={{ marginTop: 8, paddingBottom: 32 }}>
          {rows.map((r) => (
            <div key={r.id} className="gz-li">
              <Thumb item={r} size={56} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{r.title}</div>
                <div className="gz-cap gz-mute">{tab === 'Sold' ? 'To' : 'From'} {r.who} · {r.date}{r.hrs ? ' · sold in ' + gzHrs(r.hrs) : ''}</div>
                {r.stars && <div className="gz-row" style={{ gap: 1, marginTop: 4 }}>{[1, 2, 3, 4, 5].map((n) => <Ic key={n} n="star" fill={n <= r.stars} s={12} style={{ color: n <= r.stars ? 'var(--ink)' : 'var(--faint)' }} />)}</div>}
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div className="gz-display" style={{ fontSize: 17 }}>{gzNaira(r.sold)}</div>
                {r.sold !== r.listed && <div className="gz-cap" style={{ color: 'var(--stone)', textDecoration: 'line-through' }}>{gzNaira(r.listed)}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function gzShrink(file, cb) {
  let done = false; const end = (v) => { if (!done) { done = true; cb(v); } };
  setTimeout(() => end(null), 15000);
  const go = (url, revoke) => { const im = new Image(); im.onload = () => { try { const S = 320, k = Math.min(im.naturalWidth, im.naturalHeight); if (!k) return end(null); const cv = document.createElement('canvas'); cv.width = cv.height = S; const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, S, S); ctx.drawImage(im, (im.naturalWidth - k) / 2, (im.naturalHeight - k) / 2, k, k, 0, 0, S, S); end(cv.toDataURL('image/jpeg', 0.85)); } catch (_) { end(null); } finally { if (revoke) URL.revokeObjectURL(url); } }; im.onerror = () => { if (revoke) URL.revokeObjectURL(url); end(null); }; im.src = url; };
  try { go(URL.createObjectURL(file), true); } catch (_) { const r = new FileReader(); r.onload = () => go(r.result, false); r.onerror = () => end(null); r.readAsDataURL(file); }
}
function ProfilePhoto({ app }) {
  const src = useMyPhoto();
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const lib = useRef(null), cam = useRef(null), btn = useRef(null), [host, setHost] = useState(null);
  const openSheet = () => { setHost(btn.current && btn.current.closest('.gz')); setOpen(true); };
  const choose = (r) => { setOpen(false); setTimeout(() => r.current && r.current.click(), 0); };
  const pick = (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    setOpen(false);
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name)) return app.toast({ msg: 'Choose a photo file (JPG, PNG or WebP)', icon: 'warning-circle' });
    if (f.size > 15 * 1024 * 1024) return app.toast({ msg: 'That photo is over 15 MB. Choose a smaller one.', icon: 'warning-circle' });
    setBusy(true);
    gzShrink(f, (url) => {
      setBusy(false);
      if (!url) return app.toast({ msg: /hei[cf]/i.test(f.type + f.name) ? "HEIC photos aren't supported here. Choose a JPG or PNG." : "Couldn't read that image. Try another photo.", icon: 'warning-circle' });
      if (!gzSetMyPhoto(url)) return app.toast({ msg: "Couldn't save your photo. Try a smaller one.", icon: 'warning-circle' });
      app.toast({ msg: 'Profile photo updated', icon: 'check-circle' });
    });
  };
  return (
    <>
      <input ref={lib} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" style={{ display: 'none' }} onChange={pick} />
      <input ref={cam} type="file" accept="image/*" capture="user" style={{ display: 'none' }} onChange={pick} />
      <button ref={btn} onClick={openSheet} aria-label="Change profile photo" style={{ position: 'relative', padding: 0, border: 0, background: 'none', borderRadius: '50%', cursor: 'pointer' }}>
        <Avatar name={GZ_ME.name} size={88} />
        {busy && <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(255,255,255,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Ic n="spinner-gap" s={24} style={{ animation: 'gzSpin 800ms linear infinite' }} /></span>}
        <span style={{ position: 'absolute', right: -2, bottom: -2, width: 32, height: 32, borderRadius: '50%', background: 'var(--ink)', color: 'var(--white)', border: '3px solid var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' }}><Ic n="camera" fill s={15} /></span>
      </button>
      {open && host && ReactDOM.createPortal(
        <Sheet onClose={() => setOpen(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '4px 0 16px' }}>
            <Avatar name={GZ_ME.name} size={96} />
            <div className="gz-display" style={{ fontSize: 22, marginTop: 10 }}>Profile photo</div>
            <div className="gz-sm gz-mute" style={{ textAlign: 'center', maxWidth: 280 }}>Helps buyers spot you at the meetup.</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button className="gz-btn primary block" onClick={() => choose(lib)}><Ic n="image" s={20} />Choose from library</button>
            <button className="gz-btn block" onClick={() => choose(cam)}><Ic n="camera" s={20} />Take a photo</button>
            {src && <button className="gz-btn ghost block" style={{ color: 'var(--danger-text)' }} onClick={() => { gzSetMyPhoto(''); setOpen(false); app.toast({ msg: 'Profile photo removed', icon: 'trash' }); }}><Ic n="trash" s={20} />Remove photo</button>}
          </div>
        </Sheet>, host
      )}
    </>
  );
}

function ProfileScreen({ app }) {
  const { mine, now, relist } = app;
  return (
    <div className="gz-body">
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px 16px 8px', gap: 8 }}>
        <button className="gz-iconbtn" style={{ position: 'absolute', top: 8, right: 8 }} onClick={() => app.setNotifOpen(true)} aria-label="Notifications"><Ic n="bell" />{app.notifs.some((n) => !n.read) ? <span style={{ position: 'absolute', top: 8, right: 9, width: 9, height: 9, borderRadius: '50%', background: 'var(--danger)', border: '2px solid var(--white)' }}></span> : null}</button>
        <ProfilePhoto app={app} />
        <div className="gz-row gz-display" style={{ fontSize: 24, gap: 6 }}>{GZ_ME.name}<Ic n="seal-check" fill s={22} style={{ color: 'var(--blue-link)' }} />{gzIsPro(app) && <ProBadge s="sm" />}</div>
        <div className="gz-sm gz-mute">{GZ_ME.area} · {gzRatingText(GZ_ME)}</div>
      </div>
      {!gzIsPro(app) && <ProPromo app={app} style={{ margin: '12px 16px 4px', width: 'calc(100% - 32px)' }} />}
      <ListingsSummary app={app} />
      <div className="gz-between" style={{ alignItems: 'baseline', margin: '24px 16px 8px' }}><span className="gz-display" style={{ fontSize: 20 }}>Sales history</span><button className="gz-sm" style={{ fontWeight: 600 }} onClick={() => app.setHistory(true)}>See all</button></div>
      <button onClick={() => app.setHistory(true)} className="gz-panel" style={{ background: 'var(--surface-soft)', display: 'flex', width: 'calc(100% - 32px)', textAlign: 'left' }}>
        {[[GZ_SOLD.length, 'sold'], [gzNaira(GZ_SOLD.reduce((n, r) => n + r.sold, 0)), 'earned'], [gzHrs(GZ_SOLD.reduce((n, r) => n + r.hrs, 0) / GZ_SOLD.length), 'avg. to sell']].map(([v, l]) => <div key={l} style={{ flex: 1, minWidth: 0 }}><div className="gz-display" style={{ fontSize: 20, whiteSpace: 'nowrap' }}>{v}</div><div className="gz-cap gz-mute">{l}</div></div>)}
      </button>
      <div className="gz-section">Account</div>
      <div className="gz-list" style={{ paddingBottom: 24 }}>
        {[['crown-simple', 'Swipas Pro', app.acctState.pro ? 'Active' : gzNaira(GZ_PRO_PRICE) + '/mo', 'pro'], ['wallet', 'Wallet', gzNaira(app.wallet.bal), 'wallet'], ['gift', 'Referral centre', 'Get ' + gzNaira(1000), 'referral'], ['identification-card', 'Verification', { done: 'Verified seller', review: 'In review', todo: 'Verify ID' }[app.acctState.id], 'verify'], ['shield-check', 'Safety centre', '', 'safety'], ['bell', 'Notifications', '', 'notif'], ['prohibit', 'Blocked users', app.acctState.blocked.length ? String(app.acctState.blocked.length) : '', 'blocked'], ['question', 'Help', '', 'help']].map(([i, l, v, k]) => (
          <button key={l} className="gz-li" onClick={() => app.setAcct(k)}><Ic n={i} s={22} /><span style={{ flex: 1, fontSize: 15 }}>{l}</span>{v && <span className="gz-sm gz-mute">{v}</span>}<Ic n="caret-right" s={16} style={{ color: 'var(--stone)' }} /></button>
        ))}
      </div>
      <div style={{ padding: '0 16px 32px' }}>
        <button className="gz-btn outline block" style={{ color: 'var(--danger)' }} onClick={() => app.setSheet({ type: 'logout' })}><Ic n="sign-out" s={18} />Log out</button>
        <button className="gz-btn ghost block" style={{ marginTop: 8, height: 44, fontSize: 14, color: 'var(--danger-text)' }} onClick={() => app.setSheet({ type: 'delete' })}>Delete account</button>
        <div className="gz-cap gz-mute" style={{ textAlign: 'center', marginTop: 12 }}>Swipas 1.0</div>
      </div>
    </div>
  );
}
Object.assign(window, { StatusBadge, SavedScreen, InboxScreen, ThreadView, SellScreen, ProfileScreen, GZ_MIN_PRICE, gzFee, GzFeeBox, ListingPreview });
