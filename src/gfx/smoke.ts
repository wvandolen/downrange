// Smoke, steam and vapour as relit billboards. Each puff is a pure function of mission time, so scrubbing backwards just works.
import * as THREE from 'three';
import { GROUND, HEAD } from './chunks';
import type { Engine } from './engine';
import { add, clamp, len, mul, norm, sub, V3, smooth } from '../sim/earth';
const VS = /* glsl */`
in vec4 iPos; in vec4 iAxis; in vec4 iCol; in vec3 iAux; flat out float vK; out vec2 vUv; out vec2 vT; flat out vec4 vC; flat out vec3 vL; flat out float vE; out float vZ; flat out float vW; flat out vec3 vD; flat out vec3 vFl; flat out vec3 vFc; out vec3 vWp; uniform vec3 uSunD,uR,uU,uFireP,uFireC;
void main(){ vec3 c=iPos.xyz, v=normalize(c), A=iAxis.xyz-v*dot(iAxis.xyz,v); float la=length(A), w=iPos.w; vec3 u=la>w*.06?A/la:uU, s=normalize(cross(v,u)); u=cross(s,v); float a=la>w*.06?(iAux.x>.5?3.14159:0.):iAxis.w, cs=cos(a), sn=sin(a); vec3 s2=s*cs+u*sn, u2=u*cs-s*sn; float h=w+la;
  vec2 q=position.xy*2.; vec3 p=c+s2*q.x*w+u2*q.y*h; float f=floor(iAux.x*15.999); vT=(vec2(mod(f,4.),3.-floor(f/4.))+uv)/4.; vUv=uv; vC=iCol; vE=iAux.y; vK=iAux.z; vW=w; vL=vec3(dot(uSunD,s2),dot(uSunD,u2),dot(uSunD,-v)); vD=v; vec3 fd=uFireP-c; float f2=dot(fd,fd); vec3 fn=fd/sqrt(max(1.,f2)); vFl=vec3(dot(fn,s2),dot(fn,u2),dot(fn,-v)); vFc=min(uFireC/(f2+w*w*1.5+30.),vec3(30.)); vWp=p; vec4 e=viewMatrix*vec4(p,1.); vZ=-e.z; gl_Position=projectionMatrix*e; }`;
const FS = HEAD + GROUND + /* glsl */`
in vec3 vWp; in vec2 vUv; in vec2 vT; flat in vec4 vC; flat in vec3 vL; flat in float vE; in float vZ; flat in float vW; flat in vec3 vD; flat in vec3 vFl; flat in vec3 vFc; flat in float vK; out vec4 o; uniform sampler2D tA,tB,tD,uDepth; uniform float uFar; uniform vec3 uSunC,uSky,uFogT0,uFogL0; uniform float uFogD;
void main(){ float d=texture(tD,vT).r; vec2 cu=vUv-.5; float gw=max(0.,1.-4.*dot(cu,cu)); float gs=gw*gw*gw*(.75+.5*d); float al=mix(gs*1.1,clamp(d*1.25-.04,0.,1.),smoothstep(.12,.55,vC.a))*vC.a; if(al<.0004) discard; float z=exp2(texelFetch(uDepth,ivec2(gl_FragCoord.xy),0).r*log2(uFar+1.))-1.; al*=clamp((z-vZ)/(vW*.45),0.,1.)*clamp(vZ/(vW*.9)-.15,0.,1.); float lw=length(vWp); al*=smoothstep(-.55,.2,(groundD(vWp/lw)-lw)/vW); if(al<.0003) discard;
  vec3 A=texture(tA,vT).rgb,B=texture(tB,vT).rgb; vec3 w=vL*vL; float l=(vL.x>0.?A.r:A.g)*w.x+(vL.y>0.?A.b:B.r)*w.y+(vL.z>0.?B.g:B.b*1.25)*w.z; float amb=(A.b*1.3+B.r*.6+A.r+A.g+B.g)*.2; vec3 tone=vK<.5?vec3(1.):vK<1.5?vec3(.1,.09,.085):vK<2.5?vec3(.27,.25,.23):vK<3.5?vec3(1.):vK<4.5?vec3(.5,.2,.08):vec3(.9); vec3 c=vC.rgb*l*.46+uSky*tone*(.12+.42*amb)*.85; { vec3 q=vFl*vFl; float m=(vFl.x>0.?A.r:A.g)*q.x+(vFl.y>0.?A.b:B.r)*q.y+(vFl.z>0.?B.g:B.b*1.25)*q.z; c+=vFc*(m*.24+.05); }
  if(vK<.5) c+=vec3(1.9,.74,.24)*vE*(.35+1.1*pow(d,1.4)); else { /* Fire. It shines through the gaps while the thick parts turn to soot; colour goes with heat, and with what burns: 1 kerosene, 2 methane, 3 hydrogen, 4 hypergolic, 5 solid. */
    float gap=1.-smoothstep(.16,.62,amb), x=vE*mix(.12+1.75*gap*smoothstep(.05,.4,d),.55+.6*d,smoothstep(1.1,3.2,vE)); vec3 f=vec3(1.9*x,.86*x*x/(x+.24),.16*x*x*x/(x*x+3.)); f*=vK<1.5?vec3(1.):vK<2.5?vec3(.96,1.08,2.2):vK<3.5?vec3(.8,.98,3.):vK<4.5?vec3(1.04,.72,.5):vec3(1.1,1.35,4.); c=c*(1.-.86*min(1.,1.6*x))+f; }
  float k=length(vD)*vZ/max(1.,uFogD); vec3 T=pow(max(uFogT0,vec3(1e-3)),vec3(min(k,6.))); c=c*T+uFogL0*(1.-T)/max(vec3(1e-3),1.-uFogT0); o=okA(c*al,al); }`;
