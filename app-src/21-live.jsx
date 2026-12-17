// Live mode (the real phone app): talks to Supabase instead of the prototype's sample data.
// Only included in the phone-app build (scripts/build-app.mjs → mobile/www). The swipas.com/app
// preview keeps the sample data. Everything here is reached through `GZ_LIVE ? … : …` checks.

const GZ_SB_URL = 'https://vwwhngfxjtazvyiiusbo.supabase.co';
const GZ_SB_KEY = 'sb_publishable_sZOqM0q4FzQ6p7MTx68U1A_TTOt6Tmd';
// The phone app calls www.swipas.com; app.swipas.com is the same site, so it calls itself.
const GZ_API = GZ_WEB ? '' : 'https://www.swipas.com';
const GZ_PHOTO_BASE = GZ_SB_URL + '/storage/v1/object/public/listing-photos/';
// Rough centre of each Abuja area council, used when the phone can't share its location.
const GZ_ZONE_LL = { amac: [9.0765, 7.4794], bwari: [9.2833, 7.3833], gwagwalada: [8.9433, 7.0842], kuje: [8.8794, 7.2275], kwali: [8.8800, 7.0000], abaji: [8.4700, 6.9500] };

let gzSbClient = null;
const gzSb = () => gzSbClient || (gzSbClient = createClient(GZ_SB_URL, GZ_SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'swipas-app' } }));
const gzLive = { me: null, profile: null, loc: null };

const gzShortName = (n) => { const p = String(n || '').trim().split(/\s+/); return p[0] + (p[1] ? ' ' + p[1][0].toUpperCase() + '.' : ''); };
const gzHue = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };

/** Fills in average rating and number of sales (supabase/ratings.sql) for these people, me included. */
async function gzLiveStats(ids) {
  const me = gzLive.me, want = [...new Set(ids.filter(Boolean))];
  if (!want.length) return;
  const [{ data, error }, { data: pros }] = await Promise.all([
    gzSb().rpc('profile_stats', { p_ids: want }),
    gzSb().from('profiles').select('id,pro_until').in('id', want),   // Swipas Pro badge (supabase/pro.sql)
  ]);
  (pros || []).forEach((r) => { if (GZ_SELLERS[r.id]) GZ_SELLERS[r.id].pro = !!(r.pro_until && Date.parse(r.pro_until) > Date.now()); });
  if (error) { console.warn('stats', error.message); return; }
  (data || []).forEach((r) => {
    const v = { rating: r.ratings ? Number(r.rating) : 0, ratings: r.ratings || 0, sales: r.sales || 0 };
    if (me && r.id === me.id) Object.assign(GZ_ME, v);
    if (GZ_SELLERS[r.id]) Object.assign(GZ_SELLERS[r.id], v);
  });
}
/** Rates the other person in a completed deal. One rating per deal, and it can't be changed. */
async function gzLiveRate(offerId, rateeId, stars, comment) {
  const me = gzLive.me; if (!me) return { ok: false, msg: 'Sign in again to rate.' };
  const { error } = await gzSb().from('ratings').insert({ offer_id: offerId, rater_id: me.id, ratee_id: rateeId, stars, comment: comment || null });
  if (!error || /duplicate|unique/i.test(error.message)) return { ok: true };
  return { ok: false, msg: /row-level|policy/i.test(error.message) ? 'You can rate once the deal is completed.' : 'Couldn’t save your rating. Check your connection and try again.' };
}
/** What people said about a seller: their latest ratings that came with a message. */
function SellerReviews({ id }) {
  const [list, setList] = useState(null);
  useEffect(() => {
    let on = true;
    gzSb().from('ratings').select('stars,comment,created_at,rater:profiles!ratings_rater_id_fkey(name)').eq('ratee_id', id).not('comment', 'is', null).order('created_at', { ascending: false }).limit(3)
      .then(({ data }) => { if (on) setList((data || []).filter((r) => r.comment && r.comment.trim())); });
    return () => { on = false; };
  }, [id]);
  if (!list || !list.length) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--hairline-light)' }}>
      <div className="gz-label">What people say</div>
      {list.map((r, i) => (
        <div key={i}>
          <div className="gz-row" style={{ gap: 6 }}>
            <span className="gz-row" style={{ gap: 1 }}>{[1, 2, 3, 4, 5].map((n) => <Ic key={n} n="star" fill={n <= r.stars} s={12} style={{ color: n <= r.stars ? 'var(--ink)' : 'var(--ash)' }} />)}</span>
            <span className="gz-cap gz-mute">{r.rater && r.rater.name ? gzShortName(r.rater.name) : 'A Swipas user'} · {new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
          </div>
          <div className="gz-sm" style={{ marginTop: 2 }}>{r.comment}</div>
        </div>
      ))}
    </div>
  );
}
function gzLiveSeller(id, name) {
  if (!GZ_SELLERS[id]) GZ_SELLERS[id] = { id, name: gzShortName(name), verified: false, rating: 0, sales: 0, reply: '' };
  return GZ_SELLERS[id];
}
function gzLiveItem(r, mine) {
  const cat = r.categories[0];
  const imgs = r.photos.map((p) => GZ_PHOTO_BASE + p);
  if (!mine) gzLiveSeller(r.seller_id, r.seller_name);
  return {
    id: r.id, title: r.title, price: r.price, cond: r.condition, cat, cats: r.categories, km: r.km == null ? 0 : Math.round(r.km * 10) / 10,
    area: r.area || 'Abuja', exp: r.expires_at === 'infinity' ? Infinity : Date.parse(r.expires_at), seller: mine ? 'me' : r.seller_id, img: imgs[0], imgs, photos: imgs.length,
    desc: r.description, windows: r.windows || [], nego: r.negotiable, hue: gzHue(r.id), icon: GZ_CAT_ICON[cat] || 'package', why: r.reason || '',
    status: r.status, live: true,
  };
}
// Keep the prototype's shared lists (used by gzFind and the screens) in step with the database.
function gzLiveRemember(items) { items.forEach((it) => { const i = GZ_ALL.findIndex((x) => x.id === it.id); if (i >= 0) GZ_ALL[i] = it; else GZ_ALL.push(it); }); }

