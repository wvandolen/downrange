// Who is on board: a list of names, and a plan of the seats with everybody in them.
import type { Crew } from '../data/crews';
import { seatPlan } from '../gfx/cabin';
import { clamp, V3 } from '../sim/earth';
import { h } from './dom';
import { hatch, Sheet } from './ink';
const unnamed = (c: Crew) => c.people.every(p => !p.name);
export const crewSize = (c: Crew) => c.people.length === 1 ? 'One person on board' : `Crew of ${c.people.length}${unnamed(c) ? ', not named yet' : ''}`;
/** Names and jobs in the order of the seats. A country is named when it is not the usual one for that ship. */
export const crewList = (c: Crew, numbers = false) => unnamed(c) && !numbers ? null : h('ol', { class: 'crew' + (c.people.length > 4 ? ' many' : '') + (numbers ? ' num' : '') }, c.people.map((p, i) => h('li', null, numbers ? h('i', null, String(i + 1)) : null, h('span', null, p.name ? h('b', null, p.name) : null, h('small', null, p.land ? `${p.job}, ${p.land}` : p.job)))));
type P2 = [number, number];
/** The seats of a capsule from its nose, or the decks of a shuttle from above. Numbers are those of the list. */
export function drawSeats(S: Sheet, c: Crew) {
  const T = S.tone, g = S.g, P = seatPlan(c), W = S.w, H = S.h - 24, deck = P.deck, low = c.people.length - P.seats.length, R = P.r, wm = deck ? 2.9 : 2 * R + 0.12, hm = deck ? 3.6 + (low ? 1.75 : 0) : 2 * R + 0.12, k = Math.min((W - 20) / wm, (H - 14) / hm); if (k < 8) return; const cx = W / 2, cy = 8 + (H - 8) / 2, oy = deck ? cy - hm * k / 2 + 2.05 * k : cy;
  const joint = (q: { x: number; y: number; z: number; yaw?: number }) => { const a = (q.yaw ?? 0) * Math.PI / 180, C = Math.cos(a), s = Math.sin(a); return (p: V3): P2 => { const x = q.x + p[0] * C - p[2] * s, z = q.z + p[0] * s + p[2] * C; return deck ? [cx - z * k, oy - (q.y + p[1]) * k] : [cx + z * k, oy - x * k]; }; };
  const tube = (ps: P2[], w: number) => { for (const [lw, col] of [[w + 2, T.ink], [w, T.face]] as const) { g.beginPath(); ps.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = Math.max(1.6, lw); g.lineCap = 'round'; g.strokeStyle = col; g.stroke(); } g.lineCap = 'butt'; };
  const seat = (at: (p: V3) => P2, n: number, there: boolean) => {
    const J = P.pose, B: V3[] = deck ? [[0, -0.05, -0.24], [0, -0.05, 0.24], [0, 0.42, 0.22], [0, 0.42, -0.22]] : [[-0.12, 0, -0.235], [-0.12, 0, 0.235], [0.86, 0, 0.225], [0.86, 0, -0.225]]; S.poly(B.map(at), T.dim, 1, hatch(g, T.rule, 5), true); if (!there) return;
    const w = 0.1 * k, m = (p: V3, q: number): V3 => [p[0], p[1], p[2] * q]; S.poly(([[0.5, 0.05, -0.2], [0.5, 0.05, 0.2], [0.02, 0.24, 0.16], [0.02, 0.24, -0.16]] as V3[]).map(at), T.ink, 1, T.face, true); for (const q of [1, -1]) { if (deck) tube([at([0, 0.1, 0.1 * q]), at(m(J.knee, q)), at([0, 0.7, 0.12 * q])], w); tube([at([0.455, 0.13, 0.19 * q]), at(m(J.elbow, q)), at(m(J.hand, q))], w * 0.8); if (!deck) { tube([at([0, 0.14, 0.09 * q]), at(m(J.knee, q)), at(m(J.ankle, q))], w); tube([at(m(J.ankle, q)), at(m(J.toe, q))], w * 0.9); } }
    const [x, y] = at(deck ? [0.7, 0.13, 0] : [0.7, 0.16, 0]), r = Math.max(8.5, 0.165 * k); S.ring(x, y, r, T.c, 1.6, T.face); S.text(String(n), x, y + 0.5, { s: clamp(r * 1.15, 11, 16), w: 600, a: 'c', base: 'm', num: true }); };
  const label = (t: string, x: number, y: number) => S.text(t, x, y, { s: 12, a: 'c', base: 'm', col: T.dim, bg: T.face });
  if (deck) {
    const at = (z: number, y: number): P2 => [cx - z * k, oy - y * k], hull: P2[] = [[-1.32, -1.35], [-1.32, 0.95], [-0.98, 1.55], [-0.36, 1.95], [0.36, 1.95], [0.98, 1.55], [1.32, 0.95], [1.32, -1.35]]; S.poly(hull.map(p => at(...p)), T.ink, 1.4, undefined, true); for (let i = 1; i < 6; i++) { const [a, b] = [hull[i], hull[i + 1]], e = (f: number, o: number): P2 => { const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; return at(x * (1 - o), y * (1 - o) + 0.35 * o); }; S.poly([e(0.1, 0), e(0.9, 0), e(0.9, 0.07), e(0.1, 0.07)], T.lox, 1, undefined, true); }
    S.poly([[-1.0, 1.02], [-0.86, 1.32], [0.86, 1.32], [1.0, 1.02], [0.2, 1.02], [0.2, 0.35], [-0.2, 0.35], [-0.2, 1.02]].map(p => at(p[0], p[1] + 0.12)), T.dim, 1, undefined, true); P.seats.forEach((q, i) => seat(joint(q), i + 1, i < c.people.length));
    if (low) { const y0 = -1.75, y1 = -3.05; S.poly([[-1.32, y0], [1.32, y0], [1.32, y1], [-1.32, y1]].map(p => at(...(p as P2))), T.ink, 1.4, undefined, true); for (let i = 0; i < low; i++) seat(joint({ x: 0, y: -2.72, z: ((low - 1) / 2 - i) * 0.64 }), P.seats.length + i + 1, true); if (k > 26) label('Mid-deck', cx, oy - y1 * k); }
    if (k > 26) label('Flight deck', cx, oy + 1.35 * k);
  } else {
    S.ring(cx, oy, R * k, T.ink, 1.4); S.ring(cx, oy, (R - 0.07) * k, T.rule, 1); for (const w of P.wins) { const a = w.a * Math.PI / 180, d = Math.min(0.5, w.w / R / 2); g.beginPath(); g.arc(cx, oy, (R - 0.035) * k, -Math.PI / 2 + a - d, -Math.PI / 2 + a + d); g.lineWidth = Math.max(3, 0.07 * k); g.strokeStyle = T.lox; g.stroke(); }
    P.seats.forEach((q, i) => seat(joint(q), i + 1, i < c.people.length)); { const y = oy - P.dash.x * k, w = Math.min(P.dash.w, 1.9 * Math.sqrt(Math.max(0.05, R * R - P.dash.x ** 2))) * k; S.poly([[cx - w / 2, y - 3], [cx + w / 2, y - 3], [cx + w / 2, y + 6], [cx - w / 2, y + 6]], T.dim, 1, T.face, true); if (w > 70) label('Panel', cx, y + 1.5); }
  }
  S.text(deck ? 'Seats from above' : 'Seats from the nose', W / 2, S.h - 6, { s: 13, a: 'c', col: T.dim });
}