export interface Puff { p: V3; w: number; ax?: V3; rot: number; c: [number, number, number]; a: number; f: number; e: number }
export class Smoke {
  mesh: THREE.Mesh; front: THREE.Mesh; max: number; n = 0; private P: Float32Array; private X: Float32Array; private C: Float32Array; private Q: Float32Array; private D: Float32Array; private ord: Uint32Array; private g: THREE.InstancedBufferGeometry[] = []; u: Record<string, THREE.IUniform>; private at: THREE.InstancedBufferAttribute[][] = [];
  private o: Float32Array[][] = [];
  constructor(private e: Engine, tex: THREE.Texture[]) {
    this.max = e.q.puffs; const N = this.max; this.P = new Float32Array(N * 4); this.X = new Float32Array(N * 4); this.C = new Float32Array(N * 4); this.Q = new Float32Array(N * 3); this.D = new Float32Array(N); this.ord = new Uint32Array(N);
    const q = new THREE.PlaneGeometry(1, 1); for (let L = 0; L < 2; L++) { const g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; const o = [new Float32Array(N * 4), new Float32Array(N * 4), new Float32Array(N * 4), new Float32Array(N * 3)]; this.at.push(o.map((a, i) => { const t = new THREE.InstancedBufferAttribute(a, i === 3 ? 3 : 4); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(['iPos', 'iAxis', 'iCol', 'iAux'][i], t); return t; })); this.g.push(g); this.o.push(o); }
    const v = () => ({ value: new THREE.Vector3() }); this.u = { tA: { value: tex[0] }, tB: { value: tex[1] }, tD: { value: tex[2] }, uDepth: e.u.uDepth, uGnd: e.u.uGnd, uFar: e.u.uFar, uSunD: e.u.uSun, uSunC: v(), uSky: v(), uR: v(), uU: v(), uFogT0: { value: new THREE.Vector3(1, 1, 1) }, uFogL0: v(), uFogD: { value: 1000 }, uFireP: v(), uFireC: v() };
    const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); this.mesh = new THREE.Mesh(this.g[0], mat); this.front = new THREE.Mesh(this.g[1], mat); this.mesh.frustumCulled = this.front.frustumCulled = false; this.mesh.renderOrder = 1; this.front.renderOrder = 8;
  }
  begin() { this.n = 0; }
  /** Position is Earth-fixed metres; it is made relative to the camera here. */
  put(p: V3, w: number, rot: number, c: [number, number, number], a: number, f: number, glow = 0, ax?: V3, /** what burns, if this is a flame: see the shader */ kind = 0) {
    if (this.n >= this.max || a < 0.0015) return; const i = this.n++, v = this.e.view.pos, x = p[0] - v[0], y = p[1] - v[1], z = p[2] - v[2]; const P = this.P, j = i * 4; P[j] = x; P[j + 1] = y; P[j + 2] = z; P[j + 3] = w; const X = this.X; X[j] = ax ? ax[0] : 0; X[j + 1] = ax ? ax[1] : 0; X[j + 2] = ax ? ax[2] : 0; X[j + 3] = rot; const C = this.C; C[j] = c[0]; C[j + 1] = c[1]; C[j + 2] = c[2]; C[j + 3] = a; this.Q[i * 3] = f; this.Q[i * 3 + 1] = glow; this.Q[i * 3 + 2] = kind; this.D[i] = x * x + y * y + z * z; this.ord[i] = i;
  }
  /** `split` is the distance of the flame: puffs beyond it are drawn first, nearer ones on top of it. */
  end(sunC: number[], sky: number[], fogT: number[], fogL: number[], fogD: number, split = 0) {
    const n = this.n, D = this.D, o = this.ord.subarray(0, n), s2 = split * split; o.sort((a, b) => D[b] - D[a]); const c = [0, 0];
    for (let q = 0; q < n; q++) { const i = o[q], L = D[i] > s2 ? 0 : 1, k = c[L]++, [A, B, C, E] = this.o[L], s = i * 4, d = k * 4; for (let z = 0; z < 4; z++) { A[d + z] = this.P[s + z]; B[d + z] = this.X[s + z]; C[d + z] = this.C[s + z]; } E[k * 3] = this.Q[i * 3]; E[k * 3 + 1] = this.Q[i * 3 + 1]; E[k * 3 + 2] = this.Q[i * 3 + 2]; }
    for (let L = 0; L < 2; L++) { for (const t of this.at[L]) { t.clearUpdateRanges(); t.addUpdateRange(0, c[L] * t.itemSize); t.needsUpdate = true; } this.g[L].instanceCount = c[L]; (L ? this.front : this.mesh).visible = c[L] > 0; }
    const m = this.e.camera.matrixWorld.elements; this.u.uR.value.set(m[0], m[1], m[2]); this.u.uU.value.set(m[4], m[5], m[6]); this.u.uSunC.value.set(...sunC as V3); this.u.uSky.value.set(...sky as V3); this.u.uFogT0.value.set(...fogT as V3); this.u.uFogL0.value.set(...fogL as V3); this.u.uFogD.value = fogD;
  }
}
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const ctz = (n: number) => { let k = 0; while (k < 14 && !((n >> k) & 1)) k++; return k; };
/** A long smoke trail behind a moving nozzle. Puffs thin out by halves as they age, so a trail of any length costs about the same. */
export function trail(s: Smoke, T: number, t0: number, t1: number, at: (t: number) => { p: V3; v: V3; k: number; r: number; hot: number; c: [number, number, number]; pa: number }, o: { dens: number; per: number; max: number; seed: number; wind: V3 }) {
  const a0 = 1.1, dt = a0 / o.per, now = Math.min(T, t1), i1 = Math.floor(now / dt), i0 = Math.ceil(Math.max(t0, T - o.max) / dt); let i = i1; let guard = 0;
  while (i >= i0 && guard++ < 6000) {
    const tb = i * dt, age = T - tb, lv = Math.log2(1 + age / a0), l = Math.floor(lv), st = 1 << l; if (i & (st - 1)) { i -= i & (st - 1); continue; }
    const q = at(tb); if (q.k > 0.004) { const od = ctz(i), fr = lv - l, fade = od > l ? 1 : 1 - smooth(0.55, 1, fr), thin = Math.pow(101325 / Math.max(30, q.pa), 0.2), r = q.r * thin * (1 + 1.6 * Math.pow(age, 0.55)) , sp = len(q.v), seg = st * dt * sp; const h1 = hash(i * 1.31 + o.seed), h2 = hash(i * 2.17 + o.seed * 3), h3 = hash(i * 3.71 + o.seed * 7); const turb = r * 0.4 * (1 - Math.exp(-age / 3)); const p: V3 = [q.p[0] + (h1 - 0.5) * turb + o.wind[0] * age, q.p[1] + (h2 - 0.5) * turb + o.wind[1] * age, q.p[2] + (h3 - 0.5) * turb + o.wind[2] * age];
      const life = 1 - smooth(o.max * 0.55, o.max, age), ap = smooth(0.0, 0.12, age), al = o.dens * q.k * fade * life * ap * clamp(1.25 / (1 + age * 0.028)) * (od > l ? 1 : 1); const ha = Math.max(0, seg * 0.75 - r * 0.6); s.put(p, r, h1 * 6.28 + age * 0.05 * (h2 - 0.5), q.c, clamp(al), h3, q.hot * Math.exp(-age * 5.5), ha > r * 0.15 ? mul(norm(q.v), ha) : undefined); }
    i -= st;
  }
}
export const _k = { add, sub };
