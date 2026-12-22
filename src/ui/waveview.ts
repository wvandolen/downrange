// Everything about pressure waves that can be seen: which ones are out there at a given second, what they look like in the picture, and the chart and figures in the console.
import type { FlightView } from '../gfx/flightview';
import type { Shells } from '../gfx/shells';
import { add, clamp, cross, dot as dotp, enu, len, mul, norm, R, smooth, sub, V3 } from '../sim/earth';
import type { Overlay } from './overlay';
import { airless, Breath, Cone, cones, dB, front, Mark, noise, PSI, Wave, wavesOf } from '../sim/waves';
import { fx, n0, sig } from './dom';
import type { Sheet } from './ink';
import type { Flight } from '../sim/types';
const INK: V3 = [0.72, 0.89, 1], WARN: V3 = [1, 0.8, 0.28], BAD: V3 = [1, 0.4, 0.32];
export interface Live { w: Wave; age: number; r: number; p: number; /** 0 to 1, how clearly it shows */ k: number }
export interface Ring { w: Wave; m: Mark; k: number }
export const kPa = (p: number) => p >= 99500 ? `${n0(p / 1000)} kPa` : p >= 9950 ? `${fx(p / 1000, 0)} kPa` : p >= 995 ? `${fx(p / 1000, 1)} kPa` : p >= 9.95 ? `${n0(p)} Pa` : `${sig(p)} Pa`;
export const psi = (p: number) => { const v = p / PSI; return v >= 9.95 ? n0(v) : v >= 0.995 ? fx(v, 1) : v >= 0.0995 ? fx(v, 2) : fx(v, 3); };
export const far = (r: number) => r < 995 ? `${n0(r)} m` : r < 9950 ? `${fx(r / 1000, 2)} km` : `${fx(r / 1000, 1)} km`;
export const tone = (w: Wave, m?: Mark): V3 => w.kind !== 'blast' ? INK : m ? (m.bad === 2 ? BAD : m.bad === 1 ? WARN : INK) : WARN;
/** How long a ring stays after the front has passed. */
const stays = (w: Wave) => w.kind === 'blast' ? 34 : 2.6;
/** One stroke of the bell: when, how many semitones above the lowest note, and how long it rings (seconds). */
export interface Bell { t: number; up: number; long: number; loud: number }
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19];
export class WaveField {
  /** For every wave that leaves rings, a bell each time the front crosses one: a run of short notes that walks down the scale, the last one long. */ bells: Bell[] = []; list: Wave[] = []; live: Live[] = []; rings: Ring[] = []; breath: Breath[] = []; cone: Cone[] = []; private fv: FlightView | null = null; T = 0;
  set(fv: FlightView | null) { this.fv = fv; this.list = fv ? wavesOf(fv.f) : []; this.live = []; this.rings = []; this.breath = []; this.cone = []; this.bells = []; let last = -9; for (const w of this.list) { const m = w.marks.filter(m => m.t < 13 && m.r > 20); if (!m.length || Math.abs(w.t0 - last) < 0.3) continue; last = w.t0; m.forEach((q, i) => { const left = m.length - 1 - i; this.bells.push({ t: w.t0 + q.t, up: STEPS[Math.min(8, left)] - (w.kind === 'blast' ? 5 : 0), long: left ? clamp((m[i + 1].t - q.t) * 0.9, 0.3, 1.1) : 3.4, loud: left ? 0.62 + 0.38 * left / m.length : 0.8 }); }); } }
  at(T: number) {
    this.T = T; this.live = []; this.rings = []; const fv = this.fv; if (!fv) return; for (const w of this.list) { const age = T - w.t0; if (age <= 0 || age > w.life + stays(w)) continue; const r = w.at(age), p = w.over(r), blast = w.kind === 'blast', k = clamp((dB(p) - (blast ? 130 : 114)) / (blast ? 44 : 50)) * smooth(w.life, w.life * 0.7, age); if (k > 0.004) this.live.push({ w, age, r, p, k }); for (const m of w.marks) { const a = age - m.t, h = stays(w); if (a > 0 && a < h) this.rings.push({ w, m, k: smooth(0, 0.08, a) * smooth(h, h * 0.45, a) }); } }
    this.live.sort((a, b) => rank(b.w) - rank(a.w) || b.k - a.k); this.breath = noise(fv.f, T); this.cone = cones(fv.f, T, b => fv.runOf(b).span);
  }
  /** Something has blown up where there is no air to carry a wave. */ get space() { const b = this.fv?.f.booms?.at(-1); return !!b && b.t <= this.T && airless(b.h); }
  /** Hands the shapes to the pass that draws them. */
  feed(s: Shells, look: number) {
    s.balls = []; s.horns = []; for (const q of this.breath) { const k = clamp((dB(q.p) - 116) / 50); s.balls.push({ c: q.c, r: q.r, col: INK, fill: 0.16 * k, line: 0.34 * k, net: 0, wash: 6 + q.r * 0.03, mark: false }); } if (s.max < 20) s.balls = s.balls.slice(-3);
    for (const q of this.rings) { const c = tone(q.w, q.m); s.balls.push({ c: q.w.c, r: q.m.r, col: c, fill: 0, line: 0.62 * q.k, net: 0, wash: 1, mark: true }); }
    for (const q of [...this.live].reverse()) s.balls.push({ c: q.w.c, r: q.r, col: tone(q.w), fill: 0.62 * q.k, line: 0.35 * Math.min(1, q.k * 5) + 0.65 * q.k, net: 0.75 * q.k, wash: 14 + q.r * 0.11, mark: false }); if (s.balls.length > s.max) s.balls = s.balls.slice(-s.max);
    for (const q of this.cone) { const L0 = q.b.len, L = Math.min(q.L, Math.max(L0 * 9, look * 2.4)), k = clamp((dB(q.over(L0)) - 118) / 52); s.horns.push({ tip: q.tip, back: q.back, mu: q.mu, L, col: INK, k: k * (q.tail ? 0.55 : 1) * smooth(0, L0 * 0.4, L), step: q.M * 300 * 0.25, run: (this.T * q.M * 300) % 1e5 }); } if (s.max < 20) s.horns = s.horns.filter((_, i) => i % 2 === 0);
  }
}
/** Explosions first, then whatever is loudest. */
const rank = (w: Wave) => w.kind === 'blast' ? 5 : w.kind === 'boom' ? 4 : w.marks.length ? 3 : 1;

