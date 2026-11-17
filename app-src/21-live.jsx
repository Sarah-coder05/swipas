// Live mode (the real phone app): talks to Supabase instead of the prototype's sample data.
// Only included in the phone-app build (scripts/build-app.mjs → mobile/www). The swipas.com/app
// preview keeps the sample data. Everything here is reached through `GZ_LIVE ? … : …` checks.

const GZ_SB_URL = 'https://vwwhngfxjtazvyiiusbo.supabase.co';
const GZ_SB_KEY = 'sb_publishable_sZOqM0q4FzQ6p7MTx68U1A_TTOt6Tmd';
const GZ_API = 'https://www.swipas.com';
const GZ_PHOTO_BASE = GZ_SB_URL + '/storage/v1/object/public/listing-photos/';
// Rough centre of each Abuja area council, used when the phone can't share its location.
const GZ_ZONE_LL = { amac: [9.0765, 7.4794], bwari: [9.2833, 7.3833], gwagwalada: [8.9433, 7.0842], kuje: [8.8794, 7.2275], kwali: [8.8800, 7.0000], abaji: [8.4700, 6.9500] };

let gzSbClient = null;
const gzSb = () => gzSbClient || (gzSbClient = createClient(GZ_SB_URL, GZ_SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'swipas-app' } }));
const gzLive = { me: null, profile: null, loc: null };

const gzShortName = (n) => { const p = String(n || '').trim().split(/\s+/); return p[0] + (p[1] ? ' ' + p[1][0].toUpperCase() + '.' : ''); };
const gzHue = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };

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
    area: r.area || 'Abuja', exp: Date.parse(r.expires_at), seller: mine ? 'me' : r.seller_id, img: imgs[0], imgs, photos: imgs.length,
    desc: r.description, windows: r.windows || [], nego: r.negotiable, hue: gzHue(r.id), icon: GZ_CAT_ICON[cat] || 'package', why: '',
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
  return items;
}
async function gzLiveSaved() {
  const me = gzLive.me; if (!me) return [];
  const { data } = await gzSb().from('saves').select('listing_id, created_at, listings(*, profiles(name))').order('created_at', { ascending: false }).limit(200);
  const items = (data || []).filter((r) => r.listings).map((r) => gzLiveItem({ ...r.listings, seller_name: r.listings.profiles && r.listings.profiles.name }));
  gzLiveRemember(items);
  return items.map((i) => i.id);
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
    categories: cats, photos: paths, area: GZ_ME.area, lat, lng, windows: d.wins || [],
  }).select('*').single();
  if (error) throw error;
  return { ...gzLiveItem(data, true), views: 0, offers: 0, saves: 0 };
}
async function gzLiveMine() {
  const me = gzLive.me; if (!me) return [];
  const [{ data }, { data: sv }] = await Promise.all([
    gzSb().from('listings').select('*').eq('seller_id', me.id).neq('status', 'removed').order('created_at', { ascending: false }).limit(100),
    gzSb().rpc('my_listing_saves'),
  ]);
  const saves = Object.fromEntries((sv || []).map((r) => [r.listing_id, r.saves]));
  return (data || []).map((r) => ({ ...gzLiveItem(r, true), views: 0, offers: 0, saves: saves[r.id] || 0, sold: r.status === 'sold' ? r.price : undefined }));
}
async function gzLiveRelist(id) { const { data, error } = await gzSb().rpc('relist_listing', { p_id: id }); return error ? null : Date.parse(data); }
async function gzLiveRemove(id) { const { error } = await gzSb().from('listings').update({ status: 'removed' }).eq('id', id); return !error; }

Object.assign(window, { gzSb, gzLive, gzLiveSendCode, gzLiveVerify, gzLiveLoadMe, gzLiveSaveProfile, gzLiveSignOut, gzLiveFeed, gzLiveSaved, gzLiveSwipe, gzLiveUnswipe, gzLiveSetSave, gzLivePhoto, gzLivePublish, gzLiveMine, gzLiveRelist, gzLiveRemove });
