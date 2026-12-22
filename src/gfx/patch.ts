// Turns the coastline vectors around a launch site into signed-distance textures, plus roads, concrete and rivers.
import * as THREE from 'three';
import type { V3 } from '../sim/earth';
interface Ring { half: number; q: number; land: number[][]; lake: number[][]; river: number[][]; urban: number[][] }
export interface CoastFile { inner: Ring; outer: Ring }
export interface Extra { roads?: { w: number; p: [number, number][] }[]; water?: [number, number][][]; pads?: { x: number; y: number; r: number }[]; slabs?: [number, number][][] }  // metres from the site origin
export const RANGE_I = 1.4, RANGE_O = 26;
const INF = 1e20;
function edt1(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
  for (let q = 1; q < n; q++) { let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const w = q - v[k]; d[q] = w * w + f[v[k]]; }
}
function edt(g: Float64Array, n: number) {
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) f[y] = g[y * n + x]; edt1(f, n, d, v, z); for (let y = 0; y < n; y++) g[y * n + x] = d[y]; }
  for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) f[x] = g[y * n + x]; edt1(f, n, d, v, z); for (let x = 0; x < n; x++) g[y * n + x] = d[x]; }
}
export function rasterize(r: Ring, n: number, rangeKm: number, seaOnly: boolean, extra?: Extra): THREE.DataTexture {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true })!;
  const S = n / (2 * r.half), X = (x: number) => (x + r.half) * S, Y = (y: number) => (y + r.half) * S;   // row 0 = south, as WebGL wants it
  const path = (a: number[], close = true) => { g.beginPath(); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; i ? g.lineTo(X(x * r.q), Y(y * r.q)) : g.moveTo(X(x * r.q), Y(y * r.q)); } if (close) g.closePath(); };
  const poly = (p: [number, number][]) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); };
  g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.fillStyle = '#fff';
  if (!seaOnly) for (const a of r.land) { path(a); g.fill(); }
  g.fillStyle = '#000'; for (const a of r.lake) { path(a); g.fill(); } for (const p of extra?.water ?? []) { poly(p); g.closePath(); g.fill(); }
  const m = g.getImageData(0, 0, n, n).data;
  const A = new Float64Array(n * n), B = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) { const v = m[i * 4] / 255; A[i] = v >= 1 ? 0 : v <= 0 ? INF : Math.max(0, 0.5 - v) ** 2; B[i] = v <= 0 ? 0 : v >= 1 ? INF : Math.max(0, v - 0.5) ** 2; }
  edt(A, n); edt(B, n);
  // second canvas: red = built-up, green = river
  g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter';
  g.fillStyle = 'rgb(150,0,0)'; for (const a of r.urban) { path(a); g.fill(); }
  g.strokeStyle = 'rgb(0,255,0)'; g.lineJoin = g.lineCap = 'round'; g.lineWidth = Math.max(1.1, 70 * S * (r.half > 1e5 ? 6 : 1)); for (const a of r.river) { path(a, false); g.stroke(); }
  g.globalCompositeOperation = 'source-over'; g.strokeStyle = g.fillStyle = 'rgb(210,0,0)';
  for (const e of extra?.roads ?? []) { g.lineWidth = Math.max(0.7, e.w * S); poly(e.p); g.stroke(); }
  for (const p of extra?.slabs ?? []) { poly(p); g.closePath(); g.fill(); }
  for (const p of extra?.pads ?? []) { g.beginPath(); g.arc(X(p.x), Y(p.y), Math.max(1, p.r * S), 0, 7); g.fill(); }
  const u = g.getImageData(0, 0, n, n).data, px = 2 * r.half / n / 1000, out = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const d = (Math.sqrt(B[i]) - Math.sqrt(A[i])) * px; out[i * 4] = Math.max(0, Math.min(255, Math.round((d / rangeKm * 0.5 + 0.5) * 255))); out[i * 4 + 1] = u[i * 4]; out[i * 4 + 2] = u[i * 4 + 1]; out[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export type _V = V3;
