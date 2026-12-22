// Developer bench: draws one still from any place, height and time. Used for the screenshot checks.
import * as THREE from 'three';
import { Engine, QUALITY } from '../gfx/engine';
import { buildModel } from '../gfx/models';
import { VMAP } from '../data/vehicles';
import sites from '../data/sites.json';
import { FlightView } from '../gfx/flightview';
import { EXTRA, defaultExtra } from '../gfx/pads';
import { MISSIONS } from '../data/missions';
import { padOf, prepare, SMAP } from '../app/load';
import { add, enu, mul, norm, R, upAt, V3, sub } from '../sim/earth';
const P = new URLSearchParams(location.search), n = (k: string, d: number) => P.has(k) ? +P.get(k)! : d;
const W = n('w', 960), H = n('h', 540), c = document.getElementById('c') as HTMLCanvasElement; c.style.width = W + 'px'; c.style.height = H + 'px';
const q = { ...QUALITY[P.get('q') ?? 'medium'], scale: 1, maxDpr: 1 }; const e = new Engine(c, q);
(async () => {
  const t0 = performance.now(); await e.loadTextures('/'); await e.loadStars('/data/stars.json');
  if (P.has('m')) { // a moment in a mission
    const m = MISSIONS.find(x => x.id === P.get('m'))!, st = SMAP[m.site], pd = padOf(m), coast = await (await fetch(`/data/coast/${st.id}.json`)).json(); const ex = EXTRA[st.id] ?? defaultExtra(); e.setSite(st.lat, st.lon, st.terrain, coast, ex); e.resize(W, H, 1); e.u.uCov.value = n('cov', m.cov ?? 0.25); e.u.uCirrus.value = m.cirrus ?? 0.35; e.ev = n('ev', 0); void pd;
    const t1 = performance.now(), f = prepare(m), t2 = performance.now(), L = new THREE.TextureLoader(), tx = await Promise.all(['a', 'b', 'd'].map(k => L.loadAsync(`/tex/puff_${k}.webp`))); const fv = new FlightView(e, f, tx), T = n('T', 5); const sh = { ...fv.shotAt(T) }; for (const k of ['az', 'el', 'd', 'fov', 'pad'] as const) if (P.has(k)) (sh as any)[k] = n(k, 0); if (P.has('mode')) sh.mode = P.get('mode') as any; if (P.has('focus')) sh.focus = P.get('focus')!; if (P.has('look')) sh.look = P.get('look') as any;
    const v = fv.viewFor(sh, T, m.t0 + T, W / H); e.setView(v, T); fv.update(T, v); e.setView(v, T); fv.update(T, v); e.render(); e.renderer.getContext().finish(); const q = fv.focusState; document.title = `ready ${Math.round(performance.now() - t0)} sim ${Math.round(t2 - t1)} ${sh.mode} ${sh.focus} fov ${v.fov.toFixed(1)} alt ${(q.alt / 1000).toFixed(1)} v ${(q.speed * 3.6).toFixed(0)} puffs ${fv.smoke.n} tris ${e.renderer.info.render.triangles} exp ${e.exposure.toFixed(2)}`; (window as any).ready = 1; (window as any).__e = e; return;
  }
  const s: any = sites.find(x => x.id === (P.get('site') ?? 'starbase'))!;
  const coast = await (await fetch(`/data/coast/${s.id}.json`)).json(); e.setSite(s.lat, s.lon, s.terrain, coast); e.resize(W, H, 1);
  const up = upAt(n('lat', s.lat), n('lon', s.lon)), f = enu(up), az = n('az', 90) * Math.PI / 180, el = n('el', 0) * Math.PI / 180;
  const dirOf = (a: number, l: number) => norm(add(mul(add(mul(f.n, Math.cos(a)), f.e, Math.sin(a)), Math.cos(l)), up, Math.sin(l)));
  let pos: V3 = add(add(mul(up, R + n('alt', 0.1) * 1000), f.e, n('x', 0) * 1000), f.n, n('y', 0) * 1000), fwd = dirOf(az, el);
  e.u.uCov.value = n('cov', 0.3); e.u.uCirrus.value = n('cir', 0.35); e.cloudsOn = P.get('cl') !== '0'; e.ev = n('ev', 0); const unix = Date.parse(P.get('t') ?? '2026-12-21T21:13:00Z') / 1000;
  if (P.has('v')) { // a rocket, seen from `d` rocket-lengths away
    const v = VMAP[P.get('v')!], m = buildModel(v), base = mul(up, R + n('h0', 6)), y0 = n('y0', 0), y1 = n('y1', v.height), mid = add(base, up, (y0 + y1) / 2), d = (y1 - y0) * n('d', 2.4); pos = add(mid, dirOf(az, el), -d); fwd = norm(sub(mid, pos)); const root = new THREE.Group();
    const fr = P.has('fair') || true; for (const [k, g] of Object.entries(m.parts)) { root.add(g); void fr; void k; } const X = mul(f.e, -1), Z = f.n; root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...X), new THREE.Vector3(...up), new THREE.Vector3(...Z))); if (P.has('roll')) root.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), n('roll', 0) * Math.PI / 180));
    root.position.set(...sub(base, pos)); e.scene.add(root); e.setView({ pos, fwd, up, fov: n('fov', 26), unix, near: 0.5 }, 10); e.focusLight(sub(mid, pos), v.height * 0.62);
  } else e.setView({ pos, fwd, up, fov: n('fov', 45), unix }, 10);
  e.render(); e.renderer.getContext().finish(); document.title = 'ready ' + Math.round(performance.now() - t0) + ' tris ' + e.renderer.info.render.triangles; (window as any).ready = 1;
})().catch(x => { document.title = 'error ' + x.message; console.error(x.stack); });
