// Writes the mission control loop for a flight: who says what, and at which second. Every call hangs on something that really happens in the simulation, so it is right for any rocket, also for one you made up.
import { stateAt } from '../sim/fly';
import type { Body, Ev, Flight, Mission, State } from '../sim/types';
import { FLAT } from '../data/vehicles';
import { ALTS, DOWNS, line, SPEEDS, PACKS } from './lines';
export interface Cue { t: number; id: string; d: number; /** 0 and 1 are the calls that matter; 2 and 3 fill the quiet in between. */ p: number }
/** 0 has to be said then, 1 may slip a little, 2 needs some quiet round it, 3 fills a long silence. */
interface Want { t: number; ids: string[]; pri: 0 | 1 | 2 | 3; late: number }

/** Archive entries go by serial number, so the ones that carried people are listed here. */
const PEOPLE = [/^OV-/, /^Mercury SC(13|16|18|20)$/, /^Gemini SC([3-9]|1[0-2])$/, /^Vostok-3A No\. [3-8]$/, /^Voskhod (3KV No\. 3|3KD No\. 4)$/, /^(Apollo )?CM-(10[1346789]|11[0-46-8]|111)$/, /^Soyuz (No\.|7K|TM No|11F732|MS-)/, /^Shenzhou ([5679]|1\d|2[013-9])\b/i, /^shenzhou (qihao|jiu)/i, /^Dragon C2(06|07|10|12|13)/, /^Starliner SC3$/];
/** Test flights and rescue ships of the same types that went up with nobody inside. */
const EMPTY = new Set('1966-107 1966-F12 1967-009 1967-105 1967-107 1968-029 1968-030 1968-072 1968-093 1972-045 1973-041 1973-096 1974-018 1974-036 1974-061 1974-064 1975-093 1975-106 1976-114 1978-036 1979-008 1979-049 1979-103 1986-035 2019-055 2019-094 2023-024 2026-226'.split(' '));
/** Soyuz 1, Soyuz 11, STS-51-L and STS-107: the crews did not come home, and nobody should put words in their mouths. */
const LOST = new Set(['1967-037', '1971-053', '1986-F01', '2003-003']);
export const crewed = (m: Mission) => !LOST.has(m.id) && /^(artemis-2|apollo-11|demo-2|sts-1|soyuz-ms-29|vostok-1|friendship-7|gemini-3|shenzhou-5)$/.test(m.id) || (!EMPTY.has(m.id) && !LOST.has(m.id) && PEOPLE.some(r => r.test(m.name)));
/** Somebody was on board, whatever became of the flight. */
export const manned = (m: Mission) => LOST.has(m.id) || crewed(m);
export type House = 'falcon' | 'starship' | 'sls' | 'shuttle' | 'apollo' | 'capsule' | 'ula' | 'blue' | 'electron' | 'europe' | 'russia' | 'china' | 'india' | 'japan' | 'plain';
/** Whose control room it is. A rocket drawn with a stand-in keeps to words that fit any rocket. */
export function house(f: Flight, country: string): { house: House; set: 'a' | 'b'; packs: string[] } {
  const V = f.vehicle, id = V.id, own = !f.mission.standIn, h: House = own && /^starship/.test(id) ? 'starship' : own && /^(falcon|crewdragon)/.test(id) ? 'falcon' : own && id === 'sls' ? 'sls' : own && id === 'shuttle' ? 'shuttle' : own && /^saturn/.test(id) ? 'apollo' : own && /^(atlasd|titan2)$/.test(id) && crewed(f.mission) ? 'capsule' : own && /^(atlas5|vulcan|delta4h|delta2)$/.test(id) ? 'ula' : own && id === 'newglenn' ? 'blue' : own && id === 'electron' ? 'electron' : /^(ariane|vega)/.test(id) && own ? 'europe' : V.cc === 'RU' || V.cc === 'SU' || (V.cc === 'UA' && /Kazakhstan|Russia/.test(country)) || (!own && /Russia|Kazakhstan/.test(country)) ? 'russia' : V.cc === 'CN' || (!own && country === 'China') ? 'china' : own && V.cc === 'IN' ? 'india' : own && V.cc === 'JP' ? 'japan' : 'plain';
  const pack = h === 'sls' || h === 'shuttle' || h === 'apollo' || h === 'capsule' ? 'nasa' : h, set = h === 'plain' ? (country === 'United States' ? 'a' : 'b') : PACKS[pack].set; return { house: h, set, packs: h === 'plain' ? [set] : [set, pack] };
}

