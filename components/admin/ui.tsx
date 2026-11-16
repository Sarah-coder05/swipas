'use client';
// Small shared pieces for the admin: toast messages, avatars and icons.
import { useCallback, useRef, useState } from 'react';
import { initial } from '@/lib/admin/data';

export type ShowToast = (msg: string, undo?: () => void) => void;

export function useToast() {
  const [state, setState] = useState<{ msg: string; undo?: () => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = useCallback<ShowToast>((msg, undo) => {
    clearTimeout(timer.current);
    setState({ msg, undo: undo ? () => { undo(); setState(null); } : undefined });
    timer.current = setTimeout(() => setState(null), undo ? 6000 : 3500);
  }, []);
  return { state, show };
}

export function Toast({ state }: { state: { msg: string; undo?: () => void } | null }) {
  return (
    <div className="toast" role="status" hidden={!state}>
      {state && <span>{state.msg}</span>}
      {state?.undo && <button type="button" onClick={state.undo}>Undo</button>}
    </div>
  );
}

/** Same person, same colour, everywhere. */
export function personColor(email: string | null, team: { email: string }[]) {
  let i = team.findIndex((a) => a.email === email);
  if (i < 0) { i = 0; for (const ch of String(email)) i = (i * 31 + ch.charCodeAt(0)) >>> 0; }
  return `var(--p${(i % 6) + 1})`;
}

export function Avatar({ name, email, team, sm }: { name?: string | null; email: string | null; team: { email: string }[]; sm?: boolean }) {
  if (!email) return <span className={'av none' + (sm ? ' sm' : '')} aria-hidden="true">?</span>;
  return <span className={'av' + (sm ? ' sm' : '')} style={{ ['--pc' as string]: personColor(email, team) }} aria-hidden="true">{initial(name || email)}</span>;
}

const PATHS = {
  wa: 'M187.58,144.84l-32-16a8,8,0,0,0-8,.5l-14.69,9.8a40.55,40.55,0,0,1-16-16l9.8-14.69a8,8,0,0,0,.5-8l-16-32A8,8,0,0,0,104,64a40,40,0,0,0-40,40,88.1,88.1,0,0,0,88,88,40,40,0,0,0,40-40A8,8,0,0,0,187.58,144.84ZM152,176a72.08,72.08,0,0,1-72-72A24,24,0,0,1,99.29,80.46l11.48,23L101,118a8,8,0,0,0-.73,7.51,56.47,56.47,0,0,0,30.15,30.15A8,8,0,0,0,138,155l14.61-9.74,23,11.48A24,24,0,0,1,152,176ZM128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24Zm0,192a87.870,87.870,0,0,1-44.06-11.81,8,8,0,0,0-6.54-.67L40,216,52.470,178.6a8,8,0,0,0-.66-6.54A88,88,0,1,1,128,216Z',
  search: 'M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.080,72.080,0,0,1,40,112Z',
  x: 'M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z',
  plus: 'M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z',
  mail: 'M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48Zm-96,85.15L52.57,64H203.43ZM98.71,128,40,181.81V74.19Zm11.84,10.85,12,11.050a8,8,0,0,0,10.82,0l12-11.050,58,53.150H52.57ZM157.290,128,216,74.180V181.820Z',
  out: 'M224,104a8,8,0,0,1-16,0V59.32l-66.33,66.34a8,8,0,0,1-11.32-11.32L196.68,48H152a8,8,0,0,1,0-16h64a8,8,0,0,1,8,8Zm-40,24a8,8,0,0,0-8,8v72H48V80h72a8,8,0,0,0,0-16H48A16,16,0,0,0,32,80V208a16,16,0,0,0,16,16H176a16,16,0,0,0,16-16V136A8,8,0,0,0,184,128Z',
  download: 'M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,124.69V32a8,8,0,0,0-16,0v92.69L93.66,98.34a8,8,0,0,0-11.32,11.32Z',
};
export function Icon({ n, s = 18 }: { n: keyof typeof PATHS; s?: number }) {
  return <svg viewBox="0 0 256 256" width={s} height={s} fill="currentColor" aria-hidden="true" focusable="false"><path d={PATHS[n]} /></svg>;
}
