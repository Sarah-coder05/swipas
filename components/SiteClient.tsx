'use client';
// The site reads window size, scroll position, localStorage and live clocks, so it is
// rendered client-side only; the loader covers the page until it mounts.
import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import { Loader } from './Loader';

const GwSite = dynamic(() => import('./site/GwSite'), { ssr: false });

export default function SiteClient({ wait }: { wait: boolean }) {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  return (
    <>
      <GwSite wait={wait} onReady={onReady} />
      <Loader ready={ready} />
    </>
  );
}
