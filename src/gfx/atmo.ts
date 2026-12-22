// Atmosphere look-up tables, worked out once on the CPU. Rayleigh + Mie + ozone, multiple scattering after Hillaire 2020.
import * as THREE from 'three';
const R = 6371, RT = 6471, H = Math.sqrt(RT * RT - R * R);
export const E0 = 10;                       // sun irradiance at the top of the atmosphere, scene units
const RAY = [5.802e-3, 13.558e-3, 33.1e-3], MIE = 3.996e-3, MIA = 0.44e-3, OZO = [0.65e-3, 1.881e-3, 0.085e-3];
const TW = 256, TH = 64;
let trans: Float32Array | null = null;

function ext(h: number, o: number[]) {
  const r = Math.exp(-h / 8), m = Math.exp(-h / 1.2), z = Math.max(0, 1 - Math.abs(h - 25) / 15);
  for (let i = 0; i < 3; i++) o[i] = RAY[i] * r + (MIE + MIA) * m + OZO[i] * z;
}
const topDist = (r: number, mu: number) => -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + RT * RT));
function buildTrans() {
  const d = new Float32Array(TW * TH * 4), e = [0, 0, 0];
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const xm = (i + 0.0) / (TW - 1), xr = j / (TH - 1), rho = H * xr, r = Math.sqrt(rho * rho + R * R), dmin = RT - r, dmax = rho + H, dd = dmin + xm * (dmax - dmin);
    const mu = dd === 0 ? 1 : Math.max(-1, Math.min(1, (H * H - rho * rho - dd * dd) / (2 * r * dd)));
    let a = 0, b = 0, c = 0; const N = 48;
    for (let k = 0; k < N; k++) { const t = (k + 0.5) / N * dd, h = Math.sqrt(r * r + t * t + 2 * r * mu * t) - R; ext(Math.max(0, h), e); a += e[0]; b += e[1]; c += e[2]; }
    const o = (j * TW + i) * 4, w = dd / N; d[o] = Math.exp(-a * w); d[o + 1] = Math.exp(-b * w); d[o + 2] = Math.exp(-c * w); d[o + 3] = 1;
  }
  return d;
}
/** Sunlight left after crossing the air to height h (km) for a sun at elevation cosine mu. Zero when the Earth is in the way. */
export function sunThrough(h: number, mu: number, out: number[] = [0, 0, 0]) {
  if (!trans) trans = buildTrans();
  const r = R + Math.max(0, Math.min(99.9, h)), muH = -Math.sqrt(Math.max(0, 1 - (R / (R + Math.max(0, h))) ** 2));
  const vis = Math.max(0, Math.min(1, (mu - muH + 0.0047) / 0.0094));
  if (h > 100 && vis >= 1) { const b = (R + h) * mu, rmin = Math.sqrt(Math.max(0, (R + h) ** 2 - b * b)); if (mu > 0 || rmin > RT) return out[0] = out[1] = out[2] = 1, out; }
  if (vis <= 0) return out[0] = out[1] = out[2] = 0, out;
  const rho = Math.sqrt(Math.max(0, r * r - R * R)), dd = topDist(r, mu), dmin = RT - r, dmax = rho + H, x = Math.max(0, Math.min(1, (dd - dmin) / (dmax - dmin))) * (TW - 1), y = rho / H * (TH - 1);
  const x0 = Math.min(TW - 2, x | 0), y0 = Math.min(TH - 2, y | 0), fx = x - x0, fy = y - y0;
  for (let k = 0; k < 3; k++) { const a = trans[(y0 * TW + x0) * 4 + k], b = trans[(y0 * TW + x0 + 1) * 4 + k], c = trans[((y0 + 1) * TW + x0) * 4 + k], d = trans[((y0 + 1) * TW + x0 + 1) * 4 + k]; out[k] = ((a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy) * vis; }
  return out;
}
const MS = 32; let ms: Float32Array | null = null;
function buildMS() {
  const d = new Float32Array(MS * MS * 4), e = [0, 0, 0], T = [0, 0, 0], iso = 1 / (4 * Math.PI), ND = 8;
  for (let j = 0; j < MS; j++) for (let i = 0; i < MS; i++) {
    const cs = i / (MS - 1) * 2 - 1, h0 = 0.01 + j / (MS - 1) * 99.5, r0 = R + h0, sx = Math.sqrt(1 - cs * cs);
    const L = [0, 0, 0], F = [0, 0, 0];
    for (let a = 0; a < ND; a++) for (let b = 0; b < ND; b++) {
      const mu = 1 - 2 * (a + 0.5) / ND, ph = 2 * Math.PI * (b + 0.5) / ND, sm = Math.sqrt(1 - mu * mu), dx = sm * Math.cos(ph), dz = mu;
      const B = r0 * mu, C = r0 * r0 - R * R, D = B * B - C, hit = mu < 0 && D > 0, tm = hit ? -B - Math.sqrt(D) : topDist(r0, mu), N = 18, w = tm / N, th = [1, 1, 1];
      for (let k = 0; k < N; k++) {
        const t = (k + 0.3) * w, x = dx * t, z = r0 + dz * t, y = sm * Math.sin(ph) * t, r = Math.sqrt(x * x + y * y + z * z), h = Math.max(0, r - R);
        ext(h, e); sunThrough(h, (x * sx + z * cs) / r, T); const dr = Math.exp(-h / 8), dm = Math.exp(-h / 1.2);
        for (let c = 0; c < 3; c++) { const s = RAY[c] * dr + MIE * dm, st = Math.exp(-e[c] * w), q = (1 - st) / Math.max(1e-9, e[c]); L[c] += th[c] * s * T[c] * iso * q; F[c] += th[c] * s * q; th[c] *= st; }
      }
      if (hit) { const x = dx * tm, z = r0 + dz * tm, y = sm * Math.sin(ph) * tm, r = Math.sqrt(x * x + y * y + z * z), mg = (x * sx + z * cs) / r; sunThrough(0, mg, T); for (let c = 0; c < 3; c++) L[c] += th[c] * T[c] * Math.max(0, mg) * 0.25 / Math.PI; }
    }
    const o = (j * MS + i) * 4; for (let c = 0; c < 3; c++) d[o + c] = (L[c] / (ND * ND)) / (1 - Math.min(0.98, F[c] / (ND * ND))); d[o + 3] = 1;
  }
  return d;
}
function msAt(h: number, cs: number, k: number) {
  const x = (cs * 0.5 + 0.5) * (MS - 1), y = Math.max(0, Math.min(1, h / 99.5)) * (MS - 1), x0 = Math.min(MS - 2, x | 0), y0 = Math.min(MS - 2, y | 0), fx = x - x0, fy = y - y0, m = ms!;
  return (m[(y0 * MS + x0) * 4 + k] * (1 - fx) + m[(y0 * MS + x0 + 1) * 4 + k] * fx) * (1 - fy) + (m[((y0 + 1) * MS + x0) * 4 + k] * (1 - fx) + m[((y0 + 1) * MS + x0 + 1) * 4 + k] * fx) * fy;
}
/** Radiance along a ray from height h (km), in a frame where up is z and the sun lies in the xz plane. Also returns transmittance. */
export function skyRay(h0: number, dir: number[], cs: number, tmaxIn = 1e9, N = 20) {
  if (!trans) trans = buildTrans(); if (!ms) ms = buildMS();
  const sx = Math.sqrt(Math.max(0, 1 - cs * cs)), L = [0, 0, 0], th = [1, 1, 1], e = [0, 0, 0], T = [0, 0, 0]; let r0 = R + h0, t0 = 0; const mu = dir[2];
  const B = r0 * mu, D = B * B - h0 * (2 * R + h0), hit = mu < 0 && D > 0; let tm = hit ? h0 * (2 * R + h0) / (-B + Math.sqrt(D)) : topDist(r0, mu);
  if (h0 > 100) { const Dt = B * B - (r0 * r0 - RT * RT); if (mu > 0 || Dt < 0) return { L, T: th, hit: false }; t0 = -B - Math.sqrt(Dt); if (!hit) tm = -B + Math.sqrt(Dt); }
  tm = Math.min(tm, tmaxIn); if (tm <= t0) return { L, T: th, hit };
  const ct = dir[0] * sx + dir[2] * cs, pr = 0.0596831 * (1 + ct * ct), g = 0.8, pm = 0.1193662 * ((1 - g * g) * (1 + ct * ct)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * ct, 1.5));
  let pt = 0;
  for (let k = 0; k < N; k++) {
    const u1 = (k + 1) / N, t1 = (tm - t0) * u1 * u1, w = t1 - pt, t = t0 + pt + w * 0.5; pt = t1;
    const x = dir[0] * t, y = dir[1] * t, z = r0 + dir[2] * t, r = Math.sqrt(x * x + y * y + z * z), h = Math.max(0, r - R), c1 = (x * sx + z * cs) / r;
    ext(h, e); sunThrough(h, c1, T); const dr = Math.exp(-h / 8), dm = Math.exp(-h / 1.2);
    for (let c = 0; c < 3; c++) { const sr = RAY[c] * dr, sm = MIE * dm, S = (sr * pr + sm * pm) * T[c] + (sr + sm) * msAt(h, c1, c), st = Math.exp(-e[c] * w); L[c] += th[c] * S * (1 - st) / Math.max(1e-9, e[c]); th[c] *= st; }
  }
  for (let c = 0; c < 3; c++) L[c] *= E0;
  return { L, T: th, hit };
}
function halfTex(d: Float32Array, w: number, h: number) {
  const a = new Uint16Array(d.length); for (let i = 0; i < d.length; i++) a[i] = THREE.DataUtils.toHalfFloat(Math.min(65000, d[i]));
  const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}
