GZ_ALL.push(gzItem({ id: 'fan', title: 'Standing fan, 18 inch', price: 19000, cond: 'Good', cat: 'Home', km: 1.1, area: 'Garki, Area 11', hrs: 6.2, icon: 'fan', hue: 190, seller: 'tunde', why: 'Household clearance', desc: 'Three speeds, oscillates. Works well.', windows: ['Today 2–4 pm'] }));

// `web`: the computer layout at app.swipas.com (23-web-shell.jsx). Same state, different screens.
function SwipasApp({ platform, start = 'discover', invite = false, newUser = true, web = false }) {
  const now = useNow();
  const [tab, setTab0] = useState(['onboarding', 'signup', 'login'].includes(start) ? 'discover' : start);
  const prevTab = useRef('discover');
  const setTab = (x) => { if (x !== tab) prevTab.current = tab; setTab0(x); };
  const [onb, setOnb] = useState(['onboarding', 'signup', 'login'].includes(start));
  const [f, setF] = useState({ cat: 'All', km: 5, sort: 'Nearest', cond: 'Any' });
  const [decided, setDecided] = useState([]);
  const [saved, setSaved] = useState(GZ_LIVE ? [] : ['lamp']), [seenSaved, setSeenSaved] = useState(GZ_LIVE ? [] : ['lamp']);
  const [liveV, setLiveV] = useState(0), [liveReady, setLiveReady] = useState(!GZ_LIVE);
  const [sheet, setSheet] = useState(null);
  const [thread, setThread] = useState(null);
  const [swipes, setSwipes] = useState(0);
  const [t, setT] = useState(null);
  const [threads, setThreads] = useState(GZ_LIVE ? [] : [{ id: 'th0', itemId: 'fan', seller: 'tunde', offer: 17000, status: 'reserved', meet: { spot: GZ_SPOTS[0], when: 'Today 2–4 pm' }, escrow: { amt: 17000, method: 'card', ref: 'ESC-7Q4K2D', state: 'held' }, msgs: [{ me: true, txt: 'I can collect today', at: gzMinsAgo(19) }, { me: false, txt: 'Deal. See you at Jabi Lake Mall at 2.', at: gzMinsAgo(13) }, { me: true, txt: 'Reserved. See you at Jabi Lake Mall, main entrance, today 2–4 pm.', at: gzMinsAgo(7) }, { me: true, txt: 'Alright', at: gzMinsAgo(0), re: { me: false, txt: 'Deal. See you at Jabi Lake Mall at 2.' } }] }]);
  const [mine, setMine] = useState(GZ_LIVE ? [] : [
    { ...gzItem({ id: 'm1', title: 'Bluetooth speaker', price: 24000, hrs: 7.4, icon: 'speaker-hifi', hue: 260 }), views: 112, offers: 3, saves: 8 },
    { ...gzItem({ id: 'm2', title: 'Graphing calculator', price: 15000, hrs: -2, icon: 'calculator', hue: 100, cond: 'Good', cat: 'Student essentials', pics: [100, 160, 60] }), views: 48, offers: 0, saves: 5 },
    ...GZ_MINE_X,
  ]);
  const [listMgr, setListMgr] = useState(null);
  const [ceo, setCeo] = useState(false);
  const tRef = useRef();
  const toast = (o) => { clearTimeout(tRef.current); setT({ ...o, k: Date.now() }); tRef.current = setTimeout(() => setT(null), o.act ? 4000 : 2600); };

  const filterFn = (ff) => {
    const out = GZ_ITEMS.filter((i) => i.exp > now && i.km <= ff.km && (ff.cat === 'All' || (i.cats || [i.cat]).includes(ff.cat)) && (ff.cond === 'Any' || i.cond === ff.cond));
    if (ff.sort === 'Ending soon') out.sort((a, b) => a.exp - b.exp);
    else if (ff.sort === 'Lowest price') out.sort((a, b) => a.price - b.price);
    else out.sort((a, b) => a.km - b.km);
    return out;
  };
  const ids = decided.map((d) => d.id);
  const deck = filterFn(f).filter((i) => !ids.includes(i.id));
  const decide = (it, act) => {
    setDecided((d) => [...d, { id: it.id, act }]); setSwipes((n) => n + 1);
    if (GZ_LIVE) gzLiveSwipe(it.id, act);
    if (act === 'save') { setSaved((s) => s.includes(it.id) ? s : [it.id, ...s]); toast({ msg: "Saved. We'll remind you before it ends.", icon: 'heart', act: 'Undo', undo: true }); }
  };
  const undo = () => {
    const last = decided[decided.length - 1]; if (!last) return;
    setDecided((d) => d.slice(0, -1));
    if (GZ_LIVE) gzLiveUnswipe(last.id, last.act);
    if (last.act === 'save') setSaved((s) => s.filter((x) => x !== last.id));
    setT(null);
  };
  const toggleSave = (it) => setSaved((s) => { const on = !s.includes(it.id); if (GZ_LIVE) gzLiveSetSave(it.id, on); return on ? [it.id, ...s] : s.filter((x) => x !== it.id); });
  const updateThread = (id, patch) => setThreads((ts) => ts.map((x) => x.id === id ? { ...x, ...patch } : x));
  const sendOffer = (it, amt, note) => {
    if (GZ_LIVE) {
      const seller = GZ_SELLERS[it.seller];
      setSheet(null);
      if (!ids.includes(it.id)) { setDecided((d) => [...d, { id: it.id, act: 'offer' }]); setSwipes((n) => n + 1); gzLiveSwipe(it.id, 'offer'); }
      gzLiveMakeOffer(it.id, amt, note).then((r) => {
        if (!r.ok) return toast({ msg: r.msg, icon: 'warning-circle' });
        toast({ msg: `Offer of ${gzNaira(amt)} sent to ${seller ? seller.name.split(' ')[0] : 'the seller'}`, icon: 'paper-plane-tilt', act: 'Open', open: r.id });
        liveOffers();
      });
      return;
    }
    const id = 'th' + Date.now();
    const seller = GZ_SELLERS[it.seller];
    setThreads((ts) => [{ id, itemId: it.id, seller: it.seller, offer: amt, status: 'pending', msgs: [{ me: true, txt: note, at: new Date().toISOString() }] }, ...ts.filter((x) => x.itemId !== it.id)]);
    if (!ids.includes(it.id)) { setDecided((d) => [...d, { id: it.id, act: 'offer' }]); setSwipes((n) => n + 1); }
    setSheet(null);
    toast({ msg: `Offer of ${gzNaira(amt)} sent to ${seller.name.split(' ')[0]}`, icon: 'paper-plane-tilt' });
    setTimeout(() => {
      setThreads((ts) => ts.map((x) => x.id === id ? { ...x, status: 'accepted', unread: 1, msgs: [...x.msgs, { me: false, txt: 'Deal. Pick a meetup spot and time that works for you.', at: new Date().toISOString() }] } : x));
      toast({ msg: `${seller.name.split(' ')[0]} accepted your offer`, icon: 'check-circle', act: 'Open', open: id });
    }, 3500);
  };
  const publish = (d) => {
    if (GZ_LIVE) return gzLivePublish(d).then((it) => { setMine((m) => [it, ...m]); return it; });
    const it = { ...gzItem({ id: 'm' + Date.now(), title: d.title, price: +d.price, hrs: 24, icon: GZ_CAT_ICON[d.cat] || 'package', hue: d.photos[0] }), pics: d.photos, slots: d.photos.map((h) => `sell-${d.draft}-${h}`), cond: d.cond, cat: d.cat, nego: d.nego, why: (d.why || '').trim(), desc: (d.desc || '').trim() || undefined, views: 0, offers: 0 };
    if (d.keep) it.exp = Infinity;
    setMine((m) => [it, ...m]); return it;
  };
  const [relistId, setRelist] = useState(null);
  const [history, setHistory] = useState(false);
  const [acct, setAcct] = useState(null);
  const [acctState, setAcctState] = useState({ id: 'todo', selfie: 'todo', blocked: GZ_LIVE ? [] : [{ name: 'Gbenga O.', when: '2 Oct' }, { name: 'Kunle R.', when: '14 Sep' }] });
  const [relistReq, setRelistReq] = useState([]);
  const [wallet, setWallet] = useState(GZ_LIVE ? { bal: 0, tx: [] } : { bal: 12500, tx: [{ id: 'w3', type: 'escrow', amt: 5000, label: 'Escrow · Desk lamp', item: 'Desk lamp', status: 'Released to seller', when: '14 Oct', at: Date.now() - 10 * 864e5, ref: 'ESC-3HD81P' }, { id: 'w2', type: 'refund', amt: 2500, label: 'Refund · Rice cooker', item: 'Rice cooker', reason: 'Agreed a lower price', when: '9 Oct', at: Date.now() - 15 * 864e5, ref: 'RFD-K29XQ4' }, { id: 'w1', type: 'topup', amt: 15000, label: 'Added by card', method: 'Card · Visa •••• 4242', when: '8 Oct', at: Date.now() - 16 * 864e5, ref: 'TOP-7MW2ZB' }] });
  const [receipt, setReceipt] = useState(null);
  const [sellOffers, setSellOffers] = useState(GZ_LIVE ? [] : [
    { id: 'so1', mineId: 'm1', buyer: GZ_BUYERS.bisi, amt: 20000, msg: 'Can collect today around 2pm', status: 'new', when: '12 min ago' },
    { id: 'so2', mineId: 'm1', buyer: GZ_BUYERS.zainab, amt: 22000, msg: 'Does it come with the charger?', status: 'new', when: '1 hr ago' },
    { id: 'so3', mineId: 'm1', buyer: GZ_BUYERS.emeka, amt: 16000, msg: '', status: 'new', when: '3 hrs ago' },
  ]);
  const [promos, setPromos] = useState({});
  const [listingId, setListing] = useState(null);
  const [notifs, setNotifs] = useState(GZ_LIVE ? [] : [{ id: 'n0', icon: 'check-circle', title: 'Offer accepted', body: 'Tunde accepted ₦17,000 for the Standing fan.', when: '2h', threadId: 'th0', read: true }]);
  const [push, setPush] = useState(null), [notifOpen, setNotifOpen] = useState(false);
  const pRef = useRef();
  const notify = (n) => { const x = { ...n, id: 'n' + Date.now() + Math.random(), at: Date.now(), read: false }; setNotifs((xs) => [x, ...xs]); clearTimeout(pRef.current); setPush(x); pRef.current = setTimeout(() => setPush(null), n.act ? 6000 : 4200); };
  const meetupNotifs = (t, meet, amt, reschedule) => gzMeetSeq(t, meet, amt, reschedule).forEach((n) => setTimeout(() => {
    notify({ icon: n.icon, title: n.title, body: n.body, act: n.act, threadId: t.id, arrive: n.arrive, spot: meet.spot });
    if (n.msg) setThreads((ts) => ts.map((x) => x.id === t.id ? { ...x, msgs: [...x.msgs, { me: false, txt: n.msg, at: new Date().toISOString() }], unread: (x.unread || 0) + 1 } : x));
  }, n.d));
  const updSell = (id, ch) => setSellOffers((xs) => xs.map((x) => x.id === id ? { ...x, ...ch } : x));
  const sellSeen = useRef(new Set());
  useEffect(() => {
    sellOffers.forEach((o) => {
      if (o.status !== 'accepted' || sellSeen.current.has(o.id)) return;
      sellSeen.current.add(o.id);
      const m = mine.find((x) => x.id === o.mineId), fn = o.buyer.name.split(' ')[0], amt = o.counter || o.amt, meet = { spot: GZ_SPOTS[0], when: (m && m.windows ? m.windows[0] : 'Today 2–4 pm') };
      setTimeout(() => {
        updSell(o.id, { status: 'booked', meet });
        notify({ icon: 'calendar-check', title: `${fn} booked an inspection`, body: `${meet.spot}, ${meet.when.toLowerCase()}. ${gzNaira(amt)} is secured in escrow.`, act: 'Confirm meetup', listingId: o.mineId, sellConfirm: o.id });
      }, 4000);
    });
  }, [sellOffers]);
  const sellerConfirm = (id) => {
    if (GZ_LIVE) { liveAct(id, 'confirm', {}, 'Meetup confirmed. The buyer has been told.'); return; }
    const o = sellOffers.find((x) => x.id === id);
    if (!o || o.status !== 'booked') return;
    const m = mine.find((x) => x.id === o.mineId), fn = o.buyer.name.split(' ')[0], amt = o.counter || o.amt, spot = o.meet.spot.split(',')[0];
    updSell(id, { status: 'confirmed' });
    toast({ msg: `Meetup confirmed. ${fn} has been told.`, icon: 'calendar-check' });
    [
      { d: 5000, icon: 'alarm', title: 'Meetup in 1 hour', body: `Take the ${m.title.toLowerCase()} to ${spot}. Only hand it over after ${fn} releases payment in the app.` },
      { d: 11000, icon: 'map-pin-area', title: `${fn} has arrived`, body: `${fn} is at ${spot}. Show the item and let them inspect it.` },
      { d: 18000, icon: 'hand-coins', title: `${fn} released ${gzNaira(amt)}`, body: `Payment confirmed. It's safe to hand over the item. Your payout is on its way to your bank account.`, paid: true },
    ].forEach((n) => setTimeout(() => { if (n.paid) { setSellOffers((xs) => xs.map((x) => x.id === id ? { ...x, status: 'paid', paidAt: Date.now(), ref: gzRef('SALE') } : x.mineId === o.mineId && x.status === 'new' ? { ...x, status: 'declined', sold: true } : x)); setMine((ms) => ms.map((x) => x.id === o.mineId ? { ...x, sold: amt } : x)); } notify({ icon: n.icon, title: n.title, body: n.body, listingId: o.mineId }); }, n.d));
  };
  const openNotif = (n) => {
    setPush(null); setNotifOpen(false); setNotifs((xs) => xs.map((x) => x.id === n.id ? { ...x, read: true } : x));
    if (n.arrive) setThreads((ts) => ts.map((x) => x.id === n.threadId ? { ...x, msgs: [...x.msgs, { me: true, txt: `I've arrived at ${n.spot.split(',')[0]}.`, at: new Date().toISOString() }] } : x));
    if (n.sellConfirm) sellerConfirm(n.sellConfirm);
    if (n.listingId) { setThread(null); setTab('profile'); setListing(n.listingId); }
    if (n.threadId) { setTab('inbox'); openThread(n.threadId); }
  };
  const walletTx = (type, amt, label, extra = {}) => { if (!amt) return null; const x = { id: 'w' + Date.now() + Math.random(), type, amt, label, when: 'Today', at: Date.now(), ref: gzRef({ topup: 'TOP', refund: 'RFD', escrow: 'ESC', sub: 'PRO' }[type]), ...extra }; setWallet((w) => ({ bal: w.bal + (type === 'escrow' || type === 'sub' ? -amt : amt), tx: [x, ...w.tx] })); return x; };
  const askRelist = (it) => { setRelistReq((r) => [...r, it.id]); toast({ msg: `Asked ${GZ_SELLERS[it.seller].name.split(' ')[0]} to relist. We'll tell you if it's back.`, icon: 'bell-ringing' }); };
  const relist = (id, patch = {}, tell = true) => {
    if (GZ_LIVE) { gzLiveRelist(id, patch).then((exp) => { if (!exp || exp.err) return toast({ msg: (exp && exp.err) || 'Could not relist. Try again.', icon: 'warning-circle' }); setMine((m) => m.map((x) => x.id === id ? { ...x, ...patch, exp, views: 0, offers: 0 } : x)); toast({ msg: 'Relisted. Live for the next 24 hours.', icon: 'arrow-clockwise' }); }); return; }
    const m0 = mine.find((x) => x.id === id), n = (m0 && m0.saves) || 0;
    setMine((m) => m.map((x) => x.id === id ? { ...x, ...patch, exp: Date.now() + 24 * GZ_H, views: 0, offers: 0, saves: 0 } : x));
    toast({ msg: tell && n ? `Relisted. We told the ${n} ${n === 1 ? 'person' : 'people'} who saved it.` : 'Relisted. Live for the next 24 hours.', icon: tell && n ? 'bell-ringing' : 'arrow-clockwise' });
  };
  // Edit a live listing (design 10): the timer keeps running.
  const [editId, setEditId] = useState(null), [shareId, setShareId] = useState(null);
  const updateListing = (id, patch, tellSavers) => {
    const m0 = mine.find((x) => x.id === id); if (!m0 || m0.exp <= Date.now()) return Promise.resolve(false);
    const done = () => { setMine((m) => m.map((x) => x.id === id ? { ...x, ...patch, exp: x.exp, edited: Date.now() } : x)); const left = gzClock(m0.exp - Date.now()); toast({ msg: tellSavers ? `Updated. We told ${m0.saves} saver${m0.saves === 1 ? '' : 's'} about the new price. ${left} left.` : `Listing updated. Still ${left} left.`, icon: tellSavers ? 'bell-ringing' : 'check-circle' }); return true; };
    if (!GZ_LIVE) return Promise.resolve(done());
    return gzLiveEditListing(id, patch).then((r) => { if (!r.ok) { toast({ msg: r.msg, icon: 'warning-circle' }); return false; } return done(); });
  };
  const onToastAct = () => { if (t.onAct) t.onAct(); if (t.undo) undo(); if (t.open) { setTab('inbox'); openThread(t.open); } setT(null); };
  const submitReport = ({ item, block }) => {
    setSheet(null);
    if (!ids.includes(item.id)) { setDecided((x) => [...x, { id: item.id, act: 'report' }]); }
    setSaved((x) => x.filter((i) => i !== item.id));
    if (block) setAcctState((a) => ({ ...a, blocked: [{ name: GZ_SELLERS[item.seller].name, when: 'Today' }, ...a.blocked] }));
    toast({ msg: block ? 'Report sent. Seller blocked.' : 'Report sent. Listing hidden.', icon: 'flag' });
  };
  const openThread = (id) => { setThread(id); if (id) { updateThread(id, { unread: 0 }); if (GZ_LIVE) gzLiveMarkSeen(id); } };
  const deleteThread = (id) => { setThread(null); setThreads((ts) => ts.filter((x) => x.id !== id)); };
  const blockSeller = (sid) => { setAcctState((s) => ({ ...s, blocked: [{ name: GZ_SELLERS[sid].name, when: 'Today' }, ...s.blocked.filter((b) => b.name !== GZ_SELLERS[sid].name)] })); setThread(null); setThreads((ts) => ts.filter((x) => x.seller !== sid)); toast({ msg: `${GZ_SELLERS[sid].name.split(' ')[0]} blocked. Chat removed.`, icon: 'prohibit' }); };

  // Live mode: load the signed-in person, their feed, saves and listings from Supabase.
  const liveLoad = async () => {
    const [feed, sv, my] = await Promise.all([gzLiveFeed(f.km), gzLiveSaved(), gzLiveMine()]);
    if (feed) { GZ_ITEMS.length = 0; GZ_ITEMS.push(...feed); }
    setSaved(sv); setSeenSaved(sv); setMine(my); setDecided([]); setLiveV((v) => v + 1);
    liveOffers(); livePro();
  };
  // Meetup changes in the last 24 hours (moves and cancellations of paid meetups). The database
  // enforces the limit; this is what the screens show, and it's reloaded with the offers.
  const [meetLog, setMeetLog] = useState([]);
  const meetChange = () => {
    const at = Date.now(), q = gzMeetQuota(meetLog, at);
    if (!q.left) { toast({ msg: `Meetup change limit reached. Try again in ${gzMeetWait(q.resetIn)}.`, icon: 'lock-simple' }); return false; }
    setMeetLog((l) => [...l, at]);
    if (q.used + 1 === GZ_MEET_MAX - 1) setTimeout(() => toast({ msg: '1 meetup change left in the next 24 hours', icon: 'info' }), 2700);
    return true;
  };
  // Swipas Pro: the signed-in person's plan (16-pro.jsx). Also tells the feed who else is Pro.
  const livePro = () => gzLivePro().then((p) => { if (p !== undefined) setAcctState((s) => ({ ...s, pro: p })); });
  // Live offers and chat: load, compare with what we had, and tell the person what changed.
  const offPrev = useRef(null);
  const liveOffers = async () => {
    gzLiveWallet().then((w) => { if (w) setWallet(w); });
    gzLiveMeetLog().then((l) => { if (l) setMeetLog(l); });
    const r = await gzLiveOffers(); if (!r) return;
    const prev = offPrev.current, nm = (id) => (GZ_SELLERS[id] ? GZ_SELLERS[id].name.split(' ')[0] : 'Someone');
    if (prev) r.threads.forEach((t) => {
      const p = prev[t.id], it = gzFind(t.itemId), title = it ? it.title : 'your item', who = nm(t.seller);
      const base = t.role === 'seller' ? { listingId: t.itemId } : { threadId: t.id };
      if (!p) { if (t.role === 'seller') notify({ icon: 'hand-coins', title: `New offer: ${gzNaira(t.offer)}`, body: `${who} made an offer on ${title}.`, act: 'View offer', ...base }); return; }
      let said = false;
      if (p.raw !== t.raw || (p.raw === 'pending' && p.offer !== t.offer)) {
        said = true;
        if (t.role === 'buyer') {
          if (t.raw === 'accepted') notify({ icon: 'check-circle', title: `${who} accepted your offer`, body: `${gzNaira(t.deal)} for ${title}. Pick a meetup spot and time.`, act: 'Open chat', ...base });
          else if (t.raw === 'countered') notify({ icon: 'arrows-left-right', title: `${who} countered at ${gzNaira(t.counter)}`, body: `For ${title}. You can accept or make a new offer.`, act: 'Open chat', ...base });
          else if (t.raw === 'declined') notify({ icon: 'x-circle', title: t.closedBySale ? `${title} was sold` : `${who} declined your offer`, body: t.closedBySale ? 'It sold to another buyer.' : `For ${title}. You can make a new offer while it's live.`, ...base });
          else if (t.raw === 'completed') notify({ icon: 'seal-check', title: `${who} marked it as sold`, body: `${title} for ${gzNaira(t.deal)}.`, ...base });
          else said = false;
        } else if (t.raw === 'cancelled') notify({ icon: 'x-circle', title: `${who} cancelled their offer`, body: `For ${title}.`, ...base });
        else if (t.raw === 'pending') notify({ icon: 'hand-coins', title: `New offer: ${gzNaira(t.offer)}`, body: `${who} made an offer on ${title}.`, act: 'View offer', ...base });
        else said = false;
      }
      if (!said && t.role === 'seller' && t.meet && (!p.meet || p.meet.spot !== t.meet.spot || p.meet.when !== t.meet.when)) { said = true; const paid = t.escrow && t.escrow.state === 'held'; notify({ icon: 'calendar-check', title: p.meet ? `${who} moved the inspection` : `${who} booked an inspection`, body: `${t.meet.spot}, ${t.meet.when.toLowerCase()}.${paid && !p.meet ? ` ${gzNaira(t.escrow.amt)} is secured in escrow.` : ''} Confirm it on the offer.`, act: 'Confirm meetup', ...base }); }
      const es = t.escrow && t.escrow.state, pes = p.escrow;
      if (!said && es !== pes) {
        said = true;
        if (t.role === 'seller' && es === 'held') notify({ icon: 'shield-check', title: `${who} secured ${gzNaira(t.escrow.amt)}`, body: `It's in escrow for ${title}. You're paid when they release it at the meetup.`, ...base });
        else if (t.role === 'seller' && es === 'released') notify({ icon: 'hand-coins', title: `${gzNaira(t.escrow.sellerGets)} released to you`, body: `For ${title}, after the Swipas fee.`, ...base });
        else if (t.role === 'seller' && es === 'disputed') notify({ icon: 'shield-warning', title: `${who} reported a problem`, body: `The money for ${title} stays in escrow while support looks into it.`, ...base });
        else if (es === 'refunded') notify({ icon: 'arrow-counter-clockwise', title: t.role === 'buyer' ? (t.escrow.method === 'payscrow' ? `${gzNaira(t.escrow.amt)} refunded to your Payscrow wallet` : `${gzNaira(t.escrow.amt)} is in your wallet`) : `Deal called off`, body: t.role === 'buyer' && t.escrow.method === 'payscrow' ? `For ${title}. Withdraw it to your bank from Payscrow, free.` : `For ${title}.`, ...base });
        else said = false;
      }
      if (!said && t.role === 'buyer' && t.confirmed && !p.confirmed) { said = true; notify({ icon: 'calendar-check', title: `${who} confirmed the meetup`, body: `${t.meet.spot}, ${t.meet.when.toLowerCase()}.`, ...base }); }
      const last = t.msgs[t.msgs.length - 1];
      if (!said && t.msgs.length > p.n && last && !last.me && threadRef.current !== t.id) notify({ icon: 'chat-circle-text', title: who, body: last.txt, threadId: t.id });
    });
    offPrev.current = Object.fromEntries(r.threads.map((t) => [t.id, { raw: t.raw, offer: t.offer, meet: t.meet, confirmed: t.confirmed, n: t.msgs.length, escrow: t.escrow && t.escrow.state }]));
    setThreads(r.threads.map((t) => (t.id === threadRef.current ? { ...t, unread: 0 } : t)));
    if (threadRef.current) gzLiveMarkSeen(threadRef.current);
    setSellOffers(r.sellOffers.map((o) => (o.id === threadRef.current ? { ...o, unread: 0 } : o)));
  };
  const threadRef = useRef(null); threadRef.current = thread;
  const liveAct = (id, action, extra, okMsg) => gzLiveRespond(id, action, extra).then((r) => { toast(r.ok ? { msg: okMsg, icon: 'check-circle' } : { msg: r.msg, icon: 'warning-circle' }); liveOffers(); return r.ok; });
  useEffect(() => { if (!GZ_LIVE) return; if (onb) { offPrev.current = null; return; } if (!liveReady) return; liveOffers(); return gzLiveWatch(liveOffers); }, [onb, liveReady]);
  const gzLiveAfterOnb = async (r) => {
    // A new account: save it, then email their Swipas Pro welcome code if one was made (only while
    // the welcome codes switch is on, supabase/pro-trial.sql).
    if (r && !r.existing && await gzLiveSaveProfile({ name: r.fullName, zoneId: r.zoneId, zoneName: r.zone, cats: r.cats })) gzApi('pro/welcome', {});
    liveLoad();
  };
  useEffect(() => {
    if (!GZ_LIVE) return;
    gzLiveLoadMe().then((r) => { if (r && r.profile) { setOnb(false); liveLoad(); } setLiveReady(true); });
  }, []);
  useEffect(() => { if (GZ_LIVE && !onb && liveReady) gzLiveFeed(f.km).then((feed) => { if (feed) { GZ_ITEMS.length = 0; GZ_ITEMS.push(...feed); setLiveV((v) => v + 1); } }); }, [f.km]);
  useEffect(() => { if (!GZ_LIVE) return; const h = () => { if (document.visibilityState === 'visible' && gzLive.profile) liveLoad(); }; document.addEventListener('visibilitychange', h); return () => document.removeEventListener('visibilitychange', h); }, []);
  const seenOffers = (oid) => (GZ_LIVE && gzLiveMarkSeen('o:' + oid), setSellOffers((xs) => xs.some((x) => x.id === oid && !x.seen) ? xs.map((x) => x.id === oid ? { ...x, seen: true } : x) : xs));
  const app = { meetLog, meetChange, livePro, liveAct, liveOffers, seenOffers, platform, now, f, setF, deck, decided, decide, undo, swipes, saved, setSheet, threads, setThread: openThread, updateThread, toast, mine, publish, relist, setRelist, editId, setEditId, shareId, setShareId, updateListing, setHistory, acctState, setAcctState, setAcct, relistReq, askRelist, setTab, deleteThread, blockSeller, wallet, walletTx, sellOffers, setSellOffers, promos, setPromos, setListing, notifs, setNotifs, notify, meetupNotifs, openNotif, push, setNotifOpen, sellerConfirm, setReceipt, setMine, listMgr, setListMgr };
  const unread = threads.filter((x) => x.unread > 0).length + gzNewOffers(sellOffers);
  const th = threads.find((x) => x.id === thread);
  const sItem = sheet && sheet.item;
  // Back to the welcome screens after logging out or deleting the account.
  const signedOut = () => { setSheet(null); setAcct(null); setHistory(false); setRelist(null); setThread(null); setTab('discover'); setOnb(true); };
  // Signed in (phone onboarding or the web sign-in): save the new profile and load their Swipas.
  const onbDone = (r) => {
    if (GZ_LIVE) gzLiveAfterOnb(r);
    setOnb(false); setTab('discover');
    if (newUser && r && r.isNew) setCeo(r);
    if (r && r.name) GZ_ME.name = r.name;
    if (r && r.zone && !r.zone.startsWith('Abuja Municipal')) GZ_ME.area = r.zone + ', Abuja';
    if (r && r.reward && !GZ_LIVE) { setAcctState((s) => ({ ...s, boundTo: GZ_REFERRER.short })); walletTx('topup', r.reward, 'Referral reward', { method: 'Referral reward · ' + GZ_REFERRER.short }); toast({ msg: gzNaira(r.reward) + ' referral credit added to your wallet', icon: 'gift' }); }
  };
  app.goBack = () => setTab(prevTab.current && prevTab.current !== tab ? prevTab.current : 'discover');
  // Android's back button: one step back, like tapping the Back (or close) button on screen.
  const backNow = useRef(null);
  backNow.current = () => {
    const shown = (el) => el && el.getClientRects().length > 0 && !el.disabled;
    const sheets = [...document.querySelectorAll('.gz-sheet')];
    const sheet = sheets[sheets.length - 1];
    if (sheet) { const x = sheet.querySelector('.gz-grab, [aria-label="Close"]'); if (x) { x.click(); return; } }
    const btns = [...document.querySelectorAll('.gz [aria-label="Back"], .gz [aria-label="Close"]')].filter(shown);
    if (btns.length) { btns[btns.length - 1].click(); return; }
    if (tab !== 'discover') { app.goBack(); return; }
    const A = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (A) A.minimizeApp ? A.minimizeApp() : A.exitApp();
  };
  useEffect(() => {
    const A = !web && window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'android' && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (!A) return;
    const h = A.addListener('backButton', () => backNow.current());
    return () => { Promise.resolve(h).then((x) => x && x.remove && x.remove()); };
  }, []);
  if (GZ_WEB && web) return <WebShell app={app} S={{ start, tab, setTab, sheet, th, listMgr, history, acct, notifOpen, receipt, listingId, relistId, editId, shareId, t, onToastAct, toggleSave, sendOffer, submitReport, filterFn, onb, setOnb, ceo, setCeo, unread, seenSaved, setSeenSaved, invite, newUser, liveReady, onbDone, signedOut }} />;
  return (
    <div className={'gz ' + platform}>
      {tab === 'discover' && <DiscoverScreen app={app} />}
      {tab === 'saved' && <SavedScreen app={app} />}
      {tab === 'sell' && <SellScreen app={app} />}
      {tab === 'inbox' && <InboxScreen app={app} />}
      {tab === 'profile' && <ProfileScreen app={app} />}
      <TabBar platform={platform} tab={tab} setTab={(x) => { setTab(x); if (x === 'saved' || tab === 'saved') setSeenSaved(saved); setThread(null); setRelist(null); setEditId(null); setHistory(false); setAcct(null); setListing(null); setNotifOpen(false); setListMgr(null); }} badges={{ inbox: unread, saved: saved.filter((x) => !seenSaved.includes(x)).length }} />
      {th && <ThreadView app={app} t={th} />}
      {listMgr && <ListingsManager app={app} init={listMgr} />}
      {history && <SalesHistoryView app={app} />}
      {acct && <AccountView app={app} which={acct} />}
      {notifOpen && <NotifCenter app={app} />}
      {receipt && <ReceiptView app={app} r={receipt} />}
      <PushBanner app={app} />
      {listingId && mine.find((x) => x.id === listingId) && <ListingOffersView app={app} m={mine.find((x) => x.id === listingId)} />}
      {relistId && <RelistView key={relistId} app={app} m={mine.find((x) => x.id === relistId)} />}
      {editId && mine.find((x) => x.id === editId) && <EditListingView key={editId} app={app} m={mine.find((x) => x.id === editId)} />}
      {sheet && sheet.type === 'detail' && <DetailSheet item={sItem} now={now} saved={saved.includes(sItem.id)} onShare={(it) => setShareId(it.id)} onClose={() => setSheet(null)} onReport={(it) => setSheet({ type: 'report', item: it })} onSave={toggleSave} onOffer={(it) => setSheet({ type: 'offer', item: it })} />}
      {sheet && sheet.type === 'offer' && <OfferSheet key={sItem.id} item={sItem} now={now} onClose={() => setSheet(null)} onSend={sendOffer} />}
      {shareId && (() => { const it = mine.find((x) => x.id === shareId) || gzFind(shareId); return it ? <ShareListingSheet key={shareId} app={app} m={it} onClose={() => setShareId(null)} /> : null; })()}
      {sheet && sheet.type === 'filter' && <FilterSheet f={f} setF={setF} onClose={() => setSheet(null)} count={(ff) => filterFn(ff).filter((i) => !ids.includes(i.id)).length} />}
      {sheet && sheet.type === 'loc' && <LocationSheet f={f} setF={setF} onClose={() => setSheet(null)} />}
      {sheet && sheet.type === 'report' && <ReportSheet key={sItem.id} item={sItem} onClose={() => setSheet(null)} onSubmit={submitReport} />}
      <Toast t={t} onAct={onToastAct} />
      {sheet && sheet.type === 'logout' && (
        <Sheet onClose={() => setSheet(null)}>
          <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
            <div className="gz-display" style={{ fontSize: 22, marginBottom: 6 }}>Log out of Swipas?</div>
            <div className="gz-sm gz-mute" style={{ marginBottom: 20 }}>{mine.some((m) => m.exp > now) ? 'Your live listings stay up and you can still get offers. ' : ''}{GZ_LIVE ? "You'll need your email to log back in." : "You'll need your phone number to log back in."}</div>
          </div>
          <button className="gz-btn block" style={{ height: 56, fontSize: 17, background: 'var(--danger)', color: '#fff' }} onClick={() => { if (GZ_LIVE) gzLiveSignOut(); signedOut(); }}>Log out</button>
          <button className="gz-btn block" style={{ marginTop: 6, height: 52, fontSize: 16 }} onClick={() => setSheet(null)}>Cancel</button>
        </Sheet>
      )}
      {sheet && sheet.type === 'delete' && <DeleteAccountSheet app={app} onClose={() => setSheet(null)} onDeleted={() => { signedOut(); toast({ msg: 'Your account has been deleted', icon: 'check-circle' }); }} />}
      {onb && liveReady && <Onboarding platform={platform} invite={invite} onDone={onbDone} />}
      {ceo && !onb && <CeoWelcome r={ceo} onClose={() => setCeo(false)} />}
    </div>
  );
}

