// Flies a whole mission and records it. Everything the app shows is read back from these tracks, so you can scrub, rewind and warp freely.
import { add, air, clamp, cross, DEG, dot, enu, G0, len, mix, mix3, MU, mul, norm, OMEGA, R, J2, rotAxis, rotZ, slerp, smooth, sub, upAt, V3, gcDist } from './earth';
import type { Body, BodyEngine, Eng, Ev, Fire, Flight, Mission, Stage, State, Strap, Track, Vehicle } from './types';

const W: V3 = [0, 0, OMEGA];
export const grav = (r: V3): V3 => { const l2 = dot(r, r), l = Math.sqrt(l2), k = -MU / (l2 * l), z2 = r[2] * r[2] / l2, j = 1.5 * J2 * R * R / l2, a = k * (1 + j * (1 - 5 * z2)), b = k * (1 + j * (3 - 5 * z2)); return [r[0] * a, r[1] * a, r[2] * b]; };
const cdOf = (M: number) => M < 0.7 ? 0.28 : M < 1.1 ? mix(0.28, 0.56, (M - 0.7) / 0.4) : M < 3 ? mix(0.56, 0.32, (M - 1.1) / 1.9) : M < 8 ? mix(0.32, 0.22, (M - 3) / 5) : 0.22;
const thrustOf = (e: Eng, n: number, k: number, p: number) => n * Math.max(0, k * e.vac - (e.vac - e.sl) * p / 101325) * 1000;      // N
const flowOf = (e: Eng, n: number, k: number) => n * k * e.vac * 1000 / (e.isp * G0) / 1000;                                              // t/s
export const solidShape = (x: number) => x < 0 || x > 1 ? 0 : (x < 0.004 ? x / 0.004 : x < 0.18 ? 1 : x < 0.42 ? mix(1, 0.8, (x - 0.18) / 0.24) : x < 0.62 ? mix(0.8, 0.92, (x - 0.42) / 0.2) : x < 0.88 ? mix(0.92, 0.74, (x - 0.62) / 0.26) : mix(0.74, 0.02, (x - 0.88) / 0.12)) / 0.8274;

class Rec {   // growable track
  t: number[] = []; p: number[] = []; v: number[] = []; ax: number[] = []; sd: number[] = []; m: number[] = []; prop: number[] = [];
  add(t: number, r: V3, v: V3, ax: V3, sd: V3, m: number, prop: number) {
    if (this.t.length && t <= this.t[this.t.length - 1] + 1e-6) return; const a = -OMEGA * t, q = rotZ(r, a), w = rotZ(sub(v, cross(W, r)), a), x = rotZ(ax, a), s = rotZ(sd, a);
    this.t.push(t); this.p.push(...q); this.v.push(...w); this.ax.push(...x); this.sd.push(...s); this.m.push(m); this.prop.push(prop);
  }
  done(): Track { return { n: this.t.length, t: Float64Array.from(this.t), p: Float64Array.from(this.p), v: Float64Array.from(this.v), ax: Float32Array.from(this.ax), sd: Float32Array.from(this.sd), m: Float32Array.from(this.m), prop: Float32Array.from(this.prop) }; }
}
interface S { t: number; r: V3; v: V3 }
const step = (s: S, a: V3, dt: number) => { const g = grav(s.r), a0 = add(g, a); s.r = add(add(s.r, s.v, dt), a0, dt * dt / 2); s.v = add(s.v, add(a0, add(grav(s.r), a)), dt / 2); s.t += dt; };
const vrel = (r: V3, v: V3) => sub(v, cross(W, r));
const drag = (r: V3, v: V3, cda: number, m: number, blunt = false): V3 => { const A = air(len(r) - R); if (A.rho < 1e-12) return [0, 0, 0]; const w = vrel(r, v), V = len(w), M = V / A.a; return mul(w, -0.5 * A.rho * V * cda * (blunt ? mix(0.95, 1.42, smooth(0.75, 1.2, M)) : cdOf(M) / 0.3) / (m * 1000)); };
export const elements = (r: V3, v: V3) => { const l = len(r), V2 = dot(v, v), a = 1 / (2 / l - V2 / MU), h = cross(r, v), e = Math.sqrt(Math.max(0, 1 - dot(h, h) / (MU * a))); return { a, e, ap: a > 0 ? (a * (1 + e) - R) / 1000 : Infinity, pe: (a * (1 - e) - R) / 1000, inc: Math.acos(clamp(h[2] / len(h), -1, 1)) / DEG, T: a > 0 ? 2 * Math.PI * Math.sqrt(a ** 3 / MU) : Infinity }; };