/* ── Sign in ─────────────────────────────────────────────────────────────── */
async function gzLiveSendCode(email) {
  try {
    const r = await fetch(GZ_API + '/api/app/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
    const j = await r.json().catch(() => ({}));
    if (j.ok) return { ok: true };
    return { ok: false, msg: j.error === 'wait' ? 'Please wait a moment before asking for another code.' : j.error === 'too_many' ? 'Too many codes today. Try again tomorrow.' : 'We could not send a code. Check your connection and try again.' };
  } catch (_) { return { ok: false, msg: 'No connection. Check your internet and try again.' }; }
}
async function gzLiveLoadMe() {
  const { data } = await gzSb().auth.getSession();
  const user = data.session && data.session.user;
  gzLive.me = user || null;
  if (!user) { gzLive.profile = null; return null; }
  const { data: p } = await gzSb().from('profiles').select('*').eq('id', user.id).maybeSingle();
  gzLive.profile = p || null;
  if (p) { GZ_ME.name = gzShortName(p.name); GZ_ME.area = p.area || (p.zone ? p.zone + ', Abuja' : 'Abuja'); GZ_ME.rating = 0; GZ_ME.sales = 0; GZ_ME.verified = false; }
  if (p) await gzLiveStats([user.id]);
  return { user, profile: gzLive.profile };
}
async function gzLiveVerify(email, code) {
  const { error } = await gzSb().auth.verifyOtp({ email, token: code, type: 'email' });
  if (error) return { ok: false, msg: 'That code did not work. It may have expired. Ask for a new one.' };
  const r = await gzLiveLoadMe();
  return { ok: true, isNew: !(r && r.profile) };
}
async function gzLiveSaveProfile({ name, zoneId, zoneName, cats }) {
  const me = gzLive.me; if (!me) return false;
  const loc = await gzLiveLocate(zoneId);
  const row = { id: me.id, name: name || 'Swipas user', zone: zoneName || null, area: zoneName ? zoneName.replace(/ \(.*\)/, '') + ', Abuja' : 'Abuja', lat: loc[0], lng: loc[1], interests: cats || [] };
  const { error } = await gzSb().from('profiles').upsert(row);
  if (error) return false;
  await gzLiveLoadMe();
  return true;
}
async function gzLiveSignOut() { await gzSb().auth.signOut(); gzLive.me = null; gzLive.profile = null; }

/* ── Location ────────────────────────────────────────────────────────────── */
function gzLiveLocate(zoneId) {
  const fallback = () => {
    const p = gzLive.profile;
    if (p && p.lat != null) return [p.lat, p.lng];
    return GZ_ZONE_LL[zoneId] || GZ_ZONE_LL.amac;
  };
  if (gzLive.loc) return Promise.resolve(gzLive.loc);
  // In the phone app, ask the phone itself (one "Swipas would like to use your location" prompt).
  // The web page's own location prompt would say "localhost".
  const cap = window.Capacitor;
  if (cap && typeof cap.nativePromise === 'function') {
    return Promise.race([
      cap.nativePromise('Geolocation', 'getCurrentPosition', { enableHighAccuracy: false, timeout: 7000, maximumAge: 600000 })
        .then((p) => (gzLive.loc = [p.coords.latitude, p.coords.longitude]))
        .catch(() => fallback()),
      new Promise((res) => setTimeout(() => res(fallback()), 9000)),
    ]);
  }
  return new Promise((res) => {
    if (!navigator.geolocation) return res(fallback());
    const t = setTimeout(() => res(fallback()), 8000);
    navigator.geolocation.getCurrentPosition(
      (p) => { clearTimeout(t); gzLive.loc = [p.coords.latitude, p.coords.longitude]; res(gzLive.loc); },
      () => { clearTimeout(t); res(fallback()); },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 600000 },
    );
  });
}