// ------------------------------------------------------------------------------------------------ names in the picture
type Box = [number, number, number, number]; type Pt = [number, number];
interface Word { t: string; b?: boolean; num?: boolean; dim?: boolean }
export const css = (c: V3, a = 1) => `rgba(${c.map(x => Math.round(x * 255)).join()},${a})`;
/** Writes what each wave is next to it, with its figures, and keeps the names out of each other's way. */
export class WaveNames {
  private az = new Map<string, number>(); private side = new Map<string, number>(); private used: Box[] = [];
  /** `keep` lists what is lying over the picture already. */
  draw(o: Overlay, f: WaveField, keep: Box[], small: boolean) {
    const g = o.g; this.used = keep.map(b => [...b] as Box); g.save(); g.setLineDash([]); g.lineJoin = 'round'; let n = 0; const most = small ? 5 : 9;
    for (const q of f.live) { if (n >= (small ? 1 : 2) || !(q.w.marks.length || q.w.kind === 'blast') || q.k < 0.03) continue; if (n && (q.w.name === f.live[0].w.name || f.live[0].w.kind === 'blast')) continue; const key = 'f' + q.w.t0 + q.w.body, v = front(q.w, q.r), rows: Word[][] = small ? [[{ t: q.w.name, b: true }], [{ t: kPa(q.p), num: true, b: true }, { t: far(q.r), num: true }]] : [[{ t: q.w.name, b: true }], [{ t: kPa(q.p), num: true, b: true }, { t: `${psi(q.p)} psi`, num: true }, { t: `${n0(dB(q.p))} dB`, num: true }], [{ t: `${far(q.r)} out`, num: true, dim: true }, { t: `${n0(v)} m/s`, num: true, dim: true }]]; for (const [a0, x0] of [[-0.75, 0.68], [-2.3, 0.3], [0.25, 0.85], [-1.4, 0.5]]) { const p = this.spot(o, q.w.c, q.r, key, a0, x0); if (!p) break; if (this.tag(g, o, p, rows, tone(q.w), q.k > 0.25 ? 1 : 0.4 + q.k * 2.4, key)) { n++; break; } this.az.delete(key); this.side.delete(key); } }
    for (const q of [...f.rings].sort((a, b) => (b.w.kind === 'blast' ? 1 : 0) - (a.w.kind === 'blast' ? 1 : 0) || (b.w.kind === 'blast' ? b.m.p - a.m.p : a.m.p - b.m.p))) { if (n >= most || q.k < 0.12) continue; const key = 'm' + q.w.t0 + q.w.body + q.m.p, i = q.w.marks.indexOf(q.m) / Math.max(1, q.w.marks.length - 1), p = this.spot(o, q.w.c, q.m.r, key, -1.05 + 2 * i, 0.88 - 0.35 * i); if (!p) continue; const boom = q.w.kind === 'blast' && q.m.says && q.m.p > 270 && Math.abs(q.m.p / PSI - +psi(q.m.p)) < 0.02, rows: Word[][] = [[{ t: boom ? `${psi(q.m.p)} psi` : `${n0(dB(q.m.p))} dB`, b: true, num: true }, { t: far(q.m.r), num: true }]]; if (q.m.says && !small) rows.push([{ t: q.m.says, dim: true }]); if (this.tag(g, o, p, rows, tone(q.w, q.m), q.k, key)) n++; }
    if (f.cone.length && n < most) { const c = f.cone.find(x => !x.tail)!, L = Math.min(c.L, c.b.len * 3.2), v = norm(sub(c.tip, o.e.view.pos)), rad = norm(cross(c.back, v)); if (L > c.b.len * 0.25) for (const s of [1, -1]) { let best: Pt | null = null; for (const u of [0.55, 0.4, 0.28, 0.75, 0.16]) { const q = o.project(add(add(c.tip, c.back, L * u), rad, s * L * u * Math.tan(c.mu))); if (q && this.free(o, [q[0], q[1]])) { best = [q[0], q[1]]; break; } } if (!best) continue; const at = c.b.len; if (this.tag(g, o, best, small ? [[{ t: 'Shock cone', b: true }], [{ t: `${fx(c.mu * 180 / Math.PI, 0)}° a side`, num: true }]] : [[{ t: 'Shock cone', b: true }], [{ t: `Mach ${fx(c.M, 2)}`, num: true, b: true }, { t: `${fx(c.mu * 180 / Math.PI, 0)}° a side`, num: true }], [{ t: `${kPa(c.over(at))} at ${far(at)}`, num: true, dim: true }]], INK, 1, 'cone' + c.b.id)) { n++; break; } } }
    if (!f.live.some(q => q.w.kind === 'blast' || q.w.marks.length && q.k > 0.25) && n < (small ? 3 : 5)) { const B = f.breath.filter(q => dB(q.p) > 119).sort((a, b) => a.r - b.r); for (const q of [B[1], B[2], B[0], B[3]]) { if (!q) continue; const p = this.spot(o, q.c, q.r, 'noise', -2.5, 0.25); if (p && this.tag(g, o, p, [[{ t: 'Engine noise', b: true }, { t: `${n0(dB(q.p))} dB`, num: true }], ...(small ? [] : [[{ t: `${far(q.r)} out`, num: true, dim: true }]])], INK, 0.85, 'noise')) break; } } g.restore();
  }
  private free(o: Overlay, p: Pt) { return p[0] > 14 && p[0] < o.w - 14 && p[1] > 12 && p[1] < o.h - 14 && !this.used.some(b => p[0] > b[0] - 4 && p[0] < b[2] + 4 && p[1] > b[1] - 4 && p[1] < b[3] + 4); }
  /** A place on the outline of a ball. From inside it there is no outline, and the ring it makes on the ground is taken instead. `a0` is where to look first, as an angle on the screen, `x0` where across the picture. */
  private spot(o: Overlay, c: V3, r: number, key: string, a0: number, x0: number): Pt | null {
    const e = o.e, C = sub(c, e.view.pos), d = len(C), m = e.camera.matrixWorld.elements, X: V3 = [m[0], m[1], m[2]], Y: V3 = [m[4], m[5], m[6]], was = this.az.get(key); const pick = (n: number, at: (a: number) => Pt | null, cost: (a: number, p: Pt) => number) => { let best: Pt | null = null, bc = 1e9, ba = 0; const go = (a: number, stay = 0) => { const p = at(a); if (!p || !this.free(o, p)) return; const k = cost(a, p) - stay; if (k < bc) { bc = k; best = p; ba = a; } }; if (was != null) go(was, 0.3); for (let i = 0; i < n; i++) go(i / n * 2 * Math.PI - Math.PI); if (best) this.az.set(key, ba); return best as Pt | null; };
    if (d > r * 1.03) { const q = mul(C, 1 - r * r / (d * d)), rr = r * Math.sqrt(1 - r * r / (d * d)), u = add(X, C, -dotp(X, C) / (d * d)), w = add(Y, C, -dotp(Y, C) / (d * d)), U = norm(u), V = norm(w), p = pick(40, a => { const P = add(add(q, U, rr * Math.cos(a)), V, -rr * Math.sin(a)); if (o.hidden(add(P, e.view.pos))) return null; const s = o.project(add(P, e.view.pos)); return s ? [s[0], s[1]] : null; }, a => Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0)))); if (p) return p; const t = Math.tan(e.camera.fov * Math.PI / 360), z = sub([0, 0, 0], [m[8], m[9], m[10]]), skin = [[x0, 0.4], [x0, 0.6], [1 - x0, 0.5], [x0, 0.76], [1 - x0, 0.7], [0.5, 0.86]]; for (const [x, y] of skin) { const q2: Pt = [o.w * x, o.h * y], D = norm(add(add(z, X, (x * 2 - 1) * t * e.camera.aspect), Y, (1 - 2 * y) * t)); if (dotp(C, D) > 0 && len(cross(C, D)) < r && this.free(o, q2)) return q2; } } // the ball is bigger than the picture: point at its skin
    const h = len(c) - R; if (r <= h) return null; const up = norm(c), f = enu(up), G = mul(up, R), gr = Math.sqrt(r * r - h * h); return pick(72, a => { const P = mul(norm(add(add(G, f.e, gr * Math.cos(a)), f.n, gr * Math.sin(a))), R + 1); if (o.hidden(P)) return null; const s = o.project(P); return s ? [s[0], s[1]] : null; }, (_, p) => Math.abs(p[0] / o.w - x0) + 0.35 * Math.abs(p[1] / o.h - 0.6));
  }
  private tag(g: CanvasRenderingContext2D, o: Overlay, p: Pt, rows: Word[][], col: V3, k: number, key: string): boolean {
    const font = (w: Word) => { g.font = `${w.b ? 600 : 400} ${w.num ? 13.5 : 14}px ${w.num ? '"Downrange Figures"' : '"Downrange Sans"'},sans-serif`; }, wide = (r: Word[]) => r.reduce((a, w, i) => { font(w); return a + g.measureText(w.t).width + (i ? 10 : 0); }, 0), W = Math.ceil(Math.max(...rows.map(wide))) + 16, H = rows.length * 17 + 8, tries: Pt[] = [[20, -H - 12], [20, 10], [-20 - W, -H - 12], [-20 - W, 10], [30, -H / 2], [-30 - W, -H / 2], [20, -H - 44], [-20 - W, -H - 44], [20, 42], [-20 - W, 42], [44, -H - 80], [-44 - W, -H - 80]];
    const fits = (i: number): Box | null => { const t = tries[i], x = p[0] + t[0], y = p[1] + t[1], b: Box = [x, y, x + W, y + H]; return x > 6 && b[2] < o.w - 6 && y > 6 && b[3] < o.h - 6 && !this.used.some(u => b[0] < u[2] + 4 && b[2] > u[0] - 4 && b[1] < u[3] + 4 && b[3] > u[1] - 4) ? b : null; }; const old = this.side.get(key); let b = old != null ? fits(old) : null; if (!b) for (let i = 0; i < tries.length && !b; i++) { b = fits(i); if (b) this.side.set(key, i); } if (!b) return false; this.used.push(b);
    const cx = clamp(p[0], b[0], b[2]), cy = clamp(p[1], b[1], b[3]); g.globalAlpha = k; g.strokeStyle = css(col); g.lineWidth = 1; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(cx, cy); g.stroke(); g.beginPath(); g.arc(p[0], p[1], 3, 0, 7); g.fillStyle = '#000'; g.fill(); g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(0,0,0,.86)'; g.fillRect(b[0], b[1], W, H); g.lineWidth = 1; g.strokeStyle = css(col, 0.42); g.strokeRect(b[0] + 0.5, b[1] + 0.5, W - 1, H - 1); g.fillStyle = css(col); g.fillRect(b[0], b[1], 2, H); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    rows.forEach((r, i) => { let x = b![0] + 9; for (const w of r) { font(w); g.fillStyle = w.dim ? '#93a4aa' : '#dfe8ea'; g.fillText(w.t, x, b![1] + 17 + i * 17); x += g.measureText(w.t).width + 10; } }); g.globalAlpha = 1; return true;
  }
}