export interface Pad { lat: number; lon: number; h: number }
export function fly(m: Mission, V: Vehicle, pad: Pad): Flight {
  const T = m.times ?? {}, up0 = upAt(pad.lat, pad.lon), f0 = enu(up0), nSt = V.stages.length, nAsc = V.ignDelay?.findIndex(x => x >= 500) ?? -1, last = nAsc >= 0 ? nAsc : nSt - 1, payload = m.payload ?? V.payload;
  // heading: from the target inclination when there is one, corrected for the ground speed the Earth gives for free
  let az = (m.az ?? 90) * DEG; if (m.orbit.inc != null) { const c = Math.cos(m.orbit.inc * DEG) / Math.cos(pad.lat * DEG), a = Math.asin(clamp(c, -1, 1)); az = m.desc ? Math.PI - a : a; }
  const hI = add(mul(f0.n, Math.cos(az)), f0.e, Math.sin(az)), nI = cross(up0, hI), hRot = norm(sub(mul(hI, 7700), cross(W, mul(up0, R)))), nR = cross(up0, hRot);
  const straps = (V.straps ?? []).map(s => ({ s, ign: s.ignite ?? 0, end: (s.ignite ?? 0) + (s.burn ?? 120), left: s.prop, on: true, sep: 0, cut: 0 }));
  if (T.strapsep) for (const g of straps) if (g.ign < 1) { const k = T.strapsep; g.end = Math.min(g.end, k - 0.5); g.sep = k; }
  for (const g of straps) if (!g.sep) g.sep = g.end + (g.s.sepAfter ?? 3);
  const upperMass = (i: number) => V.stages.slice(i).reduce((a, s) => a + s.dry + s.prop, 0) + payload, A0 = Math.PI * Math.max(V.stages[0].dia, V.fairing?.dia ?? 0) ** 2 / 4 + straps.reduce((a, g) => a + g.s.count * Math.PI * g.s.dia ** 2 / 4, 0), cda = (V.cda ?? 1) * A0 * 0.3;
  const res = (i: number) => (V.res?.[i] ?? 0.01) * V.stages[i].prop;
  const cgs = (i: number) => { const s = V.stages[i], top = V.height; return i === nSt - 1 ? s.y + s.len * 0.5 : s.y + Math.min(s.len * 0.62, (top - s.y) * 0.45); }, cg0 = cgs(0), base = pad.h + cg0;
  const tower = V.tower ?? 9, tigC = V.coreIgnite ?? 0, long = straps.length > 0 || V.stages[0].prop / flowOf(V.stages[0].eng[0], V.stages[0].eng[0].at.length, 1) > 190;
  let k1 = 1, kL = 1;   // throttle trims that make burnout times agree with a known timeline
  if (T.meco) { const s = V.stages[0], fl = s.eng.reduce((a, e) => a + flowOf(e, e.at.length, 1), 0); let loss = 0; if (V.bucket) loss += (V.bucket[1] - V.bucket[0]) * (1 - V.bucket[2]); if (T.ceco) loss += (T.meco - T.ceco) / s.eng[0].at.length; const h0 = Math.min(80, T.meco * 0.5); k1 = clamp(((s.prop - res(0)) / fl - (h0 - tigC) + loss) / (T.meco - h0), 0.5, 1.08); }
  const rT = R + (m.orbit.ins ?? Math.max(m.orbit.pe, 150)) * 1000, aT = R + (m.orbit.pe + m.orbit.ap) * 500, eT = (m.orbit.ap - m.orbit.pe) * 500 / aT, vT = Math.sqrt(MU * (2 / rT - 1 / aT)), hT = Math.sqrt(MU * aT * (1 - eT * eT)), vrT = Math.sqrt(Math.max(0, vT * vT - (hT / rT) ** 2));

  const burn0 = T.meco ?? tigC + (V.stages[0].prop - res(0)) / (V.stages[0].burn ? V.stages[0].prop / V.stages[0].burn : V.stages[0].eng.reduce((a, e) => a + flowOf(e, e.at.length, 1), 0)), g1 = straps.filter(g => g.ign < 1), tRef = g1.length ? Math.max(g1[0].sep, 90) : Math.min(burn0, 170);
  interface St extends S { si: number; prop: number[]; ign: number; cut: number; sep: number; strap: { left: number; on: boolean }[]; fair: boolean; les: boolean; nose: V3; tD: number; th: number; qmax: number; qt: number; acc: number; thr: number; done: number; secoV: boolean; shut: number }
  const init = (): St => ({ t: 0, r: mul(up0, R + base), v: cross(W, mul(up0, R + base)), si: 0, prop: V.stages.map(s => s.prop), ign: tigC, cut: 1e9, sep: 1e9, strap: straps.map(g => ({ left: g.s.prop, on: true })), fair: !!V.fairing, les: !!V.les, nose: up0, tD: -1, th: 0, qmax: 0, qt: 0, acc: 0, thr: 1, done: -1, secoV: false, shut: 0 });
  const mass = (s: St) => { let k = payload; for (let i = s.si; i < nSt; i++) k += V.stages[i].dry + s.prop[i]; straps.forEach((g, i) => { if (s.strap[i].on) k += g.s.count * (g.s.dry + s.strap[i].left); }); if (s.fair) k += V.fairing!.mass; if (s.les) k += V.les!.mass; return k; };
  type Hook = { rec?: Rec; onEvent?: (id: string, s: St, i: number) => void; fires?: { si: number; t0: number; t1: number; k: number }[] };
  const tFair = T.fairing ?? V.fairing?.t ?? 1e9, tLes = T.les ?? V.les?.t ?? 1e9;

  /** Moves the ascent forward by one step. `ltg` is the linear-tangent law [angle at start, slope] once out of the thick air. */
  const tick = (s: St, dt: number, kick: number, ltg: [number, number] | null, hk?: Hook) => {
    const st = V.stages[s.si], M = mass(s), h = len(s.r) - R, up = norm(s.r), A = air(h), w = vrel(s.r, s.v), Vr = len(w), q = 0.5 * A.rho * Vr * Vr, t = s.t; if (q > s.qmax) { s.qmax = q; s.qt = t; }
    let F = 0; const lastS = s.si === last;
    straps.forEach((g, i) => { const x = s.strap[i]; if (!x.on) return; if (t >= g.ign && t < g.end && x.left > 0) { const e = g.s.eng[0], solidK = e.fuel === 'solid' ? solidShape((t - g.ign) / (g.s.burn ?? 100)) : V.bucket && !V.coreBucket && t > V.bucket[0] && t < V.bucket[1] ? V.bucket[2] : 1; const fed = g.s.prop < 1, use = g.s.prop * (1 - (g.s.hold ?? 0.006)), avail = e.fuel === 'solid' || fed ? 1 : clamp(use / (flowOf(e, e.at.length, 1) * (g.end - g.ign)), 0.5, 1.05); const k = solidK * avail; F += g.s.count * g.s.eng.reduce((a, en) => a + thrustOf(en, en.at.length, k, A.p), 0); const use2 = g.s.eng.reduce((a, en) => a + flowOf(en, en.at.length, k), 0) * dt; if (fed) s.prop[0] = Math.max(0, s.prop[0] - use2); else x.left = Math.max(0, x.left - use2); } });
    // core or upper stage
    let k = 0; const rs = lastS && T.seco ? 0 : res(s.si);
    if (t >= s.ign && t < s.cut) {
      k = s.si === 0 ? (t > 80 || last === 0 ? k1 : 1) : lastS ? kL : 1; if (st.eng[0].fuel === 'solid') k = solidShape((t - s.ign) / (st.burn ?? 100));
      else { if (s.si === 0 && V.bucket && t > V.bucket[0] && t < V.bucket[1]) k *= V.bucket[2]; let n = 1; if (s.si === 0 && T.ceco && t >= T.ceco) n = 1 - 1 / st.eng[0].at.length; if (s.si === 1 && T.ceco2 && t >= T.ceco2) n = 1 - 1 / st.eng[0].at.length; k *= n; }
      const Fv = st.eng.reduce((a, en) => a + thrustOf(en, en.at.length, k, A.p), 0), gl = V.glim ?? 5, lim = gl * G0 * M * 1000; let kk = k; if (st.eng[0].fuel !== 'solid' && F + Fv > lim) kk = k * clamp((lim - F) / Fv, 0.38, 1);
      F += st.eng.reduce((a, en) => a + thrustOf(en, en.at.length, kk, A.p), 0); s.prop[s.si] = Math.max(0, s.prop[s.si] - st.eng.reduce((a, en) => a + flowOf(en, en.at.length, kk), 0) * dt); k = kk;
    }
    s.thr = k;
    // where to point
    const nr = rotZ(nR, OMEGA * t), hR2 = norm(cross(nr, up)); let nose: V3;
    if (s.tD < 0) {
      const pg = kick * Math.pow(clamp((t - tower) / (tRef - tower), 0, 1.3), 0.94), gam = Vr > 15 ? Math.acos(clamp(dot(w, up) / Vr, -1, 1)) : 0, am = mix(0.5, 0.045, smooth(800, 14000, q)); s.th = clamp(pg, gam - am, gam + am); nose = norm(add(mul(up, Math.cos(s.th)), hR2, Math.sin(s.th)));
    } else {
      const tan = Math.tan(ltg![0]) - ltg![1] * (t - s.tD) / 100, th = Math.atan(tan), hh = norm(cross(nI, up)), vn = dot(s.v, nI), rn = dot(s.r, nI), side = clamp(-(vn / 60 + rn / 9000) / Math.max(4, F / M / 1000), -0.2, 0.2);
      const want = norm(add(add(mul(up, Math.sin(th)), hh, Math.cos(th)), nI, side)); const maxTurn = 0.035 * dt * 2; const ang = Math.acos(clamp(dot(s.nose, want), -1, 1)); nose = ang > maxTurn ? slerp(s.nose, want, maxTurn / ang) : want;
    }
    s.nose = nose; const D = drag(s.r, s.v, cda * (s.si > 0 ? 0.6 : 1), M), a = add(mul(nose, F / (M * 1000)), D); s.acc = len(a);
    if (t < 8 && h < base + 0.3 && F / (M * 1000) < G0) { s.t += dt; const a2 = OMEGA * s.t; s.r = rotZ(mul(up0, R + base), a2); s.v = cross(W, s.r); return; }
    // engine cut-off on speed for the stage that reaches orbit, cutting the step short to land on it
    if (lastS && k > 0 && s.tD >= 0) { const v0 = len(s.v), g = grav(s.r), v1 = len(add(s.v, add(a, g), dt)); if (v1 >= vT && v0 < vT) { const f = (vT - v0) / (v1 - v0); step(s, a, dt * f); s.cut = s.t; s.done = s.t; s.secoV = true; hk?.onEvent?.('seco', s, s.si); return; } }
    step(s, a, dt);
    // events
    straps.forEach((g, i) => { if (s.strap[i].on && s.t >= g.sep) { hk?.onEvent?.('strapsep', s, i); s.strap[i].on = false; } });
    if (s.fair && s.t >= tFair && s.si <= last) { hk?.onEvent?.('fairing', s, 0); s.fair = false; } if (s.les && s.t >= tLes) { hk?.onEvent?.('les', s, 0); s.les = false; }
    const tc = s.si === 0 ? T.meco : s.si === 1 && !lastS ? T.meco2 : undefined;
    if (s.t >= s.ign && s.cut > 1e8 && (tc ? s.t >= tc : s.prop[s.si] <= rs || (st.eng[0].fuel === 'solid' && s.t - s.ign >= (st.burn ?? 100)))) { s.cut = s.t; hk?.onEvent?.('cut', s, s.si); if (lastS) s.done = s.t; else s.sep = (s.si === 0 ? T.sep : T.sep2) ?? s.t + (V.sepDelay?.[s.si] ?? 2); }
    if (!lastS && s.cut < 1e8 && s.t >= s.sep) { hk?.onEvent?.('sep', s, s.si); const i = s.si; s.si++; s.ign = (i === 0 ? T.ses : T.ses2) ?? s.t + (V.ignDelay?.[i] ?? 2); s.cut = 1e9; s.sep = 1e9; }
    if (s.tD < 0 && s.t > 40) { const clear = straps.every((g, i) => !s.strap[i].on || g.ign > 1e8), hh = len(s.r) - R; if (long ? clear && hh > 46e3 : s.si > 0) s.tD = s.t; }
  };
  const copy = (s: St): St => ({ ...s, r: [...s.r], v: [...s.v], prop: [...s.prop], strap: s.strap.map(x => ({ ...x })), nose: [...s.nose] });
  const fpaR = (s: St) => { const w = vrel(s.r, s.v); return Math.asin(clamp(dot(w, norm(s.r)) / len(w), -1, 1)) / DEG; };
  const toD = (kick: number, dt = 0.2) => { const s = init(); while (s.tD < 0 && s.t < 420 && s.done < 0) { tick(s, dt, kick, null); if (s.t > 15 && len(s.r) < R + 40) { s.tD = -2; break; } } return s; };
  // 1. pitch kick that gives the wanted climb angle when the upper stages take over
  const want = m.fpa ?? V.fpa; const kickFor = (tgt: number) => { let a = 0.05, b = 1.9; for (let i = 0; i < 16; i++) { const c = (a + b) / 2, q = toD(c); if (q.tD !== -2 && fpaR(q) > tgt) a = c; else b = c; } return (a + b) / 2; };
  // 2. steering law that arrives at the target height with the target climb rate
  const shoot = (D: St, x: [number, number]) => { const s = copy(D); let n = 0; while (s.done < 0 && n++ < 6000 && len(s.r) > R) tick(s, s.t - D.t < 20 ? 0.5 : 1, 0, x); const u = norm(s.r); return { s, e: [(len(s.r) - rT) / 1e4, (dot(s.v, u) - vrT) / 60] as [number, number], short: vT - len(s.v) }; };
  const solve = (D: St): { x: [number, number]; err: number; short: number; s: St } => {
    let best: { x: [number, number]; err: number; short: number; s: St } | null = null; const tgo = Math.max(150, (V.stages.slice(D.si, last + 1).reduce((a, s, i) => a + (i ? s.prop : D.prop[D.si]) / s.eng.reduce((b, e) => b + flowOf(e, e.at.length, 1), 0), 0)));
    const g0 = fpaR(D) * DEG; for (const [a, b] of [[g0, 1], [g0 * 1.3, 1.15], [g0 * 0.7, 0.9], [0.9, 1.3], [0.2, 0.7], [1.15, 1.2], [0.55, 1.05]]) {
      let x: [number, number] = [clamp(a, 0.05, 1.3), Math.tan(clamp(a, 0.05, 1.3)) / tgo * 100 * b], r = shoot(D, x);
      for (let i = 0; i < 14; i++) {
        const er = Math.hypot(...r.e); if (!best || er + Math.max(0, r.short) / 80 < best.err + Math.max(0, best.short) / 80) best = { x: [...x], err: er, short: r.short, s: r.s }; if (er < 0.004) break;
        const d0 = 0.004, d1 = 0.004, r0 = shoot(D, [x[0] + d0, x[1]]), r1 = shoot(D, [x[0], x[1] + d1]); const J = [(r0.e[0] - r.e[0]) / d0, (r1.e[0] - r.e[0]) / d1, (r0.e[1] - r.e[1]) / d0, (r1.e[1] - r.e[1]) / d1], det = J[0] * J[3] - J[1] * J[2]; if (Math.abs(det) < 1e-9) break;
        let dx = [-(J[3] * r.e[0] - J[1] * r.e[1]) / det, -(-J[2] * r.e[0] + J[0] * r.e[1]) / det], s = Math.min(1, 0.35 / Math.max(1e-9, Math.abs(dx[0])), 0.35 / Math.max(1e-9, Math.abs(dx[1]))), ok = false;
        for (let j = 0; j < 6; j++) { const y: [number, number] = [clamp(x[0] + dx[0] * s, -0.6, 1.45), clamp(x[1] + dx[1] * s, -2, 4)], q = shoot(D, y); if (Math.hypot(...q.e) < er) { x = y; r = q; ok = true; break; } s *= 0.45; } if (!ok) break;
      }
      if (best!.err < 0.02) break;
    }
    return best!;
  };
  let kick = kickFor(want), D = toD(kick, 0.1), sol = solve(D);
  if (T.seco && sol.err < 1) for (let i = 0; i < 5; i++) { const dt = sol.s.done - T.seco; if (Math.abs(dt) < 0.6) break; const t0 = sol.s.si === 0 ? D.t : sol.s.ign; kL = clamp(kL * (sol.s.done - t0) / (T.seco - t0), 0.45, 1.25); if (last === 0) k1 = kL; D = toD(kick, 0.1); sol = solve(D); }

  // 3. fly it for real, keeping every part
  const bodies: Body[] = [], events: Ev[] = []; const ev = (id: string, name: string, t: number, body: string, kind: 'main' | 'small' = 'main', note?: string, actual?: number) => { const e: Ev = { id, name, t, body, kind, note, actual }; events.push(e); return e; };
  const partsOf = (s: St, si: number) => { const p: string[] = []; for (let i = si; i < nSt; i++) p.push(V.stages[i].id); straps.forEach((g, i) => { if (s.strap[i].on) for (let j = 0; j < g.s.count; j++) p.push(g.s.id + j); }); if (s.fair) p.push('fair0', 'fair1'); if (s.les) p.push('les'); p.push('payload'); return p; };
  const enginesOf = (s: St, si: number): BodyEngine[] => { const o: BodyEngine[] = []; straps.forEach((g, i) => { if (s.strap[i].on) for (let j = 0; j < g.s.count; j++) for (const e of g.s.eng) o.push({ eng: e, y: g.s.y + (e.y ?? 0), part: g.s.id + j, off: g.s.at[j] }); }); for (let i = si; i < nSt; i++) for (const e of V.stages[i].eng) o.push({ eng: e, y: i === 0 ? (e.y ?? 0) : V.stages[i].y + (e.y ?? 0), part: V.stages[i].id, off: [0, 0] }); return o; };
  const side = (t: number, ax: V3): V3 => { const z = rotZ(nR, OMEGA * t); const y = sub(z, mul(ax, dot(z, ax))); return len(y) > 1e-3 ? norm(y) : f0.n; };
  const s = init(); let rec = new Rec(), bodyN = 0, cur!: Body, cg = cg0;
  const open = (t0: number, parent?: string) => { cur = { id: 'main' + bodyN++, name: V.stages[s.si].name, kind: 'stack', parts: partsOf(s, s.si), cg, t0, t1: 0, parent, track: null as any, engines: enginesOf(s, s.si), fires: [], tank: V.stages[s.si].prop, stage: V.stages[s.si].id, main: true, len: V.height - V.stages[s.si].y, dia: V.stages[s.si].dia }; bodies.push(cur); };
  const close = (t: number, m2 = mass(s)) => { rec.add(t, s.r, s.v, s.nose, side(t, s.nose), m2, s.prop[s.si]); cur.t1 = t; cur.track = rec.done(); for (const f of cur.fires) f.t1 = Math.min(f.t1, t); };
  const fireFor = (b: Body, part: string) => b.engines.map((e, i) => e.part === part ? i : -1).filter(i => i >= 0);
  const light = (b: Body, part: string, t0: number, t1: number, k: number | [number, number][] = 1) => { for (const i of fireFor(b, part)) { const n = b.engines[i].eng.at.length, st = Math.min(0.14, 1.2 / n); if (n > 4 && t0 < 1) { const g = n > 20 ? [[0, 3], [3, 13], [13, 33]] : [[0, 1], [1, n]]; g.forEach(([a, c], j) => b.fires.push({ eng: i, idx: Array.from({ length: c - a }, (_, x) => a + x), t0: t0 + j * Math.max(0.35, st * 3), t1, k })); } else b.fires.push({ eng: i, idx: null, t0, t1, k }); } };
  open(-600); const coreIg = V.coreIgnite ? V.coreIgnite : V.ignite ?? -3; light(cur, V.stages[0].id, coreIg, 1e9); straps.forEach(g => { for (let j = 0; j < g.s.count; j++) { const liq = g.s.eng[0].fuel !== 'solid'; light(cur, g.s.id + j, liq && g.ign < 1 ? V.ignite ?? -3 : g.ign, g.end, liq ? 1 : Array.from({ length: 24 }, (_, i) => [g.ign + i / 23 * (g.s.burn ?? 100), solidShape(Math.max(i, 0.2) / 23) * 0.95 + 0.02] as [number, number])); } });
  rec.add(-600, mul(rotZ(up0, OMEGA * -600), R + base), cross(W, mul(rotZ(up0, OMEGA * -600), R + base)), rotZ(up0, OMEGA * -600), side(-600, rotZ(up0, OMEGA * -600)), mass(s), s.prop[0]); rec.add(0, s.r, s.v, up0, side(0, up0), mass(s), s.prop[0]);
  if (V.coreIgnite) ev('coreign', V.stages[0].name + ' ignition', V.coreIgnite, 'main0'); ev('ignition', 'Ignition', V.ignite ?? 0, 'main0', 'small'); ev('liftoff', 'Liftoff', 0, 'main0');
  const jobs: (() => void)[] = []; let lastLit = s.ign, secoT = -1;
  const capName = V.capsule?.name ?? m.payloadName ?? 'Payload';
  const hk: Hook = { onEvent: (id, q, i) => {
    const t = q.t, snap = copy(q), sd = side(t, q.nose), id0 = cur.id;
    if (id === 'strapsep') { const g = straps[i]; ev('strapsep' + i, (straps.length > 1 ? g.s.name.replace(/s?(,.*)?$/, '') : 'Booster') + ' separation', t, id0, 'main', undefined, i === 0 ? T.strapsep : undefined); if (g.end < t - 1.2 && g.s.eng[0].fuel !== 'solid') ev('beco', 'Booster engine cutoff', g.end, id0, 'small');
      close(t); const old = cur; for (let j = 0; j < g.s.count; j++) jobs.push(() => dropStrap(g, j, snap, sd, old)); q.strap[i].on = false; rec = new Rec(); open(t, old.id); relight(old, t); }
    if (id === 'fairing') { ev('fairing', V.fairing!.name ?? 'Fairing jettison', t, id0, 'main', undefined, T.fairing); close(t); const old = cur; for (const j of [0, 1]) jobs.push(() => dropFairing(j, snap, sd, old)); q.fair = false; rec = new Rec(); open(t, old.id); relight(old, t); }
    if (id === 'les') { ev('les', V.les!.name ?? 'Escape tower jettison', t, id0, 'main', undefined, T.les); close(t); const old = cur; jobs.push(() => dropLes(snap, sd, old)); q.les = false; rec = new Rec(); open(t, old.id); relight(old, t); }
    if (id === 'cut') { const nm = i === 0 ? (nSt > 1 && !V.straps && V.recover ? 'MECO' : V.stages[i].eng[0].fuel === 'solid' ? V.stages[i].name + ' burnout' : i === last ? 'MECO' : V.stages[0].name + ' cutoff') : V.stages[i].name + ' cutoff'; ev('cut' + i, nm, t, id0, 'main', undefined, i === 0 ? T.meco : i === 1 ? T.meco2 : undefined); for (const f of cur.fires) if (cur.engines[f.eng].part === V.stages[i].id) f.t1 = Math.min(f.t1, t); }
    if (id === 'seco') { secoT = t; ev('seco', i === 0 ? 'MECO' : last > 1 || V.id === 'saturn5' ? V.stages[i].name.replace(/,.*/, '') + ' cutoff' : 'SECO', t, id0, 'main', undefined, T.seco); for (const f of cur.fires) f.t1 = Math.min(f.t1, t); }
    if (id === 'sep') { const hot = (V.ignDelay?.[i] ?? 0) < 0 || (T.ses && i === 0 && T.ses < t); ev('sep' + i, hot && V.recover === 'catch' ? 'Hot staging' : nSt > 2 ? V.stages[i].name.replace(/,.*/, '') + ' separation' : 'Stage separation', t, id0, 'main', undefined, i === 0 ? T.sep : T.sep2);
      const ig = (i === 0 ? T.ses : T.ses2) ?? t + (V.ignDelay?.[i] ?? 2); if (ig < t) light(cur, V.stages[i + 1].id, ig, 1e9); close(t); const old = cur, oldCg = cg; jobs.push(() => dropStage(i, snap, sd, old, oldCg)); q.si = i + 1; cg = cgs(i + 1); q.r = add(q.r, q.nose, cg - oldCg); const hold = q.si; rec = new Rec(); open(t, old.id); q.si = i; relight(old, t); if (ig >= t) { light(cur, V.stages[hold].id, ig, 1e9); ev('ses' + hold, nSt > 2 ? V.stages[hold].name.replace(/,.*/, '') + ' ignition' : 'Second stage ignition', ig, cur.id, 'small', undefined, i === 0 ? T.ses : T.ses2); } lastLit = ig; }
  } };
  const relight = (old: Body, t: number) => { for (const f of old.fires) { if (f.t1 < t - 1e-6) continue; const oe = old.engines[f.eng], i = cur.engines.findIndex(e => e.part === oe.part && e.eng === oe.eng); if (i >= 0) cur.fires.push({ ...f, eng: i, t1: 1e9 }); } };
  // engine groups that were burning keep burning in the next body; closed bodies clip them
  const bodyEnd = (t: number) => { for (const b of bodies) if (b.main && b.track) for (const f of b.fires) f.t1 = Math.min(f.t1, b.t1); void t; };
  let nextRec = 0; const DT = 0.1; let guard = 0;
  while (s.done < 0 && guard++ < 20000) { tick(s, DT, kick, s.tD >= 0 ? sol.x : null, hk); if (s.t >= nextRec) { rec.add(s.t, s.r, s.v, s.nose, side(s.t, s.nose), mass(s), s.prop[s.si]); nextRec = s.t + 0.25; } if (len(s.r) < R) break; }
  const el = elements(s.r, s.v), ok = (sol.err < 0.6 && s.secoV) || (Math.abs(el.pe - m.orbit.pe) < 60 && Math.abs(el.ap / m.orbit.ap - 1) < 0.1);
  if (secoT < 0) secoT = s.t; ev('maxq', 'Max Q', s.qt, bodies.find(b => b.t0 <= s.qt && (b.track ? b.t1 : 1e9) >= s.qt)!.id, 'main', undefined, T.maxq);
  // coast in orbit, with any later burns
  const burns = (m.burns ?? []).map(b => ({ ...b })), relX = (m.extra ?? []).find(x => /separation$/.test(x.name)), ride = !m.keeps && !/^(starship|shuttle)/.test(V.id) && m.payloadName !== 'None'; const tRel = ride ? relX?.t ?? Math.max(secoT, ...burns.map(b => b.t + b.dur)) + 75 : 1e9;
  const tEnd = m.end ?? Math.max(secoT + 420, ...burns.map(b => b.t + b.dur + 300), ...(m.extra ?? []).map(e => e.t + 60), (m.back?.deorbit ?? 0), ride ? tRel + 330 : 0); let loose = 0; const massNow = () => loose || mass(s);
  const coastTo = (tE: number) => { while (s.t < tE - 1e-6) { const b = burns.find(b => s.t >= b.t - 1e-6 && s.t < b.t + b.dur), nx = burns.find(b => b.t > s.t + 1e-6); let dt = b ? 0.5 : s.t < secoT + 60 ? 0.5 : clamp((s.t - secoT) / 60, 1, 10); if (nx) dt = Math.min(dt, nx.t - s.t); if (b) dt = Math.min(dt, b.t + b.dur - s.t); dt = Math.min(dt, tE - s.t);
      const near = nx && nx.t - s.t < 90 ? nx : b; const up = norm(s.r), pro = norm(s.v); let wantN = V.id === 'shuttle' ? pro : pro; if (near?.dir === 'retro') wantN = mul(pro, -1); s.nose = slerp(s.nose, wantN, clamp(dt * 0.02 * (near ? 2.5 : 1), 0, 1)); void up; let a: V3 = [0, 0, 0]; if (b) { a = mul(b.dir === 'retro' ? mul(pro, -1) : pro, (b.dv ?? 100) / b.dur); s.nose = b.dir === 'retro' ? mul(pro, -1) : pro; } if (len(s.r) - R < 250e3) a = add(a, drag(s.r, s.v, loose ? 4 : cda * 0.5, massNow())); step(s, a, dt); if (s.t >= nextRec) { rec.add(s.t, s.r, s.v, s.nose, side(s.t, s.nose), massNow(), loose ? 0 : s.prop[s.si]); nextRec = s.t + Math.max(0.5, Math.min(20, dt * 1.99)); } if (len(s.r) - R < 60e3 && s.t > secoT + 200) break; } };
  if (nAsc >= 0) { // the ascent stage lets go once in its transfer orbit
    const tS = T.sep2 ?? secoT + (V.sepDelay?.[0] ?? 12); coastTo(tS); const snap = copy(s), sd = side(s.t, s.nose); ev('sepcore', V.stages[last].name + ' separation', s.t, cur.id, 'main', undefined, T.sep2); close(s.t); const old = cur, oc = cg; jobs.push(() => dropStage(last, snap, sd, old, oc)); if (nSt > last + 1) { s.si = last + 1; cg = cgs(s.si); } else cg = V.capsule ? V.capsule.y + 8 : cg; s.r = add(s.r, s.nose, cg - oc); s.v = add(s.v, s.nose, 1.2); rec = new Rec(); open(s.t, old.id); if (nSt === last + 1) { cur.parts = ['payload']; cur.name = capName; cur.engines = cur.engines.map(e => ({ ...e })); cur.fires = []; }
  }
  for (const b of burns) { ev('burn' + b.t, b.name, b.t, cur.id, 'main'); light(cur, cur.stage, b.t, b.t + b.dur, 1); }
  const say = (a: number, z: number) => { for (const x of m.extra ?? []) if (x !== relX && x.t >= a && x.t < z && x.t <= tEnd) ev('x' + x.t, x.name, x.t, cur.id, 'main', x.note); }; say(-1e9, tRel);
  if (ride && cur.parts.length > 1 && s.si < nSt && tRel > s.t) { // springs push the spacecraft off the last stage
    coastTo(tRel); const snap = copy(s), sd = side(s.t, s.nose), i = s.si, old = cur, oc = cg; ev('rel', relX?.name ?? (V.capsule ? V.capsule.name : 'Spacecraft') + ' separation', s.t, cur.id, 'main', relX?.note); close(s.t); jobs.push(() => dropStage(i, snap, sd, old, oc, 0.5)); cg = V.capsule ? V.capsule.y + 3 : V.fairing ? V.fairing.y + V.fairing.len * 0.3 : cg; s.r = add(s.r, s.nose, cg - oc); s.v = add(s.v, s.nose, 0.45); loose = Math.max(0.05, m.payload ?? 1); rec = new Rec(); open(s.t, old.id); cur.parts = ['payload']; cur.engines = []; cur.fires = []; cur.name = capName; rec.add(s.t, s.r, s.v, s.nose, side(s.t, s.nose), loose, 0); nextRec = s.t + 0.5; say(tRel, 1e9);
  } else say(tRel, 1e9);
  coastTo(tEnd); let shipBack = false;
  if (m.back) { const B = m.back; ev('deorbit', 'Deorbit burn', B.deorbit, cur.id, 'main'); light(cur, cur.stage, B.deorbit, B.deorbit + B.dur, 1); shipBack = comeHome(B); }
  close(s.t, massNow()); bodyEnd(s.t); cur.end = shipBack ? 'landed' : el.pe > 80 || burns.length ? 'orbit' : 'coast'; const mainLast = cur;
  if (V.capsule && nSt > 0 && cur.kind === 'stack') cur.name = capName; if (shipBack) cur.endText = 'Caught';

  /** Ship re-entry: deorbit, belly-first through the plasma on a steered lift vector, then flip, burn and into the arms. */
  function comeHome(B: NonNullable<Mission['back']>): boolean {
    const cgU = 26, hC = 78 - 0, M = 168, CDA = 560, tgtUp = up0, aoaOf = (v: number) => mix(1.52, 1.17, smooth(400, 2600, v));
    // deorbit burn, tail first
    const dvD = B.dv ?? 105; let n = 0; while (s.t < B.deorbit + B.dur - 1e-6) { const pro = norm(s.v); s.nose = mul(pro, -1); step(s, mul(s.nose, dvD / B.dur), 0.25); if (n++ % 2 === 0) rec.add(s.t, s.r, s.v, s.nose, side(s.t, s.nose), M, 30); }
    while (len(s.r) - R > 125e3 && s.t < B.land) { const pro = norm(s.v), Z = side(s.t, pro), lf = norm(cross(pro, Z)), a = 1.17, w = add(mul(pro, Math.cos(a)), lf, Math.sin(a)); s.nose = slerp(s.nose, w, 0.02); step(s, [0, 0, 0], 2); rec.add(s.t, s.r, s.v, s.nose, side(s.t, s.nose), M, 30); }
    const S1 = copy(s), T1 = B.land - B.flip + 0, vF = 78, dF = vF * 5 + (vF + 9) / 2 * 6 + 9 / 2 * (T1 - 11);
    const run = (c: number, out?: Rec) => { const x: S = { t: S1.t, r: [...S1.r], v: [...S1.v] }; let nose = S1.nose, nx = x.t; for (let g = 0; g < 60000; g++) { const h = len(x.r) - R, w = vrel(x.r, x.v), Vr = len(w), A = air(h), vh = mul(w, 1 / Vr), Z = side(x.t, Math.abs(dot(vh, norm(x.r))) > 0.98 ? norm(cross(rotZ(nR, OMEGA * x.t), norm(x.r))) : vh), al = aoaOf(Vr), up = norm(x.r); let lf = cross(vh, Z); lf = norm(lf); const want = norm(add(mul(vh, Math.cos(al)), lf, Math.sin(al))); nose = slerp(nose, want, 0.12);
        if (h - hC - cgU < dF) return { x, nose, w }; const q = 0.5 * A.rho * Vr * Vr * CDA * (Vr / A.a > 1.1 ? 1 : 1.12) / (M * 1000), LD = 0.32 * smooth(200, 900, Vr); const a = add(mul(vh, -q), lf, q * LD * c); const dt = h > 90e3 ? 0.5 : 0.2; if (out && x.t >= nx) { out.add(x.t, x.r, x.v, nose, side(x.t, nose), M, 30); nx = x.t + 0.5; } step(x, a, dt); } return null; };
    const miss = (q: { x: S }) => { const e = rotZ(q.x.r, -OMEGA * q.x.t), u = norm(e), f = norm(sub(rotZ(hRot, 0), mul(u, dot(hRot, u)))), d = sub(mul(u, R), mul(tgtUp, R)); void f; const tr = norm(cross(nR, u)); return [dot(d, tr) / 1000, dot(d, cross(u, tr)) / 1000]; };
    let a = -0.35, b = 1, fa = run(a), fb = run(b); if (!fa || !fb) return false; let ma = miss(fa)[0], mb = miss(fb)[0]; if ((globalThis as any).DBG) (globalThis as any).DBG = { entry: S1.t, ma, mb, cross: miss(fa)[1], ta: fa.x.t, tb: fb.x.t };
    for (let i = 0; i < 12 && ma * mb < 0; i++) { const c = i % 3 === 2 ? (a + b) / 2 : a + (b - a) * -ma / (mb - ma), q = run(c)!, mc = miss(q)[0]; if (Math.abs(mc) < 0.3) { a = b = c; break; } if (mc * ma < 0) { b = c; mb = mc; } else { a = c; ma = mc; } }
    const c = ma * mb < 0 || a === b ? (a + b) / 2 : Math.abs(ma) < Math.abs(mb) ? a : b, tmp = new Rec(), q = run(c, tmp)!, pe = rotZ(q.x.r, -OMEGA * q.x.t), hh = len(pe), tF = q.x.t, tL = tF + T1; if ((globalThis as any).DBG) Object.assign((globalThis as any).DBG, { c, miss: miss(q), tF });
    // spread what is left of the miss over the whole glide, where it cannot be seen
    const fix = sub(mul(tgtUp, hh), pe); for (let i = 0; i < tmp.t.length; i++) { const u = smooth(S1.t, tF - 60, tmp.t[i]); for (let k = 0; k < 3; k++) tmp.p[i * 3 + k] += fix[k] * u; rec.t.push(tmp.t[i]); for (const key of ['p', 'v', 'ax', 'sd'] as const) rec[key].push(...tmp[key].slice(i * 3, i * 3 + 3)); rec.m.push(M); rec.prop.push(30); }
    // flip and burn
    const w0 = rotZ(q.w, -OMEGA * tF), up = tgtUp, vz = -dot(w0, up), vh = sub(w0, mul(up, dot(w0, up))), nose0 = rotZ(q.nose, -OMEGA * tF), hE = R + hC + cgU, H0 = hh - hE, D = dF, sc = H0 / D;
    for (let i = 1; i <= T1 * 5; i++) { const t = i / 5, z = t < 5 ? vF * t : t < 11 ? vF * 5 + vF * (t - 5) + (9 - vF) * (t - 5) ** 2 / 12 : vF * 5 + (vF + 9) / 2 * 6 + 9 * (t - 11) - 9 * (t - 11) ** 2 / (2 * (T1 - 11)), vv = t < 5 ? vF : t < 11 ? vF + (9 - vF) * (t - 5) / 6 : 9 * (1 - (t - 11) / (T1 - 11)); void vz; const hx = mul(vh, 3 * (1 - Math.exp(-t / 3)) * (1 - smooth(4, T1 - 1, t))), swing = Math.sin(Math.min(1, t / 6) * Math.PI) * 7; const p = add(add(mul(up, hE + H0 - z * sc), hx), nose0, swing), ang = smooth(0.4, 5.2, t) * 1.06 - 0.06 * smooth(5.2, 9, t), nose = norm(add(mul(nose0, Math.cos(ang * Math.PI / 2)), up, Math.sin(ang * Math.PI / 2))), tt = tF + t, back = OMEGA * tt, rI = rotZ(p, back), nI2 = rotZ(nose, back); rec.add(tt, rI, add(mul(rotZ(up, back), -vv * sc), cross(W, rI)), nI2, rotZ(norm(sub(nR, mul(nose, dot(nR, nose)))), back), M - t, 30 - t * 1.2); }
    ev('entry', 'Entry interface', S1.t + 30, cur.id, 'main', undefined, B.entry); ev('flip', 'Landing flip', tF, cur.id, 'main', undefined, B.flip); ev('shipcatch', 'Ship catch', tL, cur.id, 'main', undefined, B.land); const g = fireFor(cur, 'ship')[0]; cur.fires.push({ eng: g, idx: [0, 1, 2], t0: tF + 0.4, t1: tF + 7.5, k: 1 }, { eng: g, idx: [0, 1], t0: tF + 7, t1: tF + 11, k: 0.9 }, { eng: g, idx: [0], t0: tF + 10, t1: tL, k: 0.7 });
    for (const t of [tL + 0.5, tL + 600]) { const p = mul(up, hE), rI = rotZ(p, OMEGA * t); s.t = t; s.r = rI; s.v = cross(W, rI); s.nose = rotZ(up, OMEGA * t); rec.add(t, s.r, s.v, s.nose, rotZ(nR, OMEGA * t), M - 20, 10); } s.t += 1; return true;
  }

  // ---------------------------------------------------------------- everything that falls away
  const tumble = (ax: V3, sd: V3, k: V3, rate: number, t: number) => ({ ax: rotAxis(ax, k, rate * t), sd: rotAxis(sd, k, rate * t) });
  function fall(q: S, b: Body, M: number, cd: number, att: (t: number, r: V3, v: V3) => { ax: V3; sd: V3 }, tMax: number, prop = 0) {
    const rc = new Rec(), t0 = q.t; let nx = t0; const x: S = { t: q.t, r: [...q.r], v: [...q.v] }; b.end = 'splash';
    while (x.t < t0 + tMax) { const h = len(x.r) - R; if (x.t >= nx) { const o = att(x.t - t0, x.r, x.v); rc.add(x.t, x.r, x.v, o.ax, o.sd, M, prop); nx = x.t + (x.t - t0 < 30 ? 0.25 : 1); } if (h <= 0) break; if (h < 72e3 && len(vrel(x.r, x.v)) > 5200 && b.kind !== 'fairing') { b.end = 'burnup'; break; } step(x, drag(x.r, x.v, cd, M), h < 90e3 ? 0.1 : 0.4); }
    const o = att(x.t - t0, x.r, x.v); rc.add(x.t + 1e-3, x.r, x.v, o.ax, o.sd, M, prop); b.t1 = x.t; b.track = rc.done(); if (x.t >= t0 + tMax) b.end = 'coast';
  }
  const mk = (o: Partial<Body> & { id: string; name: string; kind: Body['kind']; parts: string[]; cg: number; t0: number; parent: string }): Body => { const b: Body = { t1: o.t0, track: null as any, engines: [], fires: [], tank: 1, stage: o.id, main: false, len: 10, dia: 3, ...o } as Body; bodies.push(b); return b; };
  function dropStrap(g: typeof straps[0], j: number, q: St, sd: V3, old: Body) {
    const at = g.s.at[j], z = sd, x = norm(cross(q.nose, z)), rad = Math.hypot(...at) > 0.1 ? norm(add(mul(x, at[0]), z, at[1])) : [0, 0, 0] as V3, k = Math.hypot(...at) > 0.1 ? norm(cross(q.nose, rad)) : x, c = g.s.y + g.s.len * 0.45;
    const b = mk({ id: g.s.id + j, name: g.s.count > 1 ? `${g.s.name.replace(/s$|, .*$/, '')} ${j + 1}` : g.s.name, kind: 'strap', parts: [g.s.id + j], cg: c, t0: q.t, parent: old.id, len: g.s.len, dia: g.s.dia, tank: g.s.prop }); b.engines = g.s.eng.map(e => ({ eng: e, y: g.s.y + (e.y ?? 0), part: g.s.id + j, off: at }));
    const push = g.s.push ?? 5, S0: S = { t: q.t, r: add(q.r, q.nose, c - old.cg), v: add(add(q.v, rad, push * (Math.hypot(...at) > 0.1 ? 1 : 0)), q.nose, Math.hypot(...at) > 0.1 ? -1.5 : -Math.abs(push)) };
    if (g.s.recover === 'rtls') { home(S0, b, g.s, q.nose, sd, { left: q.strap[straps.indexOf(g)].left, offset: j ? -95 : 95, times: T, lz: true }); return; }
    const M = g.s.dry + q.strap[straps.indexOf(g)].left * 0.2; const rate = V.id === 'soyuz' || V.id === 'vostok' || V.id === 'sputnik' ? 0.3 : 0.1; fall(S0, b, M, 0.9 * g.s.dia * g.s.len * 0.45, t => tumble(q.nose, sd, k, rate * (1 - Math.exp(-t / 2.5)) * 1.0, t), 900);
    if (g.s.eng[0].fuel === 'solid') for (const i of b.engines.keys()) b.fires.push({ eng: i, idx: null, t0: q.t, t1: q.t + 7, k: [[q.t, 0.03], [q.t + 7, 0]] });
  }
  function dropFairing(j: number, q: St, sd: V3, old: Body) { const F = V.fairing!, x = norm(cross(q.nose, sd)), o = mul(x, j ? -1 : 1), c = F.y + F.len * 0.45; const b = mk({ id: 'fair' + j, name: 'Fairing half ' + (j ? 'B' : 'A'), kind: 'fairing', parts: ['fair' + j], cg: c, t0: q.t, parent: old.id, len: F.len, dia: F.dia }); fall({ t: q.t, r: add(q.r, q.nose, c - old.cg), v: add(add(q.v, o, 3.2), q.nose, -0.6) }, b, F.mass / 2, F.dia * F.len * 0.8, t => tumble(q.nose, sd, norm(cross(q.nose, o)), 0.42, t), 420); if (b.end === 'coast') b.endText = 'Coasting'; }
  function dropLes(q: St, sd: V3, old: Body) { const x = norm(cross(q.nose, sd)), c = V.les!.y + 5; const b = mk({ id: 'les', name: 'Escape tower', kind: 'les', parts: ['les'], cg: c, t0: q.t, parent: old.id, len: 10, dia: 1 }); b.engines = [{ eng: { name: 'Jettison motor', fuel: 'solid', sl: 170, vac: 180, isp: 240, d: 0.35, at: [[0.5, 0], [-0.5, 0]] }, y: V.les!.y + 3, part: 'les', off: [0, 0] }]; b.fires = [{ eng: 0, idx: null, t0: q.t, t1: q.t + 1.6, k: 1 }]; fall({ t: q.t, r: add(q.r, q.nose, c - old.cg), v: add(add(q.v, q.nose, 62), x, 14) }, b, V.les!.mass, 4, t => tumble(q.nose, sd, sd, 0.25, Math.max(0, t - 1)), 300); }
  function dropStage(i: number, q: St, sd: V3, old: Body, oc: number, push = 1.6) {
    const st = V.stages[i], c = st.y + st.len * (V.recover && i === 0 ? 0.36 : 0.45), nm = st.name; const b = mk({ id: st.id, name: nm, kind: 'core', parts: [st.id], cg: c, t0: q.t, parent: old.id, len: st.len, dia: st.dia, tank: st.prop }); b.engines = st.eng.map(e => ({ eng: e, y: i === 0 ? (e.y ?? 0) : st.y + (e.y ?? 0), part: st.id, off: [0, 0] as [number, number] }));
    const hot = (V.ignDelay?.[i] ?? 0) < 0, S0: S = { t: q.t, r: add(q.r, q.nose, c - oc), v: add(q.v, q.nose, hot && push > 1 ? -5 : -push) }; const mode = m.recover ?? V.recover ?? 'none';
    if (i === 0 && mode !== 'none') { home(S0, b, st, q.nose, sd, { left: q.prop[0], offset: 0, times: T, lz: mode === 'rtls', ship: mode === 'asds' }); return; }
    const x = norm(cross(q.nose, sd)); fall(S0, b, st.dry + q.prop[i], st.dia * st.len * 0.55, t => tumble(q.nose, sd, x, 0.05 * (1 - Math.exp(-t / 20)), t), 1500);
  }

  /** Brings a booster back: flip, boostback, entry burn, landing burn, down to a pad, a ship or the tower arms. */
  function home(S0: S, b: Body, st: Stage | Strap, nose0: V3, sd0: V3, o: { left: number; offset: number; times: NonNullable<Mission['times']>; lz: boolean; ship?: boolean }) {
    const SH = V.recover === 'catch' && !o.ship, eng = st.eng[0], n = eng.at.length, tt = o.times, tSep = S0.t, dry = st.dry, cdUp = st.dia ** 2 * Math.PI / 4 * (SH ? 1.2 : 1.3), hC = SH ? 78 : 0, cgAbove = b.cg - 0;
    const tgt0 = SH ? add(up0, mul(f0.e, 0)) : up0; let tgtUp = tgt0; if (o.lz && !SH) { const d = add(mul(f0.e, 0.0009 + 0), f0.n, -0.00205); tgtUp = norm(add(add(up0, d), f0.n, o.offset / R)); }
    const bbOn = tt.bbOn ?? tSep + (SH ? 5 : 17), nBB = SH ? 13 : 3, nE = SH ? 0 : 3, TL = tt.land && tt.landOn ? tt.land - tt.landOn : SH ? 24 : 27, wantT = tt.landOn; const boost = SH || o.lz;
    const kBB = SH ? 0.8 : 1, Fbb = nBB * eng.vac * 1000 * kBB, flB = Fbb / (eng.isp * G0) / 1000;
    // how the landing burn sheds speed: the booster brakes hard on thirteen engines and then settles on three; a single-engine landing is one long even push
    const t1L = SH ? TL * 0.32 : TL, v1L = SH ? 26 : 1.5, dropD = (v0: number) => (v0 + v1L) / 2 * t1L + v1L / 2 * (TL - t1L);
    const drop = (v0: number, t: number): [number, number, number] => t < t1L ? [v0 * t + (v1L - v0) * t * t / (2 * t1L), v0 + (v1L - v0) * t / t1L, (v1L - v0) / t1L] : (() => { const q = TL - t1L, x = t - t1L, D1 = (v0 + v1L) / 2 * t1L; return q < 1e-3 ? [D1, 0, 0] : [D1 + v1L * x - v1L * x * x / (2 * q), v1L * (1 - x / q), -v1L / q]; })() as [number, number, number];
    interface P { dur: number; el: number; aza: number }
    const go = (p: P, rc?: Rec, log?: { bb?: [number, number]; en?: [number, number]; lb?: number }) => {
      const x: S = { t: S0.t, r: [...S0.r], v: [...S0.v] }; let M = dry + o.left, axis: V3 = [...nose0], nx = x.t, enOn = -1, enOff = -1, g = 0; const bbOff = bbOn + p.dur;
      while (g++ < 30000) {
        const h = len(x.r) - R, up = norm(x.r), w = vrel(x.r, x.v), Vr = len(w), A = air(h), tg = rotZ(tgtUp, OMEGA * x.t), vv = dot(w, up), hv = len(sub(w, mul(up, vv)));
        if (vv < 0 && h < 40e3 && h - cgAbove - hC < dropD(-vv)) return { x, M, h, up, w, vv, hv, axis, tg };
        if (h < 0) return { x, M, h, up, w, vv, hv, axis, tg };
        let a: V3 = drag(x.r, x.v, cdUp, M, true), dt = h > 80e3 ? 0.4 : 0.1; let wantAx: V3 = Vr > 60 && h < 75e3 && vv < 0 ? mul(w, -1 / Vr) : up; let rate = 0.17;
        if (boost && x.t < bbOff + 1) { const to = sub(tg, mul(up, dot(tg, up))), hz = rotAxis(norm(to), up, p.aza), dir = norm(add(mul(hz, Math.cos(p.el)), up, Math.sin(p.el))); wantAx = dir; rate = 0.3; dt = 0.1; if (x.t >= bbOn && x.t < bbOff) { const al = clamp((dot(axis, dir) + 0.2) / 1.1, 0, 1); dt = Math.min(0.1, Math.max(0.004, bbOff - x.t)); a = add(a, axis, Fbb * al / (M * 1000)); M = Math.max(dry + 1, M - flB * al * dt); if (log) log.bb = [bbOn, bbOff]; } }
        else if (boost && h > 70e3) { wantAx = up; rate = 0.08; }
        if (nE && (enOn < 0 ? vv < 0 && h < 62e3 : x.t < enOff)) { if (enOn < 0) { enOn = x.t; enOff = enOn + (o.lz ? 17 : 23); if (log) log.en = [enOn, enOff]; } const d = mul(w, -1 / Vr); a = add(a, d, nE * thrustOf(eng, 1, 0.92, A.p) / (M * 1000)); M = Math.max(dry + 0.8, M - flowOf(eng, nE, 0.92) * dt); wantAx = d; }
        const an = Math.acos(clamp(dot(axis, wantAx), -1, 1)); const mt = rate * dt; axis = an > mt ? slerp(axis, wantAx, mt / an) : wantAx;
        if (rc && x.t >= nx) { rc.add(x.t, x.r, x.v, axis, sideOf(axis, x.t), M, M - dry); nx = x.t + 0.25; } step(x, a, dt);
      }
      return null;
    };
    const sideOf = (ax: V3, t: number): V3 => { const z = rotZ(nR, OMEGA * t), y = sub(z, mul(ax, dot(z, ax))); return len(y) > 1e-3 ? norm(y) : sd0; };
    const off = (r: NonNullable<ReturnType<typeof go>>) => { const e = enu(r.up), to = sub(mul(r.tg, R), mul(r.up, R)), dirR = norm(sub(rotZ(hRot, OMEGA * r.x.t), mul(r.up, dot(rotZ(hRot, OMEGA * r.x.t), r.up)))), cr = cross(r.up, dirR), drift = mul(sub(r.w, mul(r.up, r.vv)), TL * 0.36); void e; const d = sub(drift, to); return [dot(d, dirR) / 1000, dot(d, cr) / 1000]; };
    let P0: P = { dur: tt.bbOff && tt.bbOn ? tt.bbOff - tt.bbOn : 34, el: SH ? 0.1 : 0.02, aza: 0 };
    if (boost) for (const d0 of [P0.dur, 48, 24, 62, 36]) { P0 = { dur: d0, el: SH ? 0.1 : 0.02, aza: 0 }; let good = false; const free = wantT && !o.offset; for (let i = 0; i < 24; i++) { const f = (p: P) => { const r = go(p); if (!r) return [50, 50, 50]; const q = off(r); return [q[0], q[1], free ? (r.x.t - wantT!) / 2 : 0]; }, y = f(P0); if (Math.hypot(...y) < 0.03) { good = true; break; } const h = [0.05, 0.004, 0.01], J = [f({ ...P0, dur: P0.dur + h[0] }), f({ ...P0, aza: P0.aza + h[1] }), f({ ...P0, el: P0.el + h[2] })].map((c, k) => c.map((v, q) => (v - y[q]) / h[k]));
        // least squares on two or three unknowns
        const a = J[0], c = J[1], d = J[2]; if (!free) { const det = a[0] * c[1] - c[0] * a[1]; if (Math.abs(det) < 1e-9) break; P0 = { ...P0, dur: clamp(P0.dur - clamp((y[0] * c[1] - c[0] * y[1]) / det, -8, 8), 4, 90), aza: clamp(P0.aza - clamp((a[0] * y[1] - a[1] * y[0]) / det, -0.2, 0.2), -1, 1) }; }
        else { const M3 = [[a[0], c[0], d[0]], [a[1], c[1], d[1]], [a[2], c[2], d[2]]], dt3 = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D0 = dt3(M3); if (Math.abs(D0) < 1e-9) break; const sv = [0, 1, 2].map(k => dt3(M3.map((r, q) => r.map((v, z) => z === k ? y[q] : v))) / D0); P0 = { dur: clamp(P0.dur - clamp(sv[0], -6, 6), 4, 90), aza: clamp(P0.aza - clamp(sv[1], -0.15, 0.15), -1, 1), el: clamp(P0.el - clamp(sv[2], -0.15, 0.15), -0.6, 1.2) }; } } if (good) break; }
    const rc = new Rec(), log: { bb?: [number, number]; en?: [number, number] } = {}; const r = go(P0, rc, log); if (!r) { fall(S0, b, dry, 30, () => ({ ax: nose0, sd: sd0 }), 900); return; }
    // final approach: down the braking profile, with the sideways miss ironed out on the way
    const t0 = r.x.t, tE = t0 + TL, a0 = -OMEGA * t0, p0 = rotZ(r.x.r, a0), v0 = rotZ(r.w, a0), upF = norm(p0), dh = mul(sub(v0, mul(upF, dot(v0, upF))), TL * 0.36), landUp = boost ? tgtUp : norm(add(mul(upF, R), dh)), hE = R + hC + cgAbove, ax0 = rotZ(r.axis, a0), nS = Math.ceil(TL / 0.2);
    const h0 = len(p0) - hE, vz = -dot(v0, upF), sc = h0 / dropD(vz), s0 = mul(sub(upF, landUp), hE), vh = sub(v0, mul(upF, dot(v0, upF)));
    for (let i = 1; i <= nS; i++) { const u = i / nS, tl = u * TL, [dz, wz, az2] = drop(vz, tl), h1 = 2 * u ** 3 - 3 * u * u + 1, h2 = u ** 3 - 2 * u * u + u, d1 = (6 * u * u - 6 * u) / TL, d2 = 3 * u * u - 4 * u + 1, hz = add(mul(s0, h1), vh, h2 * TL), vzv = add(mul(s0, d1), vh, d2), ahz = add(mul(s0, (12 * u - 6) / TL / TL), vh, (6 * u - 4) / TL), up = norm(add(mul(landUp, hE), hz)), p = mul(up, hE + h0 - dz * sc), v = add(vzv, up, -wz * sc);
      const need = add(add(ahz, up, -az2 * sc), up, G0); let ax = norm(add(mul(norm(need), 0.75), up, 0.25)); ax = slerp(ax0, ax, smooth(0, 0.2, u)); ax = slerp(ax, up, smooth(0.72, 0.97, u)); const t = t0 + tl, back = OMEGA * t, rI = rotZ(p, back), M = mix(r.M, dry + (r.M - dry) * 0.25, u); rc.add(t, rI, add(rotZ(v, back), cross(W, rI)), rotZ(ax, back), sideOf(rotZ(ax, back), t), M, M - dry); }
    { const p = mul(landUp, R + hC + cgAbove), t = tE + 400, rI = rotZ(p, OMEGA * t), a = rotZ(landUp, OMEGA * t); rc.add(tE + 0.5, rotZ(p, OMEGA * (tE + 0.5)), cross(W, rotZ(p, OMEGA * (tE + 0.5))), rotZ(landUp, OMEGA * (tE + 0.5)), sideOf(rotZ(landUp, OMEGA * (tE + 0.5)), tE), dry + 5, 5); rc.add(t, rI, cross(W, rI), a, sideOf(a, t), dry + 5, 5); b.t1 = t; }
    b.track = rc.done(); b.end = 'landed'; b.endText = SH ? 'Caught' : o.ship ? 'Landed on the ship' : 'Landed'; const ix = (k: number) => Array.from({ length: k }, (_, i) => i);
    if (log.bb) { ev(b.id + 'bb', 'Boostback burn', log.bb[0], b.id, 'main', undefined, o.offset ? undefined : tt.bbOn); ev(b.id + 'bbx', 'Boostback shutdown', log.bb[1], b.id, 'small', undefined, o.offset ? undefined : tt.bbOff); if (SH) { b.fires.push({ eng: 0, idx: ix(3), t0: tSep, t1: log.bb[1] + 0.4, k: 1 }, { eng: 0, idx: ix(13).slice(3), t0: log.bb[0] - 0.4, t1: log.bb[1], k: 1 }); } else b.fires.push({ eng: 0, idx: [0], t0: log.bb[0] - 1, t1: log.bb[1], k: 1 }, { eng: 0, idx: [1, 5], t0: log.bb[0], t1: log.bb[1] - 0.6, k: 1 }); }
    if (log.en) { ev(b.id + 'en', 'Entry burn', log.en[0], b.id, 'main', undefined, o.lz ? undefined : tt.entryOn); b.fires.push({ eng: 0, idx: [0], t0: log.en[0], t1: log.en[1], k: 0.95 }, { eng: 0, idx: [1, 5], t0: log.en[0] + 0.7, t1: log.en[1] - 0.6, k: 0.95 }); }
    ev(b.id + 'lb', 'Landing burn', t0, b.id, 'main', undefined, o.offset ? undefined : tt.landOn); ev(b.id + 'ld', SH ? 'Booster catch' : 'Booster landing', tE, b.id, 'main', undefined, o.offset ? undefined : tt.land); if (SH) b.fires.push({ eng: 0, idx: ix(3), t0, t1: tE, k: [[t0, 1], [t0 + 9, 0.8], [tE, 0.5]] }, { eng: 0, idx: ix(13).slice(3), t0: t0 - 0.2, t1: t0 + TL * 0.36, k: 1 }); else { b.fires.push({ eng: 0, idx: [0], t0, t1: tE, k: [[t0, 0.9], [tE, 0.55]] }); if (V.id === 'newglenn') b.fires.push({ eng: 0, idx: [1, 4], t0: t0 + 1, t1: t0 + TL * 0.5, k: 0.8 }); }
    if (!o.offset) landing = landUp;
  }
  let landing: V3 | undefined; for (const j of jobs) j();
  // name the main line sensibly and tidy up
  for (const b of bodies) if (b.main) { const lit = b.parts[0]; const st = V.stages.find(x => x.id === lit); b.name = st ? st.name : b.name; } if (mainLast.parts.length === 1) mainLast.name = capName;
  events.sort((a, b) => a.t - b.t); const first = bodies[0]; const maxA = len(sampleP(first.track, s.qt)) - R;
  if (boosterAttached(V)) { /* keep label */ }
  void gcDist; return { mission: m, vehicle: V, bodies, events, tEnd: mainLast.t1, tMin: -60, mainEnd: secoT, site: up0, ok, maxq: { t: s.qt, q: s.qmax, alt: maxA }, land: landing };
}
const boosterAttached = (_: Vehicle) => false;
const sampleP = (k: Track, t: number): V3 => { const i = seek(k, t); const o = i * 3; return [k.p[o], k.p[o + 1], k.p[o + 2]]; };
export const seek = (k: Track, t: number) => { let a = 0, b = k.n - 1; while (b - a > 1) { const c = (a + b) >> 1; if (k.t[c] <= t) a = c; else b = c; } return a; };