/* ── Feed, saves, swipes ─────────────────────────────────────────────────── */
async function gzLiveFeed(km) {
  const [lat, lng] = await gzLiveLocate();
  const { data, error } = await gzSb().rpc('nearby_listings', { p_lat: lat, p_lng: lng, p_km: Math.max(km, 10) });
  if (error) { console.warn('feed', error.message); return null; }
  const items = data.map((r) => gzLiveItem(r));
  gzLiveRemember(items);
  await gzLiveStats(data.map((r) => r.seller_id));
  return items;
}
async function gzLiveSaved() {
  const me = gzLive.me; if (!me) return [];
  const { data } = await gzSb().from('saves').select('listing_id, created_at, listings(*, profiles!listings_seller_id_fkey(name))').order('created_at', { ascending: false }).limit(200);
  const items = (data || []).filter((r) => r.listings).map((r) => gzLiveItem({ ...r.listings, seller_name: r.listings.profiles && r.listings.profiles.name }));
  gzLiveRemember(items);
  await gzLiveStats(items.map((i) => i.seller));
  return items.map((i) => i.id);
}
/** Counts one view of someone else's listing (once per person; supabase/listing-stats.sql). */
const gzViewed = new Set();
function gzLiveView(id) {
  if (!gzLive.me || !id || gzViewed.has(id)) return;
  gzViewed.add(id);
  gzSb().rpc('record_view', { p_listing: id }).then(({ error }) => { if (error) gzViewed.delete(id); });
}
function gzLiveSwipe(id, action) {
  const me = gzLive.me; if (!me) return;
  gzSb().from('swipes').upsert({ user_id: me.id, listing_id: id, action }, { ignoreDuplicates: true }).then(() => {});
  if (action === 'save') gzSb().from('saves').upsert({ user_id: me.id, listing_id: id }, { ignoreDuplicates: true }).then(() => {});
}
function gzLiveUnswipe(id, action) {
  const me = gzLive.me; if (!me) return;
  gzSb().from('swipes').delete().eq('user_id', me.id).eq('listing_id', id).then(() => {});
  if (action === 'save') gzSb().from('saves').delete().eq('user_id', me.id).eq('listing_id', id).then(() => {});
}
function gzLiveSetSave(id, on) {
  const me = gzLive.me; if (!me) return;
  if (on) gzSb().from('saves').upsert({ user_id: me.id, listing_id: id }, { ignoreDuplicates: true }).then(() => {});
  else gzSb().from('saves').delete().eq('user_id', me.id).eq('listing_id', id).then(() => {});
}

