// Pressure waves: what an engine start, a shock cone or an explosion does to the air around it. A wave is worked out once and can then be asked for at any second, so time can run both ways.
import { add, air, clamp, dot, len, mix, mul, norm, R, smooth, sub, V3 } from './earth';
import { nozzle } from './exhaust';
import { levelOf, stateAt } from './fly';
import type { Body, Flight, Fuel, State } from './types';

const SEA = 101325, REF = 2e-5;
/** Peak pressure as a sound level, and back. */
export const dB = (p: number) => 20 * Math.log10(Math.max(1e-9, p) / REF), paOf = (d: number) => REF * 10 ** (d / 20), PSI = 6894.76;

export type WaveKind = 'start' | 'solid' | 'mach' | 'boom' | 'blast';
/** A ring that a wave leaves behind where its pressure has dropped to a round number. */
export interface Mark { /** metres from the source */ r: number; /** seconds after the wave set out */ t: number; /** pascal */ p: number; says: string; /** 0 loud, 1 breaks things, 2 brings houses down */ bad: 0 | 1 | 2 }
export interface Wave {
  kind: WaveKind; name: string; body: string; /** When it set out, from where (Earth-fixed metres), and how high that is. */ t0: number; c: V3; h: number; /** Speed of sound and air pressure there. */ a: number; pa: number;
  /** Peak pressure above that of the air, in pascal, `r` metres out. */ over(r: number): number; /** How far out it is after `s` seconds, and when it gets to `r`. */ at(s: number): number; when(r: number): number;
  marks: Mark[]; /** An explosion runs over these nine rings within its first second. They have no names. */ quick?: { t: number; r: number }[]; /** After this many seconds there is nothing left to show. */ life: number; /** An explosion: kilograms of TNT, and the share of the propellant that this stands for. */ tnt?: number; share?: number;
}
/** How fast a front runs: a strong shock outruns sound (Rankine and Hugoniot, for air). */
export const front = (w: Wave, r: number) => w.a * Math.sqrt(1 + 6 / 7 * w.over(r) / w.pa);
/** The distance at which a falling pressure gets down to `p`. */
export function reach(over: (r: number) => number, p: number, lo = 1, hi = 4e5) { if (over(hi) > p) return hi; if (over(lo) < p) return lo; for (let i = 0; i < 48; i++) { const m = Math.sqrt(lo * hi); if (over(m) > p) lo = m; else hi = m; } return Math.sqrt(lo * hi); }

/** The front crosses a ring this often, in seconds. */
export const BEAT = 0.17;
/** Five rings at even distances, the first one `r0` metres out: a front at the speed of sound `a` runs over one every BEAT. */
function ladder(over: (r: number) => number, when: (r: number) => number, r0: number, a: number): Mark[] { return [0, 1, 2, 3, 4].map(i => { const r = r0 + i * a * BEAT; return { r, t: when(r), p: over(r), says: '', bad: 0 as const }; }); }
const weak = (o: { kind: WaveKind; name: string; body: string; t0: number; c: V3; h: number }, over: (r: number) => number, r0: number): Wave => { const A = air(o.h), when = (r: number) => r / A.a; return { ...o, a: A.a, pa: A.p, over, at: s => A.a * Math.max(0, s), when, marks: ladder(over, when, r0, A.a), life: Math.min(18, when(reach(over, paOf(117), r0))) }; };

