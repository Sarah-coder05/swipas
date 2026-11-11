'use client';
// "Pull the heart back and let go" slingshot used as a lightweight human check.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { currentAC, getAC, noise, soundOn, SOUND_EVENT, tone } from '@/lib/sound';

interface Stretch { o: OscillatorNode; lfo: OscillatorNode; lp: BiquadFilterNode; g: GainNode }
let stretch: Stretch | null = null;

const sfx = {
  grab() {
    const ac = getAC(); if (!ac) return; const t = ac.currentTime;
    if (stretch) sfx.release();
    const o = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), lp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = 70; lfo.type = 'square'; lfo.frequency.value = 22; lg.gain.value = 6;
    lfo.connect(lg).connect(o.frequency); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 6;
    g.gain.setValueAtTime(0.0001, t); o.connect(lp).connect(g).connect(ac.destination); o.start(t); lfo.start(t);
    stretch = { o, lfo, lp, g };
    tone(ac, 'triangle', 240, 160, t, 0.05, 0.06);
  },
  draw(f: number) {
    const s = stretch, ac = currentAC(); if (!s || !ac) return;
    if (!soundOn()) { sfx.release(); return; }
    const t = ac.currentTime, k = Math.max(0, Math.min(1, f));
    s.o.frequency.setTargetAtTime(70 + k * k * 260, t, 0.03); s.lfo.frequency.setTargetAtTime(22 + k * 40, t, 0.05);
    s.lp.frequency.setTargetAtTime(500 + k * 2200, t, 0.03); s.g.gain.setTargetAtTime(k > 0.02 ? 0.012 + k * 0.05 : 0.0001, t, 0.04);
  },
  release() {
    const s = stretch, ac = currentAC(); stretch = null; if (!s || !ac) return; const t = ac.currentTime;
    s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0.0001, t, 0.008); s.o.stop(t + 0.06); s.lfo.stop(t + 0.06);
  },
  fire() {
    const ac = getAC(); if (!ac) return; const t = ac.currentTime; sfx.release();
    const n = noise(ac, 0.05), hp = ac.createBiquadFilter(), ng = ac.createGain(); hp.type = 'highpass'; hp.frequency.value = 1800;
    ng.gain.setValueAtTime(0.35, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); n.connect(hp).connect(ng).connect(ac.destination); n.start(t);
    tone(ac, 'sine', 900, 120, t, 0.09, 0.3);
    const o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(150, t + 0.01); o.frequency.exponentialRampToValueAtTime(95, t + 0.5);
    v.frequency.setValueAtTime(14, t); v.frequency.linearRampToValueAtTime(6, t + 0.5); vg.gain.setValueAtTime(18, t); vg.gain.exponentialRampToValueAtTime(1, t + 0.5);
    v.connect(vg).connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    o.connect(g).connect(ac.destination); o.start(t); v.start(t); o.stop(t + 0.6); v.stop(t + 0.6);
    const w = noise(ac, 0.22), bp = ac.createBiquadFilter(), wg = ac.createGain(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(600, t + 0.02); bp.frequency.exponentialRampToValueAtTime(4000, t + 0.2);
    wg.gain.setValueAtTime(0.0001, t + 0.02); wg.gain.exponentialRampToValueAtTime(0.08, t + 0.06); wg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    w.connect(bp).connect(wg).connect(ac.destination); w.start(t + 0.02);
  },
  smash() {
    const ac = getAC(); if (!ac) return; const t = ac.currentTime;
    const n = noise(ac, 0.18), lp = ac.createBiquadFilter(), g = ac.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(5000, t); lp.frequency.exponentialRampToValueAtTime(400, t + 0.16);
    g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17); n.connect(lp).connect(g).connect(ac.destination); n.start(t);
    tone(ac, 'sine', 160, 45, t, 0.22, 0.45);
    [0.03, 0.07, 0.12, 0.18].forEach((d, i) => tone(ac, 'triangle', 2400 - i * 380, 1800 - i * 300, t + d, 0.05, 0.05));
  },
  back() {
    const ac = getAC(); if (!ac) return; const t = ac.currentTime; sfx.release();
    tone(ac, 'triangle', 130, 70, t, 0.18, 0.12); tone(ac, 'sine', 90, 60, t + 0.02, 0.12, 0.08);
  },
  fail() {
    const ac = getAC(); if (!ac) return; const t = ac.currentTime;
    tone(ac, 'square', 220, 160, t + 0.25, 0.1, 0.03); tone(ac, 'square', 196, 140, t + 0.37, 0.14, 0.03);
  },
};

