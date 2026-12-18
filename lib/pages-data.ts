// Content for the info pages (About, Press, Safety centre, Prohibited items, Terms, Privacy, Policies).
// Legal pages and Prohibited items follow the Claude Design export of 16 Dec 2026 (dated 7 Dec).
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

export const GWP_BANNED: [string, string, string][] = [
  ['sword', 'Weapons', 'Firearms, ammunition, gun parts, explosives, fireworks, pepper spray, tasers, knives sold as weapons, and military or police equipment.'],
  ['pill', 'Drugs and medicines', 'Illegal drugs, controlled substances, paraphernalia, prescription-only and pharmacy medicines, codeine and tramadol products, unregistered herbal remedies and injectables.'],
  ['wine', 'Alcohol, tobacco and vapes', 'Alcoholic drinks, cigarettes, cigars, shisha, e-cigarettes and vape liquids.'],
  ['hand-grabbing', 'Stolen or unverifiable goods', 'Stolen items, items with removed or altered serial or IMEI numbers, blacklisted or iCloud- or Google-locked phones, and lost property.'],
  ['seal-warning', 'Counterfeits and pirated goods', 'Fake or replica branded goods, pirated software, films, music, games and books, and devices built to bypass copy protection.'],
  ['identification-card', 'Money, IDs and documents', 'Cash, foreign currency, crypto, gift cards, vouchers, bank cards, other people’s SIM cards, IDs, passports, licences, certificates, official uniforms and badges.'],
  ['at', 'Accounts and digital goods', 'Social media, game and streaming accounts or logins, followers and likes, and anyone’s personal data.'],
  ['flask', 'Hazardous materials', 'Filled gas cylinders, fuel, chemicals, pesticides, radioactive or flammable materials, and recalled products.'],
  ['first-aid-kit', 'Health and body', 'Human or animal body parts, blood, breast milk, used underwear, used cosmetics, contact lenses, and medical devices that need a licence.'],
  ['paw-print', 'Animals and wildlife', 'Live animals, endangered or protected species and their products, ivory and animal skins.'],
  ['eye-closed', 'Adult and offensive content', 'Pornography, sexual services, and items that promote hate, violence or terrorism.'],
  ['bowl-food', 'Perishable food', 'Home-cooked or perishable food, expired or unlabelled food, and baby formula past its date.'],
  ['car-profile', 'Vehicles and property', 'Cars, motorcycles and other titled vehicles, land, houses and rentals.'],
  ['briefcase', 'Services, jobs and money schemes', 'Services, jobs, loans, investments, lotteries, raffles and gambling. Swipas is for physical items only.'],
  ['broadcast', 'Licensed and government items', 'Items the law requires a licence to sell, government property, radio jammers, and surveillance or spy devices.'],
];