// ------------------------------------------------------------------------------------------------ engines
/** Thrust in newtons, jet power in watts, and the width of all lit nozzles taken together. */
export function engines(b: Body, t: number, pa: number) {
  let F = 0, P = 0, A = 0, Y = 0, S = 0; b.engines.forEach((e, i) => e.eng.at.forEach((_, j) => { const l = levelOf(b, i, j, t); if (l < 0.02) return; const k = 1000 * Math.max(0, l * e.eng.vac - (e.eng.vac - e.eng.sl) * pa / 101325); F += k; P += 0.5 * k * e.eng.isp * 9.80665; A += e.eng.d * e.eng.d; Y += k * e.y; if (e.eng.fuel === 'solid') S += k; }));
  return { F, P, De: Math.sqrt(A), y: F ? Y / F : 0, solid: F ? S / F : 0 };
}
const MOL: Record<Fuel, number> = { methalox: 21.8, kerolox: 23.5, hydrolox: 13.6, solid: 28.5, hypergol: 23.2 };
/** Near the ground a source fills half a sphere, high up a whole one. */
const spread = (h: number) => 2 * Math.PI * (1 + smooth(20, 260, h));
/** Gas that comes on suddenly pushes the air aside like a piston. The pressure of that push, in pascal at one metre: air density x growth of the gas flow / (area at one metre). `rise` is how long the engine takes to come up. */
export const push = (fuel: Fuel, flow: number, rise: number, h: number) => { const A = air(h), hot = 2250, gas = 8314.46 / MOL[fuel] * hot / A.p; return A.rho * gas * flow / rise / spread(h); };
/** What a steady jet sounds like where it is loudest, pascal at one metre. Half a percent of the power of the jet turns into sound. */
export const roar = (P: number, h: number) => paOf(10 * Math.log10(0.005 * Math.max(1, P) / 1e-12) - 10 * Math.log10(spread(h)) + 5) * Math.sqrt(air(h).rho / 1.225);

/** One breath of engine noise on its way out. Behind something slower than sound the breaths sit one inside the other; past Mach 1 they pile up into the shock cone. */
export interface Breath { /** when it left */ t: number; c: V3; r: number; p: number }
export function noise(f: Flight, T: number, every = 0.9, keep = 6.4): Breath[] {
  const out: Breath[] = []; for (const b of f.bodies) { if (!b.engines.length || b.kind === 'fairing' || b.kind === 'les' || T < b.t0 || T - keep > b.t1) continue; for (let k = Math.ceil((T - keep) / every); k * every < T - 0.03; k++) { const t = k * every; if (t < b.t0 || t >= b.t1) continue; const s = stateAt(b, t); if (s.pa < 1200) continue; const e = engines(b, t, s.pa); if (e.F < 3e3) continue; const c = add(s.p, s.ax, e.y - b.cg), h = Math.max(0, len(c) - R), r = air(h).a * (T - t), p = roar(e.P, h) / Math.max(8, r) * smooth(1200, 9000, s.pa); if (dB(p) > 116) out.push({ t, c, r, p }); } } return out;
}

