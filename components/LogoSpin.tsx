// The Swipas loader (the two arrows of the logo sliding), small enough for sections and buttons.
// Same animation as the full-screen <Loader>; takes the text colour, so it works on dark buttons.
import type { CSSProperties } from 'react';

/** `label` is read by screen readers; leave it out when the text next to it already says what's happening. */
export function LogoSpin({ size = 40, label }: { size?: number; label?: string }) {
  return (
    <svg className="swl-mark" viewBox="110 72 272 304" width={size} height={size} fill="currentColor" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      <path className="a" d="M117.132,79.627l74.819,0l89.125,93.435l-93.787,97.945l-75.728,0l94.316,-97.945l-88.745,-93.435Z" />
      <path className="b" d="M373.945,176.081l-74.962,-0.123l-90.262,91.696l92.581,100.142l75.723,-0.129l-93.11,-99.093l90.03,-92.494Z" fillOpacity="0.59" />
    </svg>
  );
}

/** A loader centred in a block, with a short line underneath. */
export function LoadingBlock({ text, size = 44, style }: { text?: string; size?: number; style?: CSSProperties }) {
  return (
    <div className="swl-block" role="status" aria-live="polite" style={style}>
      <LogoSpin size={size} />
      {text ? <span>{text}</span> : <span className="vh-sr">Loading</span>}
    </div>
  );
}
