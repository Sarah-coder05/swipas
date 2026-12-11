window.GZ_ASSET_IDS = {"assets/swipas-logo.svg":"logo","assets/swipas-logo-white.svg":"logoWhite","assets/listings/sneakers-court.jpg":"l1","assets/listings/clogs-boston.jpg":"l2","assets/listings/tv-lg50.jpg":"l3","assets/listings/washer-samsung.jpg":"l4","assets/listings/ac-hisense.jpg":"l5","assets/listings/clogs-suede.jpg":"l6","assets/listings/slides-navy.jpg":"l7"};
window.gzAsset = (p) => { const id = window.GZ_ASSET_IDS[p]; return (id && window.__resources && window.__resources[id]) || p; };
const GZ_H = 3600e3, GZ_M = 60e3;
const GZ_T0 = Date.now();
const gzItem = (o) => ({ photos: 4, nego: true, ...o, exp: GZ_T0 + o.hrs * GZ_H });
const GZ_SELLERS = {
  ada: { id: 'ada', name: 'Ada O.', verified: true, rating: 4.9, sales: 12, reply: 'Usually replies in 10 min' },
  chidi: { id: 'chidi', name: 'Chidi A.', verified: true, rating: 4.7, sales: 31, reply: 'Usually replies in 25 min' },
  tola: { id: 'tola', name: 'Tola B.', verified: true, rating: 4.8, sales: 86, reply: 'Usually replies in 5 min', pro: true },
  femi: { id: 'femi', name: 'Femi K.', verified: false, rating: 4.5, sales: 3, reply: 'Usually replies in 1 hr' },
  tunde: { id: 'tunde', name: 'Tunde S.', verified: true, rating: 4.6, sales: 9, reply: 'Usually replies in 20 min' },
};
const GZ_ITEMS = [
  gzItem({ id: 'desk', title: 'White leather court sneakers', price: 45000, cond: 'Like new', cat: 'Fashion', km: 1.2, area: 'Wuse 2, near Ceddi Plaza', hrs: 14.4, icon: 'sneaker', hue: 60, seller: 'ada', why: 'Wrong size, worn twice', img: gzAsset('assets/listings/sneakers-court.jpg'), photos: 1, desc: 'Size 42. White leather with black stripes, suede heel tab and gum sole. Original laces, no creasing.', windows: ['Today 1–4 pm', 'Tomorrow 9 am–12 pm'] }),
  gzItem({ id: 'chair', title: 'Suede Boston clogs, 4 colours', price: 38000, cond: 'New', cat: 'Fashion', km: 0.8, area: 'Jabi, near Jabi Lake', hrs: 2.6, icon: 'sneaker', hue: 60, seller: 'chidi', why: 'Clearing extra stock', img: gzAsset('assets/listings/clogs-boston.jpg'), photos: 1, desc: 'Grey, black, sand and tan. Sizes 39 to 45, tags on. Cork footbed with adjustable buckle. Price is per pair.', windows: ['Today 1–4 pm'] }),
  gzItem({ id: 'tv', title: 'LG 50" 4K UHD smart TV', price: 395000, cond: 'Like new', cat: 'Electronics', km: 2.4, area: 'Utako, Jabi Road', hrs: 9.1, icon: 'television-simple', hue: 210, seller: 'ada', why: 'Upgraded to a bigger screen', img: gzAsset('assets/listings/tv-lg50.jpg'), photos: 1, desc: 'Model 50UR80, HDR10 and webOS. Bought three months ago. Comes with box, remote and wall bracket.', windows: ['Today 2–4 pm', 'Tomorrow 10 am–2 pm'] }),
  gzItem({ id: 'bike', title: 'Samsung 11 kg washer dryer', price: 620000, cond: 'New', cat: 'Appliances', km: 3.6, area: 'Gwarinpa, 3rd Avenue', hrs: 19.7, icon: 'washing-machine', hue: 150, seller: 'femi', nego: false, why: 'Duplicate gift', img: gzAsset('assets/listings/washer-samsung.jpg'), photos: 1, desc: 'Front loader with EcoBubble and digital inverter motor. Still in factory wrap, never connected.', windows: ['Tomorrow 9 am–12 pm'] }),
  gzItem({ id: 'phone', title: 'Hisense 1.5 HP inverter AC', price: 340000, cond: 'Good', cat: 'Appliances', km: 1.9, area: 'Maitama, Aminu Kano', hrs: 21.2, icon: 'fan', hue: 290, seller: 'tola', why: 'Moving to a furnished flat', img: gzAsset('assets/listings/ac-hisense.jpg'), photos: 1, desc: 'Split unit with indoor head, outdoor unit and wall brackets. Cools fast and runs quietly. Buyer arranges removal.', windows: ['Today 12–4 pm', 'Tomorrow 12–4 pm'] }),
  gzItem({ id: 'books', title: 'Beige suede clogs, size 43', price: 22000, cond: 'New', cat: 'Fashion', km: 4.2, area: 'Kubwa, Phase 4', hrs: 5.3, icon: 'sneaker', hue: 30, seller: 'tunde', why: 'Bought the wrong size', img: gzAsset('assets/listings/clogs-suede.jpg'), photos: 1, desc: 'Soft suede upper, cork footbed and brass buckle. Unworn, comes in the box.', windows: ['Today 2–4 pm'] }),
  gzItem({ id: 'pot', title: 'Navy Adilette slides, UK 9', price: 18000, cond: 'New', cat: 'Fashion', km: 0.6, area: 'Wuse 2, Banex', hrs: 11.8, icon: 'sneaker', hue: 230, seller: 'chidi', why: 'Clearing extra stock', img: gzAsset('assets/listings/slides-navy.jpg'), photos: 1, desc: 'Original box and tags. Soft cushioned footbed, three-stripe strap.', windows: ['Today 2–4 pm', 'Tomorrow 9–11 am'] }),
  gzItem({ id: 'cam', title: 'Ring light and tripod', price: 18000, cond: 'Good', cat: 'Electronics', km: 2.9, area: 'Garki, Area 3', hrs: 16.5, icon: 'camera', hue: 330, seller: 'tola', why: 'Clearing surplus stock', desc: '18 inch light with three colour modes. Tripod extends to 2 m.', windows: ['Tomorrow 12–4 pm'] }),
];
const GZ_EXTRA = [
  gzItem({ id: 'lamp', title: 'Floor lamp, brass', price: 15000, cond: 'Good', cat: 'Home', km: 1.4, area: 'Wuse 2', hrs: -1, icon: 'lamp', hue: 80, seller: 'tunde', desc: '', windows: [] }),
];
const GZ_ALL = [...GZ_ITEMS, ...GZ_EXTRA];
const gzFind = (id) => GZ_ALL.find((i) => i.id === id);
const GZ_CATS = ['All', 'Fashion', 'Electronics', 'Appliances', 'Home'];
const GZ_SPOTS = ['Jabi Lake Mall, main entrance', 'Ceddi Plaza, Wuse 2 entrance', 'Garki Area 1 police post'];
const GZ_ME = { name: 'Malik A.', area: 'Wuse 2, Abuja', rating: 4.8, sales: 4, verified: true };
/** ISO time `min` minutes ago (sample chat messages). */
const gzMinsAgo = (min) => new Date(Date.now() - min * 60000).toISOString();
const gzNaira = (n) => '₦' + Math.round(n).toLocaleString('en-NG');
// A Pro listing kept up until it sells has exp = Infinity (no countdown).
const gzLeft = (exp, now) => {
  const ms = exp - now;
  if (ms === Infinity) return 'Until sold';
  if (ms <= 0) return 'Expired';
  const h = Math.floor(ms / GZ_H), m = Math.floor((ms % GZ_H) / GZ_M), s = Math.floor((ms % GZ_M) / 1000);
  if (h >= 1) return `${h}h ${String(m).padStart(2, '0')}m left`;
  return `${m}m ${String(s).padStart(2, '0')}s left`;
};
const gzClock = (ms) => {
  if (ms === Infinity) return 'Until sold';
  ms = Math.max(0, ms);
  const h = Math.floor(ms / GZ_H), m = Math.floor((ms % GZ_H) / GZ_M), s = Math.floor((ms % GZ_M) / 1000);
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
};
Object.assign(window, { GZ_H, GZ_M, GZ_T0, GZ_SELLERS, GZ_ITEMS, GZ_EXTRA, GZ_ALL, gzFind, GZ_CATS, GZ_SPOTS, GZ_ME, gzNaira, gzLeft, gzClock, gzItem });