// ------------------------------------------------------------------------------------------------ faster than sound
/** Peak pressure of a sonic boom `d` metres from the path of something `L` metres long (Carlson's simplified method). Blunt things push harder than slender ones. */
export const crack = (M: number, L: number, d: number, p: number, blunt: number) => p * mix(0.085, 0.12, blunt) * Math.max(0, M * M - 1) ** 0.125 * (L / Math.max(L * 0.05, d)) ** 0.75;
/** Stretches of a flight in which a body outruns sound in air thick enough to matter. */
interface Dash { a: number; z: number; /** it slowed down through Mach 1 */ slows: boolean; /** it sped up through Mach 1 */ grows: boolean }
const dashes = new WeakMap<object, Dash[]>(); const THIN = 25;
export function dashesOf(b: Body): Dash[] {
  let o = dashes.get(b.track); if (o) return o; o = []; const end = b.track.t[b.track.n - 1]; let on = -1, grows = false, was: State | null = null; const over = (s: State) => s.mach > 1 && s.pa > THIN; const cut = (a: number, z: number, want: boolean) => { for (let i = 0; i < 14; i++) { const m = (a + z) / 2; if (over(stateAt(b, m)) === want) z = m; else a = m; } return (a + z) / 2; };
  for (let t = Math.max(0, b.t0), p = t; ; ) { const s = stateAt(b, t), q = over(s); if (q && on < 0) { on = was ? cut(p, t, true) : t; grows = !was || was.pa > THIN; } else if (!q && on >= 0) { const z = cut(p, t, false); o.push({ a: on, z, slows: s.pa > THIN, grows }); on = -1; } if (t >= end) { if (on >= 0) o.push({ a: on, z: end, slows: false, grows }); break; } was = s; p = t; t = Math.min(end, t + (s.alt < 1e5 ? (s.speed < 20 && s.alt < 200 ? 8 : 0.5) : s.alt < 2e5 ? 4 : 20)); }
  dashes.set(b.track, o); return o;
}
/** The ones whose shocks are shown: the vehicle itself and whatever flies home. */
const loud = (b: Body) => b.main || b.end === 'landed'; const blunt = (b: Body, s: State) => b.main && s.vr > 0 ? 0 : 1;
export interface Cone { b: Body; tip: V3; /** the way the air streams past, unit length */ back: V3; M: number; /** half angle, radians */ mu: number; /** how far back it has grown since Mach 1, metres along the axis */ L: number; /** Peak pressure `d` metres from the axis. */ over(d: number): number; tail: boolean }
export function cones(f: Flight, T: number, span: (b: Body) => [number, number]): Cone[] {
  const out: Cone[] = []; for (const b of f.bodies) { if (!loud(b) || T < b.t0 || T > b.t1 || !b.parts.length) continue; const d = dashesOf(b).find(q => T >= q.a && T <= q.z); if (!d) continue; const s = stateAt(b, T); if (s.mach < 1.004) continue; const v = norm(s.v), sp = span(b), up = dot(v, s.ax) >= 0, y = up ? sp : [sp[1], sp[0]], L = (T - d.a) * (s.speed - s.speed * s.speed / (s.mach * s.mach) / s.speed), len0 = sp[1] - sp[0], bl = blunt(b, s);
    for (const tail of [false, true]) out.push({ b, tip: add(s.p, s.ax, y[tail ? 0 : 1] - b.cg), back: mul(v, -1), M: s.mach, mu: Math.asin(1 / s.mach), L: Math.max(0, L), over: q => crack(s.mach, len0, q, s.pa, bl) * (tail ? 0.8 : 1), tail }); } return out;
}

