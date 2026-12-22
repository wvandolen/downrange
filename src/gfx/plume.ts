// Exhaust. Every nozzle gets a jet with its own shock diamonds; every cluster gets one volume that starts as a flame and swells into a vacuum plume as the air thins.
import * as THREE from 'three';
import { GROUND, HEAD } from './chunks';
import type { Engine } from './engine';
import type { Body, BodyEngine, Fuel } from '../sim/types';
import { clamp } from '../sim/earth';
import { Flame, flame, flameR, Nozzle, nozzle } from '../sim/exhaust';

interface FuelLook { c0: number[]; c1: number[]; c2: number[]; dia: number[]; len: number; k: number; soot: number; jet: number; light: number[]; lk: number; di: number }
export const FUELS: Record<Fuel, FuelLook> = {   // near the nozzle, body of the flame, tail, diamond colour
  methalox: { c0: [0.62, 0.62, 1.7], c1: [2.3, 1.15, 0.95], c2: [1.5, 0.55, 0.22], dia: [2.4, 1.7, 2.6], len: 27, k: 3.0, soot: 0.5, jet: 19, light: [1, 0.72, 0.58], lk: 1, di: 0.8 },
  kerolox: { c0: [2.2, 1.35, 0.6], c1: [2.6, 1.35, 0.48], c2: [1.7, 0.6, 0.14], dia: [3, 2.2, 1.3], len: 38, k: 3.3, soot: 1.1, jet: 14, light: [1, 0.66, 0.36], lk: 1.35, di: 0.4 },
  hydrolox: { c0: [0.42, 0.5, 1.15], c1: [0.6, 0.45, 0.62], c2: [0.4, 0.2, 0.2], dia: [1.7, 1.45, 2.1], len: 11, k: 0.6, soot: 0, jet: 17, light: [0.8, 0.8, 1], lk: 0.25, di: 0.92 },
  solid: { c0: [3, 2.3, 1.5], c1: [2.9, 1.9, 1.0], c2: [2.2, 1.05, 0.38], dia: [3, 2.6, 2], len: 52, k: 6.5, soot: 1.8, jet: 9, light: [1, 0.76, 0.48], lk: 2.1, di: 0 },
  hypergol: { c0: [1.5, 0.8, 0.5], c1: [1.3, 0.62, 0.34], c2: [0.7, 0.28, 0.12], dia: [2.4, 1.4, 1], len: 14, k: 0.95, soot: 0.15, jet: 12, light: [1, 0.62, 0.42], lk: 0.45, di: 0.35 },
};
const COMMON = HEAD + /* glsl */`
uniform sampler2D uDepth; uniform float uFar; uniform vec2 uRes; uniform vec3 uFogT; uniform vec3 uCamF;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}` + GROUND + `
float sceneD(vec3 rdW){ float z=exp2(texelFetch(uDepth,ivec2(gl_FragCoord.xy),0).r*log2(uFar+1.))-1.; return min(z/max(1e-4,dot(rdW,uCamF)),groundD(rdW)); }`;
const VOLV = `out vec3 vP; out vec3 vW; uniform vec2 uB; uniform float uY0; void main(){ vec3 p=vec3(position.x*uB.x,uY0+position.y*uB.y,position.z*uB.x); vP=p; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const HIT = `bool cyl(vec3 o,vec3 d,float R,float y0,float y1,out float a,out float b){ float A=dot(d.xz,d.xz),B=dot(o.xz,d.xz),C=dot(o.xz,o.xz)-R*R; a=0.;b=1e9; if(A<1e-9){ if(C>0.) return false; } else { float D=B*B-A*C; if(D<0.) return false; D=sqrt(D); a=(-B-D)/A; b=(-B+D)/A; } if(abs(d.y)>1e-6){ float p=(y0-o.y)/d.y,q=(y1-o.y)/d.y; a=max(a,min(p,q)); b=min(b,max(p,q)); } else if(o.y<y0||o.y>y1) return false; a=max(a,0.); return b>a; }`;
const VOLF = COMMON + /* glsl */`
in vec3 vP; in vec3 vW; out vec4 o; uniform sampler3D uN3; uniform vec3 uCamP; uniform vec2 uB; uniform float uY0,uRc,uA,uBb,uSp,uVac,uLf,uK,uSoot,uT,uSeed,uI,uDi,uDe; uniform vec3 c0,c1,c2,uSunL; ${HIT}
float Rj(float Y){ return uRc*(1.+uA*(1.-exp(-Y/uBb))+Y*uSp-.13*(1.-uVac)*smoothstep(0.,2.5,Y)); }
void main(){
  vec3 rd=normalize(vP-uCamP), rw=normalize(vW); float a,b; if(!cyl(uCamP,rd,uB.x,uY0,uY0+uB.y,a,b)) discard; b=min(b,sceneD(rw)); if(b<=a) discard;
  float j=ign(gl_FragCoord.xy), tc=dot(vec3(0.,uRc*.6,0.)-uCamP,rd), Dq=max(uRc*.35,length(uCamP+rd*tc-vec3(0.,uRc*.6,0.))), h0=atan((a-tc)/Dq), h1=atan((b-tc)/Dq);
  vec3 L=vec3(0.); float T=1., pt=a; const int N=STEPS; float grow=1./(uRc*mix(2.4,3.2+uA*.8,uVac)), sp=mix(11.,26.,uVac);
  for(int i=0;i<N;i++){
    float u=(float(i)+1.)/float(N), te=mix(mix(a,b,u),tc+Dq*tan(mix(h0,h1,u)),uVac*.85), dt=te-pt, t=pt+dt*j; pt=te; vec3 p=uCamP+rd*t; float y=max(0.,p.y), Y=y/uRc, r=length(p.xz), R0=Rj(Y), s=r/R0; if(s>1.45) continue;
    vec3 q=vec3(p.x,p.y*mix(.3,.22,uVac),p.z)*grow+vec3(uSeed,-uT*sp*uRc*mix(.3,.22,uVac)*grow,uSeed*1.7); vec4 n=textureLod(uN3,q*.23,0.), m=textureLod(uN3,q*.61+.3,0.); float nz=n.r*.55+n.g*.2+m.g*.25-.55;
    float tb=smoothstep(.3,7.,Y)*mix(1.,.45,uVac), se=s+nz*tb*1.5; float body=smoothstep(1.02,.35,se);
    // thick-air flame: white-hot spine, cooler skin, torn tail
    float x=y/uLf, tail=exp(-pow(x*1.15,2.2))*(1.-smoothstep(.55,1.5,x+nz*1.4)); float spine=exp(-se*se*3.2); vec3 cf=mix(c0,c1,smoothstep(.02,.2,x)); cf=mix(cf,c2,sat3(x*1.25+se*.55-.35)); float fl=body*(.35+1.1*spine)*tail*smoothstep(0.,1.6,Y+.55)*(1.+nz*1.3*tb)*mix(1.,.06+.94*smoothstep(uDe*1.5,uDe*11.,y),uDi);
    // thin-air plume: density falls as it spreads; a bright barrel shock outlines it
    float dil=uRc/R0; float rim=exp(-pow((s-.86)/.1,2.))*.55*smoothstep(1.,4.,Y); float va=(exp(-s*s*2.2)*.8+rim)*body*pow(dil,.55)*exp(-y/(uB.y*.3))*(1.+nz*1.1)*1.9; float hot=exp(-Y*.42)*exp(-s*s*2.)*2.2; vec3 cv=mix(mix(c1,c0,.72),c0*vec3(.8,.9,1.12),smoothstep(0.,6.,Y))*.42+c1*hot*1.6;
    vec3 e=(mix(cf*fl,cv*va,uVac)*uI+uSunL*va*uVac*.045)/R0; float ab=uSoot*(1.-uVac)*fl*1.6/R0; float st=exp(-ab*dt); L+=T*e*dt; T*=st;
  }
  L*=uK; o=okA(L*uFogT,(1.-T)*.85*uK);
}`.replace(/sat3\(/g, 'clamp01(').replace('in vec3 vP;', 'float clamp01(float x){return clamp(x,0.,1.);}\nin vec3 vP;');
const JETV = `in vec4 iO; in float iK; out vec3 vP; out vec3 vW; flat out vec2 vO; flat out float vK; uniform float uDe,uLj,uRb; void main(){ vK=iK; vO=iO.xy; vec3 p=vec3(position.x*uRb*uDe+iO.x,(-.95+position.y*(uLj+.95))*uDe,position.z*uRb*uDe+iO.y); vP=p; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=iK<=.002?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w; }`;
const JETF = COMMON + /* glsl */`
in vec3 vP; in vec3 vW; flat in vec2 vO; flat in float vK; out vec4 o; uniform vec3 uCamP; uniform float uDe,uLj,uRb,uLs,uQ,uVac,uJ,uT,uFlare; uniform vec3 c0,cd; ${HIT}
void main(){ vec3 oo=(uCamP-vec3(vO.x,0.,vO.y))/uDe, rd=normalize(vP-uCamP); float a,b; if(!cyl(oo,rd,uRb,-.95,uLj,a,b)) discard; b=min(b,sceneD(normalize(vW))/uDe); if(b<=a) discard; float j=ign(gl_FragCoord.xy); vec3 L=vec3(0.); const int N=JSTEPS; float dt=(b-a)/float(N);
  for(int i=0;i<N;i++){ vec3 p=oo+rd*(a+(float(i)+j)*dt); float y=p.y, r=length(p.xz);
    if(y<0.){ float w=.5*mix(.42,1.,pow(clamp((y+.95)/.95,0.,1.),.6)); L+=cd*smoothstep(w,w*.6,r)*(1.4+2.4*exp((y+.95)*-3.))*dt*2.2; continue; }
    float cell=log(max(.02,1.-y*(1.-uQ)/uLs))/log(uQ), u=fract(cell), k=floor(cell), dec=exp(-y/(uLj*.42))*(1.-smoothstep(uLj*.7,uLj,y)); float bd=.5*(1.+uFlare*(1.-exp(-y*1.6))+.09*cos(6.2832*u)*exp(-cell*.35))*(1.-.12*exp(-y*.8)*0.); float s=r/bd; if(s>1.5) continue;
    float gas=smoothstep(1.15,.5,s)*(.4+.35*exp(-s*s*3.))*(.55+.45*cos(6.2832*(u-.62)));
    // crossing oblique shocks and the hot spot behind each Mach disk
    float cone=abs(1.-2.*u), sh=exp(-pow((s-cone)/.11,2.))*(.25+.75*(1.-cone)); float disk=exp(-s*s*11.)*smoothstep(.42,.5,u)*exp(-max(0.,u-.5)*6.5)*5.2; float fl=.88+.12*sin(uT*61.+vO.x*7.+vO.y*11.+k);
    L+=(c0*gas*.55+cd*(sh*.75+disk)*exp(-cell*.17)*(1.-uVac*.85))*dec*fl*dt; }
  o=vec4(ok(L*uJ*vK*uFogT),0.); }`;

export interface Cluster { eng: BodyEngine[]; noz: Nozzle; /** the flame as it was last drawn */ shape: Flame | null; name: string; /** share of full thrust of an engine that is running, and the radius over the rims of those */ each: number; rim: number; idx: number[]; /** nozzles from the middle of the group */ at: [number, number][]; n: number; c: [number, number]; y: number; Rc: number; fuel: Fuel; de: number; vol: THREE.Mesh; jet: THREE.Mesh; vu: Record<string, THREE.IUniform>; ju: Record<string, THREE.IUniform>; k: THREE.InstancedBufferAttribute; root: THREE.Group; level: number; map: [number, number][]; cant: number; thrust: number; len: number; k0: number; green?: boolean }
const unitCyl = () => { const g = new THREE.CylinderGeometry(1, 1, 1, 24, 1, false); g.translate(0, 0.5, 0); return g; };
export class PlumeSet {
  clusters: Cluster[] = []; root = new THREE.Group(); private inv = new THREE.Matrix4(); private v = new THREE.Vector3();
  constructor(private e: Engine, public body: Body) {
    const by = new Map<string, number[]>(); body.engines.forEach((x, i) => { const k = x.part + x.eng.fuel + (x.y > body.engines[0].y + 9 ? i : ''); if (!by.has(k)) by.set(k, []); by.get(k)!.push(i); });
    for (const idx of by.values()) { const list = idx.map(i => body.engines[i]), map: [number, number][] = [], at: [number, number][] = []; idx.forEach(i => body.engines[i].eng.at.forEach((p, j) => { map.push([i, j]); at.push([p[0] + body.engines[i].off[0], p[1] + body.engines[i].off[1]]); }));
      const cx = at.reduce((a, p) => a + p[0], 0) / at.length, cz = at.reduce((a, p) => a + p[1], 0) / at.length, big = list.reduce((a, x) => x.eng.d > a.eng.d ? x : a).eng, de = big.d, Rc = Math.max(...at.map(p => Math.hypot(p[0] - cx, p[1] - cz))) + de / 2, F = /RS-68/.test(list[0].eng.name) ? { ...FUELS.hydrolox, c1: [2.3, 1.1, 0.42], c2: [1.6, 0.52, 0.14], k: 1.5, len: 24, soot: 0.3 } : FUELS[list[0].eng.fuel];
      const V3 = (a: number[]) => ({ value: new THREE.Vector3(...a) }), S = e.u, sh = { uDepth: S.uDepth, uGnd: S.uGnd, uFar: S.uFar, uRes: S.uRes, uFogT: { value: new THREE.Vector3(1, 1, 1) }, uCamF: { value: new THREE.Vector3() }, uCamP: { value: new THREE.Vector3() }, uT: { value: 0 }, uVac: { value: 0 } };
      const vu: Record<string, THREE.IUniform> = { ...sh, uN3: S.uN3, uB: { value: new THREE.Vector2(1, 1) }, uY0: { value: -0.02 }, uRc: { value: Rc }, uA: { value: 0 }, uBb: { value: 1 }, uSp: { value: 0.05 }, uLf: { value: 10 }, uK: { value: 0 }, uSoot: { value: F.soot }, uSeed: { value: (idx[0] * 0.37) % 1 }, uI: { value: F.k }, uDi: { value: F.di }, uDe: { value: de }, uSunL: { value: new THREE.Vector3() }, c0: V3(F.c0), c1: V3(F.c1), c2: V3(F.c2) };
      const base = { glslVersion: THREE.GLSL3, side: THREE.BackSide, depthTest: false, depthWrite: false, transparent: true, toneMapped: false } as const;
      const vm = new THREE.ShaderMaterial({ ...base, vertexShader: VOLV, fragmentShader: VOLF, uniforms: vu, defines: { STEPS: e.q.plume }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
      const vol = new THREE.Mesh(unitCyl(), vm); vol.frustumCulled = false; vol.renderOrder = 5;
      const g = new THREE.InstancedBufferGeometry(), b = unitCyl(); g.index = b.index; g.attributes.position = b.attributes.position; g.instanceCount = at.length; g.setAttribute('iO', new THREE.InstancedBufferAttribute(new Float32Array(at.flatMap(p => [p[0] - cx, p[1] - cz, 0, 0])), 4)); const k = new THREE.InstancedBufferAttribute(new Float32Array(at.length), 1); g.setAttribute('iK', k);
      const ju: Record<string, THREE.IUniform> = { ...sh, uDe: { value: de }, uLj: { value: F.jet }, uRb: { value: 0.75 }, uLs: { value: 1.5 }, uQ: { value: 0.9 }, uJ: { value: 1 }, uFlare: { value: 0 }, c0: V3(F.c0), cd: V3(F.dia) };
      const jm = new THREE.ShaderMaterial({ ...base, vertexShader: JETV, fragmentShader: JETF, uniforms: ju, defines: { JSTEPS: e.q.name === 'Low' ? 7 : 10 }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
      const jet = new THREE.Mesh(g, jm); jet.frustumCulled = false; jet.renderOrder = 6;
      const root = new THREE.Group(); root.position.set(cx, list[0].y, cz); const cant = (list[0].eng.cant ?? 0) * Math.PI / 180; root.rotation.set(Math.PI, 0, 0); root.add(vol, jet); this.root.add(root);
      this.clusters.push({ noz: nozzle(big), shape: null, name: big.name, each: 1, rim: Rc, eng: list, idx, at: at.map(p => [p[0] - cx, p[1] - cz] as [number, number]), n: at.length, c: [cx, cz], y: list[0].y, Rc, fuel: list[0].eng.fuel, de, vol, jet, vu, ju, k, root, level: 0, map, cant, thrust: list.reduce((a, x) => a + x.eng.vac * x.eng.at.length, 0), len: F.len, k0: F.k }); }
  }
  /** `pa` in pascals; `level(engine, nozzle)` gives 0..1. Returns total light output for the scene. */
  update(T: number, pa: number, level: (e: number, n: number) => number, fogT: number[], camF: THREE.Vector3, trail = 0, sun: number[] = [0, 0, 0]) {
    let light = 0, thr = 0; const lc = [0, 0, 0], lp = new THREE.Vector3();
    for (const c of this.clusters) {
      const F = FUELS[c.fuel]; let sum = 0; for (let i = 0; i < c.n; i++) { const k = level(c.map[i][0], c.map[i][1]); c.k.array[i] = k; sum += k; } c.level = sum / c.n; c.k.needsUpdate = true; c.root.visible = sum > 0.002; if (!c.root.visible) { c.shape = null; continue; }
      let lit = 0, rim = 0; for (let i = 0; i < c.n; i++) if (c.k.array[i] > 0.02) { lit++; rim = Math.max(rim, Math.hypot(c.at[i][0], c.at[i][1])); } c.each = sum / Math.max(1, lit); c.rim = rim + c.de / 2; const S = c.shape = flame(c.noz, c.Rc, c.level, pa, c.len, F.jet, this.body.kind === 'fairing' ? 0 : trail, c.each), { vac, rc: Rc, A, lf: Lf, box: L } = S, J0 = S.jet, Rend = flameR(S, L);
      const V = c.vu; V.uRc.value = Rc; V.uA.value = A; V.uBb.value = S.B; V.uSp.value = S.sp; V.uVac.value = vac; V.uLf.value = Lf; V.uB.value.set(Math.max(Rc * 1.7, Rend * 1.35), L); V.uK.value = clamp(c.level * 1.6) * (c.n > 8 ? 1 : 1); V.uT.value = T % 1000; V.uI.value = c.k0 * (1 + 0.6 * vac) * (c.n > 6 ? 1.15 : 1); if (/Merlin/.test(c.eng[0].eng.name)) { let g = 0; for (const f of this.body.fires) if (c.idx.includes(f.eng) && T >= f.t0 && T < f.t0 + 0.7) g = Math.max(g, 1 - (T - f.t0) / 0.7); if (g > 0 || c.green) { c.green = g > 0; const mixT = (u: THREE.IUniform, a: number[]) => u.value.set(a[0] * (1 - g) + 0.5 * g, a[1] * (1 - g) + 3.1 * g, a[2] * (1 - g) + 0.9 * g); mixT(V.c0, F.c0); mixT(V.c1, F.c1); mixT(c.ju.c0, F.c0); mixT(c.ju.cd, F.dia); } } // the igniter fluid burns green for a moment
      const J = c.ju, flare = J0.flare; J.uFlare.value = flare; J.uRb.value = 0.62 + 0.62 * Math.max(0, flare); J.uLs.value = J0.cell; J.uQ.value = J0.q; J.uLj.value = J0.reach; J.uJ.value = F.k * (c.fuel === 'hydrolox' ? 3.4 : c.n > 12 ? 0.75 : 1.2) * (1 - 0.35 * vac);
      this.inv.copy(c.root.matrixWorld).invert(); this.v.set(0, 0, 0).applyMatrix4(this.inv); V.uCamP.value.copy(this.v); V.uCamF.value.copy(camF); V.uFogT.value.set(fogT[0], fogT[1], fogT[2]); V.uSunL.value.set(sun[0], sun[1], sun[2]);
      const Lq = c.thrust * c.level * F.lk; light += Lq; thr += c.thrust * c.level; for (let i = 0; i < 3; i++) lc[i] += F.light[i] * Lq; this.v.set(0, c.Rc * 3.5, 0).applyMatrix4(c.root.matrixWorld); lp.addScaledVector(this.v, Lq);
    }
    if (light > 0) lp.multiplyScalar(1 / light); return { light, thr, color: lc.map(x => x / Math.max(1e-6, light)), pos: lp };
  }
  dispose() { for (const c of this.clusters) { c.vol.geometry.dispose(); (c.vol.material as THREE.Material).dispose(); c.jet.geometry.dispose(); (c.jet.material as THREE.Material).dispose(); } this.root.removeFromParent(); }
}
