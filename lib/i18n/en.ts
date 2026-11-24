// English: the master copy of every piece of website text. Other languages copy this shape.
import { GWP_BANNED, GWP_BOILER, GWP_PRIVACY, GWP_RESTRICTED, GWP_ROLES, GWP_TEAM, GWP_TERMS, GWP_VALUES } from '../pages-data';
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
  notFound: { h1: 'This page’s 24 hours are up.', sub: 'The link may be old, or the item already found a new owner. There’s plenty more live near you.', back: 'Back home', left: 'left', expired: 'Expired', sold: 'Sold' },
  common: { readStory: 'Read story', allNews: 'All news', moreNews: 'More news', latest: 'Latest news', showMore: 'See all stories', showLess: 'Show fewer stories', minRead: (n: number) => `${n} min read`, lastUpdated: (d: string) => `Last updated ${d}` },
  press: {
    title: 'Press', lede: 'Covering Swipas? Find our latest news, logos and a direct line to the team here.',
    mediaH: 'Talk to the team', mediaP: 'Interviews, quotes or data for your story. We reply within one working day.', mediaBtn: 'Email the press team', none: 'No stories yet. Check back soon.',
    brandH: 'Logos', brandP: 'Download the Swipas logo for your article. Please use it as it is: no new colours, stretching or effects.',
    logoDark: 'Logo, dark', logoDarkD: 'For light backgrounds · SVG', logoLight: 'Logo, light', logoLightD: 'For dark backgrounds · SVG', download: 'Download SVG',
    writingH: 'Writing about Swipas?', writingP: 'Get quotes, images and background from our press team.',
    copyLink: 'Copy link', copied: 'Copied', shareX: 'Share on X', shareLi: 'Share on LinkedIn', shareWa: 'Share on WhatsApp', share: 'Share',
  },
  safety: {
    title: 'Safety centre', lede: 'Meet, check and pay with confidence. Here’s how Swipas protects every deal, and what you can do to stay safe.',
    builtH: 'Protected from the first message', builtP: 'Every account gets these protections automatically. There’s nothing to switch on.',
    built: [
      ['Pay only when you’re happy', 'Your money is held safely until you’ve checked the item in person and tapped Release.'],
      ['Your number stays private', 'Chat, agree a price and plan the meetup in the app. Nobody sees your phone number.'],
      ['Sellers are verified', 'Every seller confirms their phone number and ID before they can be paid.'],
      ['Ratings both ways', 'Buyers and sellers rate each other after every meetup, so you know who you’re meeting before you go.'],
    ],
    checkH: 'Your meetup checklist', checkP: 'Most meetups take ten minutes and go smoothly. These habits keep it that way.',
    check: [
      ['Before you meet', ['Read the seller’s rating and reviews', 'Keep every message in Swipas chat', 'Choose one of our suggested public spots', 'Tell a friend where you’re going']],
      ['At the meetup', ['Meet in daylight, somewhere busy', 'Check the item fully before you release payment', 'Switch electronics on and test them', 'Walk away if anything feels wrong']],
      ['Paying', ['Pay only through the Swipas app', 'Release payment once you’re happy', 'Not as described? Open a dispute instead']],
    ] as [string, string[]][],
    scamH: 'Five signs of a scam', scamP: 'See one of these? Stop chatting and report the user. It takes ten seconds.',
    scams: [
      ['They ask you to pay outside the app', 'Bank transfers, cash deposits and payment links sent in chat aren’t protected. Only Swipas payments are.'],
      ['They want to move to WhatsApp', 'If chat stays in Swipas, we can see what was agreed when you need help.'],
      ['The price is too good to be true', 'Compare it with the nearby price range shown on every listing.'],
      ['They rush you', 'The 24-hour timer is the only deadline. Anyone pushing harder is a red flag.'],
      ['They offer to send a courier', 'Swipas deals happen face to face. Never pay for delivery a seller arranges.'],
    ],
    sosH: 'Feel unsafe?', sosP: 'Leave right away and call 112, the national emergency line. Then report the user in the app.', sosCall: 'Call 112',
    reportH: 'Something not right?', reportP: 'Tap the flag on any listing or profile, or email us. A real person on our safety team reviews every report.', reportBtn: 'Report a problem',
  },
  prohibited: {
    title: 'Prohibited items', lede: 'A quick guide to what can’t be sold on Swipas, so your listing goes live first time. These rules keep buyers safe and follow Nigerian law.', updated: '1 November 2026',
    noH: 'Never allowed', noP: 'Listings in these categories are taken down, either automatically or by our review team.',
    condH: 'Allowed, with conditions', condP: 'You can sell these as long as your listing meets the condition next to each one.',
    ifH: 'What happens if you break a rule', ifP: 'Most people get it wrong by accident, so we start with a heads-up, not a ban.',
    steps: [
      ['We remove the listing', 'You get a message explaining which rule it broke.'],
      ['You get a warning', 'A second removal adds a warning to your account.'],
      ['Your account is suspended', 'Repeat breaks, or serious ones like weapons or stolen goods, lead to suspension and may be reported to the police.'],
    ],
    seenH: 'Spotted a listing that breaks the rules?', seenP: 'Tap the flag on it, or send us the link. We’ll take it from there.', seenBtn: 'Report a listing',
  },
  about: {
    title: 'About Swipas', lede: 'We help neighbours sell secondhand items to someone nearby who needs them, in a day, not a month.',
    whatH: 'Buy and sell secondhand nearby, in 24 hours', whatP: 'Selling secondhand used to mean weeks of calls and no-shows. Swipas makes it quick: every listing lasts 24 hours, so what you see is still for sale.',
    valuesH: 'Core values', valuesP: 'Six rules we check every decision against, from a button label to how payments work.',
    teamH: 'Meet the Mavericks', teamP: 'The people building Swipas. Tap a card to see the best deal each of us has found on it.',
    bestFind: 'Best Swipas find', tapFlip: 'Tap to flip',
    joinH: 'Join us', joinP: 'Help us make selling secondhand locally as easy as posting a photo. Don’t see your role? Tell us what you’d bring.', joinNone: 'We don’t have any open roles right now. If you’d like to help make selling secondhand locally as easy as posting a photo, send us your CV and tell us what you’d bring.', cvBtn: 'Send us your CV',
  },
  legal: {
    termsTitle: 'Terms of use', privacyTitle: 'Privacy policy',
    termsLede: 'The agreement between you and Swipas when you buy or sell. Start with the short version below.', privacyLede: 'What we collect, why we need it, and how you stay in control of your data.',
    tabTerms: 'Terms', tabPrivacy: 'Privacy', short: 'The short version', contents: 'Contents',
  },
  content: {
    boiler: GWP_BOILER, banned: GWP_BANNED, restricted: GWP_RESTRICTED, team: GWP_TEAM,
    values: GWP_VALUES, roles: GWP_ROLES, terms: GWP_TERMS, privacy: GWP_PRIVACY,
  },
};

export type Dict = typeof en;
