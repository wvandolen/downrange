// A steel gong under a hammer, worked out sample by sample. Made to raise the alarm: overtones that clash instead of blending, a hard click in front, no echo behind.
/** Overtones of a round plate, each split in two that beat against each other: [times the note, how loud, seconds until a thousandth is left]. */
const HIT: [number, number, number][] = [[0.5, 0.3, 0.5], [1, 1, 0.5], [1.0058, 0.75, 0.46], [1.0595, 0.6, 0.36], [1.414, 0.4, 0.3], [1.73, 0.5, 0.3], [2.33, 0.6, 0.27], [2.352, 0.45, 0.25], [2.94, 0.4, 0.2], [3.91, 0.42, 0.16], [4.11, 0.36, 0.15], [5.4, 0.32, 0.11], [6.3, 0.26, 0.09], [6.71, 0.22, 0.08], [8.93, 0.16, 0.05], [11.3, 0.1, 0.035]];
const RING: [number, number, number][] = [[0.3536, 0.42, 2.6], [0.5, 0.5, 3.4], [0.5036, 0.42, 3.2], [0.7071, 0.5, 2.8], [0.7121, 0.42, 2.7], [1, 1, 3.6], [1.0072, 0.85, 3.4], [1.0595, 0.6, 2.6], [1.0668, 0.42, 2.4], [1.414, 0.34, 1.7], [1.73, 0.4, 1.5], [2.33, 0.5, 1.2], [2.352, 0.42, 1.1], [2.94, 0.34, 0.8], [3.91, 0.36, 0.6], [4.11, 0.32, 0.5], [5.4, 0.3, 0.34], [6.3, 0.26, 0.26], [6.71, 0.22, 0.22], [8.93, 0.18, 0.13], [11.3, 0.12, 0.08]];
/** The note that a plain stroke has, in hertz. */
export const NOTE = 1245;
/** One stroke. `long` is the last of a run, which rings on. */
export function forge(rate: number, long: boolean): Float32Array<ArrayBuffer> {
  const modes = long ? RING : HIT, n = Math.ceil(rate * (long ? 3.4 : 0.62)), x = new Float32Array(n); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  modes.forEach(([k, a0, T], i) => { const w = 2 * Math.PI * NOTE * k / rate, a = a0 * (k > 2 ? 1.7 : 1); /* bright: hit near the rim */ if (w > 2.7) return; const r = 0.001 ** (1 / (T * rate)), c = 2 * r * Math.cos(w), q = r * r; let y1 = -a * Math.sin(w - i * 1.3) / r, y0 = a * Math.sin(i * 1.3); for (let j = 0; j < n; j++) { x[j] += y0; const y = c * y0 - q * y1; y1 = y0; y0 = y; } });
  { let lo = 0; const m = Math.min(n, Math.ceil(rate * 0.03)); for (let j = 0; j < m; j++) { const s = j / rate, w = rnd(), hi = w - lo; lo += 0.45 * (w - lo); x[j] += 2.6 * hi * Math.exp(-s / 0.0022) + 1.6 * Math.sin(2 * Math.PI * 210 * s) * Math.exp(-s / 0.009); } } // the hammer
  const up = Math.ceil(rate * 0.0004), out = Math.ceil(rate * (long ? 0.5 : 0.08)), drive = long ? 0.85 : 0.95; let top = 0, low = 0; const cut = 1 - Math.exp(-2 * Math.PI * 260 / rate); for (let j = 0; j < n; j++) { const v = Math.tanh(x[j] * drive); low += cut * (v - low); x[j] = (v - low) * Math.min(1, j / up) * Math.min(1, (n - j) / out); top = Math.max(top, Math.abs(x[j])); } for (let j = 0; j < n; j++) x[j] /= top; return x;
}
/** One stroke of the bell: when, how many semitones above the plain note, how loud, and whether it is the last of its run. */
export interface Bell { t: number; up: number; loud: number; long: boolean }
/** Quick strokes at an even pace, each a semitone higher and harder than the one before, and the last left ringing. A blast takes more of them, faster. */
export const run = (times: number[], blast: boolean): Bell[] => times.map((t, i) => { const left = times.length - 1 - i; return left ? { t, up: 1 - left, loud: 0.62 + 0.3 * (1 - left / times.length), long: false } : { t, up: blast ? -5 : 1, loud: 1, long: true }; });
