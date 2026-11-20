// Content for the info pages (About, Press, Safety centre, Prohibited items, Terms, Privacy).
// Copied from the Claude Design export of 14 Nov 2026.

/** Hero colour themes per page: soft gradient blobs + the swiping icon stack. */
export type Look = 'press' | 'safety' | 'prohibited' | 'about' | 'legal';
export const GWP_LOOK: Record<Look, { d: { top: string; base: string; c: string[] }; k: [string, string][] }> = {
  press: { d: { top: '#e4e9f8', base: '#f1f2f6', c: ['#c3d0f4', '#a9b2ee', '#b7a6ea', '#dfe6f8'] }, k: [['megaphone-simple', 'var(--teal)'], ['newspaper', 'var(--pink)'], ['camera', 'var(--orange)'], ['microphone', 'var(--light-blue)']] },
  safety: { d: { top: '#e2f3ee', base: '#f1f6f4', c: ['#bfe8dc', '#a6dccd', '#c7e3f2', '#e3f4ee'] }, k: [['shield-check', 'var(--teal)'], ['lock-simple', 'var(--light-blue)'], ['handshake', 'var(--orange)'], ['map-pin', 'var(--pink)']] },
  prohibited: { d: { top: '#fbeee6', base: '#faf4f1', c: ['#f8d3c4', '#f4bfae', '#f6d9e4', '#fbe9df'] }, k: [['prohibit', 'var(--pink)'], ['seal-warning', 'var(--orange)'], ['pill', 'var(--teal)'], ['flask', 'var(--light-blue)']] },
  about: { d: { top: '#edf5e4', base: '#f4f8ef', c: ['#cfe8b9', '#b9dfb0', '#e3efbf', '#eef6e1'] }, k: [['users-three', 'var(--teal)'], ['hand-waving', 'var(--orange)'], ['coffee', 'var(--pink)'], ['rocket-launch', 'var(--light-blue)']] },
  legal: { d: { top: '#f6e7f1', base: '#f8f2f6', c: ['#f1c6dc', '#dcbdf0', '#f6d3e6', '#f3e3f2'] }, k: [['scales', 'var(--teal)'], ['file-text', 'var(--pink)'], ['lock-key', 'var(--orange)'], ['signature', 'var(--light-blue)']] },
};

export const GWP_TINTS = ['var(--teal)', 'var(--pink)', 'var(--orange)', 'var(--light-blue)'];

export const GWP_BOILER = 'Swipas is a local marketplace for secondhand items where every listing ends in 24 hours. Buyers swipe through items for sale nearby, make offers, and pay through escrow that is only released after they inspect the item in person. Swipas is based in Abuja, Nigeria.';

/** [date, title, tag, icon, tag colour, story id] */
export const GWP_NEWS: [string, string, string, string, string, string][] = [
  ['10 Nov 2026', 'Swipas opens its waitlist in Abuja', 'Launch', 'rocket-launch', 'var(--teal)', 'news-waitlist'],
  ['22 Oct 2026', 'Introducing escrow for in-person meetups', 'Product', 'lock-simple', 'var(--pink)', 'news-escrow'],
  ['8 Oct 2026', 'Why every Swipas listing ends in 24 hours', 'Story', 'timer', 'var(--orange)', 'news-24h'],
  ['24 Sep 2026', 'Suggested meeting spots arrive in Wuse and Garki', 'Product', 'map-pin', 'var(--light-blue)', 'news-spots'],
  ['9 Sep 2026', 'Meet the team building Swipas', 'Company', 'users-three', 'var(--teal)', 'news-team'],
  ['28 Aug 2026', 'Our approach to safety and prohibited items', 'Safety', 'shield-check', 'var(--pink)', 'news-safety'],
];

