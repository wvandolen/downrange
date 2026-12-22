// Works out what a flight sounds like from where the camera is. Arithmetic only: sound.ts turns the numbers into something to hear.
import { add, clamp, cross, dot, enu, len, mix, mul, norm, R, smooth, sub, sunDir, V3 } from '../sim/earth';
import { levelOf, stateAt } from '../sim/fly';
import type { Body, Flight, State } from '../sim/types';

/** The microphone sits where the camera sits. */
export interface Mic { pos: V3; fwd: V3; up: V3; /** Standing on the ground, so that sound needs time to get to it. */ still: boolean; /** The body it is bolted to. */ on: Body | null; /** Looking at the map: nobody is near the rocket. */ map: boolean }
/** One set of engines as heard from there. `dir` is in the camera's own axes: right, up, back. */
export interface Jet { id: string; /** Loudness on the spot, dB. */ L: number; gain: number; dir: V3; wide: number; cut: number; rate: number; crackle: number; low: number; wet: number; d: number }

/** Mean speed of sound between the ground and a height. */
export const cTo = (h: number) => { const a = Math.min(h, 60000); return a < 11000 ? 340.3 - 0.00205 * a : (11000 * 317.75 + (a - 11000) * 296) / a; };
/** A rocket is not equally loud all round: most of it goes out at 50 to 65 degrees from the jet, next to nothing forward. */
const LOBE: [number, number][] = [[0, -6], [20, 0], [50, 4], [65, 4], [90, 0], [120, -6], [150, -10], [180, -12]];
const lobe = (deg: number) => { for (let i = 1; i < LOBE.length; i++) if (deg <= LOBE[i][0]) return mix(LOBE[i - 1][1], LOBE[i][1], (deg - LOBE[i - 1][0]) / (LOBE[i][0] - LOBE[i - 1][0])); return -12; };
/** Rockets span 100 dB from the fence to the horizon. Loudspeakers do not, so the range is squeezed to a bit less than half. */
export const play = (L: number) => 10 ** ((L - 150) * 0.43 / 20) * smooth(52, 78, L);
/** Air swallows high notes first. */
const dull = (d: number) => 16000 / (1 + (d / 500) ** 0.75);

/** Thrust in newtons, jet power in watts, and the width of all lit nozzles taken together. */
export function engines(b: Body, t: number, pa: number) {
  let F = 0, P = 0, A = 0, Y = 0, S = 0; b.engines.forEach((e, i) => e.eng.at.forEach((_, j) => { const l = levelOf(b, i, j, t); if (l < 0.02) return; const k = 1000 * Math.max(0, l * e.eng.vac - (e.eng.vac - e.eng.sl) * pa / 101325); F += k; P += 0.5 * k * e.eng.isp * 9.80665; A += e.eng.d * e.eng.d; Y += k * e.y; if (e.eng.fuel === 'solid') S += k; }));
  return { F, P, De: Math.sqrt(A), y: F ? Y / F : 0, solid: F ? S / F : 0 };
}
/** When the sound that arrives at time T left a moving body. Of several answers it gives the latest, which is the one the ear follows. */
export function leftAt(b: Body, T: number, ear: V3): { t: number; s: State; d: number; c: number } | null {
  let t = Math.min(T, b.t1); for (let i = 0; i < 60; i++) { if (t < b.t0) return null; const s = stateAt(b, t), d = len(sub(s.p, ear)), c = cTo(s.alt), late = t + d / c - T; if (late < 0.003) return i === 0 && late < -0.003 ? null : { t, s, d, c }; t -= late / (1 + s.speed / c); } return null;
}
/** Something that comes down faster than sound outruns its own noise. A long stretch of the way is then heard all at once, and that is the boom. Gives the time it arrives. */
export function boomAt(b: Body, ear: V3, from: number, to: number): { t: number; te: number; d: number } | null {
  const h = (t: number) => { const s = stateAt(b, t), d = len(sub(s.p, ear)); return t + d / cTo(s.alt); }; const N = 160, st = (to - from) / N; let best = 1e9, k = -1; for (let i = 0; i <= N; i++) { const x = h(from + i * st); if (x < best) { best = x; k = i; } } if (k <= 0 || k >= N) return null;
  let a = from + (k - 1) * st, z = a + 2 * st; for (let i = 0; i < 30; i++) { const u = a + (z - a) / 3, v = z - (z - a) / 3; if (h(u) < h(v)) z = v; else a = u; } const te = (a + z) / 2, s = stateAt(b, te); return s.alt < 60000 ? { t: h(te), te, d: len(sub(s.p, ear)) } : null;
}

