// English: the master copy of every piece of website text. Other languages copy this shape.
import { GWP_BANNED, GWP_BODIES, GWP_BOILER, GWP_NEWS, GWP_PRIVACY, GWP_RESTRICTED, GWP_ROLES, GWP_TEAM, GWP_TERMS, GWP_VALUES } from '../pages-data';
import { GW_CH } from '../site';

export const en = {
  nav: { how: 'How it works', sell: 'Sell', join: 'Join waitlist', start: 'Start swiping', language: 'Language' },
  home: {
    /** Hero headline, one line each. The last line never wraps. */
    h1: ['Nearby', 'secondhand', 'deals in 24hrs'],
    lede: 'Swipe secondhand deals nearby. Every listing ends in 24 hours.',
    how: 'How it works',
    cue: 'Scroll to explore',
    ch: GW_CH,
    liveH: 'Start swiping.', liveP: 'New secondhand listings every day. Each one gone in 24 hours.',
    soundOn: 'Sound on', soundOff: 'Sound off', mute: 'Mute swipe sounds', unmute: 'Turn on swipe sounds',
    /** "Neighbours are talking": example stories (see GW_VOICES in lib/site.ts). */
    vo: {
      h: 'Neighbours are talking.',
      p: 'Examples of how buying and selling secondhand on Swipas works. Swipe right if it helps, left for the next one.',
      filter: 'Filter by platform', all: 'All',
      helpful: (n: number) => `${n} ${n === 1 ? 'story' : 'stories'} you found helpful`,
      count: (a: number, b: number) => `${a} of ${b}`,
      next: 'Next story', yes: 'Helpful',
      aria: 'Example stories. Use the left and right arrow keys to swipe.',
      soldIn: (h: number) => `Sold in ${h} hrs`,
      away: (km: number) => `Bought ${km} km away`,
      story: (sold: boolean): string => (sold ? 'Example seller story' : 'Example buyer story'),
      cards: [
        { t: 'Posted my sneakers at 9am and a girl from Wuse 2 picked them up before lunch. 24 hours is more than enough.', item: 'White court sneakers' },
        { t: 'Swiped right on a TV in Utako, met at the mall, checked it worked, then released payment. Easiest thing I have bought online.', item: 'LG 50" 4K TV' },
        { t: 'Cleared four pairs of clogs in one weekend. Buyers came to me. No more posting in five WhatsApp groups.', item: 'Suede Boston clogs' },
        { t: 'Got an inverter AC from a seller 2 km away. The money sat in the app until I inspected it at pickup. That is what sold me.', item: 'Hisense 1.5 HP AC' },
        { t: 'Moving out of Gwarinpa and the washer had to go. Listed it at night, sold it the next afternoon.', item: 'Samsung washer dryer' },
        { t: 'I open Swipas every morning to see what is new nearby. Today it was navy slides for 18k, ten minutes from my house.', item: 'Navy slides, UK 9' },
      ],
    },
  },
  dl: { appleK: 'Download on the', apple: 'App Store', googleK: 'Get it on', google: 'Google Play', soon: 'Apps coming soon', soonK: 'Coming soon to' },
  wl: {
    h: 'Be first to swipe.',
    p: 'Swipas launches soon. Join the waitlist and we’ll tell you the day it goes live.',
    name: 'Full name', namePh: 'Ada Okafor', email: 'Email', emailPh: 'you@example.com',
    iWant: 'I want to', roles: { Buy: 'Buy', Sell: 'Sell', Both: 'Both' },
    join: 'Join waitlist', joining: 'Joining…', note: 'No spam. One email when we launch.',
    dup: 'This email is already on the waitlist.',
    errName: 'Enter your full name.', errLetters: 'Use letters only.', errFull: 'Add your first and last name.',
    errEmail: 'Enter your email.', errEmailBad: 'Check your email address.',
    errCap: 'Pull the heart back to confirm you’re human.',
    errServer: 'Something went wrong on our side. Please try again in a moment.',
    doneH: (first: string) => `You’re on the list, ${first}.`,
    doneP: (email: string) => `We’ll email ${email} when Swipas opens.`,
    dupH: (first: string) => `You’re already on the list, ${first}.`,
    dupP: (email: string) => `${email} joined the waitlist earlier. We’ll email you when Swipas opens, so there’s nothing else to do.`,
    other: 'Use a different email',
    cap: {
      locked: 'Fill in your name and email to unlock', ok: 'Human confirmed. Nice shot.',
      fail: 'Too quick. Pull back slower', idle: 'Pull the heart back and let go',
      aria: 'Pull the heart back and let go to prove you’re human',
    },
  },
  foot: {
    tag: 'Connecting secondhand buyers and sellers near you',
    copy: '© Swipas, 2026. All rights reserved.',
    address: ['Block 12, Police Estate,', 'Karsana South, Karsana, Abuja.'],
    links: { about: 'About', press: 'Press', safety: 'Safety centre', prohibited: 'Prohibited items', terms: 'Terms', privacy: 'Privacy' },
  },
  common: { readStory: 'Read story', allNews: 'All news', moreNews: 'More news', latest: 'Latest news', showMore: 'Show more news', showLess: 'Show less', minRead: (n: number) => `${n} min read`, lastUpdated: (d: string) => `Last updated ${d}` },
  press: {
    title: 'Press', lede: 'News, brand assets and contacts for journalists writing about Swipas.',
    mediaH: 'Media enquiries', mediaP: 'We reply to press requests within one working day.',
    brandH: 'Brand assets', brandP: 'Use the logo as supplied. Don’t recolour, stretch or add effects.',
    logoDark: 'Logo, dark', logoDarkD: 'For light backgrounds · SVG', logoLight: 'Logo, light', logoLightD: 'For dark backgrounds · SVG', download: 'Download',
    writingH: 'Writing about Swipas?', writingP: 'Get quotes, images and background from our press team.',
    copyLink: 'Copy link', copied: 'Copied', shareX: 'Share on X', shareLi: 'Share on LinkedIn', shareWa: 'Share on WhatsApp', share: 'Share',
  },
  safety: {
    title: 'Safety centre', lede: 'How to buy and sell safely on Swipas, and what we do to protect you.',
    builtH: 'Built in to every deal', builtP: 'These protections are on for everyone. You don’t need to set anything up.',
    built: [
      ['Escrow payments', 'Your money waits with our payment partner until you’ve seen the item and release it.'],
      ['Private numbers', 'Chat and arrange meetups in the app. Your phone number is never shown.'],
      ['Verified profiles', 'Sellers confirm their phone number and ID before they can receive payment.'],
      ['Two-way ratings', 'Buyers and sellers rate each other after every meetup, so you know who you’re meeting.'],
    ],
    checkH: 'Meetup checklist', checkP: 'Most meetups are quick and friendly. A few habits keep them that way.',
    check: [
      ['Before you meet', ['Check the seller’s rating and reviews', 'Keep all messages in the Swipas chat', 'Pick a suggested public meeting spot', 'Tell a friend where you’re going']],
      ['At the meetup', ['Meet in daylight, somewhere busy', 'Inspect the item fully before releasing payment', 'Test electronics with power if you can', 'Leave if anything feels wrong']],
      ['Paying', ['Only pay through the Swipas app', 'Release payment once you’re happy', 'Open a dispute instead of releasing if it’s not as described']],
    ] as [string, string[]][],
    scamH: 'Spot a scam', scamP: 'If you see any of these, stop and report the user.',
    scams: [
      ['Asks to pay outside the app', 'Bank transfers, cash deposits or payment links sent in chat are not protected by escrow.'],
      ['Wants to move to WhatsApp', 'Keeping chat in Swipas means we can see what was agreed if there’s a dispute.'],
      ['Price far below similar items', 'Compare with the nearby price range shown on the listing.'],
      ['Pressure to decide fast', 'The 24-hour timer is the only deadline. Anyone pushing harder is a warning sign.'],
      ['Sends a “courier” instead', 'Swipas is for in-person meetups. Don’t pay for delivery arranged by the seller.'],
    ],
    sosH: 'In an emergency', sosP: 'If you feel unsafe at a meetup, leave and call the national emergency line. Then report the user in the app.', sosCall: 'Call 112',
    reportH: 'Report a problem', reportP: 'Tap the flag on any listing or profile, or email us. Our safety team reviews every report.', reportBtn: 'Contact safety team',
  },
  prohibited: {
    title: 'Prohibited items', lede: 'What you can’t sell on Swipas. These rules keep buyers safe and keep us within Nigerian law.', updated: '1 November 2026',
    noH: 'Not allowed', noP: 'Listings in these categories are removed automatically or by our review team.',
    condH: 'Allowed with conditions', condP: 'You can list these if the listing meets the condition shown.',
    ifH: 'If you list a prohibited item', ifP: 'Most people break a rule by mistake. We handle it step by step.',
    steps: [
      ['Listing removed', 'We take it down and tell you which rule it broke.'],
      ['Warning', 'A second removal adds a warning to your account.'],
      ['Suspension', 'Repeat or serious breaks, like weapons or stolen goods, lead to suspension and may be reported to the police.'],
    ],
    seenH: 'Seen something that shouldn’t be here?', seenP: 'Tap the flag on the listing, or send us the link.', seenBtn: 'Report a listing',
  },
  about: {
    title: 'About Swipas', lede: 'A local marketplace where every listing ends in 24 hours.',
    whatH: 'Buy and sell nearby, in 24 hours',
    valuesH: 'Core values', valuesP: 'What guides every decision we make, from a button label to a payment rule.',
    teamH: 'Meet the Mavericks', teamP: 'Tap a card to see the best thing each of us has found on Swipas.',
    bestFind: 'Best Swipas find', tapFlip: 'Tap to flip',
    joinH: 'Join us', joinP: 'We’re hiring. Don’t see your role? Send us a note anyway.',
  },
  legal: {
    termsTitle: 'Terms of use', privacyTitle: 'Privacy policy',
    termsLede: 'The rules for buying and selling on Swipas.', privacyLede: 'What we collect, why we collect it, and the choices you have.',
    tabTerms: 'Terms', tabPrivacy: 'Privacy', short: 'The short version', contents: 'Contents',
  },
  content: {
    boiler: GWP_BOILER, news: GWP_NEWS, banned: GWP_BANNED, restricted: GWP_RESTRICTED, team: GWP_TEAM,
    values: GWP_VALUES, roles: GWP_ROLES, bodies: GWP_BODIES, terms: GWP_TERMS, privacy: GWP_PRIVACY,
  },
};

export type Dict = typeof en;
