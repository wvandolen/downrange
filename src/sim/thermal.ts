// Skin temperature along a vehicle: convection, radiation, cryogenic propellant on the other side of the wall, and heat from the exhaust.
import { air, clamp, DEG, mix, norm, R, smooth, V3, dot, len } from './earth';
import type { Body, Vehicle } from './types';
export const ST = 8;   // stations, tail to nose
const SB = 5.67e-8;
export const STATION_NAMES = ['Engine bay', 'Aft skirt', 'Lower tank', 'Mid tank', 'Upper tank', 'Forward', 'Shoulder', 'Nose'];
export function heatAll(bodies: Body[], v: Vehicle) {
  const lastOf = new Map<string, Float32Array>(), F = v.fairing, topOf = Math.max(...v.stages.map(s => s.y + s.len));
  /** Lowest and highest point of a body, in metres up the stack. */
  const reach = (b: Body): [number, number] => { let lo = 1e9, hi = -1e9; const put = (a: number, z: number) => { lo = Math.min(lo, a); hi = Math.max(hi, z); }; for (const p of b.parts) { const s = v.stages.find(x => x.id === p) ?? v.straps?.find(x => p.startsWith(x.id)); if (s) put(s.y, s.y + s.len); else if (p.startsWith('fair') && F) put(F.y, F.y + F.len); else if (p === 'payload') put(v.capsule?.y ?? F?.y ?? topOf, v.height); else if (p === 'les') put(v.les?.y ?? topOf, v.height); } return lo < hi ? [lo, hi] : [0, v.height]; };
  const by = new Map(bodies.map(b => [b.id, b]));
  for (const b of bodies) {
    const k = b.track, out = new Float32Array(k.n * ST), T = new Float32Array(ST), up = b.parent ? lastOf.get(b.parent) : undefined;
    const st = v.stages.find(s => b.parts.includes(s.id)), strap = v.straps?.find(s => b.parts[0]?.startsWith(s.id)), src = strap && !b.main ? strap : st, fuel = src?.eng[0].fuel ?? 'solid';
    const steel = /starship|zhuque|atlasd/.test(v.id), foam = fuel === 'hydrolox' && !steel, carbon = v.id === 'electron', ship = b.stage === 'ship' || b.parts[0] === 'ship';
    const cp = steel ? 15800 : foam ? 2600 : carbon ? 5200 : 12500, eps = steel ? 0.35 : 0.85, Rn = Math.max(0.25, b.dia * (b.kind === 'stack' && !b.parent ? 0.09 : 0.2)), cryo = fuel === 'solid' || fuel === 'hypergol' ? 0 : 1, prop0 = Math.max(1, src?.prop ?? 1);
    if (up) { // a stage starts out with the skin it had as part of the whole, not with the tail of the rocket it has just left
      const [p0, p1] = reach(by.get(b.parent!)!), [c0, c1] = reach(b); for (let i = 0; i < ST; i++) { const x = clamp((mix(c0, c1, i / (ST - 1)) - p0) / (p1 - p0)) * (ST - 1), q = Math.min(ST - 2, Math.floor(x)); T[i] = mix(up[q], up[q + 1], x - q); if (c0 > p0 + 6 && i < 2) T[i] = Math.min(T[i], 300); } } else T.fill(292); out.set(T);
    const burning = (t: number) => { let n = 0; for (const f of b.fires) if (t >= f.t0 && t <= f.t1) n = 1; return n; };
    for (let j = 1; j < k.n; j++) {
      const dt0 = k.t[j] - k.t[j - 1], n = Math.min(6, Math.max(1, Math.ceil(dt0 / 4))), dt = Math.min(dt0, 90) / n, a = j * 3, p: V3 = [k.p[a], k.p[a + 1], k.p[a + 2]], vv: V3 = [k.v[a], k.v[a + 1], k.v[a + 2]], h = len(p) - R, A = air(h), V = len(vv), M = V / A.a, ax = norm([k.ax[a], k.ax[a + 1], k.ax[a + 2]]), ca = V > 30 ? dot(ax, vv) / V : 1, sa2 = 1 - ca * ca, Tr = A.T * (1 + 0.178 * M * M), fire = burning(k.t[j]), fill = clamp(k.prop[j] / prop0), back = ca < 0;
      const Ts = Math.min(Tr, 2600 + V * 0.9);
      for (let s = 0; s < n; s++) for (let i = 0; i < ST; i++) {
        const f = i / (ST - 1), lead = back ? 1 - f : f, noseW = smooth(0.72, 1, lead);
        // flat-plate heating along the hull, stagnation heating where the flow meets it head on
        const hc = (0.0019 + 0.0024 * noseW) * A.rho * V * 1005 + 4 * clamp(A.p / 101325), sg = 1.7415e-4 * V ** 3, qs = sg * Math.sqrt(A.rho) * (noseW * Math.abs(ca) / Math.sqrt(Rn) + sa2 * 0.78 / Math.sqrt(Math.max(0.5, b.dia / 2))) * smooth(900, 2200, V);
        const wet = i > 0 && i < ST - 1 && f < 0.12 + fill * 0.78 && cryo, tc = fuel === 'hydrolox' ? 24 : i < 4 ? 111 : 92, hin = wet ? (foam ? 1.4 : carbon ? 40 : 230) : 0, base = i < 2 && fire ? (i === 0 ? 62e3 : 9e3) * (0.35 + 0.65 * smooth(15e3, 60e3, h)) : 0;
        const C = ship && sa2 > 0.4 ? 2400 : cp, e = ship && sa2 > 0.4 ? 0.88 : eps, Ti = T[i], q = Math.max(hc * (Ts - Ti), hc * (Math.min(Ts, 900) - Ti) + qs * clamp(1 - Ti / 3200)) + hin * (tc - Ti) + base * clamp(1 - Ti / 1500) + 240 - e * SB * (Ti ** 4 - 230 ** 4), g = (hc + hin + 4 * e * SB * Ti ** 3 + base / 1500 + (qs / 3200)) / C;
        T[i] = clamp(Ti + q / C * (1 - Math.exp(-g * dt)) / Math.max(1e-9, g), 60, 3000);
      }
      out.set(T, j * ST);
    }
    b.track.heat = out; lastOf.set(b.id, T);
  }
}
export function tempsAt(b: Body, t: number, out: Float32Array) { const k = b.track; if (!k.heat) return out; let a = 0, e = k.n - 1; while (e - a > 1) { const c = (a + e) >> 1; if (k.t[c] <= t) a = c; else e = c; } const u = clamp((t - k.t[a]) / Math.max(1e-6, k.t[e] - k.t[a])); for (let i = 0; i < ST; i++) out[i] = mix(k.heat[a * ST + i], k.heat[e * ST + i], u); return out; }
export const _d = DEG;
