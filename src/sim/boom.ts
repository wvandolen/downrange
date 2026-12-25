// What happens when a rocket comes apart: the flight is cut short at that second and goes on as a cloud of debris. The way back is kept, so that everything can be put together again.
import { add, air, cross, len, mul, norm, OMEGA, R, smooth, V3 } from './earth';
import { grav, stateAt } from './fly';
import { ST } from './thermal';
import { onBoard, tntOf } from './waves';
import type { Body, Boom, Ev, Flight, Track } from './types';

/** What a burst looks like at a height. `low` is 1 in the thick air near the ground: fire, soot, a cloud that rises. `open` is 1 in space: a flash, and gas that flies apart for good. Between the two the fire is short and leaves a wide pale cloud. */
export interface Ball { /** metres across once it stops growing */ size: number; /** seconds of fire */ lasts: number; /** what both would be at sea level */ size0: number; lasts0: number; low: number; open: number }
/** The fireball of so many tonnes of propellant `h` metres up. Size and time at sea level: Gayle and Bransford, NASA TM X-53314, 1965. Higher up the gas swells until its pressure is down to that of the air, which takes three times the width for every 27 times less pressure, or until it is spread too thin to see (20 g for every square metre). Less air also means less oxygen, and a hot cloud that size cools at once. */
export const ball = (t: number, h: number): Ball => { const A = air(Math.max(0, h)), lb = Math.max(50, t * 2204.6), size0 = 9.56 * lb ** 0.325 * 0.3048, lasts0 = 0.196 * lb ** 0.349; return { size0, lasts0, size: Math.max(20, Math.min(size0 * (101325 / Math.max(1e-6, A.p)) ** (1 / 3), 2 * Math.sqrt(lb / 2.2046 / (4 * Math.PI * 0.02)))), lasts: lasts0 * (0.03 + 0.97 * Math.min(1, A.rho / 1.225) ** 0.35), low: smooth(0.03, 0.35, A.rho), open: smooth(3e-4, 4e-6, A.rho) }; };
const W: V3 = [0, 0, OMEGA];
/** Moves something loose through the air, seen from the turning Earth. `beta` is its weight in kg for every square metre of drag. */
export const loose = (p: V3, v: V3, beta: number): V3 => { const h = len(p) - R, A = air(h), V = len(v); return add(add(add(grav(p), cross(W, v), -2), cross(W, cross(W, p)), -1), v, -A.rho * V / (2 * beta)); };

/** The cloud as a whole. Low down it stops, hangs in the air and slowly rises with its own heat; high up there is nothing to stop it, and it falls round the curve of the Earth like anything else. */
function drift(b: Body, t0: number, size: number): { k: Track; end: number; ground: boolean } {
  const s = stateAt(b, t0), low = s.rho > 0.1, t: number[] = [], P: number[] = [], V: number[] = [], ax: number[] = [], sd: number[] = []; let p = s.p, v = s.v, T = t0, ground = false; const put = () => { t.push(T); P.push(...p); V.push(...v); ax.push(...s.ax); sd.push(...s.sd); }; put();
  for (const last = t0 + (low ? 80 : 900); T < last;) {
    const age = T - t0, dt = age < 4 ? 0.05 : age < 30 ? 0.1 : 0.25; for (let i = 0; i < (age < 4 ? 2 : 4); i++) { const up = norm(p); let a: V3; if (low) { const w = mul(up, 0.55 * Math.sqrt(9.8 * size * 0.5) * smooth(0, 5, age)), d: V3 = [w[0] - v[0], w[1] - v[1], w[2] - v[2]]; a = mul(d, 0.4 + len(d) / (28 / air(len(p) - R).rho)); } else a = loose(p, v, 160); p = add(add(p, v, dt), a, dt * dt / 2); v = add(v, a, dt); T += dt; }
    if (len(p) - R < 2) { ground = !low; p = mul(norm(p), R + 2); v = [0, 0, 0]; put(); if (ground) break; } put();
  }
  const n = t.length; return { k: { n, t: Float64Array.from(t), p: Float64Array.from(P), v: Float64Array.from(V), ax: Float32Array.from(ax), sd: Float32Array.from(sd), m: new Float32Array(n).fill(s.m), prop: new Float32Array(n), heat: new Float32Array(n * ST).fill(292) }, end: t[n - 1], ground };
}
/** The body that a name stands for at a time. */
export const bodyAt = (f: Flight, id: string, t: number) => { if (id !== 'main') return f.bodies.find(b => b.id === id && t >= b.t0 && t < b.t1); const M = f.bodies.filter(b => b.main); return M.find(b => t < b.t1) ?? M[M.length - 1]; };
/** Blows a body up at time `t`. Whatever it would have become later never comes to be. Returns the way back, or null when there is nothing there to blow up. */
export function explode(f: Flight, o: { t: number; id: string; real?: boolean; why?: string; name?: string }): (() => void) | null {
  const b = bodyAt(f, o.id, o.t); if (!b || b.kind === 'debris' || o.t >= b.t1) return null; const t = Math.max(o.t, b.t0 + 0.02), keep = { bodies: f.bodies, events: f.events, tEnd: f.tEnd, mainEnd: f.mainEnd, booms: f.booms, t1: b.t1, end: b.end, endText: b.endText };
  const s = stateAt(b, t), left = onBoard(f, b, t), all = left.reduce((a, x) => a + x.t, 0), h = Math.max(0, s.alt), tnt = Math.max(5, tntOf(left, h)), q = ball(all, h), n = (f.booms?.length ?? 0) + 1, d = drift(b, t, q.size0);
  const wreck: Body = { id: 'wreck' + n, name: 'Debris', kind: 'debris', parts: [], cg: 0, t0: t, t1: d.end, parent: b.id, track: d.k, engines: [], fires: [], tank: 1, stage: '', end: 'lost', endText: 'Destroyed', main: b.main, len: Math.max(20, q.size0 * 0.5), dia: q.size0 * 0.3 };
  const boom: Boom = { id: b.id, wreck: wreck.id, t, p: s.p, v: s.v, h, left, tnt, share: all > 0 ? tnt / (all * 1000) : 0, ...q, ax: s.ax, long: b.len, real: !!o.real, why: o.why ?? '' };
  b.t1 = t; b.end = 'lost'; b.endText = 'Destroyed'; const on = f.bodies.filter(x => x === b || !b.main || x.t0 < t - 1e-6), ids = new Set(on.map(x => x.id)); on.push(wreck); on.sort((x, y) => x.t0 - y.t0 || +y.main - +x.main); f.bodies = on;
  const ev: Ev = { id: 'boom' + n, name: o.name ?? (o.real ? 'Vehicle lost' : b.main ? 'Destruct' : `${b.name} destroyed`), t, body: b.id, kind: 'main' }; f.events = [...f.events.filter(e => e.t <= t || (ids.has(e.body) && e.body !== b.id)), ev].sort((x, y) => x.t - y.t); f.booms = [...(f.booms ?? []), boom];
  if (b.main) { f.mainEnd = Math.min(f.mainEnd, t); f.tEnd = Math.max(d.end, ...f.events.map(e => e.t + 24)); } return () => { Object.assign(f, { bodies: keep.bodies, events: keep.events, tEnd: keep.tEnd, mainEnd: keep.mainEnd, booms: keep.booms }); b.t1 = keep.t1; b.end = keep.end; b.endText = keep.endText; };
}
