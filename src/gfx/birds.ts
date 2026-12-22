// Pelicans over the launch site. They circle until the noise of the engines gets to them, then they leave. Like everything else they are worked out from mission time.
import * as THREE from 'three';
import { GROUND, HEAD } from './chunks';
import type { Engine } from './engine';
const VS = /* glsl */`
in float iN; out vec3 vWp; out float vZ; out vec3 vNn; uniform mat4 uM; uniform float uT,uTb,uPix;
float h(float n){return fract(sin(iN*12.9898+n*78.233)*43758.5453);}
void main(){
  float r0=55.+210.*h(2.), s=h(5.)>.5?1.:-1., w=s*(8.+3.*h(6.))/r0, a0=h(1.)*6.2832, ts=uTb+r0/340.+.5*h(4.), tc=min(uT,ts), an=a0+w*tc, t2=max(0.,uT-ts), k=1.-exp(-1.4*t2);
  vec3 o=vec3(cos(an),0.,sin(an)), tg=vec3(-o.z,0.,o.x)*s, v0=tg*(w*s)*r0, ve=normalize(o+tg*(h(7.)-.3)*.9)*(13.+5.*h(8.))+vec3(0.,2.+4.*h(9.),0.);
  vec3 p=o*r0+vec3(0.,16.+52.*h(3.)+3.*sin(tc*.31+a0),0.)+v0*t2+(ve-v0)*(t2-k/1.4), v=mix(v0,ve,k);
  vec3 f=normalize(v), R=normalize(cross(f,vec3(0.,1.,0.))), U=cross(R,f); float bank=-s*.28*(1.-k); vec3 R2=R*cos(bank)+U*sin(bank); U=cross(R2,f); R=R2;
  float glide=smoothstep(.35,.8,sin(uT*.42+h(10.)*6.28)), amp=mix(.1+.42*glide,.72,k), ph=6.2832*((2.3+.5*h(11.))*tc+(4.6+h(11.))*t2)+h(12.)*6.28;
  float x=position.x, ax=abs(x), lift=sin(ph)*amp*ax+sin(ph-1.1)*amp*.7*max(0.,ax-.5)+.1*ax; vec3 P0=(uM*vec4(p,1.)).xyz; float sc=max(1.08,2.7*uPix*length(P0)); vec3 q=R*x*(1.-.18*amp*ax)+U*(lift+position.y+position.z*.42*min(1.,ax*3.))+f*position.z;
  vec3 c=(uM*vec4(p+q*sc,1.)).xyz; vNn=mat3(uM)*normalize(U-R*sign(x)*cos(ph)*amp); vWp=c; vec4 e=viewMatrix*vec4(c,1.); vZ=-e.z; gl_Position=projectionMatrix*e; }`;
const FS = HEAD + GROUND + `in vec3 vWp; in float vZ; in vec3 vNn; out vec4 o; uniform sampler2D uDepth; uniform float uFar; uniform vec3 uSun3,uSky3,uSunD; void main(){ float z=exp2(texelFetch(uDepth,ivec2(gl_FragCoord.xy),0).r*log2(uFar+1.))-1.; if(z<vZ||groundD(normalize(vWp))<length(vWp)) discard; vec3 n=normalize(vNn); if(dot(n,vWp)>0.) n=-n; float d=dot(n,uSunD); o=okA((uSun3*(max(0.,d)*.62+max(0.,-d)*.2)+uSky3*.7)*.31,1.); }`;
export class Birds {
  mesh: THREE.Mesh; u: Record<string, THREE.IUniform>;
  constructor(e: Engine, n: number, tb: number) {
    const g = new THREE.InstancedBufferGeometry(), V: number[] = [], tri = (...p: number[]) => V.push(...p); for (const s of [1, -1]) { tri(0, 0.03, 0.15, 0, 0.03, -0.13, 0.5 * s, 0, 0.21); tri(0, 0.03, -0.13, 0.5 * s, 0, -0.04, 0.5 * s, 0, 0.21); tri(0.5 * s, 0, 0.21, 0.5 * s, 0, -0.04, 1.0 * s, 0, -0.12); } const q = [[0.1, 0], [0, 0.1], [-0.1, 0], [0, -0.09]]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; tri(0, 0.02, 0.62, a[0], a[1], 0.06, b[0], b[1], 0.06); tri(0, 0, -0.44, b[0], b[1], 0.06, a[0], a[1], 0.06); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('iN', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i + 1), 1)); g.instanceCount = n;
    this.u = { uM: { value: new THREE.Matrix4() }, uT: { value: 0 }, uTb: { value: tb }, uPix: e.u.uPix, uDepth: e.u.uDepth, uGnd: e.u.uGnd, uFar: e.u.uFar, uSunD: e.u.uSun, uSun3: { value: new THREE.Vector3() }, uSky3: { value: new THREE.Vector3() } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 0; this.mesh.visible = false; e.fx.add(this.mesh);
  }
  set(t: number, m: THREE.Matrix4, sun: number[], sky: number[]) { this.u.uT.value = t; this.u.uM.value.copy(m); this.u.uSun3.value.set(sun[0], sun[1], sun[2]); this.u.uSky3.value.set(sky[0], sky[1], sky[2]); }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