const SHARDS = Array.from({ length: 12 }, (_, i) => {
  const a = ((-70 + i * (140 / 11)) * Math.PI) / 180, d = 26 + (i % 3) * 14;
  return { dx: Math.cos(a) * d + 6, dy: Math.sin(a) * d, r: (i % 2 ? 1 : -1) * (40 + i * 18), s: 0.5 + (i % 4) * 0.18, heart: i % 3 === 0 };
});

export type CapState = 'idle' | 'ok' | 'fail';

interface Physics {
  x: number; v: number; r: number; max: number; px: number;
  drag: { sx: number; t: number } | null;
  raf: number; target: number | null;
  fire: { v: number } | null;
  dur: number; lastX: number; lastT: number;
}

const T = 56; // knob size

export function GwSwipeCap({ state, err, onDone, disabled }: { state: CapState; err: boolean; onDone: (dur: number) => void; disabled: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const st = useRef<Physics>({ x: 0, v: 0, r: 0, max: 0, px: 0, drag: null, raf: 0, target: null, fire: null, dur: 0, lastX: 0, lastT: 0 });
  const [live, setLive] = useState(false), [smash, setSmash] = useState(0), [flying, setFlying] = useState(false), [rest, setRest] = useState(true);
  const ok = state === 'ok';
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const paint = () => {
    const s = st.current, el = track.current; if (!el) return;
    const f = s.max ? Math.max(0, Math.min(1, s.x / s.max)) : 0;
    el.style.setProperty('--x', s.x + 'px'); el.style.setProperty('--r', s.r + 'deg'); el.style.setProperty('--f', String(s.fire ? 0 : f));
  };
  const vibrate = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* unsupported */ } };
  const impact = () => {
    const s = st.current; s.fire = null; s.x = 0; s.v = 0; s.r = 0; paint(); setRest(true);
    vibrate([10, 30, 24]); sfx.smash(); setFlying(false); setSmash((n) => n + 1);
    setTimeout(() => onDoneRef.current(s.dur), 380);
  };
  const loop = () => {
    const s = st.current; s.raf = 0;
    if (s.fire) { s.fire.v = s.fire.v * 1.32 + 2; s.x -= s.fire.v; s.r = -18; if (s.x <= 0) { impact(); return; } }
    else if (s.target != null) {
      const k = 0.09, d = 0.8; s.v = (s.v + (s.target - s.x) * k) * d; s.x += s.v; s.r += (Math.max(-10, Math.min(10, s.v * 0.6)) - s.r) * 0.25;
      if (Math.abs(s.target - s.x) < 0.3 && Math.abs(s.v) < 0.3) { s.x = s.target; s.v = 0; s.r = 0; s.target = null; if (s.x === 0) setRest(true); }
    } else if (s.drag) { const dx = (s.px - s.x) * 0.38; s.x += dx; s.r += (Math.max(-12, Math.min(12, dx * 0.9)) - s.r) * 0.18; }
    else { s.r += (0 - s.r) * 0.16; if (Math.abs(s.r) < 0.05) s.r = 0; }
    paint();
    if (s.fire || s.target != null || s.drag || s.r) s.raf = requestAnimationFrame(loop);
  };
  const kick = () => { const s = st.current; if (!s.raf) s.raf = requestAnimationFrame(loop); };
  const goTo = (t: number) => { const s = st.current; if (reduce) { s.x = t; s.v = 0; s.r = 0; paint(); return; } s.target = t; kick(); };
  const fire = (dur: number) => {
    const s = st.current; vibrate(18); s.dur = dur; s.target = null; sfx.fire();
    if (reduce) { impact(); return; }
    s.fire = { v: 4 }; setFlying(true); kick();
  };

  useEffect(() => {
    const el = track.current; if (!el) return;
    const s = st.current;
    const m = () => { s.max = el.clientWidth - T - 10; };
    m();
    const ro = new ResizeObserver(m); ro.observe(el);
    return () => { ro.disconnect(); cancelAnimationFrame(s.raf); };
  }, []);
  useEffect(() => { if (state === 'fail') sfx.fail(); }, [state]);
  useEffect(() => {
    const h = (e: Event) => { if (!(e as CustomEvent<boolean>).detail && stretch) sfx.release(); };
    addEventListener(SOUND_EVENT, h);
    return () => removeEventListener(SOUND_EVENT, h);
  }, []);

  const busy = () => disabled || ok || !!st.current.fire;
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (busy() || (e.button && e.button !== 0) || !track.current) return;
    const s = st.current, tr = track.current.getBoundingClientRect();
    if (e.clientX - tr.left > s.x + T + 28) return;
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    setRest(false); s.target = null; s.px = s.x; s.drag = { sx: e.clientX - s.x, t: performance.now() }; s.lastX = e.clientX; s.lastT = performance.now();
    setLive(true); sfx.grab(); kick();
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = st.current; if (!s.drag) return;
    let x = e.clientX - s.drag.sx;
    if (x < 0) x = -Math.sqrt(-x) * 2;
    if (x > s.max) x = s.max + Math.sqrt(x - s.max) * 2;
    s.lastX = e.clientX; s.lastT = performance.now();
    s.px = x; sfx.draw(x / s.max); kick();
  };
  const up = () => {
    const s = st.current; if (!s.drag) return;
    s.x = s.px; const dur = performance.now() - s.drag.t; s.drag = null; setLive(false);
    if (s.x >= s.max * 0.6) fire(dur);
    else { if (s.x > 8) sfx.back(); else sfx.release(); goTo(0); }
  };
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (busy()) return;
    if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); setRest(false); st.current.x = st.current.max; paint(); setTimeout(() => fire(999), 120);
    }
  };
  const label = disabled ? 'Fill in your name and email to unlock' : ok ? 'Human confirmed. Nice shot.' : state === 'fail' ? 'Too quick. Pull back slower' : 'Pull the heart back and let go';
  const cls = ['gzw-sc', state, err && 'err', live && 'live', flying && 'flying', smash && 'hit', rest && !live && !flying && 'rest', disabled && 'off'].filter(Boolean).join(' ');

  return (
    <div ref={track} className={cls} aria-disabled={disabled || undefined}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
      <span className="gzw-sc-fill"></span>
      <span className="gzw-sc-win" aria-hidden="true"></span>
      <span className="gzw-sc-t" aria-live="polite">
        {label}
        {!ok && !disabled && <span className="gzw-sc-chev" aria-hidden="true"><i className="ph-bold ph-caret-right"></i><i className="ph-bold ph-caret-right"></i><i className="ph-bold ph-caret-right"></i></span>}
      </span>
      <span className="gzw-sc-band" aria-hidden="true"></span>
      <span className="gzw-sc-post" aria-hidden="true"></span>
      {smash > 0 && (
        <span key={smash} className="gzw-sc-burst" aria-hidden="true">
          <span className="gzw-sc-ring"></span>
          {SHARDS.map((p, i) => <i key={i} className={p.heart ? 'ph-fill ph-heart' : 'gzw-sc-bit'} style={{ '--dx': p.dx + 'px', '--dy': p.dy + 'px', '--rr': p.r + 'deg', '--ss': p.s }}></i>)}
        </span>
      )}
      <button type="button" role="slider" aria-label="Pull the heart back and let go to prove you’re human" aria-valuemin={0} aria-valuemax={100} aria-valuenow={ok ? 100 : 0} className="gzw-sc-card" disabled={disabled} onKeyDown={key}>
        <i key={smash} className={disabled ? 'ph-fill ph-lock-simple' : 'ph-fill ph-heart'}></i>
      </button>
    </div>
  );
}
