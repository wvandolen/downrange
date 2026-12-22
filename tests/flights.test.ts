// Flies things and checks that they behave: known missions keep to their real timetable, and the archive as a whole gets off the ground.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { MISSIONS } from '../src/data/missions';
import { loadLog, missionOfRow, missionOfUp, modelFor, UPCOMING } from '../src/app/archive';
import { prepare } from '../src/app/load';
import { air, moonPos, sunDir, latOf, len } from '../src/sim/earth';
import { stateAt } from '../src/sim/fly';
(globalThis as any).fetch = async (u: string) => ({ json: async () => JSON.parse(fs.readFileSync(u, 'utf8')) });

test('standard atmosphere', () => { assert.ok(Math.abs(air(0).p - 101325) < 1); assert.ok(Math.abs(air(11000).T - 216.65) < 0.6); assert.ok(Math.abs(air(20000).p / 5529 - 1) < 0.02); });
test('sun and moon', () => { assert.ok(Math.abs(latOf(sunDir(Date.parse('2026-06-21T12:00:00Z') / 1000)) - 23.44) < 0.05); assert.ok(Math.abs(latOf(sunDir(Date.parse('2026-12-21T12:00:00Z') / 1000)) + 23.44) < 0.05); const d = len(moonPos(Date.parse('2026-04-01T22:35:12Z') / 1000)) / 1000; assert.ok(d > 356000 && d < 407000); });
for (const m of MISSIONS) test(`${m.name} keeps to its timetable`, () => {
  const f = prepare(m); assert.ok(f.ok, 'did not reach the planned orbit'); const loose: Record<string, number> = { maxq: 22, seco: 5.5 };
  for (const e of f.events) { if (e.actual == null) continue; const back = f.bodies.some(b => !b.main && b.id === e.body) || (m.back && e.t > m.back.deorbit), lim = loose[e.id] ?? (back ? 45 : 3.2); assert.ok(Math.abs(e.t - e.actual) <= lim, `${e.name}: ${e.t.toFixed(1)} s here, ${e.actual} s for real`); }
  for (const b of f.bodies) for (const t of [b.t0, (b.t0 + b.t1) / 2, b.t1]) { const s = stateAt(b, t); assert.ok([...s.p, ...s.v, ...s.ax, s.m, s.speed].every(Number.isFinite), `${b.name} at ${t}`); assert.ok(s.alt > -50, `${b.name} is underground at ${t}`); }
});
test('the schedule can be flown', () => { for (const u of UPCOMING) assert.ok(prepare(missionOfUp(u)).ok, u.name); });
test('a slice of the archive can be flown', async () => {
  const log = await loadLog('public/data/launches.json'), seen = new Map<string, any>(); assert.ok(log.rows.length > 7000); for (const r of log.rows) { const k = modelFor(r.rocket, r.family, r.name)[0] + r.site.id; if (!seen.has(k)) seen.set(k, r); }
  let ok = 0; const bad: string[] = []; for (const r of seen.values()) { const f = prepare(missionOfRow(r)); if (f.ok) ok++; else bad.push(`${r.tag} ${r.rocket}`); } assert.ok(ok / seen.size > 0.95, `${ok} of ${seen.size}: ${bad.join(', ')}`);
});