// ------------------------------------------------------------------------------------------------ explosions
/** Peak pressure in units of the air pressure, `z` metres from 1 kg of TNT at sea level (Kinney and Graham, Explosive Shocks in Air). */
export const kinney = (z: number) => 808 * (1 + (z / 4.5) ** 2) / Math.sqrt((1 + (z / 0.048) ** 2) * (1 + (z / 0.32) ** 2) * (1 + (z / 1.35) ** 2));
/** How much of each propellant goes off at once when a rocket bursts near the ground. The rest burns in the fireball. Estimates: tests and accidents gave anything from almost nothing to more than this. */
export const SHARE: Record<Fuel, number> = { methalox: 0.1, kerolox: 0.1, hydrolox: 0.1, hypergol: 0.05, solid: 0.02 };
/** What a pressure does to a town, after the table in NOAA's ALOHA, the program fire brigades use. */
export const HARM: [number, string, Mark['bad']][] = [[10 * PSI, 'Buildings flattened', 2], [5 * PSI, 'Wooden poles snap', 2], [2 * PSI, 'Walls and roofs of houses give way', 1], [PSI, 'Houses no longer fit to live in', 1], [0.5 * PSI, 'Most windows break', 1], [0.15 * PSI, 'Weak panes break', 0], [0.04 * PSI, 'A loud bang', 0]];
/** Tonnes of each propellant still on board a body. */
export function onBoard(f: Flight, b: Body, t: number): { fuel: Fuel; t: number }[] {
  const V = f.vehicle, s = stateAt(b, t), out: { fuel: Fuel; t: number }[] = []; for (const st of V.stages) if (b.parts.includes(st.id)) out.push({ fuel: st.eng[0].fuel, t: b.stage === st.id || !b.main ? s.prop : st.prop });
  for (const g of V.straps ?? []) for (let j = 0; j < g.count; j++) if (b.parts.includes(g.id + j)) { if (!b.main) { if (g.eng[0].fuel !== 'solid') out.push({ fuel: g.eng[0].fuel, t: s.prop }); continue; } const q = b.fires.filter(x => b.engines[x.eng].part === g.id + j), a = Math.min(1e9, ...q.map(x => x.t0)), z = a + (g.burn ?? 120); out.push({ fuel: g.eng[0].fuel, t: g.prop * clamp(1 - (t - a) / (z - a)) }); } return out.filter(x => x.t > 0.01);
}
/** Above this there is too little air to push on, and an explosion sends out no wave worth the name. */
export const airless = (h: number) => air(h).p < 2;
/** TNT that would do the same harm, in kg. Tanks that are cut open in flight have less time to mix than tanks that fall on a pad, and in thin air they blow themselves empty before much of it has met. */
export const tntOf = (left: { fuel: Fuel; t: number }[], h: number) => left.reduce((a, x) => a + x.t * 1000 * SHARE[x.fuel], 0) * mix(1, 0.5, smooth(30, 250, h)) * mix(1, 0.4, smooth(12e3, 50e3, h));
export function blast(o: { name: string; body: string; t0: number; c: V3 }, kg: number, share = 0): Wave {
  const h = Math.max(0, len(o.c) - R), A = air(h), low = 1 + 0.8 * smooth(1, 0, h / (3 * Math.cbrt(kg) + 1)), k = Math.cbrt(kg * low) / Math.cbrt(A.rho / 1.225), down = Math.min(1.4, Math.sqrt(SEA / A.p)), over = (r: number) => kinney(r / k) * A.p * mix(1, down, smooth(0.75 * h, 1.1 * h + 1, r)); // the thicker air lower down takes the wave up a little
  const N = 220, r0 = 0.05 * k, r1 = Math.max(3e4, 900 * k), rs: number[] = [r0], ts: number[] = [0]; for (let i = 1; i <= N; i++) { const r = r0 * (r1 / r0) ** (i / N), m = Math.sqrt(r * rs[i - 1]); ts.push(ts[i - 1] + (r - rs[i - 1]) / (A.a * Math.sqrt(1 + 6 / 7 * kinney(m / k)))); rs.push(r); }
  const look = (x: number, X: number[], Y: number[]) => { if (x <= X[0]) return Y[0]; if (x >= X[N]) return Y[N] + (x - X[N]) * (Y === rs ? A.a : 1 / A.a); let a = 0, b = N; while (b - a > 1) { const c = (a + b) >> 1; if (X[c] <= x) a = c; else b = c; } return mix(Y[a], Y[b], (x - X[a]) / (X[b] - X[a])); }, at = (s: number) => s <= 0 ? 0 : look(s, ts, rs), when = (r: number) => look(r, rs, ts);
  let marks: Mark[] = HARM.map(([p, says, bad]) => ({ p, says, bad, r: reach(over, p, r0) })).filter(m => m.r > Math.max(12, 0.7 * k) && m.r < 6e4).map(m => ({ ...m, /* no houses up there */ says: h > 2500 && m.r < h * 0.98 ? '' : m.says, t: when(m.r) })); if (marks.length < 4) marks = ladder(over, when, Math.max(70, 2 * k), A.a); const quick = Array.from({ length: 9 }, (_, i) => ({ t: 0.1 + i * 0.11, r: at(0.1 + i * 0.11) })); return { kind: 'blast', ...o, h, a: A.a, pa: A.p, over, at, when, marks, quick, life: Math.min(75, when(reach(over, paOf(134), r0))), tnt: kg, share };
}

