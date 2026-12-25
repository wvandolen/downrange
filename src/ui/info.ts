// What a flight is doing right now, worked out once for whichever face is showing it.
import type { FlightView, CamMode } from '../gfx/flightview';
import { levelOf, stateAt } from '../sim/fly';
import { clamp } from '../sim/earth';
import type { Body, Ev, Flight, Mission, State } from '../sim/types';
import type { LineMap } from './linemap';
import type { Line } from './plate';
export type CamKey = 'auto' | CamMode | 'engines';
export const CAMS: [CamKey, string][] = [['auto', 'Auto'], ['pad', 'Pad'], ['track', 'Telescope'], ['chase', 'Alongside'], ['onboard', 'On board'], ['engines', 'Engines'], ['map', 'Map']];
/** The cameras of one flight. Only a ship with a crew that came home has one in the cabin. */
export const camsOf = (cabin: boolean): [CamKey, string][] => cabin ? [...CAMS.slice(0, 5), ['cabin', 'Cabin'], ...CAMS.slice(5)] : CAMS; const ALL = camsOf(true);
export const camName = (k: string) => ALL.find(c => c[0] === k)?.[1] ?? '';
export const RATES = [0.25, 1, 2, 5, 10, 25, 100, 1000];
export interface FlightHooks { scrub(t: number): void; hold(b: boolean): void; jump(t: number): void; play(): void; rate(d: number): void; cam(k: CamKey): void; subject(id: string): void; sound(): void; hide(): void; exit(): void; display(): void; line(): void; measure(): void; /** pressure waves on or off */ waves(): void; /** engines silent, so that the waves can be heard as bells */ bells(): void; /** Blows up whatever the camera follows; `undo` puts it together again. */ destruct(): void; undo(): void; fate(): Fate }
/** What the destruct switch may do right now. */
export interface Fate { /** people are, or were, on board */ crew: boolean; /** there is something to blow up */ can: boolean; name: string; /** something has blown up already: on command, or because the real one did */ gone: '' | 'cmd' | 'real' }
export interface Tick { playing: boolean; rate: number; cam: CamKey; mode: CamMode; subject: string; now: number }
/** The signs and the operator's console both do this. */
export interface Face { root: HTMLElement; stage: HTMLElement; map: LineMap; info: Info; set(fv: FlightView, m: Mission, line: Line): void; update(t: number, o: Tick): void; sound(on: boolean): void; colours(): void; /** the button for the dimension lines on the flame */ measure(on: boolean): void; /** Pressure waves shown, and heard as bells. Only the console has them. */ surf?(waves: boolean, bells: boolean): void; /** the engine whose flame was picked in the panel, if any */ jet: string }
/** One vehicle, or the part of it that a readout is about. */
export interface Sub { b: Body; parts: string[]; title: string; over: boolean; note: string }
export class Info {
  fv!: FlightView; f!: Flight; all: Ev[] = []; private frac = new Map<string, Float32Array>();
  set(fv: FlightView) { this.fv = fv; this.f = fv.f; this.all = this.f.events.filter(e => e.kind === 'main'); this.frac.clear(); }
  /** Share of a strap-on's propellant left while it is still attached, from its thrust curve. */
  strapLeft(id: string, t: number) { let a = this.frac.get(id); const N = 120, T0 = -8, T1 = 420; if (!a) { a = new Float32Array(N + 1); const mains = this.f.bodies.filter(x => x.main && x.engines.some(e => e.part === id)); for (let i = 0; i <= N; i++) { const tt = T0 + (T1 - T0) * i / N, x = mains.find(q => tt < q.t1); let l = 0; if (x) x.engines.forEach((e, k) => { if (e.part === id) l += levelOf(x, k, 0, tt); }); a[i] = (i ? a[i - 1] : 0) + l; } const e = a[N] || 1; for (let i = 0; i <= N; i++) a[i] = 1 - a[i] / e; this.frac.set(id, a); } const u = clamp((t - T0) / (T1 - T0)) * N, i = Math.min(N - 1, Math.floor(u)); return a[i] + (a[i + 1] - a[i]) * (u - i); }
  private groups() { const V = this.f.vehicle; return [...(V.straps ?? []).map(s => ({ id: s.id, name: (s.count > 1 ? `${s.count} × ` : '') + s.name.replace(/,.*/, '').replace(/^Boosters (?=[А-Я])/, 'Boosters '), parts: Array.from({ length: s.count }, (_, j) => s.id + j) })), ...V.stages.map(s => ({ id: s.id, name: s.name.replace(/^Core, /, ''), parts: [s.id] }))]; }
  /** The two halves of the story: what is falling or flying home, and what goes on to orbit. */
  subjects(t: number): [Sub, Sub] {
    const f = this.f, V = f.vehicle, main = this.fv.mainAt(t), groups = this.groups();
    const held = groups.filter(g => g.parts.every(p => main.parts.includes(p))), gone = f.bodies.filter(b => !b.main && b.t0 <= t && (b.kind === 'strap' || b.kind === 'core')); const flying = gone.filter(b => t < b.t1 - (b.end === 'landed' ? 400 : 0)), pick = [...flying].reverse().find(b => b.end === 'landed') ?? flying[flying.length - 1] ?? [...gone].reverse().find(b => b.end === 'landed') ?? gone[gone.length - 1];
    const nameOf = (g?: { name: string }) => g?.name ?? main.name; const word = (b: Body) => b.endText ?? (b.end === 'burnup' ? 'Burned up' : b.end === 'splash' ? 'Down' : ''); const mk = (g: { name: string; parts: string[] } | undefined): Sub => ({ b: main, parts: g?.parts ?? main.parts, title: nameOf(g), over: false, note: '' });
    if (pick) { const g = groups.find(g => g.parts.includes(pick.parts[0])), over = pick.end === 'landed' ? t >= pick.t1 - 400 : t >= pick.t1; return [{ b: pick, parts: pick.parts, title: g ? g.name.replace(/^\d+ × /, '') : pick.name, over, note: word(pick) }, mk(held[0])]; }
    return held.length > 1 ? [mk(held[0]), mk(held[1])] : [mk(held[0]), { b: main, parts: ['payload'], title: V.capsule?.name ?? f.mission.payloadName ?? 'Payload', over: false, note: '' }];
  }
  /** Share of propellant left and how much a full load weighs. */
  propOf(x: { b: Body; parts: string[] }, t: number, s: State): [number, number] { const V = this.f.vehicle, sp = V.straps?.find(q => x.parts[0]?.startsWith(q.id)), st = V.stages.find(q => x.parts.includes(q.id)); if (sp && x.b.kind === 'strap') return [sp.eng[0].fuel === 'solid' ? 0 : s.prop / Math.max(1, sp.prop), x.b.end === 'landed' ? sp.prop : 0]; if (sp) return sp.prop < 1 ? [0, 0] : [this.strapLeft(x.parts[0], t), sp.prop]; if (!st) return [0, 0]; if (x.b.main && x.b.stage !== st.id) return [1, st.prop]; return [s.prop / st.prop, st.prop]; }
  /** Thrust in kN. */
  thrust(b: Body, t: number, pa: number, part?: string) { let k = 0; b.engines.forEach((e, i) => { if (part && e.part !== part) return; e.eng.at.forEach((_, j) => { const l = levelOf(b, i, j, t); if (l > 0.02) k += Math.max(0, l * e.eng.vac - (e.eng.vac - e.eng.sl) * pa / 101325); }); }); return k; }
  /** Propellant used, in tonnes a second. */
  flow(b: Body, t: number, part?: string) { let k = 0; b.engines.forEach((e, i) => { if (part && e.part !== part) return; e.eng.at.forEach((_, j) => { const l = levelOf(b, i, j, t); if (l > 0.02) k += l * e.eng.vac / (e.eng.isp * 9.80665); }); }); return k; }
  lit(b: Body, t: number, part?: string): [number, number] { let n = 0, a = 0; b.engines.forEach((e, i) => { if (part && e.part !== part) return; e.eng.at.forEach((_, j) => { a++; if (levelOf(b, i, j, t) > 0.12) n++; }); }); return [n, a]; }
  nextOf(t: number) { return this.all.find(e => e.t > t); }
  /** Where the next or the previous stop button leads. */
  hop(t: number, d: 1 | -1) { if (d > 0) { const n = this.all.find(e => e.t - 3 > t + 1.5); return n ? n.t - 3 : null; } const p = [...this.all].reverse().find(e => e.t - 3 < t - 4); return p ? p.t - 3 : this.f.tMin; }
  /** Height counted from where the vehicle stood, fading out as it climbs away. */
  lift(s: State): State { const base = this.fv.alt0; return { ...s, alt: Math.max(0, s.alt - base * Math.exp(-Math.max(0, s.alt - base) / 6000)) }; }
  state(b: Body, t: number) { return stateAt(b, t, 0, this.f.site); }
  /** Loose stages that can be followed on their own. */
  alive(t: number) { const f = this.f; return f.bodies.filter(x => !x.main && (x.kind === 'strap' || x.kind === 'core') && x.t0 <= t && t < x.t1 - (x.end === 'landed' ? 340 : 0) && !(/[1-9]$/.test(x.id) && x.kind === 'strap' && f.bodies.some(y => y.id === x.id.replace(/\d$/, '0')))); }
  nameOf(x: Body) { const s = this.f.vehicle.straps?.find(q => x.id.startsWith(q.id)); return s ? s.name.replace(/s?( [А-Я ]+|,.*)?$/, '') : x.name; }
}
/** Writes the name of a stop the way it sits in the middle of a sentence. */
const PROPER = /^(Algol|Altair|Antares|Apollo|Castor|Centaur|Common|Dragon|Extra|Falcon|Fregat|Gemini|Max|Mercury|Orion|Proton|Shenzhou|Soyuz|Sputnik|Starship|Super|Titan|Voskhod|Vostok|Vulcan|Zefiro)$/;
export const lower = (s: string) => { const w = s.split(/[ ,]/)[0]; return /^[A-Z][a-z]+$/.test(w) && !PROPER.test(w) ? s[0].toLowerCase() + s.slice(1) : s; };
