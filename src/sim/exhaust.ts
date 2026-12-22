// What leaves a nozzle, and the shape it takes in the air outside. The picture of the flame and the measured drawing both use this, so the numbers are those of the flame on the screen.
import { clamp, mix, smooth } from './earth';
import type { Eng, Fuel } from './types';
/** Ratio of the specific heats, mean weight of the molecules (g/mol) and flame temperature in the chamber (K). */
const GAS: Record<Fuel, [number, number, number]> = { methalox: [1.19, 21.8, 3700], kerolox: [1.2, 23.5, 3680], hydrolox: [1.21, 13.6, 3500], solid: [1.17, 28.5, 3400], hypergol: [1.21, 23.2, 3300] };
/** The gas at the end of the nozzle at full thrust: diameter in m, flow in kg/s, speed in m/s, temperature in K, pressure in Pa. */
export interface Nozzle { d: number; flow: number; v: number; T: number; M: number; p: number; g: number }
const known = new Map<string, Nozzle>();
/** Worked out from what is published about the engine: thrust in a vacuum, specific impulse, nozzle diameter and propellants. */
export function nozzle(e: Eng): Nozzle {
  const k = [e.name, e.d, e.vac, e.isp, e.fuel].join(); let n = known.get(k); if (n) return n; const [g, w, Tc] = GAS[e.fuel], R = 8314.46 / w, cp = g * R / (g - 1), A = Math.PI * e.d * e.d / 4, F = e.vac * 1000, flow = F / (e.isp * 9.80665); let v = e.isp * 9.80665 * 0.95, T = 1, p = 0;
  for (let i = 0; i < 12; i++) { T = Math.max(350, Tc - v * v / 2 / cp); p = Math.min(flow / (A * v) * R * T, F * 0.3 / A); v = mix(v, (F - p * A) / flow, 0.7); } // thrust = flow x speed + pressure x area, heat turned into speed, and no gas lost on the way
  n = { d: e.d, flow, v, T, M: v / Math.sqrt(g * R * T), p, g }; known.set(k, n); return n;
}
/** One jet: how it settles to the pressure outside. Lengths in nozzle diameters. */
export interface Jet { /** exit pressure over outside pressure */ pr: number; /** Mach number once the pressures are equal */ Mj: number; /** first shock cell, from the lip to where the edge comes back in; the bright spot sits halfway */ cell: number; /** each further cell is this much of the one before */ q: number; /** how far the jet swells */ flare: number; /** how far its bright part reaches */ reach: number; /** bright spots on the way */ spots: number }
export function jet(n: Nozzle, pa: number, level: number, len: number): Jet {
  const g = n.g, pr = n.p * clamp(level, 0.25, 1) / Math.max(0.02, pa), s = (g - 1) / 2, a = 1 + s * n.M * n.M, b = a * Math.pow(pr, (g - 1) / g), Mj = Math.sqrt(Math.max(1.2, (b - 1) / s)), Dj = Math.pow((1 + s * Mj * Mj) / a, (g + 1) / (4 * (g - 1))) * Math.sqrt(n.M / Mj);
  // Mach lines from the lip cross on the axis after half a cell; in thin air a Mach disk stands there instead (Lewis and Carlson, 1964)
  const lines = Dj * Math.sqrt(Mj * Mj - 1), disk = 2 * 0.69 * n.M * Math.sqrt(g * pr), lg = Math.log10(Math.max(1e-3, pr)), vac = smooth(0.25, 2.7, lg), cell = clamp(mix(lines, disk, smooth(1.5, 12, pr)), 0.9, 60), reach = len * (1 + 0.35 * smooth(0, 1, lg)) * (1 - 0.55 * vac), q = clamp(1 - cell / (1.25 * reach), 0.86, 0.97);
  let spots = 0; for (let y = 0, c = cell; spots < 30 && y + c / 2 < reach * 0.82; y += c, c *= q) spots++; return { pr, Mj, cell, q, flare: pr > 1 ? Math.min(2.6, 0.5 * (Math.sqrt(pr) - 1)) : -0.1 * (1 - pr), reach, spots };
}
/** The whole flame of a group of engines, in metres. */
export interface Flame { jet: Jet; vac: number; /** radius over the nozzle rims */ r0: number; /** radius the flame starts with */ rc: number; A: number; B: number; sp: number; /** length scale of the flame, and of the space it is drawn in */ lf: number; box: number; /** as far as the eye can follow it */ length: number; /** widest radius of the bright part, and where */ wide: number; at: number; /** half angle at which it opens, degrees */ open: number }
/** `level` is the share of the group's full thrust, `each` that of an engine that is running. */
export function flame(n: Nozzle, r0: number, level: number, pa: number, len: number, jetLen: number, wind: number, each = level): Flame {
  const J = jet(n, pa, each, jetLen), lg = Math.log10(Math.max(1e-3, J.pr)), vac = smooth(0.25, 2.7, lg), act = Math.sqrt(level), rc = r0 * (0.35 + 0.65 * act), A = J.pr > 1 ? Math.min(34, 0.75 * (Math.sqrt(J.pr) - 1)) : 0, tan = 0.05 + 2.1 * smooth(0.2, 3.6, lg), B = Math.max(1, A / tan), sp = 0.055 * (1 - vac), lf = r0 * len * (0.55 + 0.45 * act) * (1 + 0.5 * smooth(0, 1.2, lg)) * (1 - 0.3 * wind), box = lf * 1.55 * (1 - vac) + Math.max(r0 * 26, r0 * A * 3.1) * vac, length = lf * (1 - vac) + box * 0.72 * vac;
  const f: Flame = { jet: J, vac, r0, rc, A, B, sp, lf, box, length, wide: 0, at: 0, open: 0 }; for (let i = 0; i <= 40; i++) { const y = length * mix(0.62, 1, vac) * i / 40, r = flameR(f, y); if (r > f.wide * 1.004) { f.wide = r; f.at = y; } } f.open = Math.atan(A / B + sp) * 180 / Math.PI; return f;
}
/** Radius of the flame `y` metres from the nozzles. */
export const flameR = (f: Flame, y: number) => { const Y = y / f.rc; return f.rc * (1 + f.A * (1 - Math.exp(-Y / f.B)) + Y * f.sp - 0.13 * (1 - f.vac) * smooth(0, 2.5, Y)); };
/** Edge of a single jet, in nozzle diameters: radius at `y` diameters from the lip. */
export function jetR(j: Jet, y: number) { const c = cellAt(j, y), u = c - Math.floor(c); return 0.5 * (1 + j.flare * (1 - Math.exp(-y * 1.6)) + 0.09 * Math.cos(2 * Math.PI * u) * Math.exp(-c * 0.35)); }
/** Which shock cell a place is in, counted from the lip. */
export const cellAt = (j: Jet, y: number) => Math.log(Math.max(0.02, 1 - y * (1 - j.q) / j.cell)) / Math.log(j.q);
/** Where cell `k` starts, in nozzle diameters. */
export const cellFrom = (j: Jet, k: number) => j.cell * (1 - Math.pow(j.q, k)) / (1 - j.q);
