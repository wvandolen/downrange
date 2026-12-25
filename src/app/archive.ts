// Turns a line in the launch log, or on the schedule, into something the simulator can fly.
import { MISSIONS } from '../data/missions';
import { UPCOMING, Up } from '../data/upcoming';
import { VMAP } from '../data/vehicles';
import type { Mission } from '../sim/types';
import { PadInfo, Site, SITES, SMAP } from './load';
import { LOSSES } from '../data/losses';
import { crewOf } from '../data/crews';
import { asset } from './files';
export interface Row { i: number; tag: string; t: number; hasTime: boolean; rocket: string; family: string; name: string; site: Site; pad: PadInfo; padName: string; agency: string; bloc: string; ok: boolean; orbit: string; inc: number | null }
export interface Log { rows: Row[]; through: string; source: string }
export const NICE: Record<string, string> = { 'Chang Zheng': 'Long March', 'Tsiklon': 'Tsyklon', 'Gushenxing': 'Ceres', 'Shuang Quxian': 'Hyperbola', 'Lijian': 'Kinetica', 'Jielong': 'Smart Dragon', 'Yinli': 'Gravity', 'LVM3': 'LVM3' };
const nice = (s: string) => { for (const k in NICE) if (s.startsWith(k)) return NICE[k] + s.slice(k.length); return s; };
export async function loadLog(url: string): Promise<Log> {
  const d = await (await asset(url)).json(); return { through: d.through, source: d.source, rows: d.rows.map((r: any[], i: number): Row => { const site = SITES[r[6]], raw = d.pad[r[7]]; return { i, tag: r[0], t: r[1], hasTime: !!r[2], rocket: nice(d.vehicle[r[3]]), family: d.family[r[4]], name: crewOf(r[0])?.flight ?? r[5], site, pad: site.pads.find(p => p.gcat.includes(raw)) ?? site.pads[0], padName: raw, agency: d.agency[r[8]], bloc: d.bloc[r[9]], ok: !!r[10], orbit: d.orbit[r[11]], inc: r[12] }; }) }; /* the log has serial numbers for ships that carried people; their flights are better known by name */
}
/** Which model stands in for a rocket, and whether it is the real thing. */
export function modelFor(rocket: string, family: string, name = ''): [string, boolean] {
  const R = (re: RegExp) => re.test(rocket), F = (re: RegExp) => re.test(family);
  if (F(/^Falcon9/)) return R(/Heavy/) ? ['falconheavy', true] : /crew|dragon|crs|demo-?[12]|cots|axiom|ax-\d|inspiration|polaris|fram2|vast-1/i.test(name) ? ['crewdragon', true] : ['falcon9', true];
  if (F(/^Starship/)) return R(/V3/) ? ['starship3', true] : ['starship2', true];
  if (F(/^SRB/)) return R(/SLS/) ? ['sls', true] : ['shuttle', true];
  if (F(/^R-7/)) return R(/Sputnik/) ? ['sputnik', true] : R(/Vostok/) ? ['vostok', true] : ['soyuz', R(/Soyuz/)];
  if (F(/^SaturnV$/)) return ['saturn5', true]; if (F(/^Saturn$/)) return ['saturn1b', R(/IB|Uprated/)]; if (F(/^N-1$/)) return ['saturn5', false];
  if (F(/^DF5/)) return R(/2F|2E/) ? ['cz2f', R(/2F/)] : R(/ 3[ABC]/) ? ['cz3b', R(/ 3[BC]/)] : R(/ [78]A?(\/|$)| 6A/) ? ['cz7', R(/ [78]/)] : ['cz2d', R(/ [24][BCD]?/)];
  if (F(/^CZ5/)) return R(/10B/) ? ['zhuque3', false] : ['cz5', true]; if (F(/^CZ12$/)) return R(/12A/) ? ['zhuque3', false] : ['cz7', false];
  if (F(/^(ZQ-3|ZQ-2|TL2|TL3|CZ12B|Pallas1)/)) return ['zhuque3', F(/^ZQ-3/)]; if (F(/^GSX2/)) return ['falcon9', false];
  if (F(/^Thor/)) return ['delta2', R(/Delta [67]/)]; if (F(/^Delta4/)) return ['delta4h', R(/4H/)];
  if (F(/^Atlas5/)) return ['atlas5', !R(/N22/)]; if (F(/^Atlas/)) return R(/ II|Atlas I$|Atlas 3|Centaur/) ? ['atlas5', false] : ['atlasd', R(/Atlas D/)]; if (F(/^Vulcan/)) return ['vulcan', true]; if (F(/^NewGlenn/)) return ['newglenn', true];
  if (F(/^Titan/)) return R(/IIIC|IIID|IIIE|34D|40\d|Commercial/) ? ['titan3', true] : ['titan2', R(/II G|II S/)];
  if (F(/^Proton/)) return ['proton', true]; if (F(/^Zenit/)) return ['zenit', R(/Zenit/)]; if (F(/^R-36/)) return ['tsyklon', R(/Tsyklon|Tsiklon/)]; if (F(/^Angara/)) return R(/A5/) ? ['angara', true] : ['kosmos3m', false]; if (F(/^(R-14|R-12|UR-100N|Blok-A)/)) return ['kosmos3m', R(/11K65M/)]; if (F(/^Energiya/)) return ['shuttle', false];
  if (F(/^Ariane5/)) return R(/Ariane 6/) ? ['ariane6', true] : ['ariane5', true]; if (F(/^Ariane$/)) return ['ariane4', R(/ 4/)]; if (F(/^Vega/)) return ['vega', true];
  if (F(/^PSLV/)) return R(/GSLV/) ? ['lvm3', false] : ['pslv', true]; if (F(/^GSLV3/)) return ['lvm3', true]; if (F(/^H2B/)) return R(/H3/) ? ['h3', true] : ['h2a', false]; if (F(/^H2$/)) return ['h2a', R(/IIA/)]; if (F(/^(Mu|MV|Lambda|H2\.SRB)/)) return ['mu5', F(/^MV/)];
  if (F(/^Electron/)) return ['electron', true]; if (F(/^(Astra|Alpha|Falcon1|LauncherOne|Spectrum|RS1|Terran1|Eris|HANBIT)/)) return ['electron', false]; if (F(/^(KSLV2|Hwasong|Unha)/)) return ['nuri', F(/^KSLV2/)]; if (F(/^BlueStreak/)) return ['titan2', false];
  if (F(/^Scout/)) return ['scout', true]; if (F(/^(Jupiter|Redstone|Viking|HOTROC|Emeraude|Jericho|ASLV|Minuteman|BlackArrow|Pegasus|Nodong)/)) return ['scout', false];
  return ['smallsolid', F(/^(DF-21|ZK-1|DF-31|CZ11|JL1|DF-11|SSLV)/)];
}
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h % 1000) / 1000; };
/** A flight with no published timeline: fly the rocket the way it is normally flown, into a parking orbit at the right angle. */
function generic(o: { id: string; name: string; model: string; site: Site; pad: PadInfo; t0: number; orbit: string; inc: number | null; pay?: number; asStandIn: boolean; rocket: string; exact: boolean; note: string; outcome: string }): Mission {
  const v = VMAP[o.model], lat = Math.abs(o.site.lat); let inc = o.inc ?? (o.orbit === 'SSO' ? 97.8 : o.site.lat > 45 ? 65 : Math.max(lat + 0.3, 5)); const retro = inc > 90; if (!retro && inc < lat + 0.05) inc = lat + 0.05; if (retro && inc > 180 - lat) inc = 180 - lat - 0.05;
  const sso = o.orbit === 'SSO' || retro, small = v.payload < 0.6; let pay = o.pay ?? v.payload * (o.orbit === 'GTO' || o.orbit === 'GEO' ? 0.42 : sso ? 0.42 : 0.62); pay = Math.min(pay, v.payload * (sso ? 0.6 : 0.95)); if (o.model === 'shuttle') pay = 104; if (o.model === 'sputnik') pay = 0.09; if (o.model === 'saturn5') pay = 44; if (o.model === 'sls') pay = 26.5; if (o.model === 'crewdragon') pay = 12.5; if (o.model === 'atlasd') pay = 0.4; if (o.model === 'ariane5') pay = 15; if (o.model === 'vega') pay = Math.max(pay, 1.9); if (o.model === 'starship3' || o.model === 'starship2') pay = Math.min(pay, v.payload * 0.9);
  const east = o.site.az < 180, az = o.site.az, desc = sso ? !(o.site.lat > 50 || /kourou|esrange|andoya|saxavord|kodiak/.test(o.site.id) && o.site.id !== 'kodiak') : inc > lat + 1 ? (az > 90 && az < 200) || /cape|starbase/.test(o.site.id) === false && az >= 100 : false; void east;
  const lowT = /shuttle|sls|starship/.test(o.model), pe = o.model === 'starship3' || o.model === 'starship2' ? 160 : small ? 220 : o.model === 'atlasd' ? 150 : o.model === 'vega' ? 420 : o.model === 'pslv' ? 420 : 185, ap = pe + 25 + Math.round(hash(o.id) * 20); void lowT;
  return { id: o.id, name: o.name, vehicle: o.model, site: o.site.id, pad: o.pad.id, t0: o.t0, payload: +pay.toFixed(2), payloadName: o.name, orbit: { pe, ap, inc: +inc.toFixed(2) }, desc, recover: undefined, cov: 0.08 + hash(o.id + 'c') * 0.3, cirrus: 0.15 + hash(o.id + 'd') * 0.4, standIn: o.asStandIn ? o.rocket : undefined, note: o.note, outcome: o.outcome, exact: o.exact };
}
const curated = new Map<number, Mission>(); for (const m of MISSIONS) curated.set(Math.round(m.t0 / 600), m);
export function curatedFor(r: Row) { for (const d of [0, -1, 1]) { const m = curated.get(Math.round(r.t / 600) + d); if (m && m.site === r.site.id && Math.abs(m.t0 - r.t) < 700) return m; } return undefined; }
export function missionOfRow(r: Row): Mission {
  const c = curatedFor(r); if (c) return c; const [model, exact] = modelFor(r.rocket, r.family, r.name); let t0 = r.t; if (!r.hasTime) t0 = Math.floor(r.t / 86400) * 86400 + ((12 - r.site.lon / 15) % 24 + 24) % 24 * 3600;
  const x = LOSSES[r.tag], m = generic({ id: r.tag, name: r.name, model, site: r.site, pad: r.pad, t0, orbit: r.orbit, inc: r.inc, asStandIn: !exact, rocket: r.rocket, exact: false, note: x?.why ?? '', outcome: r.ok ? 'Success' : 'Failure' }); if (x?.times) m.times = x.times; return m;
}
export function missionOfUp(u: Up): Mission {
  if (u.mission) return MISSIONS.find(m => m.id === u.mission)!; const s = SMAP[u.site], p = s.pads.find(p => p.id === u.pad) ?? s.pads[0]; let t0 = Date.parse(u.t) / 1000; if (u.prec !== 'min') t0 = Math.floor(t0 / 86400) * 86400 + ((13 - s.lon / 15) % 24 + 24) % 24 * 3600;
  return generic({ id: u.id, name: u.name, model: u.model, site: s, pad: p, t0, orbit: u.orbit ?? 'LEO', inc: u.inc ?? null, pay: u.pay, asStandIn: !u.exact, rocket: u.rocket, exact: false, note: u.note ?? '', outcome: 'Planned' });
}
export interface Plan { model: string; site: string; pay: number; alt: number; inc: number; t0: number }
export function missionOfPlan(p: Plan): Mission { const s = SMAP[p.site], v = VMAP[p.model]; const m = generic({ id: 'plan', name: 'Your flight', model: p.model, site: s, pad: s.pads[0], t0: p.t0, orbit: p.inc > 90 ? 'SSO' : 'LEO', inc: p.inc, asStandIn: false, rocket: v.name, exact: false, note: '', outcome: 'Your call' }); m.payload = p.pay; m.orbit = { pe: p.alt, ap: p.alt + 15, inc: m.orbit.inc }; return m; }
export { UPCOMING };