export const GWP_BANNED: [string, string, string][] = [
  ['sword', 'Weapons', 'Guns, ammunition, knives sold as weapons, explosives and replicas.'],
  ['pill', 'Drugs and medicines', 'Prescription and illegal drugs, supplements with medical claims, drug paraphernalia.'],
  ['wine', 'Alcohol and tobacco', 'Alcoholic drinks, cigarettes, vapes and e-liquids.'],
  ['seal-warning', 'Counterfeits', 'Fakes, replicas and items that copy a brand without permission.'],
  ['hand-grabbing', 'Stolen goods', 'Anything you can’t prove is yours to sell, including phones without proof of purchase.'],
  ['paw-print', 'Animals', 'Live animals, wildlife products, ivory and animal parts.'],
  ['flask', 'Hazardous materials', 'Chemicals, fuel, and fireworks.'],
  ['identification-card', 'IDs and documents', 'Passports, licences, certificates, SIM cards and bank cards.'],
  ['currency-btc', 'Money and accounts', 'Cash, gift cards, crypto, and social media or gaming accounts.'],
  ['eye-closed', 'Adult content', 'Sexual products, services and explicit material.'],
  ['first-aid-kit', 'Medical devices', 'Used needles, contact lenses and devices that need a prescription.'],
  ['briefcase', 'Services and jobs', 'Swipas is for physical items only.'],
];

export const GWP_RESTRICTED: [string, string][] = [
  ['Phones and tablets', 'Add a photo showing the IMEI or serial number, so buyers can check it before they pay.'],
  ['Baby car seats', 'Within the manufacturer’s expiry date and never in a crash.'],
  ['Cosmetics and skincare', 'Sealed and unused only.'],
  ['Food', 'Packaged, sealed and in date. No home-cooked food.'],
  ['Vehicle parts', 'No airbags. Plates and documents are prohibited.'],
];

/** [name, role, colour, best find, fun fact] */
export const GWP_TEAM: [string, string, string, string, string][] = [
  ['Adaeze Okafor', 'Co-founder & CEO', 'var(--teal)', 'A 1990s Walkman, still works', 'Will negotiate the price of anything, including lunch.'],
  ['Tunde Bello', 'Co-founder & CTO', 'var(--pink)', 'Standing desk for ₦18,000', 'Ships code faster than listings expire.'],
  ['Halima Yusuf', 'Head of Product', 'var(--orange)', 'Vintage film camera', 'Has opinions about every button in the app.'],
  ['Chidi Eze', 'Lead Engineer', 'var(--light-blue)', 'PS4 with two controllers', 'Fixes bugs and bicycles on weekends.'],
  ['Ngozi Adeyemi', 'Trust & Safety Lead', 'var(--teal)', 'Barely-used treadmill', 'Has visited every suggested meeting spot in Abuja.'],
  ['Ibrahim Musa', 'Head of Payments', 'var(--pink)', 'Leather office chair', 'Can explain escrow in under ten seconds.'],
  ['Funmi Ade', 'Product Designer', 'var(--orange)', 'Rattan armchair', 'Draws every screen on paper first.'],
  ['Emeka Nwosu', 'Community & Ops', 'var(--light-blue)', 'Mountain bike', 'Knows half the sellers in Wuse by name.'],
];

export const GWP_VALUES: [string, string, string, string][] = [
  ['lightning', 'var(--teal)', 'Move fast', 'We ship small improvements often. If it helps someone sell today, it goes live today.'],
  ['handshake', 'var(--pink)', 'Trust first', 'If a feature doesn’t make meeting a stranger feel safer, it doesn’t ship.'],
  ['chat-circle-text', 'var(--orange)', 'Say it plainly', 'We write like we talk. If something needs explaining, we redesign it.'],
  ['map-pin', 'var(--light-blue)', 'Stay local', 'We test features at real meetups in Abuja, with the people who use them.'],
  ['eye', 'var(--teal)', 'Be honest', 'You see every fee before you pay. The 24-hour timer is the only countdown you’ll find.'],
  ['ear', 'var(--pink)', 'Listen first', 'We talk to buyers and sellers before we build, and watch what they do after.'],
];

export const GWP_ROLES: [string, string, string][] = [['Senior mobile engineer', 'Engineering', 'Abuja · Hybrid'], ['Operations associate', 'Operations', 'Abuja · On-site'], ['Customer support lead', 'Support', 'Abuja · Hybrid']];