/* ── Selling ─────────────────────────────────────────────────────────────── */
// Resize a photo before upload (max 1280 px on the long side) so listings load fast on mobile data.
function gzLivePhoto(file) {
  return new Promise((res) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight));
      const cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      cv.toBlob((b) => res(b ? { blob: b, url: URL.createObjectURL(b) } : null), 'image/jpeg', 0.82);
    };
    im.onerror = () => { URL.revokeObjectURL(url); res(null); };
    im.src = url;
  });
}
async function gzLivePublish(d) {
  const me = gzLive.me; if (!me) throw new Error('signed_out');
  const [lat, lng] = await gzLiveLocate();
  const paths = [];
  for (const h of d.photos) {
    const f = d.files && d.files[h]; if (!f) continue;
    const path = `${me.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error } = await gzSb().storage.from('listing-photos').upload(path, f.blob, { contentType: 'image/jpeg', upsert: false });
    if (error) throw error;
    paths.push(path);
  }
  const cats = (d.cats && d.cats.length ? d.cats : [d.cat]).slice(0, 3);
  const { data, error } = await gzSb().from('listings').insert({
    seller_id: me.id, title: d.title.trim(), description: (d.desc || '').trim(), price: +d.price, negotiable: !!d.nego, condition: d.cond,
    categories: cats, photos: paths, area: GZ_ME.area, lat, lng, windows: d.wins || [], reason: (d.why || '').trim(), ...(d.keep ? { keep_up: true } : {}),
  }).select('*').single();
  if (error) throw error;
  return { ...gzLiveItem(data, true), views: 0, offers: 0, saves: 0 };
}
async function gzLiveMine() {
  const me = gzLive.me; if (!me) return [];
  const [{ data }, st] = await Promise.all([
    gzSb().from('listings').select('*').eq('seller_id', me.id).neq('status', 'removed').order('created_at', { ascending: false }).limit(100),
    gzSb().rpc('my_listing_stats'),
  ]);
  // Views, saves and offers per listing (supabase/listing-stats.sql); saves only if that isn't set up yet.
  const rows = st.error ? ((await gzSb().rpc('my_listing_saves')).data || []).map((r) => ({ listing_id: r.listing_id, saves: r.saves })) : st.data || [];
  const by = Object.fromEntries(rows.map((r) => [r.listing_id, r]));
  const items = (data || []).map((r) => { const n = by[r.id] || {}; return { ...gzLiveItem(r, true), views: Number(n.views) || 0, offers: Number(n.offers) || 0, saves: Number(n.saves) || 0, sold: r.status === 'sold' ? r.price : undefined }; });
  gzLiveRemember(items);
  return items;
}
/** Saves changes to one of my listings (title, price, condition, reason, open to offers). The 24-hour timer keeps running. */
async function gzLiveEditListing(id, p) {
  const row = {};
  if (p.title != null) row.title = p.title;
  if (p.price != null) row.price = p.price;
  if (p.cond != null) row.condition = p.cond;
  if (p.nego != null) row.negotiable = p.nego;
  if (p.why != null) row.reason = p.why;
  const { error } = await gzSb().from('listings').update(row).eq('id', id);
  if (!error) return { ok: true };
  return { ok: false, msg: /price_locked/.test(error.message) ? 'The price is locked while a deal is in progress.' : /price_too_low/.test(error.message) ? 'The lowest price on Swipas is ₦2,000.' : 'Could not save your changes. Check your connection and try again.' };
}
/** Relist for another 24 hours, saving any changes made on the relist screen first. */
async function gzLiveRelist(id, patch) {
  if (patch && Object.keys(patch).length) { const r = await gzLiveEditListing(id, patch); if (!r.ok) return { err: r.msg }; }
  const { data, error } = await gzSb().rpc('relist_listing', { p_id: id });
  return error ? null : Date.parse(data);
}

/* ── Offers and chat ─────────────────────────────────────────────────────── */
// One conversation per buyer per listing (table `offers`), with its messages. The buyer sees it
// under Inbox → Buying, the seller on the listing's offers page. Both update live.
const gzSeenKey = 'swipas-seen';
const gzSeen = () => { try { return JSON.parse(localStorage.getItem(gzSeenKey) || '{}'); } catch (_) { return {}; } };
function gzLiveMarkSeen(id) { try { const s = gzSeen(); s[id] = new Date().toISOString(); localStorage.setItem(gzSeenKey, JSON.stringify(s)); } catch (_) {} }
const gzLiveAgo = (iso) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : Math.round(m / 1440) + ' d ago'; };

async function gzLiveOffers() {
  const me = gzLive.me; if (!me) return null;
  const { data: offers, error } = await gzSb().from('offers')
    .select('*, listings(*), buyer:profiles!offers_buyer_id_fkey(name), seller:profiles!offers_seller_id_fkey(name)')
    .order('updated_at', { ascending: false }).limit(200);
  if (error) { console.warn('offers', error.message); return null; }
  const ids = offers.map((o) => o.id);
  const { data: msgs } = ids.length ? await gzSb().from('messages').select('*').in('offer_id', ids).order('created_at').limit(2000) : { data: [] };
  const [pays, { data: mine }] = await Promise.all([
    gzLivePayments(ids),
    ids.length ? gzSb().from('ratings').select('offer_id,stars,comment').eq('rater_id', me.id).in('offer_id', ids) : Promise.resolve({ data: [] }),
  ]);
  const myStars = Object.fromEntries((mine || []).map((r) => [r.offer_id, r.stars]));
  const myNotes = Object.fromEntries((mine || []).map((r) => [r.offer_id, r.comment || '']));
  const seen = gzSeen(), byOffer = {};
  (msgs || []).forEach((m) => (byOffer[m.offer_id] = byOffer[m.offer_id] || []).push(m));
  const threads = [], sellOffers = [];
  for (const o of offers) {
    if (!o.listings) continue;
    const iSell = o.seller_id === me.id, other = iSell ? o.buyer_id : o.seller_id;
    const otherName = (iSell ? o.buyer : o.seller) && (iSell ? o.buyer : o.seller).name;
    gzLiveSeller(other, otherName);
    gzLiveRemember([gzLiveItem({ ...o.listings, seller_name: o.seller && o.seller.name }, iSell)]);
    const list = byOffer[o.id] || [], byId = Object.fromEntries(list.map((m) => [m.id, m]));
    const unread = list.filter((m) => m.sender_id !== me.id && (!seen[o.id] || m.created_at > seen[o.id])).length;
    const meet = o.meet_spot ? { spot: o.meet_spot, when: o.meet_when } : null, escrow = gzLiveEscrow(pays[o.id]);
    // Pay into escrow to book (design 10): a meetup only counts once the money is secured.
    // Booked only once the money is actually secured. A checkout still being paid (or abandoned
    // on the escrow service's page) leaves the offer at "accepted", with a "confirming" note.
    const booked = !!(meet && escrow && ['held', 'disputed'].includes(escrow.state));
    const buyerSt = { pending: 'pending', countered: 'countered', accepted: booked ? 'reserved' : 'accepted', completed: 'done', declined: 'declined', cancelled: 'cancelled' }[o.status];
    threads.push({
      id: o.id, live: true, role: iSell ? 'seller' : 'buyer', itemId: o.listing_id, seller: other, offer: o.amount, counter: o.counter,
      deal: o.counter || o.amount, status: buyerSt, raw: o.status, meet: booked || o.status === 'completed' ? meet : null, confirmed: o.meet_confirmed, closedBySale: o.closed_by_sale, escrow,
      myStars: myStars[o.id] || 0, myNote: myNotes[o.id] || '',
      msgs: list.map((m) => { const r = m.reply_to && byId[m.reply_to]; return { id: m.id, me: m.sender_id === me.id, txt: m.body, at: m.created_at, re: r ? { me: r.sender_id === me.id, txt: r.body } : null }; }), unread, updated: o.updated_at,
    });
    if (iSell) {
      const sellSt = { pending: 'new', countered: 'countered', accepted: booked && escrow.state !== 'confirming' ? (o.meet_confirmed ? 'confirmed' : 'booked') : 'accepted', completed: 'sold', declined: 'declined', cancelled: 'withdrawn' }[o.status];
      sellOffers.push({
        id: o.id, live: true, mineId: o.listing_id, buyer: { id: o.buyer_id, name: gzShortName(otherName), verified: false, rating: null },
        amt: o.amount, counter: o.counter, msg: list[0] && list[0].sender_id === o.buyer_id ? list[0].body : '', status: sellSt, meet: booked ? meet : null,
        sold: o.closed_by_sale, when: gzLiveAgo(o.created_at), seen: !!seen['o:' + o.id], unread, escrow,
      });
    }
  }
  await gzLiveStats([me.id, ...offers.map((o) => (o.seller_id === me.id ? o.buyer_id : o.seller_id))]);
  return { threads, sellOffers };
}
async function gzLiveMakeOffer(listingId, amount, note) {
  const { data, error } = await gzSb().rpc('make_offer', { p_listing: listingId, p_amount: Math.round(amount), p_note: note || '' });
  if (error) return { ok: false, msg: /listing_not_live/.test(error.message) ? 'This listing has ended.' : /already_agreed/.test(error.message) ? 'You already have a deal on this item.' : /bad_amount/.test(error.message) ? 'Offer between ₦100 and the asking price.' : 'Could not send your offer. Check your connection and try again.' };
  return { ok: true, id: data };
}
/** When I moved or cancelled a paid meetup in the last 24 hours (ms), or null if it couldn't be read. */
async function gzLiveMeetLog() {
  const { data, error } = await gzSb().from('meet_changes').select('at').gt('at', new Date(Date.now() - 864e5).toISOString());
  if (error) return null;   // before supabase/meetup-limit.sql is run
  return data.map((r) => Date.parse(r.at));
}
async function gzLiveRespond(id, action, extra = {}) {
  const { error } = await gzSb().rpc('respond_offer', { p_id: id, p_action: action, p_amount: extra.amount || null, p_spot: extra.spot || null, p_when: extra.when || null });
  if (error) return { ok: false, msg: /meet_limit/.test(error.message) ? 'Meetup change limit reached. You can move or cancel meetups 3 times in 24 hours.' : /payment_held/.test(error.message) ? 'Money is held in escrow for this deal. Use the payment steps in the chat.' : /other_offer_accepted/.test(error.message) ? 'You already accepted another offer on this item.' : /bad_amount/.test(error.message) ? 'That amount is not allowed.' : 'That did not go through. Pull to refresh and try again.' };
  return { ok: true };
}
async function gzLiveSendMsg(offerId, body, replyTo) {
  const me = gzLive.me; if (!me) return false;
  const row = { offer_id: offerId, sender_id: me.id, body: body.slice(0, 1000) };
  if (replyTo) row.reply_to = replyTo;
  const { error } = await gzSb().from('messages').insert(row);
  if (error) console.warn('message not sent', error);
  // true when sent; otherwise the database's reason (empty when the phone couldn't reach it).
  return error ? { err: error.code ? `${error.code}: ${error.message}` : '' } : true;
}
// Calls onChange (debounced) whenever an offer or message that this person can see changes.
function gzLiveWatch(onChange) {
  let t = null; const fire = () => { clearTimeout(t); t = setTimeout(onChange, 250); };
  const ch = gzSb().channel('swipas-offers')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'offers' }, fire)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, fire)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, fire)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'wallets' }, fire)
    .subscribe();
  return () => { clearTimeout(t); gzSb().removeChannel(ch); };
}

Object.assign(window, { gzLiveMeetLog, gzLiveOffers, gzLiveMakeOffer, gzLiveRespond, gzLiveSendMsg, gzLiveWatch, gzLiveMarkSeen, gzLiveRate, gzLiveStats, SellerReviews });
Object.assign(window, { gzLiveView, gzSb, gzLive, gzLiveSendCode, gzLiveVerify, gzLiveLoadMe, gzLiveSaveProfile, gzLiveSignOut, gzLiveFeed, gzLiveSaved, gzLiveSwipe, gzLiveUnswipe, gzLiveSetSave, gzLivePhoto, gzLivePublish, gzLiveMine, gzLiveRelist, gzLiveEditListing });
