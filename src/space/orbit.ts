// Orbit maths in doubles. World frame of the space views: Sun-centred, ecliptic and equinox of J2000, kilometres, days since J2000.
export type V3 = [number, number, number];
export const AU = 149597870.7, DEG = Math.PI / 180, TAU = Math.PI * 2, GM_SUN = 132712440041.9, LIGHT = 299792.458, OBL = 23.4392911 * DEG;
const CO = Math.cos(OBL), SO = Math.sin(OBL);
/** From the equator of J2000 to the ecliptic. */
export const ecl = (v: V3): V3 => [v[0], v[1] * CO + v[2] * SO, v[2] * CO - v[1] * SO];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const clamp = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, t: number) => a + (b - a) * t, smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Turns `v` round the unit axis `k`. */
export const turn = (v: V3, k: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
/** Three axes of a body or a reference plane: x and y in the plane, z along the pole. */
export interface Axes { x: V3; y: V3; z: V3 }
/** Axes of the plane whose pole points at `ra`, `dec` (degrees); x where the plane climbs through the equator of J2000, turned on by `w` degrees. */
export function poleAxes(ra: number, dec: number, w = 0): Axes { const a = ra * DEG, d = dec * DEG, z = ecl([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]), n = ecl([-Math.sin(a), Math.cos(a), 0]), m = cross(z, n), c = Math.cos(w * DEG), s = Math.sin(w * DEG); return { z, x: [n[0] * c + m[0] * s, n[1] * c + m[1] * s, n[2] * c + m[2] * s], y: [m[0] * c - n[0] * s, m[1] * c - n[1] * s, m[2] * c - n[2] * s] }; }
export const ECL: Axes = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
export const inAxes = (A: Axes, v: V3): V3 => [A.x[0] * v[0] + A.y[0] * v[1] + A.z[0] * v[2], A.x[1] * v[0] + A.y[1] * v[1] + A.z[1] * v[2], A.x[2] * v[0] + A.y[2] * v[1] + A.z[2] * v[2]];
export const toAxes = (A: Axes, v: V3): V3 => [dot(A.x, v), dot(A.y, v), dot(A.z, v)];
/** Shape and lie of an orbit. `n` in radians a day is the speed of the mean anomaly, `M` its value at `t0`. */
export interface Orbit { q: number; e: number; i: number; w: number; N: number; M: number; n: number; t0: number; A: Axes; dw?: number; dN?: number; mu?: number }
export function eccentric(M: number, e: number) { M = M % TAU; if (M > Math.PI) M -= TAU; if (M < -Math.PI) M += TAU; let E = M + e * 0.85 * Math.sign(Math.sin(M) || 1); for (let k = 0; k < 12; k++) { const s = Math.sin(E), c = Math.cos(E), f = E - e * s - M, g = 1 - e * c, d = f / (g - f * e * s / (2 * g)); E -= d; if (Math.abs(d) < 1e-12) break; } return E; }
const C2 = (z: number) => Math.abs(z) < 0.05 ? 0.5 - z / 24 + z * z / 720 - z * z * z / 40320 : z > 0 ? (1 - Math.cos(Math.sqrt(z))) / z : (Math.cosh(Math.sqrt(-z)) - 1) / -z, C3 = (z: number) => { if (Math.abs(z) < 0.05) return 1 / 6 - z / 120 + z * z / 5040 - z * z * z / 362880; const s = Math.sqrt(Math.abs(z)); return z > 0 ? (s - Math.sin(s)) / (s * s * s) : (Math.sinh(s) - s) / (s * s * s); };
/** Place in the plane of the orbit, with the low point on x. Works for ellipses, parabolas and hyperbolas alike: `M` counts from the low point. */
export function inPlane(q: number, e: number, M: number, n: number): [number, number] {
  if (e < 0.9) { const E = eccentric(M, e), a = q / (1 - e); return [a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E)]; }
  if (e < 1) { M = M % TAU; if (M > Math.PI) M -= TAU; if (M < -Math.PI) M += TAU; } // near-parabolic: Kepler's equation in universal form, in units of q and of the time in which a circle at q turns one radian
  const n0 = n / Math.pow(Math.abs(1 - e) || 1, 1.5), t = Math.abs(M / n * n0), al = 1 - e, r = Math.cbrt(3 * t + Math.sqrt(9 * t * t + 8)); let s = r - 2 / r; if (e < 1) s = Math.min(s, Math.PI / Math.sqrt(al)); else if (e > 1.02) s = Math.min(s, Math.asinh(Math.max(t * Math.pow(e - 1, 1.5), 0) / e + 1) / Math.sqrt(e - 1) + 1);
  for (let k = 0; k < 40; k++) { const z = al * s * s, u2 = s * s * C2(z), u3 = s * s * s * C3(z), d = (s + e * u3 - t) / (1 + e * u2); s -= d; if (Math.abs(d) < 1e-11 * (1 + s)) break; } const z = al * s * s, u1 = s * (1 - z * C3(z)); return [q * (1 - s * s * C2(z)), q * Math.sqrt(1 + e) * u1 * Math.sign(M)];
}
export function place(o: Orbit, t: number): V3 {
  const d = t - o.t0, [x, y] = inPlane(o.q, o.e, o.M + o.n * d, o.n), w = o.w + (o.dw ?? 0) * d, N = o.N + (o.dN ?? 0) * d, cw = Math.cos(w), sw = Math.sin(w), cN = Math.cos(N), sN = Math.sin(N), ci = Math.cos(o.i), si = Math.sin(o.i), u = x * cw - y * sw, v = x * sw + y * cw; return inAxes(o.A, [u * cN - v * ci * sN, u * sN + v * ci * cN, v * si]);
}
/** Halfway between the angle round the ellipse and the direction its edge faces: even steps of this keep a long thin orbit smooth at both ends. */
export const even = (E: number, e: number) => (E + Math.atan2(Math.sin(E), Math.sqrt(1 - e * e) * Math.cos(E))) / 2;
function atEven(g: number, e: number) { g -= TAU * Math.floor(g / TAU + 0.5); if (e < 0.02) return g; let a = -Math.PI, b = Math.PI; for (let k = 0; k < 34; k++) { const m = (a + b) / 2; if (even(m, e) < g) a = m; else b = m; } return (a + b) / 2; }
/** The outline of an orbit as points, starting at the body itself; `half` days to each side when it never closes. */
export function outline(o: Orbit, t: number, N = 256, far = 4e10): V3[] {
  const out: V3[] = [], w = o.w + (o.dw ?? 0) * (t - o.t0), Nn = o.N + (o.dN ?? 0) * (t - o.t0), cw = Math.cos(w), sw = Math.sin(w), cN = Math.cos(Nn), sN = Math.sin(Nn), ci = Math.cos(o.i), si = Math.sin(o.i), put = (x: number, y: number) => { const u = x * cw - y * sw, v = x * sw + y * cw; out.push(inAxes(o.A, [u * cN - v * ci * sN, u * sN + v * ci * cN, v * si])); };
  const [px, py] = inPlane(o.q, o.e, o.M + o.n * (t - o.t0), o.n), f0 = Math.atan2(py, px), p = o.q * (1 + o.e), r = Math.hypot(px, py);
  if (o.e < 1 && o.q * (1 + o.e) / (1 - o.e) < far) { const a = o.q / (1 - o.e), b = a * Math.sqrt(1 - o.e * o.e), E0 = Math.atan2(py / b, px / a + o.e), g0 = even(E0, o.e); for (let k = 0; k <= N; k++) { const E = k === 0 ? E0 : atEven(g0 - k / N * TAU, o.e); put(a * (Math.cos(E) - o.e), b * Math.sin(E)); } return out; }
  const fm = Math.acos(clamp((p / Math.max(far, r * 1.05) - 1) / o.e, -1, 1)), k0 = Math.abs(f0) < fm ? f0 : fm * Math.sign(f0); for (let k = 0; k <= N; k++) { const f = mix(k0, -fm, k / N), R = p / (1 + o.e * Math.cos(f)); put(R * Math.cos(f), R * Math.sin(f)); } return out;
}
/** The orbit that goes through a place at a speed. `r` in km, `v` in km/s, both already along the axes `A`. */
export function fromState(r: V3, v: V3, mu: number, t: number, A: Axes = ECL): Orbit {
  const h = cross(r, v), R = len(r), H = len(h), rv = dot(r, v), k = dot(v, v) - mu / R, ev: V3 = [(k * r[0] - rv * v[0]) / mu, (k * r[1] - rv * v[1]) / mu, (k * r[2] - rv * v[2]) / mu], e = Math.max(1e-9, len(ev)), i = Math.acos(clamp(h[2] / H, -1, 1)), N = Math.atan2(h[0], -h[1]), nx: V3 = [Math.cos(N), Math.sin(N), 0], ny = norm(cross(h, nx)), w = Math.atan2(dot(ev, ny), dot(ev, nx)), q = H * H / mu / (1 + e), al = 1 - e, n0 = Math.sqrt(mu / (q * q * q)) * 86400, pv = norm(ev), qv = norm(cross(h, pv)), x = dot(r, pv), y = dot(r, qv);
  let M: number; const n = n0 * Math.pow(Math.max(Math.abs(al), 1e-9), 1.5); if (e < 1) { const a = q / al, E = Math.atan2(y / (a * Math.sqrt(1 - e * e)), x / a + e); M = E - e * Math.sin(E); } else { const a = q / (e - 1), F = Math.asinh(y / (a * Math.sqrt(e * e - 1))); M = e * Math.sinh(F) - F; } return { q, e, i, w, N, M, n, t0: t, A, mu };
}
/** Speed in km/s, from two places a moment apart. */
export const speed = (at: (t: number) => V3 | null, t: number, h = 1 / 1440) => { const a = at(t - h), b = at(t + h); return a && b ? len(sub(b, a)) / (2 * h * 86400) : NaN; };
export const dayOf = (unix: number) => unix / 86400 - 10957.5, unixOf = (t: number) => (t + 10957.5) * 86400;