export function buildLuts() {
  if (!trans) trans = buildTrans(); if (!ms) ms = buildMS();
  // sky irradiance on a level surface against sun height, for four altitudes per row
  const W = 64, HH = 16, irr = new Float32Array(W * HH * 4);
  for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) {
    const cs = i / (W - 1) * 1.4 - 0.4, h = 0.05 + (j / (HH - 1)) ** 2 * 60; const s = [0, 0, 0]; let n = 0;
    for (let a = 0; a < 5; a++) for (let b = 0; b < 6; b++) { const mu = Math.sqrt((a + 0.5) / 5), q = Math.sqrt(1 - mu * mu), ph = Math.PI * (b + 0.5) / 6; const L = skyRay(h, [q * Math.cos(ph), q * Math.sin(ph), mu], cs, 1e9, 10).L; for (let c = 0; c < 3; c++) s[c] += L[c]; n++; }
    const o = (j * W + i) * 4; for (let c = 0; c < 3; c++) irr[o + c] = s[c] / n * Math.PI; irr[o + 3] = 1;
  }
  skyIrr = irr;
  return { trans: halfTex(trans, TW, TH), ms: halfTex(ms, MS, MS), irr: halfTex(irr, W, HH) };
}
let skyIrr: Float32Array;
export function skyIrradiance(h: number, cs: number): number[] {
  const x = Math.max(0, Math.min(1, (cs + 0.4) / 1.4)) * 63, y = Math.sqrt(Math.max(0, Math.min(1, h / 60))) * 15, i = Math.min(62, x | 0), j = Math.min(14, y | 0), fx = x - i, fy = y - j;
  return [0, 1, 2].map(k => (skyIrr[(j * 64 + i) * 4 + k] * (1 - fx) + skyIrr[(j * 64 + i + 1) * 4 + k] * fx) * (1 - fy) + (skyIrr[((j + 1) * 64 + i) * 4 + k] * (1 - fx) + skyIrr[((j + 1) * 64 + i + 1) * 4 + k] * fx) * fy);
}
