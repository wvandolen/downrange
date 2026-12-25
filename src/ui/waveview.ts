// Everything about pressure waves that can be seen: which ones are out there at a given second, what they look like in the picture, and the chart and figures in the console.
import type { FlightView } from '../gfx/flightview';
import type { Shells } from '../gfx/shells';
import { add, air, clamp, cross, dot as dotp, enu, len, mul, norm, R, smooth, sub, V3 } from '../sim/earth';
import type { Overlay } from './overlay';
import { airless, Breath, Cone, cones, dB, front, Mark, noise, PSI, Wave, wavesOf } from '../sim/waves';
import { fx, n0, sig } from './dom';
import type { Sheet } from './ink';
import type { Flight } from '../sim/types';
import { Bell, run } from '../audio/bell';
const INK: V3 = [0.72, 0.89, 1], WARN: V3 = [1, 0.8, 0.28], BAD: V3 = [1, 0.4, 0.32];
export interface Live { w: Wave; age: number; r: number; p: number; /** 0 to 1, how clearly it shows */ k: number }
export interface Ring { w: Wave; m: Mark; k: number }
export const kPa = (p: number) => p >= 99500 ? `${n0(p / 1000)} kPa` : p >= 9950 ? `${fx(p / 1000, 0)} kPa` : p >= 995 ? `${fx(p / 1000, 1)} kPa` : p >= 9.95 ? `${n0(p)} Pa` : `${sig(p)} Pa`;
export const psi = (p: number) => { const v = p / PSI; return v >= 9.95 ? n0(v) : v >= 0.995 ? fx(v, 1) : v >= 0.0995 ? fx(v, 2) : fx(v, 3); };
export const far = (r: number) => r < 995 ? `${n0(r)} m` : r < 9950 ? `${fx(r / 1000, 2)} km` : `${fx(r / 1000, 1)} km`;
export const tone = (w: Wave, m?: Mark): V3 => w.kind !== 'blast' ? INK : m ? (m.bad === 2 ? BAD : m.bad === 1 ? WARN : INK) : WARN;
/** How long a ring stays after the front has passed. */
const stays = (w: Wave) => w.kind === 'blast' ? 34 : 2.6;
export class WaveField {
  /** For every wave that leaves rings, a stroke of the bell each time the front crosses one. */ bells: Bell[] = []; list: Wave[] = []; live: Live[] = []; rings: Ring[] = []; /** the nameless rings of an explosion's first second */ private flash: { w: Wave; r: number; k: number }[] = []; breath: Breath[] = []; cone: Cone[] = []; private fv: FlightView | null = null; T = 0;
  set(fv: FlightView | null) { this.fv = fv; this.list = fv ? wavesOf(fv.f) : []; this.live = []; this.rings = []; this.breath = []; this.cone = []; this.bells = []; this.flash = []; let last = -9; for (const w of this.list) {
      if (Math.abs(w.t0 - last) < 0.3) continue; const q = w.quick, m = w.marks.filter(m => m.t < 13 && m.r > 20); if (!q && !m.length) continue; last = w.t0; if (!q) { this.bells.push(...run(m.map(m => w.t0 + m.t), false)); continue; }
      this.bells.push(...run(q.map(q => w.t0 + q.t), true)); const end = q[q.length - 1].t + 0.45; for (const x of m) if (x.t > end) this.bells.push({ t: w.t0 + x.t, up: -3, loud: 0.8, long: false }); } }
  at(T: number) {
    this.T = T; this.live = []; this.rings = []; this.flash = []; const fv = this.fv; if (!fv) return; for (const w of this.list) { const age = T - w.t0; if (age <= 0 || age > w.life + stays(w)) continue; const r = w.at(age), p = w.over(r), blast = w.kind === 'blast', k = clamp((dB(p) - (blast ? 130 : 114)) / (blast ? 44 : 50)) * smooth(w.life, w.life * 0.7, age); if (k > 0.004) this.live.push({ w, age, r, p, k }); for (const m of w.quick ?? []) { const a = age - m.t; if (a > 0 && a < 1.5) this.flash.push({ w, r: m.r, k: smooth(0, 0.03, a) * (1 - a / 1.5) ** 1.4 }); } for (const m of w.marks) { const a = age - m.t, h = stays(w); if (a > 0 && a < h) this.rings.push({ w, m, k: smooth(0, 0.08, a) * smooth(h, h * 0.45, a) }); } }
    this.live.sort((a, b) => rank(b.w) - rank(a.w) || b.k - a.k); this.breath = noise(fv.f, T); this.cone = cones(fv.f, T, b => fv.runOf(b).span);
  }
  /** Something has blown up where there is no air to carry a wave. */ get space() { const b = this.fv?.f.booms?.at(-1); return !!b && b.t <= this.T && airless(b.h); }
  /** Hands the shapes to the pass that draws them. */
  feed(s: Shells, look: number) {
    s.balls = []; s.horns = []; for (const q of this.breath) { const k = clamp((dB(q.p) - 116) / 50); s.balls.push({ c: q.c, r: q.r, col: INK, fill: 0.16 * k, line: 0.34 * k, net: 0, wash: 6 + q.r * 0.03, mark: false }); } if (s.max < 20) s.balls = s.balls.slice(-3);
    for (const q of this.flash) s.balls.push({ c: q.w.c, r: q.r, col: BAD, fill: 0, line: 0.7 * q.k, net: 0, wash: 1, mark: true });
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
/** A place on a wave that a name can point at: what kind of place, and where along it. */
interface Grip { how: number; a: number; p: Pt }
/** The places something has to offer. `at` finds one again after the wave has moved on, `pick` gives the i-th choice for a new name, `all` lists every one. */
interface Holds { at(how: number, a: number): Pt | null; pick(i: number): Grip | null; all(): Grip[]; n: number }
/** What is remembered of a name from one picture to the next. `lp` and `lb` say how far the drawn point and box still trail behind, so that a name glides to a new place. */
interface Held { how: number; a: number; side: number; p: Pt; b: Pt; lp: Pt; lb: Pt; seen: number; born: number }
/** Where to look first: the angle on the outline, and how far across the picture. */
const FIRST: Pt[] = [[-0.75, 0.68], [-2.3, 0.3], [0.25, 0.85], [-1.4, 0.5], [2.9, 0.12], [0.8, 0.75]];
/** How far a name may slide along the outline to get out of the way, nearest first. */
const SLIDE = [0.02, 0.05, 0.09, 0.14, 0.2, 0.27, 0.35].flatMap(a => [a, -a]);
export const css = (c: V3, a = 1) => `rgba(${c.map(x => Math.round(x * 255)).join()},${a})`;
const apart = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]), turn = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
/** Writes what each wave is next to it, with its figures, and keeps the names out of each other's way. */
export class WaveNames {
  private held = new Map<string, Held>(); private brief = new Map<string, number>(); private used: Box[] = []; private now = 0; private ease = 0; private breath = -1e9;
  /** `keep` lists what is lying over the picture already. */
  draw(o: Overlay, f: WaveField, keep: Box[], small: boolean) {
    const g = o.g, now = performance.now() / 1000; for (const [k, h] of this.held) if (now - h.seen > 0.3 && h.seen < this.now) this.held.delete(k); /* gone for a while, and not just because pictures come slowly */ this.ease = Math.exp(-9 * clamp(now - this.now, 0, 0.1)); this.now = now;
    this.used = keep.map(b => [...b] as Box); g.save(); g.setLineDash([]); g.lineJoin = 'round'; let n = 0; const most = small ? 5 : 9;
    for (const q of f.live) {
      if (n >= (small ? 1 : 2) || !(q.w.marks.length || q.w.kind === 'blast') || q.k < 0.03) continue; if (n && (q.w.name === f.live[0].w.name || f.live[0].w.kind === 'blast')) continue; const key = 'f' + q.w.t0 + q.w.body, name = { t: q.w.name, b: true }, press = { t: kPa(q.p), num: true, b: true };
      const rows: Word[][] = small ? [[name], [press, { t: far(q.r), num: true }]] : [[name], [press, { t: `${psi(q.p)} psi`, num: true }, { t: `${n0(dB(q.p))} dB`, num: true }], [{ t: `${far(q.r)} out`, num: true, dim: true }, { t: `${n0(front(q.w, q.r))} m/s`, num: true, dim: true }]], H = this.ball(o, q.w.c, q.r, FIRST), put = (r: Word[][]) => this.place(g, o, H, r, tone(q.w), q.k > 0.25 ? 1 : 0.4 + q.k * 2.4, key), tight = now - (this.brief.get(key) ?? -9) < 1.2;
      if (!tight && put(rows)) n++; else if (put([[name]])) { n++; if (!tight) this.brief.set(key, now); } // no room for more than the name
    }
    for (const q of [...f.rings].sort((a, b) => (b.w.kind === 'blast' ? 1 : 0) - (a.w.kind === 'blast' ? 1 : 0) || (b.w.kind === 'blast' ? b.m.p - a.m.p : a.m.p - b.m.p))) {
      const k = q.w.kind === 'blast' ? q.k : q.k * smooth(1.7, 1.2, f.T - q.w.t0 - q.m.t); /* the others are named when they are struck, and then make room for the next */ if (n >= most || k < 0.12) continue; const i = q.w.marks.indexOf(q.m) / Math.max(1, q.w.marks.length - 1), boom = q.w.kind === 'blast' && q.m.says && q.m.p > 270 && Math.abs(q.m.p / PSI - +psi(q.m.p)) < 0.02, rows: Word[][] = [[{ t: boom ? `${psi(q.m.p)} psi` : `${n0(dB(q.m.p))} dB`, b: true, num: true }, { t: far(q.m.r), num: true }]]; if (q.m.says && !small) rows.push([{ t: q.m.says, dim: true }]);
      if (this.place(g, o, this.ball(o, q.w.c, q.m.r, [[-1.05 + 2 * i, 0.88 - 0.35 * i], [2.2 + 1.2 * i, 0.2 + 0.2 * i]]), rows, tone(q.w, q.m), k, 'm' + q.w.t0 + q.w.body + q.m.p)) n++;
    }
    if (f.cone.length && n < most) {
      const c = f.cone.find(x => !x.tail)!, L = Math.min(c.L, c.b.len * 3.2), rad = norm(cross(c.back, norm(sub(c.tip, o.e.view.pos)))), spots = [0.55, 0.4, 0.28, 0.75, 0.16, -0.55, -0.4, -0.28, -0.75, -0.16], at = (_: number, a: number): Pt | null => { const u = Math.abs(a), q = o.project(add(add(c.tip, c.back, L * u), rad, L * a * Math.tan(c.mu))); return q && [q[0], q[1]]; }, grip = (a: number): Grip | null => { const p = at(3, a); return p && this.free(o, p) ? { how: 3, a, p } : null; };
      if (L > c.b.len * 0.25 && this.place(g, o, { at, n: spots.length, pick: i => grip(spots[i]), all: () => spots.map(grip).filter(x => !!x) }, small ? [[{ t: 'Shock cone', b: true }], [{ t: `${fx(c.mu * 180 / Math.PI, 0)}° a side`, num: true }]] : [[{ t: 'Shock cone', b: true }], [{ t: `Mach ${fx(c.M, 2)}`, num: true, b: true }, { t: `${fx(c.mu * 180 / Math.PI, 0)}° a side`, num: true }], [{ t: `${kPa(c.over(c.b.len))} at ${far(c.b.len)}`, num: true, dim: true }]], INK, 1, 'cone' + c.b.id)) n++;
    }
    if (!f.live.some(q => q.w.kind === 'blast' || q.w.marks.length && q.k > 0.25) && n < (small ? 3 : 5)) { // one breath of the engines, followed until it has faded
      const B = f.breath.filter(q => dB(q.p) > 119).sort((a, b) => a.r - b.r); for (const q of [B.find(q => Math.abs(q.t - this.breath) < 1e-3), B[1], B[2], B[0], B[3]]) if (q && this.place(g, o, this.ball(o, q.c, q.r, [[-2.5, 0.25], [-0.6, 0.75]]), [[{ t: 'Engine noise', b: true }, { t: `${n0(dB(q.p))} dB`, num: true }], ...(small ? [] : [[{ t: `${far(q.r)} out`, num: true, dim: true }]])], INK, 0.85, 'noise')) { this.breath = q.t; break; }
    } g.restore();
  }
  private free(o: Overlay, p: Pt) { return p[0] > 14 && p[0] < o.w - 14 && p[1] > 12 && p[1] < o.h - 14 && !this.used.some(b => p[0] > b[0] - 4 && p[0] < b[2] + 4 && p[1] > b[1] - 4 && p[1] < b[3] + 4); }
  /** The places on a ball: 0 its outline, 1 its skin where it is bigger than the picture, and 2, seen from inside, the ring that it makes on the ground. */
  private ball(o: Overlay, c: V3, r: number, first: Pt[]): Holds {
    const e = o.e, C = sub(c, e.view.pos), d = len(C), m = e.camera.matrixWorld.elements, X: V3 = [m[0], m[1], m[2]], Y: V3 = [m[4], m[5], m[6]], flat = (P: V3): Pt | null => { if (o.hidden(P)) return null; const s = o.project(P); return s && [s[0], s[1]]; }, grid = (how: number, k: number) => { const out: Grip[] = []; for (let i = 0; i < k; i++) { const a = how === 1 ? i : i / k * 2 * Math.PI - Math.PI, p = at(how, a); if (p && this.free(o, p)) out.push({ how, a, p }); } return out; };
    const out = d > r * 1.03, h = len(c) - R, far1 = d * d, q = mul(C, 1 - r * r / far1), rr = r * Math.sqrt(Math.max(0, 1 - r * r / far1)), U = norm(add(X, C, -dotp(X, C) / far1)), V = norm(add(Y, C, -dotp(Y, C) / far1)), up = norm(c), F = enu(up), gr = Math.sqrt(Math.max(0, r * r - h * h)), t = Math.tan(e.camera.fov * Math.PI / 360), Z: V3 = [-m[8], -m[9], -m[10]], skin: Pt[] = [[0.68, 0.4], [0.68, 0.6], [0.32, 0.5], [0.68, 0.76], [0.32, 0.7], [0.5, 0.86]];
    const at = (how: number, a: number): Pt | null => { if (how === 0) return out ? flat(add(add(add(q, U, rr * Math.cos(a)), V, -rr * Math.sin(a)), e.view.pos)) : null; if (how === 2) return out || r <= h ? null : flat(mul(norm(add(add(mul(up, R), F.e, gr * Math.cos(a)), F.n, gr * Math.sin(a))), R + 1)); if (!out || !skin[a]) return null; const [x, y] = skin[a], D = norm(add(add(Z, X, (x * 2 - 1) * t * e.camera.aspect), Y, (1 - 2 * y) * t)); return dotp(C, D) > 0 && len(cross(C, D)) < r ? [o.w * x, o.h * y] : null; };
    let memo: Grip[] | null = null; const all = () => memo ??= out ? [...grid(0, 40), ...grid(1, skin.length)] : r > h ? grid(2, 72) : [];
    return { at, all, n: first.length, pick: i => { const [a0, x0] = first[i]; let best: Grip | null = null, bc = 1e9; for (const g of all()) { const k = g.how === 0 ? turn(g.a - a0) : g.how === 1 ? 9 + g.a : Math.abs(g.p[0] / o.w - x0) + 0.35 * Math.abs(g.p[1] / o.h - 0.6); if (k < bc) { bc = k; best = g; } } return best; } };
  }
  /** Finds a name a place and writes it. It stays put for as long as it can, and goes no further than it must. */
  private place(g: CanvasRenderingContext2D, o: Overlay, H: Holds, rows: Word[][], col: V3, k: number, key: string): boolean {
    const font = (w: Word) => { g.font = `${w.b ? 600 : 400} ${w.num ? 13.5 : 14}px ${w.num ? '"Downrange Figures"' : '"Downrange Sans"'},sans-serif`; }, wide = (r: Word[]) => r.reduce((a, w, i) => { font(w); return a + g.measureText(w.t).width + (i ? 10 : 0); }, 0), W = Math.ceil(Math.max(...rows.map(wide))) + 16, T = rows.length * 17 + 8, was = this.held.get(key);
    const sides = (p: Pt): Pt[] => { const x = (v: number) => clamp(p[0] + v, 8, Math.max(8, o.w - W - 8)) - p[0], R1 = x(20), L1 = x(-20 - W), M = x(-W / 2); return [[R1, -T - 12], [R1, 12], [L1, -T - 12], [L1, 12], [30, -T / 2], [-30 - W, -T / 2], [R1, -T - 44], [L1, -T - 44], [R1, 42], [L1, 42], [x(44), -T - 80], [x(-44 - W), -T - 80], [M, 14], [M, -T - 14], [M, 40], [M, -T - 40]]; };
    const box = (p: Pt, t: Pt): Pt | null => { const x = p[0] + t[0], y = p[1] + t[1]; return x > 6 && x + W < o.w - 6 && y > 6 && y + T < o.h - 6 && !this.used.some(u => x < u[2] + 4 && x + W > u[0] - 4 && y < u[3] + 4 && y + T > u[1] - 4) ? [x, y] : null; };
    const stand = (p: Pt): { side: number; b: Pt } | null => { const S = sides(p); if (was) { const b = box(p, S[was.side]); if (b) return { side: was.side, b }; } let best: { side: number; b: Pt } | null = null, bc = 1e9; for (let i = 0; i < S.length; i++) { const b = box(p, S[i]); if (!b) continue; if (!was) return { side: i, b }; const c = apart(b, was.b); if (c < bc) { bc = c; best = { side: i, b }; } } return best; };
    let spot: Grip | null = null, there: { side: number; b: Pt } | null = null; if (was) { const p = H.at(was.how, was.a); if (p && this.free(o, p)) { there = stand(p); if (there) spot = { how: was.how, a: was.a, p }; } if (!spot && was.how !== 1) for (const da of SLIDE) { const a = was.a + da, p = H.at(was.how, a); if (p && this.free(o, p)) { there = stand(p); if (there) { spot = { how: was.how, a, p }; break; } } } if (!spot) for (const q of H.all().map(q => [apart(q.p, was.p), q] as const).sort((a, b) => a[0] - b[0]).slice(0, 16)) { there = stand(q[1].p); if (there) { spot = q[1]; break; } } }
    for (let i = 0; i < H.n && !spot; i++) { const q = H.pick(i); there = q && stand(q.p); if (there) spot = q; } if (!spot || !there) return false;
    const { p } = spot, { b } = there, moved = was && (apart(p, was.p) > 16 || apart(b, was.b) > 16), lag = (now: Pt, old: Pt, l: Pt): Pt => [this.ease * (moved ? old[0] + l[0] - now[0] : l[0]), this.ease * (moved ? old[1] + l[1] - now[1] : l[1])], lp = was ? lag(p, was.p, was.lp) : [0, 0] as Pt, lb = was ? lag(b, was.b, was.lb) : [0, 0] as Pt, born = was?.born ?? this.now;
    this.held.set(key, { how: spot.how, a: spot.a, side: there.side, p, b, lp, lb, seen: this.now, born }); this.used.push([b[0], b[1], b[0] + W, b[1] + T]); const x0 = b[0] + lb[0], y0 = b[1] + lb[1], px = p[0] + lp[0], py = p[1] + lp[1];
    g.globalAlpha = k * smooth(-0.05, 0.14, this.now - born); g.strokeStyle = css(col); g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.lineTo(clamp(px, x0, x0 + W), clamp(py, y0, y0 + T)); g.stroke(); g.beginPath(); g.arc(px, py, 3, 0, 7); g.fillStyle = '#000'; g.fill(); g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(0,0,0,.86)'; g.fillRect(x0, y0, W, T); g.lineWidth = 1; g.strokeStyle = css(col, 0.42); g.strokeRect(x0 + 0.5, y0 + 0.5, W - 1, T - 1); g.fillStyle = css(col); g.fillRect(x0, y0, 2, T); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    rows.forEach((r, i) => { let x = x0 + 9; for (const w of r) { font(w); g.fillStyle = w.dim ? '#93a4aa' : '#dfe8ea'; g.fillText(w.t, x, y0 + 17 + i * 17); x += g.measureText(w.t).width + 10; } }); g.globalAlpha = 1; return true;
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
  const A = air(q.h), share = A.p / 101325 * 100, secs = q.lasts < 9.95 ? fx(q.lasts, 1) : n0(q.lasts), wide = q.size < 995 ? `${n0(Math.round(q.size / 10) * 10)} m across` : `${fx(q.size / 1000, 1)} km across`;
  const rows: [string, string][] = [['Propellant on board', all < 0.05 ? 'none' : `${sig(all)} t`], [q.low > 0.5 ? 'Fire' : 'Flash', `${secs} s`], ['Cloud', all < 0.05 ? 'none' : q.open > 0.5 ? 'flies apart at 1 km/s' : wide], ['Air around it', A.p < 0.05 ? 'none' : `${kPa(A.p)}, ${share < 0.01 ? 'next to none' : `${share < 1 ? fx(share, 2) : n0(share)}% of sea level`}`], ['Speed', `${n0(len(q.v) * 3.6)} km/h, ${q.h < 9950 ? fx(q.h / 1000, 1) : n0(q.h / 1000)} km up`]];
  for (const [a, b] of rows) { if (y > S.h - 4) return; S.text(a, 14, y, { s: 14, col: T.dim }); S.text(b, S.w - 14, y, { s: 14, w: 600, num: true, a: 'r' }); y += 20; }
}
