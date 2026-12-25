// Surface materials. All of them take the live sky as their environment and can glow when the skin gets hot.
import * as THREE from 'three';
export interface HeatU { uTemp: { value: Float32Array }; uWind: { value: THREE.Vector3 }; uFrost: { value: number }; uY: { value: THREE.Vector2 }; uSoot: { value: number }; /** 1 on a vehicle, less on the ground around it */ uId: { value: number } }
export const heatU = (): HeatU => ({ uTemp: { value: new Float32Array(8).fill(290) }, uWind: { value: new THREE.Vector3(0, 1, 0) }, uFrost: { value: 0 }, uY: { value: new THREE.Vector2(0, 10) }, uSoot: { value: 0 }, uId: { value: 1 } });
type P = { c: string; m: number; r: number; k?: number; env?: number };
const K: Record<string, P> = {
  steel: { c: '#d9dcdf', m: 0.78, r: 0.36, k: 1 }, white: { c: '#e9e9e6', m: 0, r: 0.42 }, offwhite: { c: '#d8d6cf', m: 0, r: 0.55 }, black: { c: '#17181a', m: 0, r: 0.5 }, tile: { c: '#1b1c1f', m: 0, r: 0.62 }, foam: { c: '#cf8344', m: 0, r: 0.9, k: 2 }, foamdark: { c: '#b36a33', m: 0, r: 0.9, k: 2 },
  dark: { c: '#2d2f33', m: 0.5, r: 0.55 }, grey: { c: '#8d9093', m: 0.1, r: 0.55 }, bell: { c: '#55514d', m: 0.95, r: 0.36, k: 3 }, bellblack: { c: '#1d1c1c', m: 0.4, r: 0.55, k: 3 }, bellbright: { c: '#b6a893', m: 1, r: 0.24, k: 3 }, copper: { c: '#a5622f', m: 0.55, r: 0.42 }, gold: { c: '#d6a64a', m: 1, r: 0.35 }, bare: { c: '#b9bcc0', m: 0.9, r: 0.38 }, teal: { c: '#2f8a86', m: 0, r: 0.5 }, sage: { c: '#8c9488', m: 0.1, r: 0.6 }, orange: { c: '#d2622a', m: 0, r: 0.6 }, red: { c: '#b3271e', m: 0, r: 0.5 }, carbon: { c: '#141517', m: 0.2, r: 0.38 }, glass: { c: '#0b0d10', m: 0.1, r: 0.08 },
  concrete: { c: '#a3a097', m: 0, r: 0.95, k: 4 }, steelpaint: { c: '#8e959b', m: 0.2, r: 0.6 }, truss: { c: '#7c8288', m: 0.35, r: 0.55 }, ground: { c: '#8b8570', m: 0, r: 1 }, tank: { c: '#eceae4', m: 0, r: 0.4 }, rust: { c: '#7b4a30', m: 0.1, r: 0.85 }, yellow: { c: '#d8a51c', m: 0, r: 0.5 }, solar: { c: '#1a2c5c', m: 0.4, r: 0.26 },
  // inside a cabin: suits, dummies, seats and walls
  suitwhite: { c: '#d9dbd9', m: 0, r: 0.78 }, suitgrey: { c: '#7f868b', m: 0, r: 0.8 }, suitdark: { c: '#24272b', m: 0, r: 0.72 }, suitorange: { c: '#cf4f14', m: 0, r: 0.78 }, suitblue: { c: '#2f62a8', m: 0, r: 0.78 }, suitpale: { c: '#7f9fc4', m: 0, r: 0.8 }, suitsilver: { c: '#b9bdc0', m: 0.75, r: 0.44 }, suittan: { c: '#a5834f', m: 0, r: 0.8 }, trimblue: { c: '#2b57a6', m: 0, r: 0.7 }, dummy: { c: '#c79a6b', m: 0, r: 0.62 }, mark: { c: '#f0b90b', m: 0, r: 0.5 }, strap: { c: '#4b5158', m: 0, r: 0.85 }, webbing: { c: '#8b8f86', m: 0, r: 0.9 }, visor: { c: '#0c0e12', m: 0.3, r: 0.07 }, helmet: { c: '#e8e9e7', m: 0, r: 0.26 }, couch: { c: '#33383e', m: 0, r: 0.8 }, couchtan: { c: '#8d8266', m: 0, r: 0.85 }, couchred: { c: '#7c3326', m: 0, r: 0.8 }, padwhite: { c: '#d3d6d6', m: 0, r: 0.68 }, padgrey: { c: '#9aa2a6', m: 0, r: 0.75 }, padgreen: { c: '#7e8f80', m: 0, r: 0.72 }, padtan: { c: '#b7a98a', m: 0, r: 0.75 }, frame: { c: '#5c646b', m: 0.55, r: 0.42 }, bolt: { c: '#9ba1a6', m: 0.85, r: 0.34 }, cable: { c: '#1d1f22', m: 0, r: 0.6 }, tortilla: { c: '#e2a83e', m: 0, r: 0.9 }, lettuce: { c: '#5c9a35', m: 0, r: 0.9 }, tomato: { c: '#c8361f', m: 0, r: 0.8 },
};
const cache = new Map<string, THREE.MeshStandardMaterial>();
/** 1 while the operator's camera draws: surfaces then give their direction and tone instead of their colour. */
export const LINE = { value: 0 };
export const FULL_GLOW = /* glsl */`
vec3 bbody(float T){ float x=clamp((T-760.)/1500.,0.,1.); return vec3(1.,.16+.62*x,.03+.55*x*x)*pow(x,1.7)*9.; }`;
export function material(kind: string, h: HeatU, map?: THREE.Texture, rough?: number, metal?: number): THREE.MeshStandardMaterial {
  const p = K[kind] ?? K.white, m = new THREE.MeshStandardMaterial({ color: map ? 0xffffff : new THREE.Color(p.c), metalness: metal ?? p.m, roughness: rough ?? p.r, map: map ?? null, envMapIntensity: 1 }); const k = p.k ?? 0;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, h, { uLine: LINE });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying vec3 vObjN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=(modelMatrix*vec4(0.,0.,0.,1.)).xyz*0.+position; vObjN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vObj; varying vec3 vObjN; uniform float uTemp[8]; uniform vec3 uWind; uniform float uFrost; uniform vec2 uY; uniform float uSoot,uLine,uId; ${FULL_GLOW}
