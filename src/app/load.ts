import sitesJson from '../data/sites.json';
import { VMAP } from '../data/vehicles';
import { fly } from '../sim/fly';
import { heatAll } from '../sim/thermal';
import { PAD_H, padKind } from '../gfx/pads';
import type { Flight, Mission } from '../sim/types';
export interface PadInfo { id: string; name: string; lat: number; lon: number; kind: string; gcat: string[] }
export interface Site { id: string; code: string; name: string; native: string; country: string; cc: string; place: string; lat: number; lon: number; terrain: string; az: number; gcat: string[]; pads: PadInfo[] }
export const SITES = sitesJson as Site[];
export const SMAP: Record<string, Site> = Object.fromEntries(SITES.map(s => [s.id, s]));
export const padOf = (m: Mission) => { const s = SMAP[m.site]; return s.pads.find(p => p.id === m.pad) ?? s.pads[0]; };
/** Works the whole flight out up front. Takes a fraction of a second. */
export function prepare(m: Mission): Flight { const v = VMAP[m.vehicle], p = padOf(m), kind = padKind(p.kind, v); (m as any).padKind = kind; const f = fly(m, v, { lat: p.lat, lon: p.lon, h: PAD_H[kind] }); heatAll(f.bodies, v); return f; }