export interface StoryBody { q: string; dek: string; p: string[]; quote: [string, string] }
export const GWP_BODIES: Record<string, StoryBody> = {
  'news-waitlist': { q: '#e2f3ee', dek: 'Buyers and sellers in Abuja can now reserve their spot on Swipas ahead of launch.', p: ['Swipas is a local marketplace for secondhand items where every listing ends in 24 hours. Starting today, people in Abuja can join the waitlist on swipas.com and be among the first to buy and sell when the app goes live.', 'Waitlist members get early access in the order they sign up. Anyone who invites a friend moves up the list.', 'The first areas to go live will be Wuse 2, Maitama, Garki, Asokoro, Jabi, Gwarinpa, Utako and Wuye.'], quote: ['We wanted selling something to feel as quick as posting a photo. Twenty-four hours keeps every listing fresh.', 'Founder, Swipas'] },
  'news-escrow': { q: '#f6e7f1', dek: 'Payments now wait safely until the buyer has seen the item in person.', p: ['When a buyer pays on Swipas, the money is held by our licensed payment partner. It is only released to the seller once the buyer has inspected the item at the meetup and tapped Release.', 'If something isn’t as described, the buyer can open a dispute instead. Our team reviews the chat, photos and meetup details before deciding what happens to the funds.', 'If neither side acts within 24 hours of the meetup, payment is released to the seller automatically.'], quote: ['Cash at a meetup is stressful for both sides. Escrow means nobody has to carry money or take a risk.', 'Head of Payments, Swipas'] },
  'news-24h': { q: '#fbeee6', dek: 'A short timer keeps the feed fresh and helps people decide faster.', p: ['Most secondhand listings sit online for weeks after the item has gone. On Swipas, every listing closes 24 hours after it goes live.', 'Buyers know that everything they see is still available. Sellers get a clear moment to lower the price or relist once.'], quote: ['The timer is the product. It’s what makes the feed worth opening every day.', 'Head of Product, Swipas'] },
  'news-spots': { q: '#e4e9f8', dek: 'Swipas now suggests busy, public places to meet near both people.', p: ['When an offer is accepted, Swipas suggests a few meeting spots between the buyer and seller, such as malls, supermarkets and filling stations with good lighting and foot traffic.', 'Both people can see the spot, the time and each other’s rating before they leave home.'], quote: ['A good meeting spot does more for safety than any setting in the app.', 'Trust & Safety Lead, Swipas'] },
  'news-team': { q: '#edf5e4', dek: 'A small team in Abuja building a faster way to buy and sell secondhand locally.', p: ['Swipas started with a simple question: why does selling a used TV take three weeks and twenty phone calls?', 'The team brings together people from payments, logistics and consumer apps, and is hiring across engineering and operations.'], quote: ['We test every feature at real meetups before it ships.', 'Founder, Swipas'] },
  'news-safety': { q: '#fbf3df', dek: 'How we decide what can and can’t be sold on Swipas.', p: ['Our Prohibited items list covers weapons, drugs, counterfeits, stolen goods and other items that put people at risk or break Nigerian law.', 'Listings are checked automatically when they’re posted and reviewed by our team when reported. Repeat or serious breaks lead to suspension.'], quote: ['Clear rules make it easier for honest sellers and harder for everyone else.', 'Trust & Safety Lead, Swipas'] },
};

