// Shared Web Audio context for the swipe "swoosh" sounds and the waitlist slingshot.
// Sound preference lives in localStorage under `swipas-sound` ('on' | 'off'), and
// changes are broadcast with a `swipas-sound` CustomEvent<boolean>.

let ac: AudioContext | null = null;

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

export const SOUND_KEY = 'swipas-sound';
export const SOUND_EVENT = 'swipas-sound';

export const soundOn = () => {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
};

export const setSoundPref = (on: boolean) => {
  try {
    localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
  } catch {
    /* storage unavailable */
  }
};

/** Create the AudioContext if needed (regardless of the sound preference). */
export function ensureAC(): AudioContext {
  if (!ac) {
    const Ctor = window.AudioContext || (window as WebkitWindow).webkitAudioContext!;
    ac = new Ctor();
  }
  return ac;
}

/** The context, if one has been created already. */
export const currentAC = () => ac;

/** A running AudioContext if sound is on, else null. */
export function getAC(): AudioContext | null {
  if (!soundOn()) return null;
  const a = ensureAC();
  if (a.state !== 'running') void a.resume();
  return a;
}

export const tone = (
  a: AudioContext,
  type: OscillatorType,
  f0: number,
  f1: number,
  t: number,
  d: number,
  vol: number,
  attack = 0.01,
) => {
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.6);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + d + 0.02);
};

export const noise = (a: AudioContext, d: number) => {
  const b = a.createBuffer(1, Math.ceil(a.sampleRate * d), a.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  const n = a.createBufferSource();
  n.buffer = b;
  return n;
};

const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

/** Chapter-change swoosh; `up` when scrolling backwards, `n` picks the note. */
export const swoosh = (up: boolean, n = 0) => {
  if (!ac || ac.state !== 'running') return;
  const a = ac, t = a.currentTime, note = NOTES[Math.min(n, NOTES.length - 1)];
  const d = 0.18;
  const src = noise(a, d);
  const bp = a.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 2;
  bp.frequency.setValueAtTime(up ? 3000 : 900, t);
  bp.frequency.exponentialRampToValueAtTime(up ? 900 : 3600, t + d);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(bp).connect(g).connect(a.destination);
  src.start(t);
  src.stop(t + d);
  tone(a, 'sine', up ? note * 1.6 : note * 0.5, note, t + 0.05, 0.16, 0.22, 0.012);
  tone(a, 'triangle', note * 2, note * 2.02, t + 0.17, 0.22, 0.09, 0.012);
  tone(a, 'sine', note * 3, note * 3, t + 0.2, 0.12, 0.04, 0.012);
};