/** Camera axes, for turning a direction in the world into left and right. */
export function axes(m: { fwd: V3; up: V3 }) { const f = norm(m.fwd), r = norm(cross(f, m.up)), u = cross(r, f); return (d: V3): V3 => [dot(d, r), dot(d, u), -dot(d, f)]; }
const pitchOf = (De: number) => clamp((4 / Math.max(0.15, De)) ** 0.35, 0.7, 2.3);

/** Every engine that can be heard, loudest first. */
export function jets(f: Flight, T: number, m: Mic): Jet[] {
  if (m.map) return []; const out: Jet[] = [], cam = axes(m);
  for (const b of f.bodies) {
    if (!b.engines.length || T < b.t0 || b.kind === 'fairing') continue; let s: State, t = T, rate = 1, c = 340;
    if (m.still) { const q = leftAt(b, T, m.pos); if (!q || (b.main && q.t >= b.t1)) continue; s = q.s; t = q.t; c = q.c; } else { if (T >= b.t1) continue; s = stateAt(b, T); }
    const e = engines(b, t, s.pa); if (e.F < 50) continue;
    const exit = add(s.p, s.ax, e.y - b.cg), high = Math.max(2, len(exit) - R), src = add(exit, s.ax, -Math.min(8 * e.De, high * 0.6)), r = sub(src, m.pos), d = Math.max(4, len(r)), u = mul(r, 1 / d); if (m.still) rate = clamp(1 / (1 + dot(s.v, u) / c), 0.28, 1.9);
    // near the ground the jet is bent sideways, so everyone round the pad stands beside it
    const real = Math.acos(clamp(dot(u, s.ax), -1, 1)) * 180 / Math.PI, side = mix(80, real, smooth(20, 220, high)), thin = m.still ? s.rho : Math.min(s.rho, 1.225), air = 10 * Math.log10(Math.max(1e-12, thin / 1.225));
    let L = 10 * Math.log10(0.005 * e.P / 1e-12) - 10 * Math.log10(4 * Math.PI * d * d) + lobe(side) + air; if (m.on === b) L -= 26 * smooth(0.5, 1.02, s.mach) + 6; else if (!m.still) L -= 7;   // past Mach 1 the noise cannot catch up with the nose
    const far = smooth(300, 9000, d), dir = cam(u), aloft = m.still ? 1 + s.alt / 16000 : 1 / Math.max(0.1, (thin / 1.225) ** 0.32);
    out.push({ id: b.main ? 'main' : b.id, L, gain: play(L) * (b === f.bodies[0] ? 10 ** (-0.24 * smooth(110, 20, high)) : 1), dir,   // on the pad the trench and the water swallow a good part
      d, rate: rate * pitchOf(e.De), wide: m.on === b ? 0.8 : clamp(1.5 * Math.atan(26 * e.De / d)) * 0.85, cut: clamp(dull(d * aloft) * (dir[2] > 0 ? 1 - 0.3 * dir[2] : 1), 90, 16000), crackle: (0.55 + 0.5 * smooth(-4, 4, lobe(side)) + 0.25 * e.solid) * (1 - 0.72 * smooth(4000, 30000, d)), low: 0.55 + 0.5 * far + 0.25 * smooth(1, 7, e.De), wet: m.still ? 0.05 + 0.34 * far : 0 });
  }
  return out.filter(j => j.gain > 0.0008).sort((a, b) => b.L - a.L);
}

