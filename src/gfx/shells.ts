// Pressure waves laid over the finished picture: spheres that run out from a source, rings where they sweep the ground, and shock cones. Each one is a rectangle just big enough to hold it; the shader works out where the line of sight meets the wave.
import * as THREE from 'three';
import { GROUND, HEAD } from './chunks';
import type { Engine } from './engine';
import { dot, len, norm, sub, V3 } from '../sim/earth';

/** `c` in Earth-fixed metres. `fill` tints the skin, `line` its outline, `net` the grid and the specks on it, `wash` is how far the glow on the ground trails behind the front (metres). */
export interface Shell { c: V3; r: number; col: V3; fill: number; line: number; net: number; wash: number; /** a ring that stays where it is */ mark: boolean }
export interface Horn { tip: V3; back: V3; mu: number; L: number; col: V3; k: number; /** metres between two fronts, and how far they have run */ step: number; run: number }

const SEE = HEAD + GROUND + /* glsl */`
in vec2 vUv; out vec4 o; uniform sampler2D uScene,uDepth; uniform float uFar,uPx,uW,uT,uOver; uniform mat3 uCam; uniform vec2 uTan;
float ln(float v,float g){ return 1.-smoothstep(uW*.5-.5,uW*.5+.5,abs(v)/max(g,1e-6)); }
float fat(float v,float g){ return 1.-smoothstep(uW*.5+.6,uW*.5+3.4,abs(v)/max(g,1e-6)); }
float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
// how many metres of a distance measured along e one pixel covers on the ground at x
float foot(vec3 d,vec3 e,float t,vec3 U){ float cg=max(abs(dot(d,U)),.003); vec3 vg=normalize(d-U*dot(d,U)+1e-6), eg=e-U*dot(e,U); float al=dot(eg,vg); return t*uPx*sqrt(al*al/(cg*cg)+max(0.,dot(eg,eg)-al*al)); }
void see(out vec3 d,out float hull,out float gd){ vec3 v=vec3((vUv*2.-1.)*uTan,-1.); float vl=length(v); d=uCam*(v/vl); hull=(exp2(textureLod(uDepth,vUv,0.).r*log2(uFar+1.))-1.)*vl; if(textureLod(uScene,vUv,0.).a<.004) hull=1e9; gd=groundD(d); }
void put(vec3 c,float ink,float dark){ c=ok(c); float a=max(dark*uOver,min(1.,max(c.r,max(c.g,c.b)))*mix(.0,.72,uOver)); o=vec4(c,clamp(a,0.,1.))+ink*0.; }
`;
const BALL_V = /* glsl */`in vec4 aB,aC,aI,aK; in vec3 aU; out vec2 vUv; flat out vec4 vC,vI,vK; flat out vec3 vA; void main(){ vec2 p=mix(aB.xy,aB.zw,position.xy+.5); vUv=p*.5+.5; vC=aC; vI=aI; vK=aK; vA=aU; gl_Position=vec4(p,0.,1.); }`;
const BALL_F = SEE + /* glsl */`
flat in vec4 vC,vI,vK; flat in vec3 vA;
// one side of the skin: tint, grid and specks at distance t
void skin(vec3 d,float t,float cs,inout float fill,inout float net,inout float spk){
  vec3 n=(d*t-vC.xyz)/vC.w; float sl=clamp(dot(n,vA),-.9999,.9999), cl=sqrt(1.-sl*sl), fp=t*uPx/vC.w; vec3 N=normalize(vA-n*sl), E=cross(N,n), f=normalize(d-n*dot(d,n)+1e-6), e0=normalize(cross(vA,vec3(.31,.2,.93))), n0=cross(vA,e0);
  float a=dot(N,f), b=dot(E,f), ic=1./max(cs,.05), gl=fp*sqrt(a*a*ic*ic+1.-min(1.,a*a)), go=fp*sqrt(b*b*ic*ic+1.-min(1.,b*b)); vec2 ll=vec2(atan(dot(n,n0),dot(n,e0))*cl,asin(sl)); float lo=atan(dot(n,n0),dot(n,e0)), la=ll.y; const float S=.2617994;
  float fr=1.-cs; fill+=.05+.95*fr*fr*fr; float edge=smoothstep(.05,.3,cs);
  float q=abs(fract(la/S+.5)-.5)*S/gl, w=abs(fract(lo/S+.5)-.5)*S*cl/go; float wide=smoothstep(10.,30.,S/max(gl,go)); net+=max(1.-smoothstep(0.,1.1,q),(1.-smoothstep(0.,1.1,w))*step(abs(la),1.36))*edge*wide;
  vec2 cell=vec2(.13,.13), k=floor(vec2(lo,la)/cell), off=vec2(hs(k),hs(k+7.3))*.8+.1; vec2 dd=(vec2(lo,la)/cell-k-off)*cell*vec2(cl/go,1./gl); float tw=.35+.65*fract(hs(k+3.1)+uT*(.5+hs(k+5.))); spk+=(1.-smoothstep(uW*.55,uW*1.15,length(dd)))*step(.42,hs(k+1.7))*tw*edge*smoothstep(4.,12.,cell.x/max(gl,go));
}
void main(){
  vec3 d; float hull,gd; see(d,hull,gd); float lim=min(hull,gd); vec3 C=vC.xyz; float Rr=vC.w, b=dot(C,d), h=length(cross(C,d)), disc=Rr*Rr-h*h, sH=length(d*min(hull,1e7)-C)-Rr, gH=fwidth(sH);
  float fill=0.,net=0.,spk=0.,line=0.,halo=0.,wash=0.;
  if(b>0.&&b<lim){ float g=b*uPx; line=ln(h-Rr,g); halo=fat(h-Rr,g); }
  if(disc>0.){ float s=sqrt(disc), cs=s/Rr; if(vI.x+vI.z>0.){ if(b-s>0.&&b-s<lim) skin(d,b-s,cs,fill,net,spk); if(b+s>0.&&b+s<lim) skin(d,b+s,cs,fill,net,spk); } }
  if(lim<1e8){ vec3 X=d*lim-C; float D=length(X), sd=D-Rr; if(gd<=hull){ vec3 U=normalize(uGnd.xyz*6371000.+d*gd), e=X/max(D,1e-3); float g=foot(d,e,gd,U), clean=smoothstep(.22,.03,g/Rr); float l=ln(sd,g)*clean; if(vI.w>.5){ vec3 e0=normalize(cross(vA,vec3(.31,.2,.93))); float an=atan(dot(X,cross(vA,e0)),dot(X,e0))*28.6479, big=max(1.,exp2(floor(log2(Rr/max(1e-3,gd*uPx)/90.)))); l*=step(.36,fract(an*big*.5)); } line=max(line,l*1.15); halo=max(halo,fat(sd,g)*clean); }
    else if(gH<26.*hull*uPx*4.){ line=max(line,ln(sd,max(gH,hull*uPx*.7))); }
    if(sd<0.&&vI.w<.5) wash=exp(sd/max(vK.w,1.)); }
  vec3 c=vK.rgb*(fill*vI.x+net*vI.z*.55+wash*vI.x*1.5)+mix(vK.rgb,vec3(1.),.45)*(line*vI.y+spk*vI.z*1.6); put(c,line,halo*.34*vI.y);
}`;
const HORN_V = /* glsl */`in vec4 aB,aC,aD,aK; in vec3 aS; out vec2 vUv; flat out vec4 vC,vD,vK; flat out vec3 vS; void main(){ vec2 p=mix(aB.xy,aB.zw,position.xy+.5); vUv=p*.5+.5; vC=aC; vD=aD; vK=aK; vS=aS; gl_Position=vec4(p,0.,1.); }`;
const HORN_F = SEE + /* glsl */`
flat in vec4 vC,vD,vK; flat in vec3 vS; // tip and length, axis and half angle, colour and strength, step / run / -
void wall(vec3 o0,vec3 d,float u,float t,float sm,float cm,float lim,inout vec3 acc){ if(t<=0.||t>=lim) return; vec3 q=o0+d*u, k=vD.xyz; float s=dot(q,k); if(s<=0.||s>=vC.w) return; vec3 rad=q-k*s; float rho=max(length(rad),1e-3); rad/=rho; vec3 n=rad*cm-k*sm; float cs=abs(dot(n,d)), fr=1.-cs, fade=pow(1.-s/vC.w,1.5)*smoothstep(0.,.02,s/vC.w), fp=t*uPx;
  vec3 f=normalize(d-n*dot(d,n)+1e-6), G=k*cm+rad*sm, H=cross(n,G); float a=dot(G,f), b=dot(H,f), ic=1./max(cs,.05), gs=fp*sqrt(a*a*ic*ic+1.-min(1.,a*a))*cm, ga=fp*sqrt(b*b*ic*ic+1.-min(1.,b*b))/rho; vec3 e1=normalize(cross(k,vec3(.27,.51,.82))); float an=atan(dot(rad,cross(k,e1)),dot(rad,e1)); const float S=.2617994;
  float ring=1.-smoothstep(0.,1.1,abs(fract((s-vS.y)/vS.x+.5)-.5)*vS.x/gs), gen=(1.-smoothstep(0.,1.1,abs(fract(an/S+.5)-.5)*S/ga))*smoothstep(8.,26.,S/ga); acc+=vec3(.05+.95*fr*fr*fr,max(ring*.9,gen*.55)*smoothstep(.05,.3,cs),1.)*vec3(fade,fade,0.); }
void main(){
  vec3 d; float hull,gd; see(d,hull,gd); float lim=min(hull,gd), t0=dot(vC.xyz,d), sm=sin(vD.w), cm=cos(vD.w), c2=cm*cm; vec3 o0=d*t0-vC.xyz, k=vD.xyz; float dk=dot(d,k), ok2=dot(o0,k), a=dk*dk-c2, bq=dk*ok2-c2*dot(d,o0), cc=ok2*ok2-c2*dot(o0,o0), D=bq*bq-a*cc, gD=fwidth(D); vec3 acc=vec3(0.); float line=0.,halo=0.,wash=0.;
  if(abs(a)<1e-5) a=a<0.?-1e-5:1e-5; if(D>0.){ float r=sqrt(D), u1=(-bq-r)/a, u2=(-bq+r)/a; wall(o0,d,u1,t0+u1,sm,cm,lim,acc); wall(o0,d,u2,t0+u2,sm,cm,lim,acc); }
  { float u=-bq/a, t=t0+u, s=dot(o0+d*u,k); if(t>0.&&t<lim&&s>0.&&s<vC.w){ float f=pow(1.-s/vC.w,1.2); line=ln(D,gD)*f; halo=fat(D,gD)*f; } }
  if(lim<1e8){ vec3 q=d*lim-vC.xyz; float s=dot(q,k), rho=length(q-k*s), f=rho*cm-s*sm; if(s>0.&&s<vC.w){ vec3 rad=(q-k*s)/max(rho,1e-3); float fade=pow(1.-s/vC.w,1.2); if(gd<=hull){ float g=foot(d,rad*cm-k*sm,gd,normalize(uGnd.xyz*6371000.+d*gd)); line=max(line,ln(f,g)*fade*smoothstep(400.,60.,g)); } if(f<0.) wash=exp(f/220.)*fade*.4; } }
  put(vK.rgb*(acc.x*.22+acc.y*.5+wash*.22)*vK.w+mix(vK.rgb,vec3(1.),.4)*line*vK.w,line,halo*.3*vK.w);
}`;
type Attr = [string, number];
class Sheet4 { // a stack of rectangles, all drawn with one call
  mesh: THREE.Mesh; at: Record<string, THREE.InstancedBufferAttribute> = {}; g = new THREE.InstancedBufferGeometry(); n = 0;
  constructor(public max: number, attrs: Attr[], vs: string, fs: string, u: Record<string, THREE.IUniform>) { const q = new THREE.PlaneGeometry(1, 1); this.g.index = q.index; this.g.attributes.position = q.attributes.position; for (const [k, s] of attrs) { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); this.at[k] = a; this.g.setAttribute(k, a); } this.g.instanceCount = 0; this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; }
  put(v: Record<string, number[]>) { if (this.n >= this.max) return; for (const k in v) this.at[k].set(v[k], this.n * v[k].length); this.n++; }
  done() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const a of Object.values(this.at)) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
}
export class Shells {
  balls: Shell[] = []; horns: Horn[] = []; private scene = new THREE.Scene(); private u: Record<string, THREE.IUniform>; private B: Sheet4; private H: Sheet4; private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  constructor(private e: Engine) {
    this.u = { uScene: e.u.uScene, uDepth: e.u.uDepth, uFar: e.u.uFar, uGnd: e.u.uGnd, uCam: e.u.uCam, uTan: e.u.uTan, uPx: { value: 1e-3 }, uW: { value: 1.6 }, uT: { value: 0 }, uOver: { value: 0 } }; const low = e.q.name === 'Low';
    this.B = new Sheet4(low ? 14 : 26, [['aB', 4], ['aC', 4], ['aI', 4], ['aK', 4], ['aU', 3]], BALL_V, BALL_F, this.u); this.H = new Sheet4(low ? 2 : 6, [['aB', 4], ['aC', 4], ['aD', 4], ['aK', 4], ['aS', 3]], HORN_V, HORN_F, this.u); this.scene.add(this.H.mesh, this.B.mesh);
  }
  get max() { return this.B.max; }
  get any() { return this.balls.length + this.horns.length > 0; }
  /** Draws them onto whatever is on the canvas already. */
  draw(line: boolean) {
    const e = this.e, r = e.renderer, v = e.view, m = e.camera.matrixWorld.elements, X: V3 = [m[0], m[1], m[2]], Y: V3 = [m[4], m[5], m[6]], Z: V3 = [-m[8], -m[9], -m[10]], tx = e.u.uTan.value.x as number, ty = e.u.uTan.value.y as number, size = r.getDrawingBufferSize(new THREE.Vector2()); this.u.uPx.value = 2 * ty / size.y; this.u.uW.value = Math.max(1.3, 1.25 * e.dots); this.u.uT.value = performance.now() / 1000 % 1000; this.u.uOver.value = line ? 0 : 1; const pad = 8 / size.y;
    // sides of the smallest rectangle round a ball, seen along one axis of the screen
    const side = (a: number, z: number, R: number, t: number): [number, number] | null => { const D = Math.hypot(a, z); if (D <= R * 1.02) return [-1, 1]; const th = Math.atan2(a, z), q = Math.asin(R / D), lo = th - q, hi = th + q, L = Math.PI / 2 - 0.01; if (lo > L || hi < -L) return null; const x0 = lo < -L ? -1 : Math.tan(lo) / t, x1 = hi > L ? 1 : Math.tan(hi) / t; return x0 > 1 || x1 < -1 ? null : [Math.max(-1, x0 - pad), Math.min(1, x1 + pad)]; };
    this.B.n = 0; for (const s of this.balls) { if (s.r <= 0 || s.line + s.fill + s.net <= 0.003) continue; const c = sub(s.c, v.pos), a = dot(c, X), b = dot(c, Y), z = dot(c, Z), h = side(a, z, s.r, tx), w = side(b, z, s.r, ty); if (!h || !w) continue; this.B.put({ aB: [h[0], w[0], h[1], w[1]], aC: [...c, s.r], aI: [s.fill, s.line, s.net, s.mark ? 1 : 0], aK: [...s.col, s.wash], aU: norm(s.c) }); } this.B.done();
    this.H.n = 0; for (const s of this.horns) { if (s.L < 1 || s.k <= 0.003) continue; const c = sub(s.tip, v.pos), R = s.L * Math.min(12, Math.tan(s.mu)), mid: V3 = [c[0] + s.back[0] * s.L * 0.5, c[1] + s.back[1] * s.L * 0.5, c[2] + s.back[2] * s.L * 0.5], q = Math.hypot(R, s.L * 0.5), h = side(dot(mid, X), dot(mid, Z), q, tx), w = side(dot(mid, Y), dot(mid, Z), q, ty); if (!h || !w) continue; this.H.put({ aB: [h[0], w[0], h[1], w[1]], aC: [...c, s.L], aD: [...s.back, s.mu], aK: [...s.col, s.k], aS: [s.step, s.run % s.step, 0] }); } this.H.done();
    if (this.B.n + this.H.n) { r.setRenderTarget(null); r.render(this.scene, this.cam); } void len;
  }
}
