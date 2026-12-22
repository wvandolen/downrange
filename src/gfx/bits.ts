// Small flying things: igniter sparks, ice that shakes loose at liftoff, scraps at a separation, embers in the wake of a re-entry. Each one is worked out in the vertex shader from its number and the time, so nothing has to be remembered.
import * as THREE from 'three';
import { GROUND, HEAD } from './chunks';
import type { Engine } from './engine';
const VS = /* glsl */`
in float iN; out vec2 vQ; out vec3 vWp; out float vZ; flat out vec4 vC; uniform mat4 uM; uniform float uPix,uT,uDur,uLife,uSpd,uSpr,uDrag,uSize,uKind,uRing,uY0,uY1,uR; uniform vec3 uG,uAx,uSun3; uniform float uH[24];
float h(float n){return fract(sin(iN*12.9898+n*78.233)*43758.5453);}
float alt(float t){float x=clamp(t+2.,0.,22.99); int i=int(x); return mix(uH[i],uH[min(23,i+1)],fract(x));}
vec3 at(float age,float tb,out float on){
  on=1.; float a=h(1.)*6.2832, u=h(2.)*2.-1.; vec3 r=vec3(cos(a),0.,sin(a));
  if(uKind<.5){ // sparks from a ring of igniters, thrown in under the nozzles
    float n=floor(h(3.)*uRing), b=n/uRing*6.2832; vec3 o=vec3(cos(b),0.,sin(b)), side=vec3(-o.z,0.,o.x); vec3 d=normalize(-o+side*(h(4.)-.5)*uSpr*2.+vec3(0.,(h(5.)-.35)*uSpr,0.)); float v=uSpd*(.45+.55*h(6.)); return o*uR+vec3(0.,uY0,0.)+d*v*(1.-exp(-uDrag*age))/uDrag+uG*age*age*.5; }
  if(uKind<1.5){ // ice: starts on the hull where the hull was at that moment, then falls through still air
    float y=mix(uY0,uY1,h(3.)), y0=alt(tb)+y, vy=(alt(tb+.3)-alt(tb-.3))/.6, k=1.-exp(-age*uDrag); float fall=9.8/uDrag*(age-k/uDrag); vec3 p=r*(uR*1.02+(.35+1.7*h(4.))*age)+vec3(0.,y0+vy*k/uDrag-fall,0.); on=step(-1.5,p.y); return p; }
  if(uKind<2.5){ vec3 d=normalize(r*(.5+h(4.))+vec3(0.,u*.5,0.)); return r*uR+vec3(0.,uY0+u*.4,0.)+d*uSpd*(.15+.85*h(5.)*h(5.))*age+uG*age*age*.5; }
  float y=mix(uY0,uY1,h(3.)); return r*uR*(1.+.25*h(4.))+vec3(0.,y,0.)+(uAx+r*uSpr*(h(5.)-.5))*uSpd*(.5+.5*h(6.))*age; // embers down the wake
}
void main(){
  float n=uT/uLife+h(9.), k=floor(n), age=fract(n)*uLife, tb=uT-age; float on; vec3 p=at(age,tb,on), q=at(max(0.,age-(uKind<.5?.05:uKind>2.5?.022:.0)),tb,on); if(tb<0.||tb>uDur||on<.5){ gl_Position=vec4(2.,2.,2.,1.); return; }
  if(uKind>2.5&&h(11.+k)>.55){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vec3 P=(uM*vec4(p,1.)).xyz, Q=(uM*vec4(q,1.)).xyz; vec3 d=P-Q, v=normalize(P); float L=length(d); vec3 up=L>1e-4?d/L:normalize(cross(v,vec3(.3,.8,.5))), s=normalize(cross(v,up)); float w0=uSize*(.35+.65*h(7.)*h(7.)), w=max(w0,.62*uPix*length(P)), dim=min(1.,w0/w*(uKind<.5?2.2:1.6)); float f=age/uLife; if(uKind>.5&&uKind<2.5) up=cross(s,v);
  vec3 c=mix(Q,P,.5)+s*position.x*2.*w+up*position.y*(2.*w+L); vQ=position.xy*2.; vWp=c; vec4 e=viewMatrix*vec4(c,1.); vZ=-e.z; gl_Position=projectionMatrix*e;
  float tw=abs(sin(age*(6.+16.*h(8.))+h(10.)*6.)); if(uKind<.5) vC=vec4(mix(vec3(9.,6.4,3.),vec3(5.,1.5,.25),f)*(1.-f)*(1.-f)*1.6*dim,0.); else if(uKind<2.5) vC=vec4(uSun3*(.25+.9*tw*tw)*(uKind>1.5?1.-f:1.),smoothstep(0.,.06,f)*(1.-smoothstep(.8,1.,f))*dim); else vC=vec4(mix(vec3(8.,4.,1.5),vec3(4.,.8,.2),f)*(1.-f)*dim,0.); }`;
