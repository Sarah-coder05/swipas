'use client';
import { useEffect, useState } from 'react';

const MIN_MS = 900;

/** Full-screen logo loader; fades out once `ready` (shown for at least 900 ms). */
export function Loader({ ready }: { ready: boolean }) {
  const [t0] = useState(() => Date.now());
  const [out, setOut] = useState(false);
  const [gone, setGone] = useState(false);

  // Safety net: never cover the page for more than 8 s.
  useEffect(() => {
    const f = setTimeout(() => setOut(true), 8000);
    return () => clearTimeout(f);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const a = setTimeout(() => setOut(true), Math.max(0, MIN_MS - (Date.now() - t0)));
    return () => clearTimeout(a);
  }, [ready, t0]);
  useEffect(() => {
    if (!out) return;
    const b = setTimeout(() => setGone(true), 450);
    return () => clearTimeout(b);
  }, [out]);

  if (gone) return null;
  return (
    <div id="swl" className={out ? 'out' : undefined} aria-label="Loading" role="status">
      <svg viewBox="110 72 272 304" xmlns="http://www.w3.org/2000/svg" fill="#191c1f">
        <path className="a" d="M117.132,79.627l74.819,0l89.125,93.435l-93.787,97.945l-75.728,0l94.316,-97.945l-88.745,-93.435Z" />
        <path className="b" d="M373.945,176.081l-74.962,-0.123l-90.262,91.696l92.581,100.142l75.723,-0.129l-93.11,-99.093l90.03,-92.494Z" fillOpacity="0.59" />
      </svg>
    </div>
  );
}
