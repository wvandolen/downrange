// What happens when a rocket comes apart: the flight is cut short at that second and goes on as a cloud of debris. The way back is kept, so that everything can be put together again.
import { add, air, cross, len, mul, norm, OMEGA, R, smooth, V3 } from './earth';
import { grav, stateAt } from './fly';
import { ST } from './thermal';
import { onBoard, tntOf } from './waves';
import type { Body, Boom, Ev, Flight, Track } from './types';

/** Size (m) and burning time (s) of the fireball of so many tonnes of propellant (Gayle and Bransford, NASA TM X-53314, 1965). In thin air there is less to hold it together. */
export const ball = (t: number, rho = 1.225) => { const lb = Math.max(50, t * 2204.6); return { size: 9.56 * lb ** 0.325 * 0.3048 * Math.min(6, (1.225 / Math.max(1e-9, rho)) ** 0.25), lasts: 0.196 * lb ** 0.349 }; };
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
  const s = stateAt(b, t), left = onBoard(f, b, t), all = left.reduce((a, x) => a + x.t, 0), h = Math.max(0, s.alt), tnt = Math.max(5, tntOf(left, h)), q = ball(all, s.rho), n = (f.booms?.length ?? 0) + 1, d = drift(b, t, q.size);
  const wreck: Body = { id: 'wreck' + n, name: 'Debris', kind: 'debris', parts: [], cg: 0, t0: t, t1: d.end, parent: b.id, track: d.k, engines: [], fires: [], tank: 1, stage: '', end: 'lost', endText: 'Destroyed', main: b.main, len: Math.max(20, q.size * 0.5), dia: q.size * 0.3 };
  const boom: Boom = { id: b.id, wreck: wreck.id, t, p: s.p, v: s.v, h, left, tnt, share: all > 0 ? tnt / (all * 1000) : 0, size: q.size, lasts: q.lasts, real: !!o.real, why: o.why ?? '' };
  b.t1 = t; b.end = 'lost'; b.endText = 'Destroyed'; const on = f.bodies.filter(x => x === b || !b.main || x.t0 < t - 1e-6), ids = new Set(on.map(x => x.id)); on.push(wreck); on.sort((x, y) => x.t0 - y.t0 || +y.main - +x.main); f.bodies = on;
  const ev: Ev = { id: 'boom' + n, name: o.name ?? (o.real ? 'Vehicle lost' : b.main ? 'Destruct' : `${b.name} destroyed`), t, body: b.id, kind: 'main' }; f.events = [...f.events.filter(e => e.t <= t || (ids.has(e.body) && e.body !== b.id)), ev].sort((x, y) => x.t - y.t); f.booms = [...(f.booms ?? []), boom];
  if (b.main) { f.mainEnd = Math.min(f.mainEnd, t); f.tEnd = Math.max(d.end, ...f.events.map(e => e.t + 24)); } return () => { Object.assign(f, { bodies: keep.bodies, events: keep.events, tEnd: keep.tEnd, mainEnd: keep.mainEnd, booms: keep.booms }); b.t1 = keep.t1; b.end = keep.end; b.endText = keep.endText; };
}
