// Things that open up or let go once the engines are off: solar wings, nose caps, stacks of satellites, and the slot in Starship's side. All of it is a function of mission time.
import * as THREE from 'three';
import { Kit } from './build';
import type { HeatU } from './mats';
import { clamp, smooth } from '../sim/earth';
/** Something that turns from `shut` to `open`; `k` says when its turn comes. */
export interface Hinge { o: THREE.Object3D; ax: 'x' | 'y' | 'z'; shut: number; open: number; k: number; what: 'wing' | 'nose' }
/** A satellite in a stack: where it sits and which way it drifts. */
export interface Plate { o: THREE.Object3D; at: THREE.Vector3; go: THREE.Vector3; turn: number }
const D = Math.PI / 180, h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** A solar panel that starts at its hinge and runs along +x. `flat` lays its width along z instead of y. */
function panel(h: HeatU | null, L: number, H: number, flat: boolean) {
  const k = new Kit(h, 8), t = Math.max(0.018, L * 0.012); k.box(L / 2, 0, 0, L * 0.97, H, t, 'solar'); for (const y of [-H / 2, H / 2]) k.bar([L * 0.01, y, 0], [L * 0.99, y, 0], t * 1.8, 'bare'); const n = Math.max(2, Math.min(7, Math.round(H / (L * 0.36)))); for (let i = 1; i < n; i++) k.bar([L * 0.02, -H / 2 + H * i / n, 0], [L * 0.98, -H / 2 + H * i / n, 0], t * 1.3, 'grey'); k.bar([L / 2, -H / 2, 0], [L / 2, H / 2, 0], t * 1.3, 'grey'); const g = k.build('panel'); if (flat) g.rotation.x = Math.PI / 2; return g;
}
/** An accordion of `n` panels. It opens along the +x of its base; shut, it lies folded against the side of the craft. */
export function wing(out: Hinge[], on: THREE.Object3D, h: HeatU | null, at: [number, number, number], turn: number, L: number, H: number, n: number, up = false, k0 = 0) {
  const base = new THREE.Group(); base.position.set(...at); base.rotation.y = turn; on.add(base); let p: THREE.Object3D = base; const ax = up ? 'z' : 'y';
  for (let i = 0; i < n; i++) { const q = new THREE.Group(); if (i) q.position.x = L; if (up) q.position.y = i ? 0.035 * (i % 2 ? 1 : -1) : 0; else q.position.z = i ? 0.035 * (i % 2 ? 1 : -1) : 0; q.add(panel(h, L, H, up)); p.add(q); p = q; out.push({ o: q, ax, shut: i ? (i % 2 ? -1 : 1) * 179 * D : 90 * D, open: 0, k: k0 + i, what: 'wing' }); }
}
export function swing(hs: Hinge[], what: Hinge['what'], t0: number, t: number) { for (const h of hs) if (h.what === what) { const a = t0 + h.k * (what === 'wing' ? 4.5 : 0), q = smooth(a, a + (what === 'wing' ? 8 : 14), t); h.o.rotation[h.ax] = h.shut + (h.open - h.shut) * q; } }
/** Flat satellites packed face to face, the way constellation launches carry them. */
export function stack(on: THREE.Object3D, h: HeatU | null, y: number, r: number, H: number): Plate[] {
  const o: Plate[] = [], T = Math.max(0.14, H / 14 * 0.72), n = Math.floor(H / (T * 1.38)), W = r * 0.92, L = r * 1.62; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const k = new Kit(h, 8); k.box(0, 0, 0, W, T, L, i % 2 ? 'dark' : 'grey'); k.box(0, T * 0.52, 0, W * 0.9, 0.02, L * 0.92, 'solar'); for (const z of [-L / 2, L / 2]) k.bar([-W / 2, 0, z], [W / 2, 0, z], T * 0.4, 'bare'); const g = k.build('sat'), at = new THREE.Vector3(s * W * 0.53, y + (i + 0.5) * T * 1.38, 0); g.position.copy(at); on.add(g); const j = i * 2 + (s > 0 ? 1 : 0); o.push({ o: g, at, go: new THREE.Vector3(s * (0.018 + 0.03 * h1(j)), (i - n / 2) * 0.017 + 0.02 * (h1(j * 3.1) - 0.5), 0.05 * (h1(j * 7.7) - 0.5)), turn: (h1(j * 5.3) - 0.5) * 0.02 }); } return o;
}
export function drift(ps: Plate[], age: number) { const a = Math.max(0, age); for (const p of ps) { p.o.position.copy(p.at).addScaledVector(p.go, a * (0.25 + 0.75 * smooth(0, 14, a))); p.o.rotation.set(0, p.turn * a, p.turn * 0.6 * a); } }
/** Starship's dispenser: a slot in the hull and satellites that leave through it one by one. */
export class Dispenser {
  g = new THREE.Group(); private door: THREE.Mesh | THREE.Group; private body: THREE.InstancedMesh[] = []; private wing: THREE.InstancedMesh[] = []; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private p = new THREE.Vector3(); private one = new THREE.Vector3(1, 1, 1); private y: number;
  constructor(private n: number, private t0: number, private t1: number, R: number, y: number, ang: number) {
    this.y = y; this.g.rotation.y = -ang; const k = new Kit(null, 8); k.lathe([[R + 0.02, y - 0.6], [R + 0.02, y + 0.6]], 'black', 0, 0, undefined, 72, -48 * D, 48 * D); this.g.add(k.build('slot')); const d = new Kit(null, 8); d.lathe([[R + 0.03, y - 0.68], [R + 0.09, y - 0.66], [R + 0.09, y + 0.66], [R + 0.03, y + 0.68]], 'steel', 0, 0, undefined, 72, -50 * D, 50 * D); this.door = d.build('door'); this.g.add(this.door);
    const inst = (f: (k: Kit) => void, to: THREE.InstancedMesh[]) => { const q = new Kit(null, 8); f(q); for (const c of q.build('x').children as THREE.Mesh[]) { const im = new THREE.InstancedMesh(c.geometry, c.material as THREE.Material, n); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; to.push(im); this.g.add(im); } };
    inst(k => { k.box(0, 0, 0, 3.4, 0.42, 6.6, 'grey'); k.box(0, 0.23, 0, 3.2, 0.04, 6.4, 'dark'); k.box(0, -0.23, 0, 2.6, 0.05, 5.4, 'white'); for (const z of [-2.2, 2.2]) k.cyl(-0.3, -0.24, 0.5, 'offwhite', 0.5, 0, z, true, 16); }, this.body); inst(k => { k.box(0, 0, 0.5, 3.2, 0.04, 1, 'solar'); k.bar([-1.6, 0, 0], [-1.6, 0, 1], 0.05, 'bare'); k.bar([1.6, 0, 0], [1.6, 0, 1], 0.05, 'bare'); }, this.wing);
  }
  update(t: number) {
    const { n, t0, t1 } = this, open = smooth(t0 - 24, t0 - 8, t) * (1 - smooth(t1 + 12, t1 + 28, t)); this.door.position.y = 1.5 * open; const dt = (t1 - t0) / Math.max(1, n - 1); let c = 0;
    for (let i = 0; i < n; i++) { const age = t - (t0 + i * dt); if (age <= -9) break; const slide = age < 0 ? smooth(-9, 0, age) * 3.2 : 3.2 + 0.42 * age, a = Math.max(0, age - 6); this.p.set(4.5 - 2.1 + slide, this.y - 0.05 * a - 0.00006 * a * a, (h1(i) - 0.5) * 0.03 * a); this.e.set(0.0022 * a * (h1(i * 3) - 0.3), 0.0016 * a * (h1(i * 7) - 0.5), 0.0035 * a); this.q.setFromEuler(this.e); this.m.compose(this.p, this.q, this.one); for (const b of this.body) b.setMatrixAt(c, this.m); const L = 0.3 + 11.5 * smooth(34, 62, age); const w = new THREE.Matrix4().compose(new THREE.Vector3(0, 0.26, 3.3), new THREE.Quaternion(), new THREE.Vector3(1, 1, L)); w.premultiply(this.m); for (const b of this.wing) b.setMatrixAt(c, w); c++; }
    for (const b of [...this.body, ...this.wing]) { b.count = c; b.visible = c > 0; b.instanceMatrix.needsUpdate = true; } void clamp;
  }
}
