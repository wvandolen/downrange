// Shared constants and frame maths. World frame is Earth-fixed: x through 0N 0E, z through the north pole, metres.
export const R = 6371000;
export const MU = 3.986004418e14;
export const OMEGA = 7.2921159e-5;
export const J2 = 1.08262668e-3;
export const G0 = 9.80665;
export const DEG = Math.PI / 180;

export type V3 = [number, number, number];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rotZ = (v: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
export const rotAxis = (v: V3, k: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
export const slerp = (a: V3, b: V3, t: number): V3 => {
  const d = clamp(dot(a, b), -1, 1), th = Math.acos(d);
  if (th < 1e-4) return norm(mix3(a, b, t));
  if (th > Math.PI - 1e-3) { const p = norm(cross(a, Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); return rotAxis(a, p, th * t); }
  const s = Math.sin(th); return norm(add(mul(a, Math.sin((1 - t) * th) / s), b, Math.sin(t * th) / s));
};

export const upAt = (lat: number, lon: number): V3 => { const a = lat * DEG, o = lon * DEG; return [Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)]; };
export function enu(up: V3): { e: V3; n: V3; u: V3 } {
  const e = norm(cross([0, 0, 1], up)); return { e, n: cross(up, e), u: up };
}
export const latOf = (p: V3) => Math.asin(clamp(p[2] / len(p), -1, 1)) / DEG;
export const lonOf = (p: V3) => Math.atan2(p[1], p[0]) / DEG;
export const gcDist = (a: V3, b: V3) => { const u = norm(a), v = norm(b); return R * Math.atan2(len(cross(u, v)), dot(u, v)); };

// --------------------------------------------------------------------------- US Standard Atmosphere 1976 to 86 km, fitted above
const LAY = [[0, 288.15, -0.0065], [11000, 216.65, 0], [20000, 216.65, 0.001], [32000, 228.65, 0.0028], [47000, 270.65, 0], [51000, 270.65, -0.0028], [71000, 214.65, -0.002]];
const PB: number[] = []; { let p = 101325; for (let i = 0; i < LAY.length; i++) { PB.push(p); if (i < LAY.length - 1) { const [h, T, L] = LAY[i], h2 = LAY[i + 1][0]; p *= L ? Math.pow((T + L * (h2 - h)) / T, -G0 * 0.0289644 / (8.31447 * L)) : Math.exp(-G0 * 0.0289644 * (h2 - h) / (8.31447 * T)); } } }
const HI = [[86, 6.958e-6, 186.9], [90, 3.416e-6, 186.9], [100, 5.604e-7, 195], [110, 9.708e-8, 240], [120, 2.222e-8, 360], [130, 8.152e-9, 469], [150, 2.076e-9, 634], [180, 5.194e-10, 790], [200, 2.541e-10, 854], [250, 6.073e-11, 941], [300, 1.916e-11, 976], [400, 2.803e-12, 995], [500, 5.215e-13, 999], [700, 3.07e-14, 1000], [1000, 3.56e-15, 1000]];
export interface Air { rho: number; p: number; T: number; a: number }
export function air(h: number): Air {
  if (h < 0) h = 0;
  if (h < 84852) {
    let i = LAY.length - 1; const g = h * R / (R + h); while (i > 0 && g < LAY[i][0]) i--;
    const [hb, Tb, L] = LAY[i], T = Tb + L * (g - hb);
    const p = PB[i] * (L ? Math.pow(T / Tb, -G0 * 0.0289644 / (8.31447 * L)) : Math.exp(-G0 * 0.0289644 * (g - hb) / (8.31447 * Tb)));
    return { rho: p * 0.0289644 / (8.31447 * T), p, T, a: Math.sqrt(1.4 * 287.053 * T) };
  }
  const k = h / 1000; if (k >= 1000) return { rho: 0, p: 0, T: 1000, a: 634 };
  let i = 0; while (i < HI.length - 2 && k > HI[i + 1][0]) i++;
  const f = clamp((k - HI[i][0]) / (HI[i + 1][0] - HI[i][0])), rho = Math.exp(mix(Math.log(HI[i][1]), Math.log(HI[i + 1][1]), f)), T = mix(HI[i][2], HI[i + 1][2], f);
  return { rho, p: rho * 287.053 * T, T, a: Math.sqrt(1.4 * 287.053 * T) };
}

// --------------------------------------------------------------------------- sky ephemeris (Earth-fixed directions)
export function gmst(unix: number) { const d = unix / 86400 + 2440587.5 - 2451545.0; return ((280.46061837 + 360.98564736629 * d) % 360) * DEG; }
export function sunDir(unix: number): V3 {
  const n = unix / 86400 + 2440587.5 - 2451545.0, L = (280.460 + 0.9856474 * n) * DEG, g = (357.528 + 0.9856003 * n) * DEG;
  const lam = L + (1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * DEG, eps = (23.439 - 4e-7 * n) * DEG;
  return rotZ([Math.cos(lam), Math.cos(eps) * Math.sin(lam), Math.sin(eps) * Math.sin(lam)], -gmst(unix));
}
export function moonPos(unix: number): V3 {  // metres, Earth-fixed, good to about 0.3 degrees
  const T = (unix / 86400 + 2440587.5 - 2451545.0) / 36525, s = (a: number, b: number) => Math.sin((a + b * T) * DEG), c = (a: number, b: number) => Math.cos((a + b * T) * DEG);
  const lam = 218.32 + 481267.881 * T + 6.29 * s(135.0, 477198.87) - 1.27 * s(259.3, -413335.36) + 0.66 * s(235.7, 890534.22) + 0.21 * s(269.9, 954397.74) - 0.19 * s(357.5, 35999.05) - 0.11 * s(186.5, 966404.03);
  const bet = 5.13 * s(93.3, 483202.02) + 0.28 * s(228.2, 960400.89) - 0.28 * s(318.3, 6003.15) - 0.17 * s(217.6, -407332.21);
  const par = 0.9508 + 0.0518 * c(135.0, 477198.87) + 0.0095 * c(259.3, -413335.36) + 0.0078 * c(235.7, 890534.22) + 0.0028 * c(269.9, 954397.74);
  const r = 6378137 / Math.sin(par * DEG), l = lam * DEG, b = bet * DEG, e = 23.439 * DEG;
  const x = Math.cos(b) * Math.cos(l), y = Math.cos(e) * Math.cos(b) * Math.sin(l) - Math.sin(e) * Math.sin(b), z = Math.sin(e) * Math.cos(b) * Math.sin(l) + Math.cos(e) * Math.sin(b);
  return mul(rotZ([x, y, z], -gmst(unix)), r);
}