const FS = HEAD + GROUND + `in vec3 vWp; in vec2 vQ; in float vZ; flat in vec4 vC; out vec4 o; uniform sampler2D uDepth; uniform float uFar,uKind; void main(){ float z=exp2(texelFetch(uDepth,ivec2(gl_FragCoord.xy),0).r*log2(uFar+1.))-1.; if(z<vZ-.05||groundD(normalize(vWp))<length(vWp)) discard; if(uKind>.5&&uKind<2.5){ float a=step(max(abs(vQ.x),abs(vQ.y)+abs(vQ.x)*.4),.95)*vC.a; o=okA(vC.rgb*a,a); return; } float k=exp(-dot(vQ,vQ)*vec2(3.5).x); o=vec4(ok(vC.rgb*k),0.); }`;
export type Kind = 'spark' | 'ice' | 'scrap' | 'ember';
export interface BitOpt { kind: Kind; n: number; dur: number; life: number; r: number; y0: number; y1?: number; spd?: number; spr?: number; drag?: number; size: number; ring?: number; g?: number }
export class Bits {
  mesh: THREE.Mesh; u: Record<string, THREE.IUniform>;
  constructor(e: Engine, public o: BitOpt) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.setAttribute('iN', new THREE.InstancedBufferAttribute(Float32Array.from({ length: o.n }, (_, i) => i + 1), 1)); g.instanceCount = o.n;
    const v = (x: number) => ({ value: x }); this.u = { uM: { value: new THREE.Matrix4() }, uT: v(0), uDur: v(o.dur), uLife: v(o.life), uSpd: v(o.spd ?? 1), uSpr: v(o.spr ?? 0.5), uDrag: v(o.drag ?? 1), uSize: v(o.size), uKind: v(['spark', 'ice', 'scrap', 'ember'].indexOf(o.kind)), uRing: v(o.ring ?? 8), uY0: v(o.y0), uY1: v(o.y1 ?? o.y0), uR: v(o.r), uG: { value: new THREE.Vector3(0, -(o.g ?? 0), 0) }, uAx: { value: new THREE.Vector3(0, 1, 0) }, uSun3: { value: new THREE.Vector3(1, 1, 1) }, uH: { value: new Float32Array(24) }, uPix: e.u.uPix, uDepth: e.u.uDepth, uGnd: e.u.uGnd, uFar: e.u.uFar };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.visible = false; e.fx.add(this.mesh);
  }
  /** `t` counts from the first bit; `m` places the emitter relative to the camera. */
  set(t: number, m: THREE.Matrix4, sun?: number[]) { const on = t > 0 && t < this.o.dur + this.o.life; this.mesh.visible = on; if (!on) return; this.u.uT.value = t; this.u.uM.value.copy(m); if (sun) this.u.uSun3.value.set(sun[0], sun[1], sun[2]); }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
