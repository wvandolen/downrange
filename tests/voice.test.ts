import assert from 'node:assert/strict'; import fs from 'node:fs'; import { test } from 'node:test';
import { MISSIONS } from '../src/data/missions'; import { UPCOMING } from '../src/data/upcoming'; import { missionOfUp, loadLog, missionOfRow } from '../src/app/archive'; import { prepare, SMAP } from '../src/app/load';
import { crewed, script } from '../src/audio/script'; import { line, PACKS } from '../src/audio/lines'; import type { Mission } from '../src/sim/types';
const J = JSON.parse(fs.readFileSync('public/sound/voice.json', 'utf8')) as Record<string, Record<string, [number, number, number]>>, dur = (id: string) => { const [p, k] = id.split('.'); return J[p][k][2]; };
const calls = (m: Mission) => { const f = prepare(m); return { f, c: script(f, SMAP[m.site].country, dur) }; };
const okay = (m: Mission) => { const { f, c } = calls(m); for (let i = 0; i < c.length; i++) { assert.ok(line(c[i].id).show.length > 0); if (i) assert.ok(c[i].t >= c[i - 1].t + c[i - 1].d - 1e-6, `${m.name}: "${line(c[i - 1].id).show}" runs into "${line(c[i].id).show}" at ${c[i].t.toFixed(1)}`); } return { f, c }; };
test('every line is recorded, and the recordings are whole', () => {
  for (const p in PACKS) { const size = fs.statSync(`public/sound/voice-${p}.mp3`).size, T = J[p]; let end = 0; for (const k in PACKS[p].lines) { const r = T[k]; assert.ok(r, `${p}.${k} was never recorded`); assert.equal(r[0], end); end += r[1]; assert.ok(r[2] > 0.25 && r[2] < 6, `${p}.${k} lasts ${r[2]} s`); } assert.equal(end, size, p); }
});
test('mission control says the right thing at the right time', () => {
  const near = (m: Mission, what: RegExp, ev: string, within = 3.5) => { const { f, c } = okay(m), e = f.events.find(e => e.id === ev)!, q = c.filter(x => what.test(line(x.id).show)).map(x => x.t - e.t); assert.ok(q.some(d => d > -0.2 && d < within), `${m.name}: nobody called ${ev} (${q})`); };
  for (const m of MISSIONS) { const { f } = okay(m); near(m, /lift-?off/i, 'liftoff', 3); near(m, /max q/i, 'maxq'); for (const e of f.events) if (/^(cut0|sep\d|strapsep|seco|rel|fairing)/.test(e.id)) near(m, /cut-?off|shut-?off|shutdown|burnout|MECO|SECO|separat|jettison|staging|away|panels|contact|landed|deployment|installed|Stag/i, e.id, 8); }
  const s = calls(MISSIONS.find(m => m.id === 'starship-16')!).c, t = (id: string) => s.find(c => c.id === id)!.t; for (let n = 10; n > 0; n--) assert.equal(t('a.n' + n), -n); assert.ok(t('starship.catch') > 388 && t('starship.catch') < 393);
});
test('the whole schedule has a call sheet without two people talking at once', () => { for (const u of UPCOMING) okay(missionOfUp(u)); });
test('failed flights get no congratulations, and Challenger gets silence', async () => {
  const keep = globalThis.fetch; globalThis.fetch = (async () => ({ json: async () => JSON.parse(fs.readFileSync('public/data/launches.json', 'utf8')) })) as never; const log = await loadLog('x'); globalThis.fetch = keep; const lost = log.rows.filter(r => !r.ok); assert.ok(lost.length > 300);
  for (let i = 0; i < lost.length; i += 23) { const { c } = okay(missionOfRow(lost[i])); for (const q of c) assert.doesNotMatch(line(q.id).show, /nominal|normal|congrat|success|confirmed|good/i, `${lost[i].name}: ${line(q.id).show}`); }
  for (const tag of ['1986-F01', '2003-003', '1971-053', '1967-037']) assert.equal(calls(missionOfRow(log.rows.find(r => r.tag === tag)!)).c.length, 0, tag);
  assert.ok(crewed(missionOfRow(log.rows.find(r => r.tag === '1983-059')!))); assert.ok(!crewed(missionOfRow(log.rows.find(r => r.tag === '2019-055')!))); const crew = log.rows.filter(r => crewed(missionOfRow(r))).length; assert.ok(crew > 345 && crew < 385, `${crew} crewed flights`);
  for (let i = 5; i < log.rows.length; i += 211) okay(missionOfRow(log.rows[i]));
});