// ------------------------------------------------------------------------------------------------ the chart in the console
/** What the pane is about at this second: the strongest wave that is out, or the next one to come. */
export function subject(f: WaveField): { w: Wave; q: Live | null; soon: boolean } | null { if (f.space) return null; const q = f.live.find(q => q.w.marks.length || q.w.kind === 'blast'); if (q) return { w: q.w, q, soon: false }; const nx = f.list.find(w => w.t0 > f.T && w.marks.length); if (nx && (nx.t0 - f.T < 20 || !f.list.some(w => w.t0 <= f.T && w.marks.length))) return { w: nx, q: null, soon: true }; const p = [...f.list].reverse().find(w => w.t0 <= f.T && w.marks.length); return p ? { w: p, q: null, soon: false } : nx ? { w: nx, q: null, soon: true } : null; }
const LINES: [number, string][] = [[69e3, 'Buildings flattened'], [6900, 'Houses wrecked'], [1030, 'Weak panes break'], [200, 'Limit for bare ears']];
/** Pressure against distance, both in steps of ten. */
export function drawWaves(S: Sheet, f: WaveField, eye: number | null) {
  const T = S.tone, g = S.g, L = 8, Rr = 8, Tp = 16, Bm = 21, W = S.w - L - Rr, H = S.h - Tp - Bm, sub1 = subject(f), hot = sub1?.w.kind === 'blast', x0 = 1.3, x1 = hot ? 4.7 : 4, y0 = 0.7, y1 = 5.4, X = (r: number) => L + (Math.log10(Math.max(1, r)) - x0) / (x1 - x0) * W, Y = (p: number) => Tp + H - (Math.log10(Math.max(1e-3, p)) - y0) / (y1 - y0) * H;
  for (let d = 2; d <= x1; d++) { const x = X(10 ** d); if (x > L + 4 && x < S.w - Rr - 2) S.vl(x, Tp, S.h - Bm, T.rule); S.text(d < 3 ? '100 m' : d === 3 ? '1 km' : '10 km', clamp(x, L + 18, S.w - 24), S.h - 6, { s: 12, a: 'c', num: true, col: T.dim }); }
  for (const [p, name] of LINES) { const y = Y(p); S.hl(y, L, S.w - Rr, T.rule, [6, 4]); }
  S.hl(S.h - Bm, L, S.w - Rr, T.dim); g.save(); g.beginPath(); g.rect(L, Tp - 4, W, H + 4); g.clip(); const line = (over: (r: number) => number, a: number, z: number, col: string, w: number, dash?: number[]) => { const P: [number, number][] = []; for (let i = 0; i <= 90; i++) { const r = a * (z / a) ** (i / 90); P.push([X(r), Y(over(r))]); } g.setLineDash(dash ?? []); S.poly(P, col, w); g.setLineDash([]); }, far0 = 10 ** x1;
  const near = 10 ** x0; if (sub1) { const { w, q, soon } = sub1, r = q ? clamp(q.r, near, far0) : soon ? near : far0; if (r > near) line(w.over, near, r, T.c, 2); line(w.over, r, far0, T.dim, 1.2, [2, 4]); for (const m of w.marks) if (m.r < far0) { const on = q ? q.r >= m.r : !soon; S.ring(X(m.r), Y(m.p), 3, on ? T.c : T.dim, 1.2, on ? T.c : T.face); } if (q && q.r < far0) { S.vl(X(q.r), Tp, S.h - Bm, T.dim, [2, 3]); S.ring(X(q.r), Y(q.p), 4.5, T.ink, 1.4, T.c); } }
  for (const [p, name] of LINES) { const y = Y(p) - 4; S.text(S.fit(name, W * 0.62, { s: 12 }), S.w - Rr - 2, y, { s: 12, a: 'r', col: T.dim, bg: T.face }); S.text(`${n0(dB(p))} dB`, L + 2, y, { s: 12, num: true, col: T.dim, bg: T.face }); }
  const c = f.cone.find(q => !q.tail); if (c) { const a = c.b.dia; line(c.over, Math.max(near, a), far0, T.ink, 1.2); S.text('Shock cone', X(near) + 4, Y(c.over(Math.max(near, a))) - 6, { s: 12, w: 600, bg: T.face }); } if (eye && eye < far0 && eye > near) { S.vl(X(eye), S.h - Bm - 9, S.h - Bm, T.ink); S.text('Camera', clamp(X(eye), L + 24, S.w - 32), S.h - Bm - 12, { s: 12, a: 'c', bg: T.face }); } g.restore();
  if (!sub1 && !c) S.text(f.space ? 'No air up here' : 'No waves on this flight', S.w / 2, Y(2300), { a: 'c', col: T.dim, bg: T.face });
}
/** Writes a paragraph on a sheet and gives back the height below it. */
export function para(S: Sheet, t: string, x: number, y: number, w: number, o: { s?: number; w?: number; col?: string } = {}, lead = 1.32) { const s = o.s ?? 13; let row = ''; const put = () => { S.text(row, x, y, o); y += s * lead; }; for (const k of t.split(' ')) { const n = row ? row + ' ' + k : k; if (row && S.width(n, o) > w) { put(); row = k; } else row = n; } if (row) put(); return y; }
/** What is known about something that blew up, in place of the drawing of it. */
export function drawLoss(S: Sheet, f: Flight) {
  const q = f.booms?.at(-1), T = S.tone; if (!q) return; const all = q.left.reduce((a, x) => a + x.t, 0), w = S.w - 28; let y = para(S, q.real ? 'Vehicle lost' : 'Vehicle destroyed', 14, S.h < 150 ? 24 : 34, w, { s: 17, w: 600, col: T.bad }) + 2; if (q.why) y = para(S, q.why, 14, y, w, { s: 14 }) + 5;
  for (const [a, b] of [['Propellant on board', all < 0.05 ? 'none' : `${sig(all)} t`], ['Fireball', q.h > 35e3 ? 'none, too little air' : `${n0(q.size)} m across, ${n0(q.lasts)} s`], ['Speed', `${n0(len(q.v) * 3.6)} km/h, ${q.h < 9950 ? fx(q.h / 1000, 1) : n0(q.h / 1000)} km up`]] as const) { if (y > S.h - 4) return; S.text(a, 14, y, { s: 14, col: T.dim }); S.text(b, S.w - 14, y, { s: 14, w: 600, num: true, a: 'r' }); y += 20; }
}