const GZ_DEL_BLOCKED = {
  deal_open: 'You have money in escrow on a deal. Finish or cancel that deal first, then you can delete your account.',
  payout_owed: 'We still owe you money from a sale. Once it reaches your bank you can delete your account. If it seems stuck, contact us.',
  wallet_balance: (bal) => `You still have ${gzNaira(bal)} in your Swipas wallet. Spend it on a deal, or contact us and we'll refund it to your bank first.`,
};

/** Delete account (Profile → Delete account). Google Play requires it for apps with sign-up. */
function DeleteAccountSheet({ app, onClose, onDeleted }) {
  const [st, setSt] = useState(GZ_LIVE ? 'checking' : 'ready');   // checking | ready | blocked | busy
  const [why, setWhy] = useState(null), [err, setErr] = useState('');
  useEffect(() => {
    if (!GZ_LIVE) return;
    gzAccountCheck().then((r) => {
      if (r.ok && r.blocked) { setWhy(r.blocked); setSt('blocked'); }
      else if (r.ok) setSt('ready');
      else { setErr(gzPayErr(r)); setSt('ready'); }
    });
  }, []);
  const go = async () => {
    if (!GZ_LIVE) { onDeleted(); return; }
    setSt('busy'); setErr('');
    const r = await gzAccountDelete();
    if (r.ok) { onDeleted(); return; }
    if (r.blocked) { setWhy(r.blocked); setSt('blocked'); return; }
    setErr(gzPayErr(r)); setSt('ready');
  };
  const msg = why && (why === 'wallet_balance' ? GZ_DEL_BLOCKED.wallet_balance(app.wallet.bal) : GZ_DEL_BLOCKED[why]);
  return (
    <Sheet onClose={st === 'busy' ? () => {} : onClose}>
      <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
        <div className="gz-display" style={{ fontSize: 22, marginBottom: 6 }}>{st === 'blocked' ? 'Not just yet' : 'Delete your account?'}</div>
      </div>
      {st === 'checking' && <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 0 32px' }}><GzLogoSpin s={28} /></div>}
      {st === 'blocked' && <>
        <div className="gz-sm gz-mute" style={{ textAlign: 'center', marginBottom: 20 }}>{msg}</div>
        <a className="gz-btn block" style={{ height: 52, fontSize: 16 }} href="mailto:support@swipas.com?subject=Delete%20my%20account">Contact support</a>
        <button className="gz-btn block" style={{ marginTop: 6, height: 52, fontSize: 16 }} onClick={onClose}>Close</button>
      </>}
      {(st === 'ready' || st === 'busy') && <>
        <div className="gz-sm gz-mute" style={{ marginBottom: 12 }}>This can't be undone. We'll delete:</div>
        <ul className="gz-sm" style={{ margin: '0 0 12px', paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <li>Your profile and sign-in</li>
          <li>Your listings and their photos</li>
          <li>Your offers and chats</li>
          <li>Your saves, wallet history and bank details</li>
        </ul>
        <div className="gz-cap gz-mute" style={{ marginBottom: 20 }}>Records of past payments are kept without your name, as the law requires.</div>
        {err && <div className="gz-sm" style={{ color: 'var(--danger-text)', marginBottom: 12, textAlign: 'center' }}>{err}</div>}
        <button className="gz-btn block" disabled={st === 'busy'} style={{ height: 56, fontSize: 17, background: 'var(--danger)', color: '#fff' }} onClick={go}>{st === 'busy' ? gzBusy('Deleting') : 'Delete my account'}</button>
        <button className="gz-btn block" disabled={st === 'busy'} style={{ marginTop: 6, height: 52, fontSize: 16 }} onClick={onClose}>Cancel</button>
      </>}
    </Sheet>
  );
}

function CeoWelcome({ r = {}, onClose }) {
  const first = (r.name || GZ_ME.name || '').split(' ')[0] || 'there';
  const cats = (r.cats || []).slice(0, 2).map((c) => c.toLowerCase());
  const catTxt = cats.length === 2 ? cats[0] + ' and ' + cats[1] : cats[0];
  const zone = r.zone ? r.zone.replace(/ \(.*\)/, '') : null;
  return (
    <Sheet onClose={onClose}>{(close) => <>
      <button className="gz-iconbtn gz-ceo-x" onClick={close} aria-label="Close" style={{ position: 'absolute', top: 14, right: 14, zIndex: 3, width: 36, height: 36, fontSize: 18, background: 'rgba(25,28,31,.08)' }}><Ic n="x" /></button>
      <div className="gz-ceo" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '4px 2px 0' }}>
        <div className="gz-display" style={{ fontSize: 24, lineHeight: 1.2, textWrap: 'pretty' }}>Welcome to Swipas, {first}.</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 15, lineHeight: 1.5, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
          <p style={{ margin: 0 }}>I'm really glad you're here. Swipas started with a simple idea: the things we no longer need can make a real difference to someone a few streets away.</p>
          <p style={{ margin: 0 }}><>People near you are already listing</>{catTxt ? <> {catTxt}</> : null}, and I hope you find something you love today.{r.referrer ? <> {r.referrer} clearly thought you'd fit right in.</> : null}</p>
          <p style={{ margin: 0 }}>Your money is held safely until the item is in your hands, and every meetup is in daylight. If you ever need us, just reply to any message. A real person on my team will answer.</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div className="gz-sm gz-mute">With gratitude,</div>
          <div style={{ fontFamily: '"Segoe Script","Bradley Hand","Snell Roundhand",cursive', fontSize: 22 }}><span className="gz-ceo-sig">Chris</span></div>
          <div className="gz-cap gz-mute">Co-founder & CEO, Swipas</div>
        </div>
        <button className="gz-btn primary block" style={{ height: 56, fontSize: 17 }} onClick={close}>Start swiping</button>
      </div>
    </>}</Sheet>
  );
}
