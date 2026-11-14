'use client';
// The info pages: Press, Safety centre, Prohibited items and About.
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { Button } from '../ds';
import { GwpCard, GwpHead, GwpPh, storyHref } from './parts';
import { GWP_BANNED, GWP_BODIES, GWP_BOILER, GWP_NEWS, GWP_RESTRICTED, GWP_ROLES, GWP_TEAM, GWP_TINTS, GWP_VALUES } from '@/lib/pages-data';

const mail = (to: string) => () => { location.href = 'mailto:' + to; };

/** One news card (used on Press and under each story). */
export function GwpStoryCard({ n, lead }: { n: (typeof GWP_NEWS)[number]; lead?: boolean }) {
  const [d, t, tag, ic, c, id] = n;
  return (
    <Link href={storyHref(id)} className={'gwp-story' + (lead ? ' lead' : '')}>
      <div className="gwp-story-img">
        <GwpPh bg={GWP_BODIES[id]?.q || '#f1f2f6'} icon={ic} color={c} />
        <span className="gwp-story-tag" style={{ background: c }}><i className={'ph-fill ph-' + ic}></i>{tag}</span>
      </div>
      <div className="gwp-story-body">
        <time>{d}</time>
        <h4>{t}</h4>
        <span className="gwp-story-go">Read story<i className="ph-bold ph-arrow-right"></i></span>
      </div>
    </Link>
  );
}