/** What reaches the microphone some other way than through open air from an engine. */
export interface Rest { /** Engines felt through the metal the camera is bolted to. */ hull: number; hullCut: number; /** The same, for a camera floating outside where there is nothing to carry sound. */ bed: number; wind: number; windCut: number; size: number }
export function rest(f: Flight, T: number, m: Mic, focus: Body): Rest {
  const o: Rest = { hull: 0, hullCut: 900, bed: 0, wind: 0, windCut: 900, size: 1 }; if (m.map || m.still) return o; const b = m.on ?? focus, s = stateAt(b, Math.min(T, b.t1)), e = engines(b, T, s.pa), k = e.F > 50 ? clamp((e.F / 7.6e6) ** 0.13, 0.35, 1.3) : 0, q = clamp(s.q / 34000, 0, 1.6);
  o.size = pitchOf(e.De || 3); if (m.on) { o.hull = k * (0.62 + 0.3 * Math.min(1, q)); o.hullCut = 700 + 1500 * smooth(0, 1, q); } else o.bed = k * 0.5 * smooth(3e-2, 4e-4, s.rho);
  if (s.speed > 12) { o.wind = q ** 0.55 * (m.on ? 0.62 : 0.2); o.windCut = 420 + 5200 * Math.min(1, q) ** 0.6; if (s.speed > 3500 && s.rho > 1e-7) o.wind += (m.on ? 0.3 : 0.12) * smooth(0, 1.2, Math.sqrt(s.rho) * (s.speed / 1000) ** 3.2); } return o;
}

/** A short sound with a place and a time of its own. */
export interface Bang { t: number; hit: string; b: Body | null; /** Metres up the vehicle. */ y: number; /** dB when heard from 50 m. */ g: number; rate: number; /** Comes from the control room, not from outside. */ room?: boolean }
export function bangs(f: Flight, span: (b: Body) => [number, number], open = 1e9): Bang[] {
  const V = f.vehicle, out: Bang[] = [], main = (t: number) => { const M = f.bodies.filter(b => b.main); return M.find(b => t < b.t1) ?? M[M.length - 1]; }, dia = (b: Body) => clamp((4 / Math.max(0.8, b.dia)) ** 0.3, 0.75, 1.6), put = (t: number, hit: string, b: Body, y: number, g: number, r = 1) => { out.push({ t, hit, b, y, g, rate: dia(b) * r }); }, room = (t: number, hit: string, g: number) => { if (f.ok && !/^Failure/.test(f.mission.outcome ?? '')) out.push({ t, hit, b: null, y: 0, g, rate: 1, room: true }); };
  const has = (id: string) => f.events.some(e => e.id === id), low = (b: Body) => span(b)[0], top = (b: Body) => span(b)[1];
  for (const b of f.bodies) if (b.kind !== 'fairing' && b.engines.length) { // engines catching and going out
    const on: [number, number][] = []; for (const q of [...b.fires].sort((x, y) => x.t0 - y.t0)) { const l = on.find(z => q.t0 < z[1] + 1); if (l) l[1] = Math.max(l[1], q.t1); else on.push([q.t0, q.t1]); }
    for (const [t0, t1] of on) { const first = t0 <= 0.6 && b.id === f.bodies[0].id; if (t0 > b.t0 + 0.05 || first) put(t0, 'ignite', b, low(b), first ? 0 : -4); if (t1 < b.t1 - 0.05 || !b.main) put(t1, 'shut', b, low(b), -7); } }
  for (const e of f.events) {
    const b = main(e.t + 0.05), id = e.id;
    if (id === 'liftoff') { put(0, 'release', b, low(b), -9); if (V.straps?.some(s => s.eng[0].fuel === 'solid' && (s.ignite ?? 0) < 1)) put(0, 'ignite', b, low(b), 2, 0.8); }
    else if (/^sep\d/.test(id)) { if (V.hot) put(e.t - 0.15, 'blast', b, low(b), 1); put(e.t, 'bang', b, low(b), -1); } else if (/^strapsep/.test(id)) put(e.t, 'bang', b, low(b) + 6, -2, 1.1); else if (id === 'sepcore') put(e.t, 'bang', b, low(b), -3); else if (id === 'fairing') put(e.t, 'pop', b, V.fairing?.y ?? top(b), -3); else if (id === 'les') put(e.t, 'pop', b, top(b), -2, 0.8);
    else if (id === 'rel') { put(e.t, 'tunk', b, low(b), -4); room(e.t + 2.6, 'claps', -13); } else if (id === 'seco' && !has('entry')) room(e.t + 4.5, 'claps', -14); else if (id === 'shipcatch') { put(e.t, 'clang', b, top(b), 0, 0.85); room(e.t + 1.6, 'claps', -9); }
    else if (/ld$/.test(id)) { const q = f.bodies.find(x => x.id === id.slice(0, -2)); if (q) { if (q.endText === 'Caught') put(e.t, 'clang', q, top(q), 1, 0.8); else { put(e.t, 'thump', q, low(q), -1); put(e.t - 5.6, 'tunk', q, low(q) + 3, -7, 0.8); } if (!/[1-9]ld$/.test(id) || !has(id.replace(/\dld$/, '0ld')) || id === 's1ld') room(e.t + 1.5, 'claps', -9); } }
  }
  if (open < 1e8) put(open + 25, 'tunk', main(open), top(main(open)) - 1, -9, 1.2); const d0 = f.events.find(e => /^Satellite deployment starts/.test(e.name)); if (d0) put(d0.t - 7, 'tunk', main(d0.t), top(main(d0.t)) - 18, -5, 0.6);
  return out.sort((a, b) => a.t - b.t);
}
/** Where a bang happens, in Earth-fixed metres. */
export const placeOf = (q: Bang, t = q.t): V3 => { const s = stateAt(q.b!, clamp(t, q.b!.t0, q.b!.t1)); return add(s.p, s.ax, q.y - q.b!.cg); };
/** How a bang comes across: loudness, muffling and direction. `still` microphones also get it late, which the caller works out from `d`. */
export function heard(q: Bang, m: Mic, quiet: boolean): { gain: number; cut: number; dir: V3; d: number; wet: number } {
  if (q.room) return { gain: 10 ** (q.g / 20), cut: 6000, dir: [0, 0, -1], d: 0, wet: 0 }; const p = placeOf(q), r = sub(p, m.pos), d = Math.max(3, len(r)), dir = axes(m)(mul(r, 1 / d)), s = stateAt(q.b!, clamp(q.t, q.b!.t0, q.b!.t1)), air = 7 * Math.log10(Math.max(1e-9, Math.min(1, s.rho / 1.225))), far = 9 * Math.log10(Math.max(1, d / 50));
  if (m.map) return { gain: 0, cut: 500, dir, d, wet: 0 }; let a = 10 ** ((q.g - far + air) / 20), cut = dull(d * (m.still ? 1 + s.alt / 16000 : 1)); if (m.on === q.b) { a = Math.max(a, 10 ** ((q.g - 2 - far * 0.35) / 20)); cut = Math.min(cut, 3200); } else if (!m.still && !quiet) { const h = 10 ** ((q.g - 7 - far * 0.6) / 20); if (h > a) { a = h; cut = 520; } } return { gain: a, cut: clamp(cut, 90, 16000), dir, d, wet: m.still ? 0.12 + 0.4 * smooth(200, 6000, d) : 0 };
}

