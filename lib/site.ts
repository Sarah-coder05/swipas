// Site-wide facts used for search engines and link previews.
export const SITE_URL = 'https://www.swipas.com';
export const SITE_NAME = 'Swipas';
export const SITE_TITLE = 'Swipas. Nearby secondhand deals in 24hrs';
export const SITE_DESC = 'Swipe secondhand deals near you. Every listing ends in 24 hours.';

/** The homepage story, used by the page itself and by the server-rendered text search engines read. */
export const GW_CH = [
  { word: 'Swipe.', sub: 'Right to save. Left to pass.', body: 'Every card is a secondhand item a neighbour wants gone today. Save what you like and skip the rest.' },
  { word: 'Pick.', sub: 'See the full story.', body: "Photos, condition, why it's for sale and when the seller can meet." },
  { word: 'Chat.', sub: 'Make an offer.', body: 'Agree a price and a public meeting spot. Your number stays private.' },
  { word: 'Pay.', sub: 'Inspect, then release.', body: 'Your money waits in escrow. Check the item at the meetup, then release payment to the seller.' },
  { word: 'Rate.', sub: 'Close the deal.', body: 'Rate the meetup so the next buyer knows who to trust.' },
];

/** "Neighbours are talking" cards on the homepage. These are illustrative examples, not real
 *  customer posts (Swipas hasn't launched yet), and the page labels them that way. The words
 *  for each card are in lib/i18n (home.vo.cards), in the same order. Swap in real quotes,
 *  with permission, once there are beta users.
 *  n: hours to sell (kind 'Sold') or km from the buyer (kind 'Bought'). */
export const GW_VOICES = [
  { id: 'v1', p: 'TikTok', name: 'Amaka N.', area: 'Jabi', kind: 'Sold', img: '/assets/listings/sneakers-court.webp', price: 45000, n: 3 },
  { id: 'v2', p: 'X', name: 'Tunde A.', area: 'Utako', kind: 'Bought', img: '/assets/listings/tv-lg50.webp', price: 395000, n: 2.4 },
  { id: 'v3', p: 'Instagram', name: 'Chidi O.', area: 'Jabi', kind: 'Sold', img: '/assets/listings/clogs-boston.webp', price: 38000, n: 5 },
  { id: 'v4', p: 'Facebook', name: 'Ngozi E.', area: 'Maitama', kind: 'Bought', img: '/assets/listings/ac-hisense.webp', price: 340000, n: 1.9 },
  { id: 'v5', p: 'Instagram', name: 'Tola B.', area: 'Gwarinpa', kind: 'Sold', img: '/assets/listings/washer-samsung.webp', price: 620000, n: 19 },
  { id: 'v6', p: 'TikTok', name: 'Kemi A.', area: 'Garki', kind: 'Bought', img: '/assets/listings/slides-navy.webp', price: 18000, n: 0.6 },
] as const;
export const GW_PLATFORMS = ['TikTok', 'Instagram', 'X', 'Facebook'] as const;
