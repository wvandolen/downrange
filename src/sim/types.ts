import type { V3 } from './earth';
export type Fuel = 'methalox' | 'kerolox' | 'hydrolox' | 'solid' | 'hypergol';
export type XY = [number, number];
/** One engine type on a stage. Thrust in kN per engine, `at` lists the nozzle centres in metres from the stage axis. */
export interface Eng { name: string; fuel: Fuel; sl: number; vac: number; isp: number; d: number; at: XY[]; y?: number; pe?: number; chambers?: number; cant?: number }
export interface Stage { id: string; name: string; dry: number; prop: number; eng: Eng[]; len: number; dia: number; y: number; burn?: number; air?: boolean }
export interface Strap extends Stage { count: number; at: XY[]; ignite?: number; hold?: number; sepAfter?: number; push?: number; recover?: 'rtls' }
export interface Vehicle {
  id: string; name: string; maker: string; country: string; cc: string; years: string; height: number; blurb: string; line: string;
  straps?: Strap[]; stages: Stage[]; coreIgnite?: number;
  fairing?: { mass: number; y: number; len: number; dia: number; alt?: number; t?: number; name?: string }; les?: { mass: number; t: number; y: number; name?: string };
  capsule?: { name: string; y: number; dia: number };
  fpa: number; tower?: number; glim?: number; bucket?: [number, number, number]; sepDelay?: number[]; ignDelay?: number[]; hot?: boolean; coreBucket?: boolean; ignite?: number; res?: number[]; payload: number; cda?: number; recover?: 'catch' | 'rtls' | 'asds' | 'none'; smoke?: number;
}
export interface Orbit { pe: number; ap: number; ins?: number; inc?: number }   // km
export interface Burn2 { name: string; t: number; dur: number; dir: 'pro' | 'retro'; dv?: number }
export interface Mission {
  id: string; name: string; vehicle: string; site: string; pad: string; t0: number; exact?: boolean; payload?: number; payloadName?: string; orbit: Orbit; az?: number; desc?: boolean;
  times?: Partial<Record<'maxq' | 'meco' | 'sep' | 'ses' | 'fairing' | 'les' | 'seco' | 'strapsep' | 'bbOn' | 'bbOff' | 'entryOn' | 'entryOff' | 'landOn' | 'land' | 'ceco' | 'meco2' | 'sep2' | 'ses2' | 'ceco2', number>>;
  recover?: 'catch' | 'rtls' | 'asds' | 'none'; burns?: Burn2[]; back?: { deorbit: number; dur: number; dv?: number; entry: number; flip: number; land: number }; extra?: { name: string; t: number; note?: string }[];
  note?: string; outcome?: string; cov?: number; cirrus?: number; fpa?: number; era?: string; standIn?: string; failAt?: number; tag?: string; payTxt?: string; end?: number; /** The payload never leaves the last stage. */ keeps?: boolean;
}
/** Samples of a flying body. Earth-fixed metres; `ax` is the nose direction, `sd` a side vector that fixes roll. */
export interface Track { n: number; t: Float64Array; p: Float64Array; v: Float64Array; ax: Float32Array; sd: Float32Array; m: Float32Array; prop: Float32Array; heat?: Float32Array }
export interface Fire { eng: number; idx: number[] | null; t0: number; t1: number; k: number | [number, number][] }   // eng indexes into Body.engines; idx null = every nozzle
export interface BodyEngine { eng: Eng; y: number; part: string; off: XY }
export interface Body { id: string; name: string; kind: 'stack' | 'upper' | 'core' | 'strap' | 'fairing' | 'les' | 'payload' | 'debris'; parts: string[]; cg: number; t0: number; t1: number; parent?: string; track: Track; engines: BodyEngine[]; fires: Fire[]; tank: number; stage: string; end?: 'orbit' | 'landed' | 'splash' | 'burnup' | 'coast' | 'lost'; endText?: string; main: boolean; len: number; dia: number }
export interface Ev { id: string; name: string; t: number; body: string; kind: 'main' | 'small'; actual?: number; note?: string }
export interface Flight { mission: Mission; vehicle: Vehicle; bodies: Body[]; events: Ev[]; tEnd: number; tMin: number; mainEnd: number; site: V3; ok: boolean; maxq: { t: number; q: number; alt: number }; land?: V3; /** What blew up on the way, if anything did. */ booms?: Boom[] }
/** A body that came apart: when, where, how fast it was going, what was in its tanks and what came of it. */
export interface Boom { id: string; wreck: string; t: number; p: V3; v: V3; h: number; left: { fuel: Fuel; t: number }[]; /** kilograms of TNT, and the share of the propellant that stands for */ tnt: number; share: number; /** The fireball: metres across, and seconds it burns; what both would be at sea level; and how much it is like one at the ground, or like one in space. See `ball`. */ size: number; lasts: number; size0: number; lasts0: number; low: number; open: number; /** the way the rocket pointed, and its length */ ax: V3; long: number; /** it ended like this in real life */ real: boolean; why: string }
export interface State { t: number; p: V3; v: V3; ax: V3; sd: V3; m: number; prop: number; alt: number; speed: number; vi: number; mach: number; q: number; rho: number; T: number; pa: number; acc: number; down: number; fpa: number; vr: number; aoa: number }
