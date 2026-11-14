'use client';
// The site reads window size, scroll position, localStorage and live clocks, so it is
// rendered client-side only; the loader covers the page until it mounts.
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import { Loader } from './Loader';
import { FOOT_LINKS } from './site/chrome';
import { GW_CH } from '@/lib/site';
import { en } from '@/lib/i18n/en';

const GwSite = dynamic(() => import('./site/GwSite'), { ssr: false });

/** The homepage's words as plain HTML, sent with the page so search engines and link
 *  previews can read them straight away. Sits under the loader and is removed as soon as
 *  the interactive page has mounted (which shows the same text). */
function StaticCopy({ wait }: { wait: boolean }) {
  return (
    <div className="swp-static">
      <h1>Gone in 24 hours.</h1>
      <p>Swipe deals nearby. Every listing ends in 24 hours.</p>
      {GW_CH.map((c) => (
        <section key={c.word}>
          <h2>{c.word} {c.sub}</h2>
          <p>{c.body}</p>
        </section>
      ))}
      <section id="get">
        <h2>{wait ? 'Be first to swipe.' : 'Start swiping.'}</h2>
        <p>{wait ? 'Swipas launches soon in Abuja. Join the waitlist and we’ll tell you the day it goes live.' : 'New listings every day. Each one gone in 24 hours.'}</p>
      </section>
      <nav aria-label="Footer">{FOOT_LINKS.map(([k, h]) => <Link key={k} href={h}>{en.foot.links[k]}</Link>)}</nav>
    </div>
  );
}

export default function SiteClient({ wait }: { wait: boolean }) {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  return (
    <>
      {!ready && <StaticCopy wait={wait} />}
      <GwSite wait={wait} onReady={onReady} />
      <Loader ready={ready} />
    </>
  );
}