export const GWP_RESTRICTED: [string, string][] = [
  ['Phones and tablets', 'Add a photo showing the IMEI or serial number, so buyers can check it before they pay. The device must not be locked to another account.'],
  ['Baby car seats', 'Within the manufacturer’s expiry date and never in a crash.'],
  ['Cosmetics and skincare', 'Sealed and unused only.'],
  ['Packaged food', 'Factory-sealed, labelled and in date. No home-cooked or perishable food.'],
  ['Vehicle parts', 'Parts only. No airbags, and number plates and vehicle documents are prohibited.'],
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

/** Careers on the About page. While false, the role list is hidden and the page says there are no
 *  openings (the CV button stays). Set to true to show the roles below again. */
export const GWP_HIRING = false;
/** The team section on the About page. Set to true to show it again (the people are in GWP_TEAM). */
export const GWP_SHOW_TEAM = false;
export const GWP_ROLES: [string, string, string][] = [['Senior mobile engineer', 'Engineering', 'Abuja · Hybrid'], ['Operations associate', 'Operations', 'Abuja · On-site'], ['Customer support lead', 'Support', 'Abuja · Hybrid']];

/** A legal document. Paragraphs starting with • are bullet lists (items split by |), and
 *  {{label|page}} is a link to another info page (privacy, policies, prohibited, terms, safety).
 *  A section's optional third value starts a named group (the Policies page has three). */
export type LegalSection = [string, string[], string?];
export interface LegalDoc { updated: string; summary: [string, string][]; sections: LegalSection[] }
export const GWP_TERMS: LegalDoc = {
  updated: '17 December 2026',
  summary: [
    ['check-circle', 'You need to be 18 or older and use your real name.'],
    ['timer', 'Every listing ends 24 hours after it goes live. You can relist once.'],
    ['lock-simple', 'Your payment is held in escrow until you’ve checked the item and released it.'],
    ['prohibit', 'Items on our Prohibited items list can’t be sold.'],
  ],
  sections: [
    ['About these terms', ['These terms are an agreement between you and Atelier Studio (RC 10011621), the company that runs Swipas (“Swipas”, “we”, “us”). They apply whenever you use the Swipas app or website to browse, buy or sell.', 'They include our {{Privacy policy|privacy}}, our {{Policies|policies}} (Acceptable use, Shipping, and Returns and refunds) and our {{Prohibited items|prohibited}} list. By creating an account you confirm that you have read and accept all of them. If they conflict, these terms apply.']],
    ['Your account', ['You must be at least 18 years old and able to enter a binding contract under Nigerian law. Use your real name and a phone number you control. One person, one account, and you are responsible for anything that happens under it.', 'Our {{Acceptable use policy|policies}} sets out the full account, verification, listing and conduct rules.']],
    ['How Swipas works', ['Sellers list items for 24 hours. Buyers make offers, and when a seller accepts an offer both people agree to meet at the agreed time and place to complete the sale.', 'Swipas provides the marketplace only. We are not the buyer or seller, we do not own or inspect items, and we are not a party to the sale between users. Items are handed over in person, as our {{Shipping policy|policies}} explains.']],
    ['Payments and escrow', ['Buyers pay through Swipas. The money is held by our licensed escrow partner, not by Swipas, and is not released to the seller until the buyer confirms the item is as described.', 'If the buyer does not release or dispute payment within 24 hours of the scheduled meetup, it is released to the seller automatically. Refunds and disputes follow our {{Returns and refunds policy|policies}}.', 'Do not pay or accept payment outside Swipas. Off-platform payments are not covered by escrow, refunds, disputes or our support.']],
    ['Fees', ['Browsing and listing are free. When an item sells, Swipas charges the seller a service fee of 5% of the sale price, with a minimum of ₦200. The fee is taken from the payment when it is released, and unsold listings cost nothing.', 'Swipas Pro is an optional paid subscription. Its price is shown before you subscribe, and cancellations and refunds follow our {{Returns and refunds policy|policies}}. We will give you at least 14 days’ notice in the app before any fee change takes effect.']],
    ['Ratings', ['After a meetup, both people can leave a rating. Ratings must be honest and about the transaction. We may remove ratings that are abusive, irrelevant or made in exchange for something.']],
    ['Suspension and closure', ['We may remove listings, cancel transactions, hold payouts while we investigate, or suspend or close an account that breaks these terms or our policies, puts other users at risk, or is linked to fraud. You can close your account at any time from Settings, once any open transactions are complete.']],
    ['Our liability', ['We do not guarantee the quality, safety, legality or authenticity of items, the accuracy of listings, or that users will complete a sale. Meetups are arranged and attended at users’ own risk.', 'To the extent the law allows, Swipas is not liable for indirect or consequential losses, loss of profit, or losses caused by other users. Our total liability for any claim is limited to the fees Swipas earned from the transaction in question.', 'Nothing in these terms limits rights you have under the Federal Competition and Consumer Protection Act 2018 or any other law that cannot be excluded.']],
    ['Your responsibility to us', ['You agree to compensate Swipas for losses, claims and costs, including reasonable legal fees, caused by your breach of these terms or our policies, your listings, or your dealings with other users.']],
    ['Governing law and disputes with Swipas', ['These terms are governed by the laws of the Federal Republic of Nigeria. If you have a dispute with Swipas, contact us first so we can try to resolve it within 30 days.', 'If it is not resolved, either side may refer it to mediation, and then to arbitration in Lagos under the Arbitration and Mediation Act 2023, before a single arbitrator. This does not stop either side from seeking urgent relief from a court, or stop you from complaining to a regulator.']],
    ['Changes to these terms', ['We will give you at least 14 days’ notice in the app before material changes take effect, unless the law or a safety issue requires a faster change. If you keep using Swipas after that, the new terms apply.']],
    ['General', ['•If any part of these terms is found unenforceable, the rest still applies.|If we do not enforce a term straight away, we can still enforce it later.|You may not transfer your rights under these terms. Swipas may transfer them as part of a merger, sale or reorganisation.|Records kept in the Swipas app, including chats, offers, payment and release records, may be used as evidence of what was agreed.']],
    ['Contact', ['Questions about these terms, support and disputes: support@swipas.com.']],
  ],
};
export const GWP_POLICIES: LegalDoc = {
  updated: '18 December 2026',
  summary: [
    ['prohibit', 'List only items you own, describe them honestly, and follow our Prohibited items list.'],
    ['map-pin', 'Swipas doesn’t ship. Every sale is handed over at an in-person meetup.'],
    ['arrow-counter-clockwise', 'Check the item before you release payment. Once released, the sale is final.'],
    ['crown-simple', 'Cancel Swipas Pro any time. Payments aren’t refunded, except duplicate or failed charges.'],
  ],
  sections: [
    ['Who can use Swipas', ['•You must be at least 18 and able to enter a binding contract under Nigerian law.|Use your real name and a Nigerian phone number you control. One person may hold one account.|Keep your login details private. You are responsible for everything done through your account.|Accounts may not be sold, transferred or shared.'], 'Acceptable use'],
    ['Verifying your identity', ['To list higher-value items, receive payouts or unlock some features, you must verify your identity with a valid government ID (NIN slip or card, FRSC driver’s licence, Permanent Voter’s Card or international passport) and a live selfie. We check these through a licensed identity verification partner.', 'Payouts are made only to a Nigerian bank account in the verified account holder’s own name. We may ask for more information at any time, and may refuse, limit or close an account we cannot verify.']],
    ['Listing rules', ['•List only items you own and have the legal right to sell.|Use photos of the actual item. Stock images, other people’s photos and edited photos that hide faults are not allowed.|Describe the item accurately, including its condition, faults, missing parts and whether it is genuine.|Price items at ₦2,000 or more, and honour the price if a buyer accepts it.|One item, or one set sold together, per listing. No duplicate listings.|Do not put phone numbers, bank details, links or social media handles in listings, photos or chats.']],
    ['Conduct', ['You must not:', '•Commit or attempt fraud, including fake listings, fake payment alerts, bait-and-switch, or taking payment for items you don’t have.|Impersonate anyone, or use someone else’s ID, photos, bank account or phone number.|Harass, threaten, abuse or discriminate against any user, or share their personal details without permission.|Post fake reviews or ratings, or trade ratings for anything.|Ask anyone to pay outside Swipas, or try to avoid Swipas fees or escrow.|Use bots, scrapers or automated tools, or access systems, data or accounts you’re not authorised to access.|Upload malware, spam, or content that is unlawful, sexually explicit, violent or hateful.|Use Swipas for money laundering, terrorist financing or to move the proceeds of crime.']],
    ['Prohibited items', ['Items on our {{Prohibited items|prohibited}} list can’t be listed, sold or bought on Swipas, even if they are free or part of a bundle. Anything illegal under Nigerian law is prohibited even if it isn’t on the list.', 'We may also remove items that are legal but unsafe, misleading, or against the spirit of a secondhand marketplace.']],
    ['Enforcement', ['If we believe you have broken this policy or the law, we may, without notice:', '•Remove listings, messages, photos or ratings.|Cancel transactions and refund buyers from escrow.|Hold payouts while we investigate, for as long as is reasonably needed.|Limit, suspend or permanently close your account and any linked accounts.|Report activity to the Nigeria Police Force, the EFCC, the NFIU, the FCCPC or another authority, and share information with them where the law requires or allows.', 'You can appeal a decision by emailing support@swipas.com within 14 days.']],
    ['Reporting', ['Report a listing, user or message from the app, or email support@swipas.com. If a listing infringes your trademark or copyright, send us the listing link, proof of your rights and your contact details. In an emergency, contact the police first.']],
    ['How handover works', ['Swipas does not ship items. Every sale is completed in person at a meetup agreed in the app. Swipas does not collect, store, carry or deliver items, and does not provide or insure courier services.', '•The seller accepts an offer and the buyer pays through Swipas. The payment is held in escrow.|Buyer and seller agree a meetup time and place in the app. Swipas suggests public spots near both people.|At the meetup, the buyer inspects and tests the item before taking it.|If it’s as described, the buyer releases payment. If not, the buyer declines it and opens a dispute before releasing payment.'], 'Shipping'],
    ['Meetup rules', ['•Meet only after the app shows payment held in escrow. Never hand over an item because of a transfer screenshot, SMS or email alert.|Meet in a busy public place during daylight hours where possible, and bring someone with you for high-value items.|Going to someone’s home, or inviting them to yours, is your choice and your risk. Agree it clearly in the chat first.|Turn up on time. Repeated no-shows or late cancellations may limit your account.|Keep all communication in the Swipas chat, so there is a record if something goes wrong.']],
    ['Large and bulky items', ['For furniture, appliances, air conditioners and similar items, the listing should say whether the buyer must arrange collection, transport or removal. Unless the listing or chat says otherwise, the buyer arranges and pays for transport and any installation or removal.']],
    ['Third-party delivery', ['If users choose a courier, rider or delivery company, they do so at their own risk. Escrow protection applies only when the buyer inspects the item and releases payment in the app. Swipas is not liable for loss, damage, delay or theft caused by any delivery service users arrange.']],
    ['Where Swipas operates', ['Swipas is available in Nigeria only. Listings are shown to buyers nearby, based on the area each user chooses. We do not support cross-border sales.']],
    ['When you get a full refund', ['The buyer checks the item at the meetup before releasing payment. Before release, the buyer gets a full refund when:', '•The seller cancels after the buyer has paid. The refund starts automatically within 24 hours.|The seller doesn’t turn up and doesn’t rearrange within 24 hours of the agreed meetup. The refund starts within 24 hours of the buyer reporting it.|The item is materially different from the listing: wrong item, undisclosed fault, missing parts, not working when the listing said it works, or counterfeit. The buyer declines it and opens a dispute; if we decide in the buyer’s favour, the refund is made within 5 business days.|Swipas removes the listing or cancels the transaction for a policy breach. The refund starts within 24 hours.'], 'Returns and refunds'],
    ['How refunds are paid', ['Refunds are paid by our escrow partner, PayScrow, into the buyer’s PayScrow wallet, not back to the card or bank account used to pay. The buyer can withdraw it to their own bank account at no charge, for amounts of ₦1,000 or more. Buyers pay nothing for a refund, and sellers pay no Swipas fee on a refunded sale.']],
    ['When a refund isn’t available', ['Once payment is released, the sale is final and Swipas does not process returns. A refund is also not available when:', '•The buyer changes their mind about an item that matches its listing.|The fault was described in the listing, or was easy to see at the meetup.|The item was damaged, altered or used after the handover.|The buyer paid, or was paid, outside Swipas.|The buyer cancels after paying without a valid reason. We may refund at our discretion, and repeated cancellations may limit the account.']],
    ['Automatic release', ['If the buyer does not release payment or open a dispute within 24 hours after the scheduled meetup, the payment is released to the seller automatically. Buyers who can’t attend must rearrange or cancel in the app before the meetup starts.']],
    ['Disputes', ['•Open a dispute from the order screen before releasing payment, and say what is wrong.|Both people can add photos, videos and messages within 48 hours. The money stays in escrow until the dispute is decided.|Our team reviews the listing, chat history, meetup details and evidence, and aims to decide within 5 business days.|We decide whether the money goes to the seller, is refunded to the buyer, or is split. Our escrow partner then carries out that decision.', 'Our decision settles how the escrowed money is handled. It does not stop either person from using their rights under Nigerian law, including a complaint to the FCCPC. Giving false evidence or misusing disputes may lead to account closure.']],
    ['Swipas Pro subscriptions', ['Swipas Pro is paid directly to Swipas through our payment processor, Paystack. It is separate from marketplace payments, which are held in escrow by our licensed escrow partner.', '•You can cancel Pro at any time from your account settings. Pro stays active until the end of the period you have already paid for, and does not renew after that.|Free month with a welcome code: you add a card, which we check with a ₦50 charge and refund straight away. When the free month ends, the card is charged the monthly Pro price automatically, and Pro renews every month until you cancel. We email you at least 3 days before that first charge, and you are not charged if you cancel before the free month ends.|Welcome codes are personal to your account, work once, and expire 30 days after we email them.|Pro payments, including 3- and 6-month plans, are non-refundable, including for any unused part of a period.|If you are charged twice for the same period, or charged for a payment that failed or was not completed, we refund the extra or failed charge in full to your original payment method.|To report a billing problem, email support@swipas.com with the date and amount of the charge. We aim to respond within 5 business days.', 'Nothing in this section limits rights you have under the Federal Competition and Consumer Protection Act 2018.']],
    ['Sellers’ responsibilities', ['•Describe every fault, and show it in the photos.|Bring the exact item listed, with any accessories, chargers or boxes the listing mentions.|Let the buyer test electronics and appliances at the meetup where it is safe to do so.|If a dispute is decided against you, the item stays with you, or you collect it back if the buyer has it.']],
  ],
};export const GWP_PRIVACY: LegalDoc = {
  updated: '16 December 2026',
  summary: [
    ['eye-slash', 'Your phone number is never shown to other users.'],
    ['map-pin', 'We use your general area to show nearby listings. Never your exact address.'],
    ['currency-ngn', 'We never sell your personal data.'],
  ],
  sections: [
    ['Who we are', ['Atelier Studio (RC 10011621), which runs Swipas, is the data controller for personal data collected through the Swipas app and website. We process personal data in line with the Nigeria Data Protection Act 2023.']],
    ['What we collect', ['Information you give us:', '•Name, phone number and email address|Profile photo, if you add one|Listings, photos, messages and offers|Ratings you give and receive', 'Information collected when you use Swipas:', '•Approximate location, when you allow it|Device type, app version and crash reports|Pages and listings you view, save or skip']],
    ['How we use it', ['•Run your account and show you listings nearby|Process payments and hold them in escrow|Keep the marketplace safe, including detecting fraud and prohibited items|Send transaction messages, such as offers and meetup reminders|Improve the app, using aggregated data where possible']],
    ['Location', ['We use your location to sort listings by distance and to suggest meeting spots. Other users see only the area you choose, such as “Wuse 2”, never your exact position. You can switch off location in your phone settings and pick an area manually instead.']],
    ['List your item (before launch)', ['If you fill in the form at swipas.com/list-your-item, we collect your first name, email, optional WhatsApp number, city and area, how you heard about Swipas, and the items you would sell. We use it to email you when Swipas launches and to send occasional news about Swipas, which you agree to on the form. Only a small number of senior Swipas staff can see it. Every email has an unsubscribe link. We delete these details 12 months after launch, or sooner if you ask at support@swipas.com.']],
    ['Who we share it with', ['We share the minimum needed to run Swipas:', '•Payment partners, to process and hold payments|Identity verification providers, when you verify your account|Cloud hosting and analytics providers, under contract|Law enforcement, when legally required', 'We do not sell personal data or share it with advertisers.']],
    ['How long we keep it', ['We keep account data while your account is open. Transaction records are kept for six years to meet financial record-keeping rules. Messages are deleted 12 months after a transaction closes unless they are part of an open dispute.']],
    ['Your rights', ['You can ask to access, correct, download or delete your personal data, object to certain processing, or withdraw consent. Most of these are available in Settings. For anything else, email support@swipas.com and we will reply within 30 days.', 'You can also complain to the Nigeria Data Protection Commission.']],
    ['Security', ['Data is encrypted in transit and at rest. Staff access is limited to people who need it for their role and is logged.']],
    ['Children', ['Swipas is for people aged 18 and over. We delete accounts we learn belong to anyone younger.']],
    ['Changes', ['If we make material changes to this policy we will tell you in the app before they take effect.']],
    ['Contact', ['Questions about your data or this policy: support@swipas.com.']],
  ],
};