export interface LegalDoc { updated: string; summary: [string, string][]; sections: [string, string[]][] }
export const GWP_TERMS: LegalDoc = {
  updated: '1 November 2026',
  summary: [
    ['check-circle', 'You need to be 18 or older and use your real name.'],
    ['timer', 'Every listing ends 24 hours after it goes live. You can relist once.'],
    ['lock-simple', 'Your payment is held safely until you’ve checked the item and released it.'],
    ['prohibit', 'Items on our Prohibited items list can’t be sold.'],
  ],
  sections: [
    ['About these terms', ['These terms are an agreement between you and Swipas. They apply whenever you use the Swipas app or website to browse, buy or sell.', 'By creating an account you confirm that you have read these terms, our Privacy policy and our Prohibited items list.']],
    ['Your account', ['You must be at least 18 years old and able to enter a binding contract under Nigerian law.', 'Use your real name and a phone number you control. One person, one account. You are responsible for anything that happens under your account, so keep your login details private.']],
    ['Listing an item', ['You may only list items you own and have the right to sell. Photos must be of the actual item, and your description must be accurate, including any faults.', 'Every listing stays live for 24 hours. When the timer ends, the listing closes. You can relist an item once; after that it must be edited before it can go live again.', 'We may remove any listing that breaks these terms without notice.']],
    ['Making and accepting offers', ['An offer is a proposal to buy at a stated price. When a seller accepts an offer, both people agree to meet at the agreed time and place to complete the sale.', 'Either side may cancel before payment is placed in escrow. Repeated cancellations may limit your account.']],
    ['Payments and escrow', ['Buyers pay through Swipas. The money is held by our licensed payment partner and is not released to the seller until the buyer confirms the item is as described.', 'If the buyer does not release or dispute payment within 24 hours of the scheduled meetup, it is released to the seller automatically.', 'Do not pay or accept payment outside Swipas. Off-platform payments are not covered by escrow or our support.']],
    ['Meetups', ['Meet in a public place during daylight hours where possible. Swipas suggests meeting spots but does not supervise meetups and is not a party to the sale.', 'Read the Safety centre before your first meetup.']],
    ['Fees', ['Browsing and listing are free. A service fee is added to the buyer’s total at checkout and is shown before you pay. We will tell you before any fee changes take effect.']],
    ['Conduct', ['Do not harass, threaten or discriminate against other users, share someone else’s personal details, create fake listings or reviews, or try to get around our fees or escrow.']],
    ['Ratings', ['After a meetup, both people can leave a rating. Ratings must be honest and about the transaction. We may remove ratings that are abusive, irrelevant or made in exchange for something.']],
    ['Suspension and closure', ['We may suspend or close an account that breaks these terms, puts other users at risk, or is linked to fraud. You can close your account at any time from Settings, once any open transactions are complete.']],
    ['Our liability', ['Swipas provides the marketplace. We do not own, inspect or guarantee items listed by users. To the extent the law allows, we are not liable for indirect losses or for the conduct of other users. Nothing in these terms limits rights you have under the Federal Competition and Consumer Protection Act.']],
    ['Disputes', ['If something goes wrong, open a dispute from the order screen before releasing payment. Our team will review messages, photos and meetup details and decide how escrowed funds are handled.', 'These terms are governed by the laws of the Federal Republic of Nigeria.']],
    ['Changes to these terms', ['We will give you at least 14 days’ notice in the app before material changes take effect. If you keep using Swipas after that, the new terms apply.']],
    ['Contact', ['Questions about these terms: support@swipas.com, or write to Block 12, Police Estate, Karsana South, Karsana, Abuja.']],
  ],
};
export const GWP_PRIVACY: LegalDoc = {
  updated: '1 November 2026',
  summary: [
    ['eye-slash', 'Your phone number is never shown to other users.'],
    ['map-pin', 'We use your general area to show nearby listings. Never your exact address.'],
    ['currency-ngn', 'We never sell your personal data.'],
  ],
  sections: [
    ['Who we are', ['Swipas is the data controller for personal data collected through the Swipas app and website. We process personal data in line with the Nigeria Data Protection Act 2023.']],
    ['What we collect', ['Information you give us:', '•Name, phone number and email address|Profile photo, if you add one|Listings, photos, messages and offers|Ratings you give and receive', 'Information collected when you use Swipas:', '•Approximate location, when you allow it|Device type, app version and crash reports|Pages and listings you view, save or skip']],
    ['How we use it', ['•Run your account and show you listings nearby|Process payments and hold them in escrow|Keep the marketplace safe, including detecting fraud and prohibited items|Send transaction messages, such as offers and meetup reminders|Improve the app, using aggregated data where possible']],
    ['Location', ['We use your location to sort listings by distance and to suggest meeting spots. Other users see only the area you choose, such as “Wuse 2”, never your exact position. You can switch off location in your phone settings and pick an area manually instead.']],
    ['Who we share it with', ['We share the minimum needed to run Swipas:', '•Payment partners, to process and hold payments|Identity verification providers, when you verify your account|Cloud hosting and analytics providers, under contract|Law enforcement, when legally required', 'We do not sell personal data or share it with advertisers.']],
    ['How long we keep it', ['We keep account data while your account is open. Transaction records are kept for six years to meet financial record-keeping rules. Messages are deleted 12 months after a transaction closes unless they are part of an open dispute.']],
    ['Your rights', ['You can ask to access, correct, download or delete your personal data, object to certain processing, or withdraw consent. Most of these are available in Settings. For anything else, email support@swipas.com and we will reply within 30 days.', 'You can also complain to the Nigeria Data Protection Commission.']],
    ['Security', ['Data is encrypted in transit and at rest. Staff access is limited to people who need it for their role and is logged.']],
    ['Children', ['Swipas is for people aged 18 and over. We delete accounts we learn belong to anyone younger.']],
    ['Changes', ['If we make material changes to this policy we will tell you in the app before they take effect.']],
    ['Contact', ['Data protection officer: support@swipas.com, Block 12, Police Estate, Karsana South, Karsana, Abuja.']],
  ],
};