float hh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${k === 1 ? `{ float ring=floor(vObj.y/1.83); vec3 q=vec3(vObj.x,vObj.y*.9+ring*7.,vObj.z); float fade=exp(-length(vViewPosition)*.0016); normal=normalize(normal+(vec3(vn(q*.9),vn(q*.9+9.),vn(q*.9+19.))-.5)*.085*fade+(vec3(vn(q*vec3(3.,.4,3.)),0.,vn(q*vec3(3.,.4,3.)+7.))-.5)*.05*fade); }` : k === 2 ? `{ float fade=exp(-length(vViewPosition)*.007); vec3 q=vObj*vec3(2.1,1.3,2.1); vec3 b=vec3(vn(q),vn(q+9.),vn(q+19.))-.5, b2=vec3(vn(vObj*7.),vn(vObj*7.+9.),vn(vObj*7.+19.))-.5; normal=normalize(normal+b*.1*fade+b2*.07*exp(-length(vViewPosition)*.02)); }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
${k === 1 ? 'roughnessFactor*=.75+.6*vn(vec3(vObj.x*.7,floor(vObj.y/1.83)*3.1,vObj.z*.7)); ' : ''}{ float fz=smoothstep(.25,.8,vn(vObj*.8)*.6+vn(vObj*3.1)*.4+uFrost*.5-.25)*uFrost; roughnessFactor=mix(roughnessFactor,.85,fz); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ ${k === 2 ? 'diffuseColor.rgb*=.8+.34*vn(vObj*vec3(.6,.25,.6))+.12*(vn(vObj*7.)-.5);' : k === 4 ? 'diffuseColor.rgb*=.75+.45*vn(vObj*.22)*vn(vObj*1.7+3.);' : k === 3 ? 'diffuseColor.rgb*=.8+.4*vn(vec3(vObj.y*3.));' : 'diffuseColor.rgb*=.965+.07*vn(vObj*.7);'} float fz=smoothstep(.2,.75,vn(vObj*vec3(.8,.35,.8))*.6+vn(vObj*3.1)*.4+uFrost*.6-.3)*uFrost*smoothstep(.06,.3,dot(diffuseColor.rgb,vec3(.33))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.93,.96),fz*.85); float st=clamp((vObj.y-uY.x)/(uY.y-uY.x),0.,1.); diffuseColor.rgb*=1.-uSoot*.75*(1.-st)*(.5+.7*vn(vObj*vec3(.5,.12,.5))); }`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-uFrost*.7*smoothstep(.2,.75,vn(vObj*vec3(.8,.35,.8))*.6+vn(vObj*3.1)*.4+uFrost*.6-.3);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float st=clamp((vObj.y-uY.x)/max(.01,uY.y-uY.x),0.,.999)*7.; int i=int(st); float T=mix(uTemp[i],uTemp[min(7,i+1)],fract(st)); float w=clamp(dot(normalize(vObjN),uWind)*.75+.35,0.,1.); T=mix(min(T,520.),T,w)*(.96+.08*vn(vObj*1.3)); totalEmissiveRadiance+=bbody(T); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(uLine>.5) gl_FragColor=vec4(normal.xy*.5+.5,dot(diffuseColor.rgb,vec3(.3,.6,.1)),uId);');
  };
  m.customProgramCacheKey = () => 'v' + k + (map ? 'm' : ''); return m;
}
export const shared = heatU(); shared.uId.value = 0.8;
export function plain(kind: string) { let m = cache.get(kind); if (!m) { m = material(kind, shared); cache.set(kind, m); } return m; }