/** What the place itself sounds like with no rocket about. */
export interface Place { surf: number; night: number; wind: number; steam: boolean; /** From when to when water is thrown on the pad. */ water: [number, number] | null }
const SURF: Record<string, number> = { tidal: 0.5, marsh: 0.32, greencoast: 0.55, drycoast: 0.5, atoll: 0.75, tropic: 0.42, greenhills: 0.5, rainforest: 0.14, dryhills: 0.26, sea: 0.8 }, GUST: Record<string, number> = { steppe: 0.6, desert: 0.62, sea: 0.6, mountain: 0.4, dryhills: 0.5, greenhills: 0.5, taiga: 0.3, air: 0 };
export function placeAt(f: Flight, terrain: string, lat: number, kind: string): Place {
  const m = f.mission, V = f.vehicle, dark = dot(sunDir(m.t0), f.site) < 0.0, mon = new Date(m.t0 * 1000).getUTCMonth(), summer = Math.cos((mon - 6.5) / 12 * 2 * Math.PI) * Math.sign(lat || 1), warm = Math.abs(lat) < 29 ? 1 : Math.abs(lat) < 50 ? smooth(-0.1, 0.5, summer) : 0, fu = V.stages[0].eng[0].fuel, plate = kind === 'mechazilla', rain = kind === 'ml1' || kind === 'shuttle';
  return { surf: SURF[terrain] ?? 0, night: dark && !/desert|sea|air|mountain/.test(terrain) ? warm * (/rainforest|tropic|marsh/.test(terrain) ? 1 : 0.7) : 0, wind: GUST[terrain] ?? 0.36, steam: fu !== 'solid' && fu !== 'hypergol' && kind !== 'air', water: /mechazilla|ml1|lut|shuttle|fss|umbilical|erector/.test(kind) && fu !== 'hypergol' && (plate || rain || V.cc === 'US') ? [plate ? -9 : rain ? -11 : -5, plate ? 5 : rain ? 20 : 7] : null };
}
export { enu };