/** Full state of a body at mission time t, interpolated smoothly between samples. */
export function stateAt(b: Body, t: number, base = 0, pad?: V3): State {
  const k = b.track, tt = clamp(t, k.t[0], k.t[k.n - 1]), i = seek(k, tt), j = Math.min(k.n - 1, i + 1), dt = Math.max(1e-6, k.t[j] - k.t[i]), u = clamp((tt - k.t[i]) / dt), a = i * 3, c = j * 3, p: V3 = [0, 0, 0], v: V3 = [0, 0, 0], ax: V3 = [0, 0, 0], sd: V3 = [0, 0, 0], ac: V3 = [0, 0, 0];
  const h1 = 2 * u ** 3 - 3 * u * u + 1, h2 = (u ** 3 - 2 * u * u + u) * dt, h3 = 1 - h1, h4 = (u ** 3 - u * u) * dt, d1 = (6 * u * u - 6 * u) / dt, d2 = 3 * u * u - 4 * u + 1, d4 = 3 * u * u - 2 * u;
  for (let q = 0; q < 3; q++) { const p0 = k.p[a + q], p1 = k.p[c + q], v0 = k.v[a + q], v1 = k.v[c + q]; p[q] = p0 * h1 + v0 * h2 + p1 * h3 + v1 * h4; v[q] = dt > 60 ? v0 : p0 * d1 + v0 * d2 - p1 * d1 + v1 * d4; ax[q] = mix(k.ax[a + q], k.ax[c + q], u); sd[q] = mix(k.sd[a + q], k.sd[c + q], u); ac[q] = (v1 - v0) / dt; }
  const l = len(p), alt = l - R, A = air(alt), speed = len(v), n = norm(ax), up = mul(p, 1 / l), vI = add(v, cross(W, p)), vr = dot(v, up); let s2 = sub(sd, mul(n, dot(sd, n))); s2 = norm(s2);
  // felt acceleration: change of velocity minus gravity, with the turning-frame terms
  const felt = sub(add(add(ac, cross(W, v), 2), cross(W, cross(W, p))), grav(p)); const acc = t <= 0 ? 1 : len(felt) / G0;
  return { t, p, v, ax: n, sd: s2, m: mix(k.m[i], k.m[j], u), prop: mix(k.prop[i], k.prop[j], u), alt: Math.max(0, alt - base * Math.exp(-Math.max(0, alt - base) / 3000)), speed, vi: len(vI), mach: speed / A.a, q: 0.5 * A.rho * speed * speed, rho: A.rho, T: A.T, pa: A.p, acc, down: pad ? gcDist(p, pad) : 0, fpa: speed > 1 ? Math.asin(clamp(vr / speed, -1, 1)) / DEG : 90, vr, aoa: speed > 15 ? Math.acos(clamp(dot(n, v) / speed, -1, 1)) / DEG : 0 };
}
/** Throttle of every nozzle on an engine group at time t. */
export function levelOf(b: Body, eng: number, nozzle: number, t: number): number {
  let k = 0; for (const f of b.fires) { if (f.eng !== eng || t < f.t0 - 0.01 || t > f.t1 + 0.35 || (f.idx && !f.idx.includes(nozzle))) continue; const lv = typeof f.k === 'number' ? f.k : curve(f.k, t), on = smooth(0, 0.45, t - f.t0), off = t > f.t1 ? 1 - (t - f.t1) / 0.35 : 1; k = Math.max(k, lv * on * off); } return k;
}
const curve = (c: [number, number][], t: number) => { if (t <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (t < c[i][0]) return mix(c[i - 1][1], c[i][1], (t - c[i - 1][0]) / Math.max(1e-6, c[i][0] - c[i - 1][0])); return c[c.length - 1][1]; };
export const _unused = { mix3 };