export function GwpPress() {
  const [more, setMore] = useState(false);
  return (
    <>
      <GwpHead look="press" title="Press" lede="News, brand assets and contacts for journalists writing about Swipas." />
      <section className="gwp-sec"><div className="gwp-wrap">
        <div className="gwp-cta">
          <div><h3>Media enquiries</h3><p>We reply to press requests within one working day.</p></div>
          <Button variant="dark" icon={<i className="ph ph-envelope-simple" style={{ fontSize: 20 }}></i>} onClick={mail('support@swipas.com')}>support@swipas.com</Button>
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <div className="gwp-news-head"><h2 className="gwp-h2" style={{ margin: 0 }}>Latest news</h2></div>
        <div className="gwp-news">
          {GWP_NEWS.slice(0, more ? GWP_NEWS.length : 4).map((n, i) => <GwpStoryCard key={n[5]} n={n} lead={i === 0} />)}
        </div>
        {GWP_NEWS.length > 4 && (
          <div className="gwp-news-more">
            <Button variant="outline-light" iconRight={<i className={'ph-bold ph-caret-' + (more ? 'up' : 'down')} style={{ fontSize: 14 }}></i>} onClick={() => setMore((m) => !m)}>{more ? 'Show less' : 'Show more news'}</Button>
          </div>
        )}
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">Brand assets</h2>
        <p className="gwp-sub">Use the logo as supplied. Don’t recolour, stretch or add effects.</p>
        <div className="gwp-grid two">
          {[['', '/assets/swipas-logo.svg', 'Logo, dark', 'For light backgrounds · SVG', 'swipas-logo.svg'], ['k', '/assets/swipas-logo-white.svg', 'Logo, light', 'For dark backgrounds · SVG', 'swipas-logo-white.svg']].map(([c, src, n, d, file]) => (
            <div key={n} className="gwp-asset">
              <div className={'gwp-logo ' + c}><img src={src} alt={'Swipas ' + n} /></div>
              <div className="gwp-asset-f">
                <span>{n}<small>{d}</small></span>
                <a href={src} download={file} style={{ textDecoration: 'none' }} tabIndex={-1}>
                  <Button variant="soft" size="sm" icon={<i className="ph ph-download-simple" style={{ fontSize: 16 }}></i>}>Download</Button>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div></section>
    </>
  );
}

export function GwpSafety() {
  return (
    <>
      <GwpHead look="safety" title="Safety centre" lede="How to buy and sell safely on Swipas, and what we do to protect you." />
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">Built in to every deal</h2>
        <p className="gwp-sub">These protections are on for everyone. You don’t need to set anything up.</p>
        <div className="gwp-grid">
          <GwpCard tint={GWP_TINTS[0]} icon="lock-simple" title="Escrow payments" body="Your money waits with our payment partner until you’ve seen the item and release it." />
          <GwpCard tint={GWP_TINTS[1]} icon="eye-slash" title="Private numbers" body="Chat and arrange meetups in the app. Your phone number is never shown." />
          <GwpCard tint={GWP_TINTS[2]} icon="identification-badge" title="Verified profiles" body="Sellers confirm their phone number and ID before they can receive payment." />
          <GwpCard tint={GWP_TINTS[3]} icon="star" title="Two-way ratings" body="Buyers and sellers rate each other after every meetup, so you know who you’re meeting." />
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">Meetup checklist</h2>
        <p className="gwp-sub">Most meetups are quick and friendly. A few habits keep them that way.</p>
        <div className="gwp-grid">
          <GwpCard tint={GWP_TINTS[0]} icon="calendar-check" title="Before you meet" items={['Check the seller’s rating and reviews', 'Keep all messages in the Swipas chat', 'Pick a suggested public meeting spot', 'Tell a friend where you’re going']} />
          <GwpCard tint={GWP_TINTS[1]} icon="map-pin-area" title="At the meetup" items={['Meet in daylight, somewhere busy', 'Inspect the item fully before releasing payment', 'Test electronics with power if you can', 'Leave if anything feels wrong']} />
          <GwpCard tint={GWP_TINTS[2]} icon="credit-card" title="Paying" items={['Only pay through the Swipas app', 'Release payment once you’re happy', 'Open a dispute instead of releasing if it’s not as described']} />
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">Spot a scam</h2>
        <p className="gwp-sub">If you see any of these, stop and report the user.</p>
        <div className="gwp-rows">
          {[
            ['Asks to pay outside the app', 'Bank transfers, cash deposits or payment links sent in chat are not protected by escrow.'],
            ['Wants to move to WhatsApp', 'Keeping chat in Swipas means we can see what was agreed if there’s a dispute.'],
            ['Price far below similar items', 'Compare with the nearby price range shown on the listing.'],
            ['Pressure to decide fast', 'The 24-hour timer is the only deadline. Anyone pushing harder is a warning sign.'],
            ['Sends a “courier” instead', 'Swipas is for in-person meetups. Don’t pay for delivery arranged by the seller.'],
          ].map(([h, p]) => <div key={h} className="gwp-row"><h4>{h}</h4><p>{p}</p></div>)}
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="gwp-sos">
          <span className="gwp-sos-i"><i className="ph ph-phone"></i></span>
          <p><strong>In an emergency</strong> If you feel unsafe at a meetup, leave and call the national emergency line. Then report the user in the app.</p>
          <a className="gwp-sos-n" href="tel:112">Call 112</a>
        </div>
        <div className="gwp-cta">
          <div><h3>Report a problem</h3><p>Tap the flag on any listing or profile, or email us. Our safety team reviews every report.</p></div>
          <Button variant="dark" onClick={mail('support@swipas.com')}>Contact safety team</Button>
        </div>
      </div></section>
    </>
  );
}

export function GwpProhibited() {
  return (
    <>
      <GwpHead look="prohibited" title="Prohibited items" lede="What you can’t sell on Swipas. These rules keep buyers safe and keep us within Nigerian law." meta={<span>Last updated 1 November 2026</span>} />
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">Not allowed</h2>
        <p className="gwp-sub">Listings in these categories are removed automatically or by our review team.</p>
        <div className="gwp-grid">{GWP_BANNED.map(([i, t, b]) => <GwpCard key={t} no icon={i} title={t} body={b} />)}</div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">Allowed with conditions</h2>
        <p className="gwp-sub">You can list these if the listing meets the condition shown.</p>
        <div className="gwp-rows">{GWP_RESTRICTED.map(([h, p]) => <div key={h} className="gwp-row"><h4>{h}</h4><p>{p}</p></div>)}</div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">If you list a prohibited item</h2>
        <p className="gwp-sub">Most people break a rule by mistake. We handle it step by step.</p>
        <div className="gwp-steps">
          <div className="gwp-step"><h3>Listing removed</h3><p>We take it down and tell you which rule it broke.</p></div>
          <div className="gwp-step"><h3>Warning</h3><p>A second removal adds a warning to your account.</p></div>
          <div className="gwp-step"><h3>Suspension</h3><p>Repeat or serious breaks, like weapons or stolen goods, lead to suspension and may be reported to the police.</p></div>
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <div className="gwp-cta">
          <div><h3>Seen something that shouldn’t be here?</h3><p>Tap the flag on the listing, or send us the link.</p></div>
          <Button variant="dark" onClick={mail('support@swipas.com')}>Report a listing</Button>
        </div>
      </div></section>
    </>
  );
}

const initials = (n: string) => n.split(' ').map((w) => w[0]).join('');
const PASTEL: Record<string, string> = { 'var(--teal)': '#e2f3ee', 'var(--pink)': '#f6e7f1', 'var(--orange)': '#fbeee6', 'var(--light-blue)': '#e4e9f8' };

function GwpMember({ m, i, flip, onFlip }: { m: (typeof GWP_TEAM)[number]; i: number; flip: boolean; onFlip: () => void }) {
  const [name, role, c, find, fact] = m;
  return (
    <button className={'gwp-mem' + (flip ? ' flip' : '')} style={{ '--r': (i % 2 ? 2 : -2) + 'deg' } as CSSProperties} onClick={onFlip} aria-pressed={flip} aria-label={name + ', ' + role + '. Tap to flip'}>
      <span className="gwp-mem-in">
        <span className="gwp-mem-f">
          <span className="gwp-mem-ph"><GwpPh bg={PASTEL[c] || '#f1f2f6'} text={initials(name)} color={c} /></span>
          <span className="gwp-mem-tx"><b>{name}</b><small>{role}</small></span>
          <span className="gwp-mem-hint"><i className="ph-bold ph-arrows-clockwise"></i></span>
        </span>
        <span className="gwp-mem-b">
          <span className="gwp-mem-k">Best Swipas find</span>
          <span className="gwp-mem-find">{find}</span>
          <span className="gwp-mem-fact">{fact}</span>
          <span className="gwp-mem-who">{name}<i className="ph-bold ph-arrows-clockwise"></i></span>
        </span>
      </span>
    </button>
  );
}

export function GwpAbout() {
  const [open, setOpen] = useState(-1);
  return (
    <>
      <GwpHead look="about" title="About Swipas" lede="A local marketplace where every listing ends in 24 hours." />
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">Buy and sell nearby, in 24 hours</h2>
        <p className="gwp-quote">{GWP_BOILER}</p>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">Core values</h2>
        <p className="gwp-sub">What guides every decision we make, from a button label to a payment rule.</p>
        <div className="gwp-cv">
          {GWP_VALUES.map(([ic, c, h, b], i) => (
            <div key={h} className="gwp-cv-i" style={{ '--c': c } as CSSProperties}>
              <div className="gwp-cv-top"><span className="gwp-cv-ic"><i className={'ph-fill ph-' + ic}></i></span><span className="gwp-cv-n">{String(i + 1).padStart(2, '0')}</span></div>
              <h3>{h}</h3>
              <p>{b}</p>
            </div>
          ))}
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">Meet the Mavericks</h2>
        <p className="gwp-sub">Tap a card to see the best thing each of us has found on Swipas.</p>
        <div className="gwp-team">{GWP_TEAM.map((m, i) => <GwpMember key={m[0]} m={m} i={i} flip={open === i} onFlip={() => setOpen((o) => (o === i ? -1 : i))} />)}</div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">Join us</h2>
        <p className="gwp-sub">We’re hiring. Don’t see your role? Send us a note anyway.</p>
        <div className="gwp-roles">
          {GWP_ROLES.map(([t, team, loc]) => (
            <a key={t} href={'mailto:support@swipas.com?subject=' + encodeURIComponent(t)}>
              <span className="gwp-role-t">{t}</span><span className="gwp-role-m">{team}</span><span className="gwp-role-m">{loc}</span><i className="ph-bold ph-arrow-up-right"></i>
            </a>
          ))}
        </div>
        <div style={{ marginTop: 32 }}><Button variant="dark" onClick={mail('support@swipas.com')}>support@swipas.com</Button></div>
      </div></section>
    </>
  );
}