export function script(f: Flight, country: string, dur: (id: string) => number): Cue[] {
  const m = f.mission, V = f.vehicle, bad = /^Failure/.test(m.outcome ?? ''), ok = !bad, { house: H, set: g } = house(f, country), people = crewed(m) && ok, ig = V.ignite ?? -3, solo = V.stages.length, solid = (i: number) => V.stages[i]?.eng[0].fuel === 'solid';
  if (LOST.has(m.id)) return [];
  const want: Want[] = [], done = new Set<string>(), p = H === 'sls' || H === 'shuttle' || H === 'apollo' || H === 'capsule' ? 'nasa' : H, P = (k: string) => p + '.' + k, G = (k: string) => g + '.' + k;
  /** On a flight that is going to fail nobody calls anything good. */
  const fits = (ids: string | string[]) => ok || ![ids].flat().some(id => /nominal|normal|congrat|success|confirmed|good|orbit|right on|home/i.test(line(id).show));
  const put = (t: number, ids: string | string[], pri: Want['pri'] = 1, late = 2.5) => { if (isFinite(t) && t < 1e8 && fits(ids)) want.push({ t, ids: typeof ids === 'string' ? [ids] : ids, pri, late }); };
  const ev = (k: string | RegExp): Ev | undefined => f.events.find(e => typeof k === 'string' ? e.id === k : k.test(e.name)), at = (k: string | RegExp) => ev(k)?.t ?? 1e9;
  /** Says something for an event, a moment after it, and marks the event as spoken for. */
  const on = (k: string | RegExp, ids: string | string[], lag = 0.5, pri: Want['pri'] = 0, late = 2) => { const e = ev(k); if (!e || done.has(e.id) || !fits(ids)) return false; done.add(e.id); put(e.t + lag, ids, pri, late); return true; };
  const count = (from: number, skip: number[] = [], to = 1) => { for (let n = from; n >= to; n--) if (!skip.includes(n)) put(-n, G('n' + n), 0, 0); };
  // ---- what the vehicle does, second by second
  const main = (t: number): Body => { const M = f.bodies.filter(b => b.main); return M.find(b => t < b.t1) ?? M[M.length - 1]; }, S = (t: number): State => stateAt(main(t), t, 0, f.site);
  const first = (test: (s: State) => boolean, a: number, b: number, dt = 0.5) => { for (let t = a; t < b; t += dt) if (test(S(t))) return t; return 1e9; };
  const mach = first(s => s.mach >= 1, 5, 200, 0.25), space = first(s => s.alt >= 1e5, 60, f.mainEnd), endOf = (e: Ev) => { const b = f.bodies.find(b => b.id === e.body), q = b?.fires.filter(x => Math.abs(x.t0 - e.t) < 1.5).map(x => x.t1) ?? []; return q.length ? Math.max(...q) : e.t + 15; };
  const slowing = (id: string, a: number, b: number) => { const B = f.bodies.find(x => x.id === id) ?? main(b); for (let t = a; t < b; t += 0.5) { const s = stateAt(B, t, 0, f.site); if (s.vr < 0 && s.mach < 1) return t; } return 1e9; };
  const seco = at('seco') < 1e8 ? at('seco') : f.mainEnd, sep0 = at('sep0'), upper = at('ses1') < 1e8 ? at('ses1') : sep0 < 1e8 ? sep0 : at('strapsep0');
  // ---- last seconds before liftoff
  const spoken = (t: number, d: number) => Array.from({ length: 13 }, (_, n) => n).filter(n => -n > t - 0.75 && -n < t + d + 0.1);   // numbers the call would talk over
  const call = (t: number, id: string) => { put(t, id, 0, 0); return spoken(t, dur(id)); };
  if (H === 'falcon') { const h = V.id === 'falconheavy'; put(-14.2, V.id === 'crewdragon' ? P('dgo') : P(h ? 'hgo' : 'go'), 1); count(10); put(0.25, P(h ? 'hlift' : 'lift'), 0); }
  else if (H === 'starship') { put(-14.2, P('go'), 1); count(10); put(0.25, P('lift'), 0); put(3.6, P('eng'), 1, 2); }
  else if (H === 'sls') { put(-14.4, P('gls'), 1); const a = call(-11.9, P('hboi')), b = call(ig, P('ces')); count(10, [...a, ...b]); put(0.15, P('lift'), 0); }
  else if (H === 'shuttle') { put(-14.4, G('go'), 1); const a = call(-10.4, P('mes')), b = call(ig, P('me')); count(12, [...a, ...b, 12, 11]); put(0.15, P('sts'), 0); }
  else if (H === 'apollo') { put(-14.8, P('int'), 1); const b = call(ig, P('seq')); count(12, b, 0); put(0.7, P('all'), 1, 0.4); put(2.7, P('ap'), 0, 2); }
  else if (H === 'capsule') { put(-14.2, G('go'), 1); const b = call(ig, G('ign')); count(10, b); put(0.2, G('lift'), 0); put(3.4, [P('clk'), P('clkc')], 1, 2); }
  else if (H === 'ula') { put(-14.2, P(V.id === 'atlas5' ? 'go5' : V.id === 'vulcan' ? 'gov' : 'god'), 1); const b = call(ig, V.id === 'atlas5' ? P('rd') : V.id === 'vulcan' ? P('be') : V.id === 'delta4h' ? P('rs') : G('ign')); count(10, b); put(0.2, P('lift'), 0); }
  else if (H === 'blue') { put(-14.2, P('go'), 1); const b = call(ig, P('be')); count(10, b); put(0.2, P('lift'), 0); put(3.2, P('seven'), 1, 3); }
  else if (H === 'electron') { put(-14.2, P('go'), 1); count(10); put(0.2, P('lift'), 0); }
  else if (H === 'europe') { put(-14.4, P('att'), 1); if (/^ariane[56]$/.test(V.id)) { const b = call(ig, P('vul')); count(10, b); put(0.15, P('lift'), 0); } else { const b = call(Math.min(ig, 0), G('ign')); count(10, b); put(Math.max(0.2, Math.min(ig, 0) + dur(G('ign')) + 0.2), G('lift'), 0); } }
  else if (H === 'russia') { put(-13.6, P('pusk'), 1); const T0 = Math.min(ig, -1.4), run = -T0; if (run >= 3.6) { put(T0, G('ign'), 0); put(T0 + run * 0.28, P('pre'), 0, 0.4); put(T0 + run * 0.56, P('int'), 0, 0.4); put(T0 + run * 0.8, P('main'), 0, 0.4); } else put(T0, G('ign'), 0); put(0.3, G('lift'), 0, 1); }
  else if (H === 'china') { const b = call(Math.min(ig, -0.8), G('ign')); count(10, b.concat(spoken(Math.min(ig, -0.8), 9))); put(0.2, G('lift'), 0); }
  else if (H === 'india') { put(-14.6, P('als'), 1); count(10); put(0.3, P('lift'), 0); }
  else if (H === 'japan') { put(-14.2, G('go'), 1); if (V.id === 'mu5') { count(10); put(0.2, G('lift'), 0); } else { const b = call(ig, P('ign')); count(10, b); put(0.1, P('lift'), 0); } }
  else { put(-14.2, G('go'), 1); if (ig < -1.2) { const b = call(ig, G('ign')); count(10, b); put(0.2, G('lift'), 0); } else { count(10); put(0.1, [G('ign'), G('lift')], 0); } }
  if (H !== 'russia') { put(-59.8, G('t60'), 1, 1); put(-30, G('t30'), 1, 1); put(-20, G('t20'), 1, 1); } done.add('ignition'); done.add('liftoff');
  // ---- the climb
  const air = f.bodies[0].track && stateAt(f.bodies[0], -1, 0, f.site).alt > 3000, clear = first(s => s.alt - f.bodies[0].cg > V.height * 1.05, 0.5, 40, 0.25);
  if (!air) put(clear + 0.4, H === 'falcon' ? P(V.id === 'falconheavy' ? 'htower' : 'tower') : H === 'starship' || H === 'blue' || H === 'electron' ? P('tower') : H === 'sls' || H === 'apollo' ? P('clear') : H === 'shuttle' ? P('shtower') : G('tower'), 1, 3);
  const turn = Math.max(clear + 3.5, 11);
  if (people && H === 'sls') put(turn - 1, [P('w1'), P('c1')], 1, 4); else if (H === 'shuttle') put(turn - 1, /columbia/i.test(m.name) || /^OV-102/.test(m.name) ? [P('cw1'), P('cc1')] : [P('w1g'), P('c1g')], 1, 4); else if (people && H === 'apollo') { put(turn - 1, [P('aw1'), P('ac1')], 1, 4); put(turn + 17, P('aw2'), 1, 5); }
  else if (H === 'ula') put(turn, P('pyr'), 1, 4); else if (H === 'china') put(turn + 2, P('turn'), 1, 4); else if (H !== 'russia' && H !== 'europe' && H !== 'capsule') put(turn, G('pitch'), 1, 5);
  put(mach, H === 'falcon' ? P(V.id === 'falconheavy' ? 'hmach' : 'mach') : H === 'starship' || H === 'blue' || H === 'electron' ? P('mach') : H === 'ula' ? P('one') : G('mach'), H === 'russia' || H === 'china' ? 2 : 1, 4);
  on('maxq', G('maxq'), 0, 0, 3); if (V.bucket && H !== 'russia' && H !== 'china') { put(V.bucket[0] + 0.3, G('thrdn'), 1, Math.max(0, at('maxq') - V.bucket[0] - 0.3 - dur(G('thrdn')))); put(V.bucket[1] + 0.4, G('thrup'), 1, 4); }
  if (space > sep0 + 6 || sep0 > 1e8) put(space, G('space'), 2, 3);
  // ---- each control room in its own words; anything not mentioned here is called in plain ones below
  const say = (t: number, id: string, late = 9) => { if (ok && t > 0) put(t, id, 2, late); };
  if (H === 'falcon') {
    const heavy = V.id === 'falconheavy', crew = people && V.id === 'crewdragon', meco = at('cut0'); say(26, P('p1')); say(40, G('pwr')); if (crew) { put(68, [P('dc1'), P('dw1')], 2, 14); put(meco + 0.6, [P('meco'), P('dw2')], 0, 1.5); done.add('cut0'); put(upper + 30, [P('dc3'), P('dw3')], 2, 25); put(seco + 5, [P('dc4'), P('dw4')], 1, 9); }
    say(meco - 42, P('chill')); on('beco', P('hbeco')); on('strapsep0', P('hsep')); if (heavy) on('cut0', P('hcc')); else on('cut0', P('meco'), 0.4); on('ses1', P('ses'), 0.6); on('fairing', G(ok ? 'fair' : 'fair0'), 0.5);
    on('s1bb', P('bb')); on('s1bbx', P('bbx')); if (on('side0bb', P('hbb'))) done.add('side1bb'); if (on('side0bbx', P('bbx'))) done.add('side1bbx'); if (on('side0en', P('hen'))) done.add('side1en'); if (on('side0lb', P('hlb'), 0.4)) done.add('side1lb'); if (on('side0ld', P('hland'), 1.4)) done.add('side1ld');
    const e = ev('s1en'), l = ev('s1lb'), d = ev('s1ld'); if (e) { on('s1en', P('en'), 0.4); put(endOf(e) + 0.4, P('enx'), 0, 3); if (d) { put(d.t - 48, P('fts'), 2, 12); put(slowing('s1', e.t, d.t), P('trans'), 1, 4); } } if (l && d) { on('s1lb', P('lb'), 0.4); put(d.t - 6.5, P('legs'), 1, 2); on('s1ld', P('land'), 1.2, 0, 5); }
    say(upper + 14, P('both')); say(upper + 62, P('p2')); if (/^(cape|wallops)$/.test(m.site)) say(Math.min(seco - 60, 330), P('ber'), 30); say(seco - 26, P('term'), 8); on('seco', P('seco'), 0.4); if (ok) put(seco + 3.2, G('orbit'), crew ? 2 : 1, 5); on('rel', P(V.id === 'crewdragon' ? 'ddep' : 'dep'), 1.2); if (V.id === 'crewdragon') say(at('rel') + 44, P('dnose'));
  } else if (H === 'starship') {
    const meco = at('cut0'), b = 'booster'; say(24, P('avi')); say(meco - 13, P('hot'), 4); on('cut0', P('meco'), 0.3); on('sep0', P('sep'), 0.7); on(b + 'bb', P('bb'), 0.6); on(b + 'bbx', P('bbx'), 0.4); const lb = ev(b + 'lb'), ld = ev(b + 'ld'); if (/Caught|caught|catch/.test(m.outcome ?? '') || ld) say(at(b + 'bbx') + 4, P('tgo'), 14); say(sep0 + 14, P('six')); say(at(b + 'bbx') + 22, P('both')); say(at(b + 'bbx') + 70, P('p2'), 20);
    if (lb && ld) { put(slowing(b, at(b + 'bbx'), ld.t), P('trans'), 1, 4); on(b + 'lb', P('lb'), 0.3); on(b + 'ld', P('catch'), 1.2, 0, 4); } on('seco', P('seco'), 0.4); const oib = ev(/^Orbit insertion burn/); if (ok) put(seco + 3, oib || !m.back ? P('traj') : G('orbit'), 1, 6);
    if (oib) { on(oib.id, P('oib'), 0.4); put(endOf(oib) + 0.6, P('oibx'), 0, 4); } const d0 = ev(/^Satellite deployment starts/), d1 = ev(/^Deployment complete/); if (d0) { put(d0.t - 9, P('door'), 1, 4); on(d0.id, P('dep'), 0.8); } if (d1) on(d1.id, P('depx'), 0.8);
    if (m.back) { on('deorbit', P('deo'), 0.4); put(m.back.deorbit + m.back.dur + 0.6, P('deox'), 0, 4); on('entry', P('entry'), 0.3); const en = at('entry'), fl = at('flip'), hot = (() => { let best = 0, tb = en; for (let t = en; t < fl; t += 10) { const s = S(t), q = Math.sqrt(s.rho) * s.speed ** 3; if (q > best) { best = q; tb = t; } } return tb; })(); say(first(s => s.alt < 88e3 && s.vr < 0, en, fl, 2), P('plasma'), 40); say(hot + 70, P('heat'), 60); say(hot + 190, P('flaps'), 60); put(slowing('', hot, fl), P('strans'), 1, 6); put(fl - 14, P('sgo'), 1, 6); on('flip', P('flip'), 0.2); put(fl + 4.2, P('slb'), 0, 2); on('shipcatch', P('scatch'), 1.2, 0, 4); }
  } else if (H === 'sls') {
    say(32, P('four')); on('fairing', P('sm')); on('les', P('las'), 0.8, 0, 6); if (people) put(230, [P('c2'), P('w2')], 2, 30); say(330, G('core'), 30); on('seco', P('corex'), 0.3); if (ok) put(seco + 3, G('traj'), 1, 5); on('sepcore', P('csep')); on(/^Solar wings unfold/, P('wing'), 0.6); put(at(/^Solar wings unfold/) + 34, P('wingx'), 1, 6); for (const [r, k] of [[/^Perigee raise/, 'prm'], [/^Apogee raise/, 'arb']] as const) { const e = ev(r); if (e) { on(e.id, P(k), 0.4); put(endOf(e) + 0.5, G('burnx'), 0, 4); } } on('rel', P('orion'), 1.2);
  } else if (H === 'shuttle') {
    say(200, G('pwr'), 20); on('seco', G('meco'), 0.4); if (ok) put(seco + 3, G('traj'), 1, 5); put(262, [P('neg'), P('negw')], 1, 12); put(370, [P('ptm'), P('ptmw')], 1, 16); on('sepcore', P('et'), 0.8); const o = ev(/^OMS-1/); if (o) { on(o.id, P('oms'), 0.4); put(endOf(o) + 0.5, P('omsx'), 0, 4); say(endOf(o) + 5, G('orbit')); }
  } else if (H === 'apollo') {
    const T = m.times ?? {}; if (people) put(108, [P('c2g'), P('w2g')], 2, 9); if (T.ceco) put(T.ceco + 0.2, people ? [P('ib'), P('ibc')] : P('ib'), 0, 1); on('cut0', solo > 2 ? P('ob') : G('c1'), 0.2); if (people) on('sep0', P('stg'), 0.3); on('ses1', solo > 2 ? P('s2i') : P('s4i'), 0.6); if (people) { put(upper + 4, solo > 2 ? P('s2t') : P('s4t'), 1, 6); on('les', [P('tj'), P('tjc')], 0.6, 1, 6); say(250, P('conv'), 20); }
    if (T.ceco2) put(T.ceco2 + 0.2, people ? [P('ib'), P('ibc')] : P('ib'), 0, 1); on('cut1', P('s2c'), 0.2); if (people) on('sep1', P('stg'), 0.4, 1, 1.5); on('ses2', P('s4i'), 0.6); if (people && solo > 2) put(at('ses2') + 5, P('s4t'), 1, 6); on('seco', people ? P('s4c') : G('cut'), 0.3); put(seco + 4, people ? [P('orb'), P('orbw')] : G('orbit'), 1, 8);
    const tli = ev(/^Translunar/); if (tli) { if (people) put(tli.t - 62, [P('tgo'), P('tgow')], 1, 10); on(tli.id, people ? P('tliw') : G('tli'), 1); if (people) say(tli.t + 40, G('tli'), 30); put(endOf(tli) + 0.4, people ? [P('tlixw'), P('tlic')] : G('tlix'), 0, 3); if (people) put(endOf(tli) + 7, G('tlix'), 1, 6); } on('rel', people ? P('relw') : G('dep'), 0.8);
  } else if (H === 'capsule') {
    say(36, P('cab')); put(105, [P('c2g'), P('w2g')], 2, 9); if (V.id === 'atlasd') { on('strapsep0', G('beco'), 0.3); on('les', P('twr'), 0.8); on('seco', P('sus'), 0.3); } else { on('seco', G('c2'), 0.3); say(upper + 40, P('c2g'), 20); } put(seco + 4, [P('orb'), P('orbw')], 1, 8); on('rel', P('cap'), 0.9);
  } else if (H === 'ula') {
    const cen = V.id === 'atlas5' || V.id === 'vulcan'; say(34, G('p1')); on('strapsep0', V.straps?.[0].eng[0].fuel === 'solid' ? P('srb') : G(ok ? 'strap' : 'strap0'), 0.6); on('beco', G('beco'), 0.3); on('cut0', cen ? P('beco') : G('c1'), 0.3); on('sep0', ok ? P('sep') : G('sep0')); on('ses1', P(cen ? 'mes' : 'mesd'), 0.6); on('fairing', ok ? P('fair') : G('fair0'), 0.7); say(upper + 24, P('rates'), 20); if (cen) say(upper + 80, P('cen'), 30); on('seco', cen ? P('meco') : G('cut'), 0.4); if (ok) put(seco + 3.4, G('orbit'), 1, 6); const b = ev(/^Second (\w+ )?burn/); if (b) { on(b.id, cen ? P('mes2') : G('burn'), 0.6); put(endOf(b) + 0.5, G('burnx'), 0, 4); }
  } else if (H === 'blue') {
    say(30, G('pc')); on('cut0', P('meco'), 0.4); on('ses1', P('ses'), 0.6); say(upper + 14, P('both')); const e = ev('s1en'), l = ev('s1lb'), d = ev('s1ld'); if (e) { on('s1en', P('en'), 0.4); put(endOf(e) + 0.4, P('enx'), 0, 3); if (d) put(slowing('s1', e.t, d.t), P('trans'), 1, 4); } if (l && d) { on('s1lb', P('lb'), 0.4); on('s1ld', P('land'), 1.3, 0, 5); } on('seco', P('seco'), 0.4); if (ok) put(seco + 3, G('orbit'), 1, 6);
  } else if (H === 'electron') say(upper + 150, P('swap'), 40);
  else if (H === 'europe') {
    const big = /^ariane[56]$/.test(V.id); say(20, P('par')); say(42, P('prop')); say(92, P('par')); if (big) { on('strapsep0', P('eap')); on('cut0', P('epc'), 0.4); on('sep0', P('sep'), 0.7); on('ses1', P('up'), 0.6); on('cut1', P('cut'), 0.4); on('seco', P('cut'), 0.4); } on('fairing', P('fair')); say(260, P('prop'), 30); say(390, P('natal'), 40); say(upper + 110, P('par'), 40); say(upper + 300, P('prop'), 60); if (ok) put(Math.max(seco, at('cut1') < 1e8 ? at('cut1') : 0) + 4, G('orbit'), 1, 6); on('rel', P('dep'), 1.2);
  } else if (H === 'russia') {
    for (const [t, k] of [[10, 's10'], [20, 's20'], [40, 's40'], [80, 's80'], [100, 's100'], [200, 's200'], [400, 's400'], [500, 's500']] as const) if (t < seco - 8) say(t, P(k), 3); if (people) say(236, P('crew'), 40); on('strapsep0', P('strap')); on('les', P('les')); on('fairing', P('fair')); if (V.id === 'soyuz') { on('cut0', G('cc'), 0.3, 1, 0.6); on('sep0', P('third'), 0.5); } on('seco', P('cut'), 0.4); on('rel', P('rel'), 0.8); say(at('rel') + 40, P('wing'));
  } else if (H === 'china') {
    const st = ({ wenchang: 'wc', jiuquan: 'jq', xichang: 'xc', taiyuan: 'ty' } as Record<string, string>)[m.site]; say(30, P(st ?? 'tn')); say(94, P('fly')); on('strapsep0', P('strap')); on('fairing', P('fair')); on('sep0', P('s12')); on('sep1', P('s23')); say(upper + 60, P('tn'), 30); say(upper + 200, P('fly'), 40); on('rel', P('dep'), 0.9); if (!FLAT.test(`${m.name} ${m.payloadName ?? ''}`)) say(at('rel') + 38, P('wing'), 12); say(at('rel') + 62, P('win'), 20);
  } else if (H === 'india' && V.id === 'lvm3') { say(16, P('s200')); on('coreign', P('l110')); on('strapsep0', P('ssep')); say(at('strapsep0') + 24, P('l110n')); on('fairing', P('hs')); on('cut0', P('l110x'), 0.3); on('sep0', P('lsep'), 0.5); on('ses1', P('c25'), 0.6); say(upper + 40, P('c25n'), 30); say(upper + 260, P('c25n'), 60); on('seco', P('c25x'), 0.4); if (ok) put(seco + 3.4, G('orbit'), 1, 6); on('rel', P(m.id === 'chandrayaan-3' ? 'ch3' : 'dep'), 1); }
  else if (H === 'india') { say(18, P('ps1')); on('sep0', P('ps1x')); on('ses1', P('ps2'), 0.5, 0, 4); say(upper + 40, P('ps2n'), 20); on('fairing', P('hs')); on('sep1', P('ps2x')); on('ses2', P('ps3'), 0.5, 0, 4); on('sep2', P('ps3x')); on('ses3', P('ps4'), 0.5, 0, 4); on('seco', P('ps4x'), 0.4); on('rel', P('dep'), 1); }
  else if (H === 'japan') { if (V.id !== 'mu5') { on('strapsep0', P('srb')); on('cut0', P('meco'), 0.3); on('sep0', P('s12')); on('ses1', P('ses'), 0.6); on('seco', P('seco'), 0.4); } on('fairing', P('fair')); on('rel', P('dep'), 1); }
  // ---- plain words for whatever happened and was not called yet
  for (const e of f.events) {
    if (done.has(e.id)) continue; const k = e.id, n = +(k.match(/^(?:cut|sep|ses)(\d)$/)?.[1] ?? -1);
    if (k.startsWith('cut')) put(e.t + 0.3, G(e.name === 'MECO' ? 'meco' : V.straps && n === 0 ? 'cc' : (solid(n) ? 'b' : 'c') + (n + 1)), 0); else if (/^sep\d/.test(k)) put(e.t + 0.6, G(bad ? 'sep0' : solo > 2 ? 's' + (n + 1) : 'sep'), 0); else if (k.startsWith('ses')) { put(e.t + 0.6, G('i' + (n + 1)), 0, 3); if (n === 1 && ok) put(e.t + 16, G('run2'), 2, 12); }
    else if (k.startsWith('strapsep')) put(e.t + 0.5, G(ok ? 'strap' : 'strap0'), 0); else if (k === 'beco') put(e.t + 0.3, G('beco'), 0); else if (k === 'coreign') put(e.t + 0.5, G('coreign'), 0); else if (k === 'fairing') put(e.t + 0.6, G(ok ? 'fair' : 'fair0'), 0); else if (k === 'les') put(e.t + 0.6, G('les'), 0); else if (k === 'seco') { const w = e.name === 'MECO' ? 'meco' : solo > 3 && !solid(3) ? 'c4' : solo === 3 && !solid(2) ? 'c3' : solo === 2 && !solid(1) ? 'c2' : 'cut'; put(e.t + 0.4, G(w), 0); }
    else if (k.startsWith('burn')) { const moon = /^Translunar/.test(e.name); put(e.t + 0.6, G(moon ? 'tli' : 'burn'), 0); put(endOf(e) + 0.5, G(moon ? 'tlix' : 'burnx'), 0, 4); } else if (k === 'rel' && ok) put(e.t + 1, G('dep'), 0);
  }
  if (ok && !want.some(w => /orbit$|\.traj$|\.orb$|\.dc4$/.test(w.ids[0]) && Math.abs(w.t - seco) < 12) && H !== 'russia') put(seco + 3.4, G('orbit'), 1, 6);
  // ---- something now and then in the long quiet stretches
  if (ok) {
    if (H === 'plain' || H === 'electron' || H === 'japan') { say(24, G('p1')); say(46, G('pwr')); } if (H !== 'russia' && H !== 'europe') { say(98, G('traj'), 20); for (const [d, k] of [[36, 'track'], [105, 'p2'], [190, 'tlm'], [290, 'traj'], [400, 'ok'], [520, 'p2'], [640, 'track']] as const) if (upper + d < seco - 30 && !(k === 'p2' && (H === 'falcon' || H === 'starship')) && !(k === 'ok' && people)) say(upper + d, G(k === 'p2' && sep0 > 1e8 ? 'pc' : k), 40); if (seco - upper > 200 && H !== 'falcon') say(seco - 24, G('term'), 6); }
    const read = (list: number[], pre: string, of: (s: State) => number) => { for (const x of list) { const t = first(s => of(s) >= x, 8, seco - 4); if (t < 1e8) put(t, G(pre + x), 3, 0.6); } }; read(ALTS, 'a', s => s.alt / 1000); read(SPEEDS, 'v', s => s.speed * 3.6 / 1000); read(DOWNS, 'd', s => s.down / 1000);
    const rel = at('rel'), wings = !V.capsule && !FLAT.test(`${m.name} ${m.payloadName ?? ''}`) && (m.payload ?? 0) > 0.15 && new Date(m.t0 * 1000).getUTCFullYear() > 1964; if (rel < 1e8 && wings && H !== 'china' && H !== 'russia') say(rel + 42, G('wings')); if (rel < 1e8 && H !== 'china') say(rel + (V.capsule ? 84 : 66), G('bye'), 60);
  }
  // ---- when something blows up, nobody goes on reading from the plan
  for (const q of f.booms ?? []) { const all = f.bodies.find(b => b.id === q.wreck)?.main; if (all) for (let i = want.length - 1; i >= 0; i--) if (want[i].t > q.t - 0.4) want.splice(i, 1); else want[i].late = Math.min(want[i].late, q.t - 0.4 - want[i].t); if (!all) put(q.t + 0.9, G('ftsb'), 0, 3); else if (q.real) { put(q.t + 1.2, G('los'), 0, 3); put(q.t + 4.4, G('gone'), 0, 4); put(q.t + 9.5, G('save'), 0, 4); } else { put(q.t + 0.9, G('fts'), 0, 3); put(q.t + 7, G('save'), 0, 4); } }
  // ---- fit it all together: no two people talk at once
  const placed: { a: number; b: number; pri: number }[] = [], out: Cue[] = [], ROOM = [0.22, 0.45, 2.6, 6.5];
  for (const w of [...want].sort((a, b) => a.pri - b.pri || a.t - b.t)) {
    const len = w.ids.reduce((s, id) => s + dur(id), 0) + (w.ids.length - 1) * 0.55, r = ROOM[w.pri]; let t = w.t; const end = w.t + w.late + 1e-6; let fits = false;
    for (let n = 0; n < 60 && t <= end; n++) { const hit = placed.filter(q => t < q.b + (q.pri === 0 && w.pri === 0 ? 0.08 : r) && t + len > q.a - (q.pri === 0 && w.pri === 0 ? 0.08 : r)); if (!hit.length) { fits = true; break; } t = Math.max(...hit.map(q => q.b + (q.pri === 0 && w.pri === 0 ? 0.08 : r))) + 1e-3; }
    if (!fits || t > f.tEnd - 1) continue; placed.push({ a: t, b: t + len, pri: w.pri }); for (const id of w.ids) { out.push({ t, id, d: dur(id), p: w.pri }); t += dur(id) + 0.55; }
  }
  const down = out.some(c => c.id.endsWith('.thrdn')); return out.filter(c => down || !c.id.endsWith('.thrup')).sort((a, b) => a.t - b.t);
}
