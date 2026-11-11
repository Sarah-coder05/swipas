/** Clamp v to [a, b]. */
export const gwCl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Progress of p through the segment [a, b], clamped to 0..1. */
export const gwSeg = (p: number, a: number, b: number) => gwCl((p - a) / (b - a));
/** Cubic ease-out. */
export const gwEo = (t: number) => 1 - Math.pow(1 - t, 3);
/** Cubic ease-in. */
export const gwEi = (t: number) => t * t * t;
