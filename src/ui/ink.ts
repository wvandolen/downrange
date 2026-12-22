// Thin-line drawing on a canvas that follows the size of its box. The operator's console is drawn with this.
import { calm, h } from './dom';
export interface Tone { ink: string; dim: string; rule: string; wash: string; face: string; c: string; onc: string; warn: string; bad: string; lox: string; fuel: string }
export const toneOf = (e: Element): Tone => { const s = getComputedStyle(e), v = (k: string) => s.getPropertyValue('--' + k).trim(); return { ink: v('ink'), dim: v('dim'), rule: v('rule'), wash: v('wash'), face: v('face'), c: v('c'), onc: v('onc'), warn: v('warn'), bad: v('bad'), lox: v('lox'), fuel: v('fuel') }; };
type Al = 'l' | 'c' | 'r';
export interface TextOpt { s?: number; a?: Al; w?: number; col?: string; num?: boolean; base?: 'm' | 'b' | 't'; bg?: string }
export class Sheet {
  private static t0 = -1e9; private static n = 0; private wait = Sheet.n++ % 5 * 110; private cut = false; static wake() { Sheet.t0 = calm() ? -1e9 : performance.now(); }
  cv = h('canvas'); g = this.cv.getContext('2d')!; w = 0; h = 0; tone!: Tone; private d = 1;
  constructor(public host: HTMLElement, label = '') { if (label) { this.cv.setAttribute('role', 'img'); this.cv.setAttribute('aria-label', label); } host.append(this.cv); new ResizeObserver(() => { this.w = host.clientWidth; this.h = host.clientHeight; }).observe(host); }
  /** Clears the sheet. False while it is out of sight, so nothing is drawn for nobody. */
  begin(tone: Tone) { if (this.w < 24 || this.h < 24) return false; if (this.cut) { this.cut = false; this.g.restore(); } this.tone = tone; const d = Math.min(3, devicePixelRatio || 1), W = Math.round(this.w * d), H = Math.round(this.h * d); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } this.d = d; const g = this.g; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, this.w, this.h); g.lineJoin = 'round'; g.lineCap = 'butt'; g.setLineDash([]); g.globalAlpha = 1; const u = (performance.now() - Sheet.t0 - this.wait) / 760; if (u < 1) { const x = this.w * Math.max(0, u) ** 0.8; this.vl(x, 0, this.h, tone.c); g.save(); g.beginPath(); g.rect(0, 0, x, this.h); g.clip(); this.cut = true; } return true; }
  /** Snaps to a pixel edge, so that hairlines stay hairlines. */
  px(v: number) { return (Math.round(v * this.d) + 0.5) / this.d; }
  line(x0: number, y0: number, x1: number, y1: number, col: string, w = 1, dash?: number[], off = 0) { const g = this.g; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = w; if (dash) { g.setLineDash(dash); g.lineDashOffset = off; } g.stroke(); if (dash) { g.setLineDash([]); g.lineDashOffset = 0; } }
  hl(y: number, x0: number, x1: number, col: string, dash?: number[]) { y = this.px(y); this.line(x0, y, x1, y, col, 1, dash); }
  vl(x: number, y0: number, y1: number, col: string, dash?: number[]) { x = this.px(x); this.line(x, y0, x, y1, col, 1, dash); }
  poly(p: [number, number][], col: string | null, w = 1, fill?: string | CanvasGradient | CanvasPattern, close = false) { if (p.length < 2) return; const g = this.g; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (col) { g.strokeStyle = col; g.lineWidth = w; g.stroke(); } }
  ring(x: number, y: number, r: number, col: string | null, w = 1, fill?: string) { const g = this.g; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (col) { g.strokeStyle = col; g.lineWidth = w; g.stroke(); } }
  font(s = 13, w = 400, num = false) { this.g.font = `${w} ${s}px ${num ? '"Downrange Figures"' : '"Downrange Sans"'},sans-serif`; }
  width(t: string, o: TextOpt = {}) { this.font(o.s, o.w, o.num); return this.g.measureText(t).width; }
  text(t: string, x: number, y: number, o: TextOpt = {}) { const g = this.g; this.font(o.s, o.w, o.num); g.textAlign = o.a === 'c' ? 'center' : o.a === 'r' ? 'right' : 'left'; g.textBaseline = o.base === 'm' ? 'middle' : o.base === 't' ? 'top' : 'alphabetic'; if (o.bg) { const w = g.measureText(t).width, s = o.s ?? 13; g.fillStyle = o.bg; g.fillRect(x - (o.a === 'c' ? w / 2 : o.a === 'r' ? w : 0) - 4, y - s * (o.base === 'm' ? 0.62 : 0.95), w + 8, s * 1.25); } g.fillStyle = o.col ?? this.tone.ink; g.fillText(t, x, y); }
  /** Shortens a word to fit. */
  fit(t: string, w: number, o: TextOpt = {}) { if (this.width(t, o) <= w) return t; while (t.length > 2 && this.g.measureText(t + '…').width > w) t = t.slice(0, -1); return t.trimEnd() + '…'; }
  /** Dimension line with an arrow at both ends and the name in the gap. */
  dim(x0: number, x1: number, y: number, name: string, o: TextOpt = {}, tick = 5) { const T = this.tone, g = this.g; if (x1 - x0 < 10) return; const s = this.fit(name, x1 - x0 - 18, { s: 13, w: 600, ...o }), w = s.length > 1 ? this.width(s, { s: 13, w: 600, ...o }) + 10 : 0, m = (x0 + x1) / 2; y = this.px(y); for (const [a, b, e] of [[x0, m - w / 2, 1], [x1, m + w / 2, -1]] as const) { if ((b - a) * e > 2) this.line(a, y, b, y, T.dim); g.beginPath(); g.moveTo(a, y); g.lineTo(a + 6 * e, y - 2.5); g.lineTo(a + 6 * e, y + 2.5); g.closePath(); g.fillStyle = T.dim; g.fill(); this.vl(a, y - tick, y + tick, T.dim); } if (s.length > 1) this.text(s, m, y + 0.5, { s: 13, w: 600, a: 'c', base: 'm', ...o }); }
}
/** 1, 2, 5, 10, 20, 50 ... the first of these that is at least v. */
export const nice = (v: number) => { const p = Math.pow(10, Math.floor(Math.log10(Math.max(1e-9, v)))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
/** Slanted hatching, made once per colour. */
const pats = new Map<string, HTMLCanvasElement>();
export const hatch = (g: CanvasRenderingContext2D, col: string, step = 7) => { const k = col + step; let c = pats.get(k); if (!c) { c = document.createElement('canvas'); const q = 3; c.width = c.height = step * q; const x = c.getContext('2d')!; x.strokeStyle = col; x.lineWidth = q; x.beginPath(); for (const o of [-1, 0, 1]) { x.moveTo(o * step * q, step * q); x.lineTo((o + 1) * step * q, 0); } x.stroke(); pats.set(k, c); } const p = g.createPattern(c, 'repeat')!; p.setTransform(new DOMMatrix().scale(1 / 3)); return p; };