// ------------------------------------------------------------------------------------------------ a whole flight
/** Every wave worth a name, in the order in which they set out. */
export function wavesOf(f: Flight): Wave[] {
  const out: Wave[] = []; for (const b of f.bodies) {
    if (b.kind === 'fairing' || b.kind === 'les' || !b.track) continue; const at = new Map<number, { flow: number; P: number; fuel: Fuel; y: number; x: number; z: number }>(); // engines that start together make one wave
    for (const q of b.fires) { if (q.t0 < b.t0 - 0.01 || q.t0 >= b.t1 || (typeof q.k !== 'number' && q.k[0][1] > 0.021 && q.k[0][1] < 0.1)) continue; const e = b.engines[q.eng], n = q.idx?.length ?? e.eng.at.length, flow = n * nozzle(e.eng).flow * (typeof q.k === 'number' ? q.k : 0.95), key = [...at.keys()].find(k => Math.abs(k - q.t0) < 0.06) ?? q.t0, o = at.get(key) ?? { flow: 0, P: 0, fuel: e.eng.fuel, y: 0, x: 0, z: 0 }; at.set(key, { flow: o.flow + flow, P: o.P + 0.5 * flow * (e.eng.isp * 9.80665) ** 2, fuel: e.eng.fuel === 'solid' ? 'solid' : o.fuel, y: o.y + e.y * flow, x: o.x + e.off[0] * flow, z: o.z + e.off[1] * flow }); }
    const mine: Wave[] = []; for (const [t0, o] of at) { const s = stateAt(b, t0); if (s.pa < 1500 || o.flow < 1) continue; const c = add(s.p, s.ax, o.y / o.flow - b.cg), h = Math.max(0, len(c) - R), solid = o.fuel === 'solid', p1 = Math.hypot(push(o.fuel, o.flow, solid ? 0.055 : 0.25, h), roar(o.P, h)), pad = t0 < 1.2, home = b.end === 'landed' && s.vr < 0; mine.push(weak({ kind: solid ? 'solid' : 'start', name: pad ? (solid && f.vehicle.straps?.length ? 'Solid boosters light' : 'Ignition overpressure') : home ? 'Landing burn lights' : solid ? 'Solid boosters light' : 'Engines light', body: b.id, t0, c, h }, r => p1 / Math.max(3, r), 58)); }
    mine.sort((x, y) => x.t0 - y.t0); for (let i = 0; i < mine.length;) { let j = i + 1; while (j < mine.length && mine[j].t0 - mine[j - 1].t0 < 1.3) j++; const g = mine.slice(i, j), top = g.reduce((x, y) => y.over(100) >= x.over(100) ? y : x); for (const w of g) if (w !== top) w.marks = []; i = j; } out.push(...mine); // only the strongest of a quick run leaves rings
    if (loud(b)) for (const d of dashesOf(b)) for (const [t, down] of [[d.a, false], [d.z, true]] as const) { if (t >= b.t1 || (down ? !d.slows : !d.grows || !b.main)) continue; const s = stateAt(b, t); if (s.pa < 1500) continue; const L = b.len, k = down ? 1.45 : 1.2, g = down ? 1.9 * Math.sqrt(SEA / s.pa) : 1; /* a boom is given as the ground gets it: doubled by the echo */ if (down === (s.vr < 0)) out.push(weak({ kind: down ? 'boom' : 'mach', name: down ? 'Sonic boom' : 'Past the speed of sound', body: b.id, t0: t, c: s.p, h: s.alt }, r => crack(k, L, r, s.pa, down ? 1 : 0) * g, 120)); }
  }
  for (const q of f.booms ?? []) if (!airless(q.h)) out.push(blast({ name: 'Blast wave', body: q.id, t0: q.t, c: q.p }, q.tnt, q.share)); return out.sort((x, y) => x.t0 - y.t0);
}
/** Seconds after which a wave gets to a place. */
export const arrive = (w: Wave, p: V3) => w.when(len(sub(p, w.c)));
