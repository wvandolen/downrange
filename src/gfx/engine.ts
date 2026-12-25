import * as THREE from 'three';
import { asset, assetUrl } from '../app/files';
import { buildLuts, E0, skyIrradiance, sunThrough } from './atmo';
import { buildNoise } from './noise';
import { Paint } from './build';
import { CLOUDS, FSVS, PLANET } from './planet.glsl';
import { DOWN, FINAL, UP } from './post';
import { DRAW } from './draw.glsl';
import { LINE } from './mats';
import { CoastFile, Extra, RANGE_I, RANGE_O, rasterize } from './patch';
import { enu, gmst, len, mix, moonPos, mul, norm, R, sub, sunDir, upAt, V3, dot, clamp, smooth } from '../sim/earth';

export interface Quality { name: string; scale: number; maxDpr: number; msaa: number; steps: number; cSteps: number; lSteps: number; cloudRes: number; noise: number; tex: '4k' | '8k'; patch: number; shadow: number; plume: number; env: number; puffs: number }
export const QUALITY: Record<string, Quality> = {
  low: { name: 'Low', scale: 0.8, maxDpr: 2.4, msaa: 2, steps: 9, cSteps: 18, lSteps: 2, cloudRes: 0.36, noise: 64, tex: '4k', patch: 1024, shadow: 1024, plume: 18, env: 32, puffs: 900 },
  medium: { name: 'Medium', scale: 0.85, maxDpr: 1.5, msaa: 4, steps: 12, cSteps: 28, lSteps: 3, cloudRes: 0.45, noise: 96, tex: '8k', patch: 1024, shadow: 2048, plume: 26, env: 48, puffs: 1800 },
  high: { name: 'High', scale: 1, maxDpr: 1.5, msaa: 4, steps: 16, cSteps: 40, lSteps: 4, cloudRes: 0.5, noise: 128, tex: '8k', patch: 2048, shadow: 2048, plume: 36, env: 64, puffs: 3200 },
  ultra: { name: 'Ultra', scale: 1, maxDpr: 2, msaa: 4, steps: 24, cSteps: 60, lSteps: 5, cloudRes: 0.75, noise: 128, tex: '8k', patch: 2048, shadow: 4096, plume: 52, env: 96, puffs: 5000 },
};
export interface Look { pal: [string, string, string, string]; p: [number, number, number, number]; water: string }
const C = (s: string) => new THREE.Color(s);
export const LOOKS: Record<string, Look> = {   // base, plants, bare ground, wet ground | plant cover, wet reach km, field pattern, beach width km
  tidal: { pal: ['#958c6a', '#676b47', '#cfc29d', '#82785f'], p: [0.44, 0.75, 0, 0.07], water: '#35544c' },
  marsh: { pal: ['#74744f', '#4b5236', '#d6cba9', '#4c4f3d'], p: [0.6, 1.5, 0.05, 0.05], water: '#1d4a4f' },
  desert: { pal: ['#a98f68', '#8d7b57', '#c4aa80', '#8b7556'], p: [0.25, 0, 0, 0], water: '#3a6a68' },
  steppe: { pal: ['#a39265', '#83804f', '#bda981', '#6f6a4a'], p: [0.42, 0.3, 0.04, 0], water: '#3a5a58' },
  taiga: { pal: ['#46552f', '#26371f', '#8a8560', '#34432d'], p: [0.72, 0.4, 0.03, 0], water: '#1c333a' },
  tropic: { pal: ['#4c6632', '#2c4920', '#e2d6b2', '#3b4e2b'], p: [0.62, 0.25, 0.22, 0.05], water: '#1c6a70' },
  rainforest: { pal: ['#36532a', '#1f3a1a', '#a88a5e', '#2c4424'], p: [0.76, 0.5, 0, 0.03], water: '#5a5a40' },
  dryhills: { pal: ['#ab9c66', '#5a623c', '#d0c39a', '#71693f'], p: [0.42, 0.1, 0.03, 0.04], water: '#1c4a58' },
  greenhills: { pal: ['#728a42', '#41592d', '#cabc92', '#506535'], p: [0.5, 0.1, 0.12, 0.03], water: '#1d5560' },
  greencoast: { pal: ['#4f6d35', '#2d4a23', '#d2c49b', '#3e5a2f'], p: [0.66, 0.1, 0.18, 0.03], water: '#195868' },
  mountain: { pal: ['#5f6e3e', '#334a27', '#8d7d5c', '#465736'], p: [0.6, 0.2, 0.2, 0], water: '#2f5a58' },
  drycoast: { pal: ['#a69668', '#6b6f42', '#dfcf a2'.replace(' ', ''), '#80754f'], p: [0.44, 0.1, 0.25, 0.08], water: '#1f6272' },
  atoll: { pal: ['#d9cfae', '#3f5e2d', '#efe6cb', '#a9a27c'], p: [0.5, 0.05, 0, 0.05], water: '#2a9aa0' },
  sea: { pal: ['#806f50', '#4b5b34', '#d0c39a', '#605a40'], p: [0.5, 0.1, 0.1, 0.04], water: '#164a60' }, air: { pal: ['#806f50', '#4b5b34', '#d0c39a', '#605a40'], p: [0.5, 0.1, 0.1, 0.04], water: '#164a60' },
};
export interface View { pos: V3; fwd: V3; up: V3; fov: number; unix: number; near?: number; /** From inside a ship: what flies outside is only seen through its windows. */ inside?: boolean }
type U = Record<string, THREE.IUniform>;
const FAR = 6e7;

export class Engine {
  renderer: THREE.WebGLRenderer; q: Quality; scene = new THREE.Scene(); fx = new THREE.Scene(); overlay = new THREE.Scene(); camera = new THREE.PerspectiveCamera(40, 1, 0.2, FAR);
  sun = new THREE.DirectionalLight(0xffffff, 1); fire = new THREE.PointLight(0xffc890, 0, 0, 2); flood = new THREE.PointLight(0xfff1dc, 0, 0, 2); flood2 = new THREE.PointLight(0xe6efff, 0, 0, 2); stars?: THREE.Points;
  u: U; private quad: THREE.Mesh; private qs = new THREE.Scene(); private qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  rtScene!: THREE.WebGLRenderTarget; private rtCloud!: THREE.WebGLRenderTarget; rtHdr!: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = [];
  private mPlanet: THREE.ShaderMaterial; private mCloud: THREE.ShaderMaterial; private mDown: THREE.ShaderMaterial; private mUp: THREE.ShaderMaterial; private mFinal: THREE.ShaderMaterial; private mEnv: THREE.ShaderMaterial; private mDraw: THREE.ShaderMaterial;
  private cubeRT: THREE.WebGLCubeRenderTarget; private cubeCam: THREE.CubeCamera; private envScene = new THREE.Scene(); private pmrem: THREE.PMREMGenerator; private envRT: THREE.WebGLRenderTarget | null = null; private envKey = ''; private envAt = -1e9; private envPos: V3 = [0, 0, 0];
  w = 1; h = 1; dyn = 1; exposure = 1; ev = 0; auto = 1; cloudsOn = true; site: { lat: number; lon: number; up: V3; e: V3; n: V3 } = { lat: 0, lon: 0, up: [1, 0, 0], e: [0, 1, 0], n: [0, 0, 1] };
  view: View = { pos: [R + 1e7, 0, 0], fwd: [-1, 0, 0], up: [0, 0, 1], fov: 40, unix: 0 }; alt = 1; sunLight = [1, 1, 1]; skyLight = [1, 1, 1]; sunUp = 1; frame = 0; fade = 1; /** 0..1, how much of the view is flame */ flare = 0; amb = new THREE.AmbientLight(0xffffff, 0);
  onFx: ((e: Engine) => void)[] = []; /** Drawn over the finished picture. */ after: ((line: boolean) => void) | null = null; /** Canvas pixels for every CSS pixel. */ get dots() { return this.cw / Math.max(1, this.want.w); }

  constructor(canvas: HTMLCanvasElement, q: Quality) {
    this.q = q; Paint.max = q.name === 'Low' ? 1024 : 4096;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', logarithmicDepthBuffer: true, stencil: false, depth: false, preserveDrawingBuffer: false });
    const r = this.renderer; r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    const lut = buildLuts(), noise = buildNoise(r, q.noise), v3 = () => ({ value: new THREE.Vector3() });
    this.u = { uTrans: { value: lut.trans }, uMS: { value: lut.ms }, uIrr: { value: lut.irr }, uH: { value: 1 }, uUp: v3(), uSun: v3(), uE0: { value: E0 }, uN3: { value: noise.n3 }, uN2: { value: noise.n2 }, uN2s: { value: Math.max(512, q.noise * 4) }, uCloudMap: { value: null },
      uO1: v3(), uO2: v3(), uO3: v3(), uO4: v3(), uO5: v3(), uCov: { value: 0.3 }, uCovR: { value: 1400 }, uSiteN: { value: new THREE.Vector3(1, 0, 0) }, uCirrus: { value: 0.35 }, uCam: { value: new THREE.Matrix3() }, uTan: { value: new THREE.Vector2() }, uPix: { value: 0.001 }, uRes: { value: new THREE.Vector2() },
      uDay: { value: null }, uNight: { value: null }, uCoast: { value: null }, uHeight: { value: null }, uMoon: { value: null }, uPatchI: { value: null }, uPatchO: { value: null }, uSE: v3(), uSN: v3(), uCamL: v3(), uHalf: { value: new THREE.Vector2(42, 520) }, uRange: { value: new THREE.Vector2(RANGE_I, RANGE_O) }, uHasPatch: { value: 0 },
      uPal: { value: [v3().value, v3().value, v3().value, v3().value] }, uPalP: { value: new THREE.Vector4(0.5, 0.2, 0, 0.05) }, uWater: v3(), uMoonDir: v3(), uMoonK: { value: 1 }, uChart: { value: 0 }, uCoastK: { value: 0 }, uMw: { value: 0 }, uGalP: v3(), uGalC: v3(), uTime: { value: 0 }, uVolMax: { value: 420 }, uGlow: { value: 1 }, uSteps: { value: q.steps }, uFire: { value: new THREE.Vector4(0, 0, 0, 0) }, uFireC: { value: new THREE.Vector3(1, 0.7, 0.4) }, uFlood: { value: new THREE.Vector4(0, 0, 0, 0) }, uTexK: { value: 4.9 },
      uScene: { value: null }, uCloud: { value: null }, uCRes: { value: new THREE.Vector2() }, uDepth: { value: null }, uFar: { value: FAR }, uCSteps: { value: q.cSteps }, uFrame: { value: 0 }, uGnd: { value: new THREE.Vector4(0, 0, 1, 1) } };
    const mk = (fs: string, defines: Record<string, any> = {}, u: U = this.u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FSVS, fragmentShader: fs, uniforms: u, defines, depthTest: false, depthWrite: false, toneMapped: false });
    this.mPlanet = mk(PLANET, { COMPOSITE: 1 }); this.mCloud = mk(CLOUDS, { LSTEPS: q.lSteps, FINE: q.name === 'Low' ? 3 : q.name === 'Ultra' ? 7 : 5 });
    this.mDown = mk(DOWN, {}, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }); this.mUp = mk(UP, {}, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }); this.mUp.blending = THREE.AdditiveBlending; this.mUp.transparent = true;
    this.mFinal = mk(FINAL, {}, { tHdr: { value: null }, tBloom: { value: null }, uExp: { value: 1 }, uBloom: { value: 0.07 }, uSeed: { value: 0 }, uSatr: { value: 1.06 }, uFade: { value: 1 }, uRes: this.u.uRes });
    const col = (r: number, g: number, b: number) => ({ value: new THREE.Vector3(r, g, b) }); this.mDraw = mk(DRAW, {}, { ...this.u, uRes: { value: new THREE.Vector2(1, 1) }, tFx: { value: null }, tB0: { value: null }, tB1: { value: null }, uExp: { value: 1 }, uW: { value: 2 }, uInk: col(0.87, 0.92, 0.93), uDim: col(0.42, 0.52, 0.55), uCol: col(0.95, 0.41, 0.11), uSunS: v3(), uCloudK: { value: 1 } });
    this.mEnv = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: { ...this.u, uPix: { value: 1.57 / q.env }, uSteps: { value: 8 } }, vertexShader: `out vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: PLANET.replace('in vec2 vUv;', 'in vec3 vDir; const vec2 vUv=vec2(0.);').replace('planet(rayDir(vUv),tg)', 'planet(normalize(vDir),tg)') });
    this.cubeRT = new THREE.WebGLCubeRenderTarget(q.env, { type: THREE.HalfFloatType, generateMipmaps: false }); this.cubeCam = new THREE.CubeCamera(0.1, 10, this.cubeRT); this.envScene.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), this.mEnv)); this.pmrem = new THREE.PMREMGenerator(r);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs.add(this.quad);
    this.scene.matrixWorldAutoUpdate = true; this.scene.add(this.sun, this.sun.target, this.fire, this.flood, this.flood2, this.amb);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(q.shadow, q.shadow); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.06; this.sun.shadow.camera.near = 1; this.sun.shadow.camera.far = 2400;
  }
  async loadTextures(base: string, progress?: (k: number) => void) {
    const L = new THREE.TextureLoader(), t = this.q.tex; let n = 0; const names: [string, string, boolean][] = [['uDay', `day_${t}`, true], ['uNight', `night_${t}`, false], ['uCoast', `coast_${t}`, false], ['uHeight', `height_${t}`, false], ['uCloudMap', 'clouds_4k', false], ['uMoon', 'moon', false]];
    this.u.uTexK.value = t === '8k' ? 4.9 : 9.8;
    await Promise.all(names.map(async ([k, f, srgb]) => { const x = await L.loadAsync(await assetUrl(`${base}tex/${f}.webp`)); x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.wrapS = THREE.RepeatWrapping; x.wrapT = THREE.ClampToEdgeWrapping; x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = true; if (!srgb) { x.format = THREE.RedFormat; (x as any).internalFormat = 'R8'; } this.u[k].value = x; this.renderer.initTexture(x); progress?.(++n / names.length); }));
  }
  /** Real stars down to magnitude 6, placed for the moment of the flight. */
  async loadStars(url: string) {
    const raw = atob((await (await asset(url)).json()).d), by = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) by[i] = raw.charCodeAt(i); const b = new Uint16Array(by.buffer), n = b.length / 4, p = new Float32Array(n * 3), c = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const ra = b[i * 4] / 65535 * 2 * Math.PI, de = (b[i * 4 + 1] / 65535 * 180 - 90) * Math.PI / 180, m = b[i * 4 + 2] / 4000 - 2, bv = b[i * 4 + 3] / 20000 - 0.4; p.set([Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)], i * 3); const t = clamp((bv + 0.3) / 2), hot = [0.72, 0.84, 1.25], mid = [1, 0.97, 0.92], cool = [1.25, 0.82, 0.5], q = t < 0.4 ? hot.map((x, k) => x + (mid[k] - x) * t / 0.4) : mid.map((x, k) => x + (cool[k] - x) * (t - 0.4) / 0.6); c.set([q[0], q[1], q[2], Math.pow(10, -0.4 * m)], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('col', new THREE.BufferAttribute(c, 4));
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { ...this.u, uRot: { value: new THREE.Matrix3() }, uStar: { value: 1 }, uPx: { value: 1 } }, vertexShader: `precision highp sampler3D;
      in vec4 col; out vec3 vC; uniform mat3 uRot; uniform float uStar,uPx; uniform vec3 uUp; uniform float uH; uniform sampler2D uTrans; void main(){ vec3 d=uRot*position; float R=6371.,mu=dot(d,uUp), mh=-sqrt(max(0.,1.-pow(R/(R+uH),2.))); float air=exp(-min(6.,.13/max(.02,mu+.06))*exp(-uH/8.)); float s=uStar*pow(col.a,.55)*air*smoothstep(mh-.001,mh+.012,mu); vC=col.rgb*s; vec4 e=projectionMatrix*viewMatrix*vec4(d*1e6,1.); gl_Position=e; gl_PointSize=uPx*(1.4+1.5*clamp(col.a*1.6,0.,2.4)); if(s<.0008) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `in vec3 vC; out vec4 o; uniform sampler2D uScene,uCloud; uniform vec2 uRes; void main(){ vec2 q=gl_PointCoord*2.-1.; float k=exp(-dot(q,q)*3.2); vec2 u=gl_FragCoord.xy/uRes; k*=(1.-textureLod(uScene,u,0.).a)*textureLod(uCloud,u,0.).a; o=vec4(vC*k,1.); }` }); this.stars = new THREE.Points(g, m); this.stars.frustumCulled = false; this.stars.renderOrder = -5; this.fx.add(this.stars);
  }
  borders?: THREE.LineSegments; /** Lines of latitude and longitude, for the map. */ net?: THREE.LineSegments; /** Country outlines as they come from the file: `q` degrees per unit, each ring a start and then steps. */ world?: { q: number; c: [string, number[][]][] };
  /** Country outlines, drawn only on the globe and the map. */
  async loadWorld(url: string) {
    const d = this.world = await (await asset(url)).json(), q = d.q as number, P: number[] = []; const pt = (lo: number, la: number) => P.push(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)); for (const [, rings] of d.c as [string, number[][]][]) for (const r of rings) { let x = r[0], y = r[1]; const x0 = x, y0 = y; const seg = (a: number, b: number, c: number, e: number) => { const n = Math.max(1, Math.ceil(Math.hypot(c - a, e - b) * q / 1.5)), k = q * Math.PI / 180; if (Math.abs(c - a) * q > 180) return; for (let i = 0; i < n; i++) { pt((a + (c - a) * i / n) * k, (b + (e - b) * i / n) * k); pt((a + (c - a) * (i + 1) / n) * k, (b + (e - b) * (i + 1) / n) * k); } }; for (let i = 2; i < r.length; i += 2) { const u = x + r[i], v = y + r[i + 1]; seg(x, y, u, v); x = u; y = v; } seg(x, y, x0, y0); }
    const net: number[] = [], K = Math.PI / 180, at = (lo: number, la: number) => net.push(Math.cos(la * K) * Math.cos(lo * K), Math.cos(la * K) * Math.sin(lo * K), Math.sin(la * K)); for (let la = -80; la <= 80; la += 10) for (let lo = 0; lo < 360; lo += 2.5) { at(lo, la); at(lo + 2.5, la); } for (let lo = 0; lo < 360; lo += 10) for (let la = -80; la < 80; la += 2.5) { at(lo, la); at(lo, la + 2.5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uCamK: { value: new THREE.Vector3() }, uUp: this.u.uUp, uH: this.u.uH, uA: { value: 0 }, uC: { value: 1 } }, vertexShader: `uniform vec3 uCamK,uUp; uniform float uH; out float vA; void main(){ vec3 n=position, p=n*6371.; vec3 r=p-uCamK; float c=dot(n,normalize(-r)); vA=smoothstep(.0,.22,c); gl_Position=projectionMatrix*viewMatrix*vec4(r*1000.,1.); if(c<=0.) gl_Position=vec4(2.,2.,2.,1.); }`, fragmentShader: `in float vA; out vec4 o; uniform float uA,uC; void main(){ float a=clamp(vA,0.,1.)*uA; o=vec4(vec3(uC)*a,a); }` }); this.borders = new THREE.LineSegments(g, m); this.borders.frustumCulled = false; this.borders.renderOrder = -4; this.borders.visible = false; this.fx.add(this.borders); const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(net, 3)); const m2 = m.clone(); m2.uniforms = { ...m.uniforms, uA: { value: 0 } }; this.net = new THREE.LineSegments(g2, m2); this.net.frustumCulled = false; this.net.renderOrder = -4; this.net.visible = false; this.fx.add(this.net);
  }
  setSite(lat: number, lon: number, look: string, coast?: CoastFile | null, extra?: Extra) {
    const up = upAt(lat, lon), f = enu(up); this.site = { lat, lon, up, e: f.e, n: f.n };
    const s = (k: string, v: V3) => (this.u[k].value as THREE.Vector3).set(...v); s('uSiteN', up); s('uSE', f.e); s('uSN', f.n);
    const l = LOOKS[look] ?? LOOKS.steppe; l.pal.forEach((c, i) => { const k = C(c); this.u.uPal.value[i].set(k.r, k.g, k.b); }); this.u.uPalP.value.set(...l.p); const w = C(l.water); this.u.uWater.value.set(w.r, w.g, w.b);
    this.u.uPatchI.value?.dispose(); this.u.uPatchO.value?.dispose(); this.u.uPatchI.value = this.u.uPatchO.value = null; this.u.uHasPatch.value = 0;
    if (coast) { this.u.uPatchI.value = rasterize(coast.inner, this.q.patch, RANGE_I, false, extra); this.u.uPatchO.value = rasterize(coast.outer, Math.min(1024, this.q.patch), RANGE_O, false); this.u.uHalf.value.set(coast.inner.half / 1000, coast.outer.half / 1000); this.u.uHasPatch.value = 1; }
    this.envKey = '';
  }
  private want = { w: 64, h: 64, dpr: 1 }; private cw = 0; private ch = 0;
  /** Only takes note. Setting the size of a canvas wipes it, so that is left to `fit`, right before something is drawn: a wiped canvas on screen is a black flash. */
  resize(w: number, h: number, dpr: number) { this.want = { w, h, dpr }; }
  /** Call first in every frame. The canvas keeps its size while the picture inside it gets softer or sharper with `dyn`. */
  fit() {
    const q = this.want, s = Math.min(q.dpr, this.q.maxDpr) * this.q.scale, CW = Math.max(64, Math.round(q.w * s)), CH = Math.max(64, Math.round(q.h * s)); if (CW !== this.cw || CH !== this.ch) { this.cw = CW; this.ch = CH; this.renderer.setSize(CW, CH, false); }
    const W = Math.max(64, Math.round(CW * this.dyn)), H = Math.max(64, Math.round(CH * this.dyn)); if (W === this.w && H === this.h) return; this.w = W; this.h = H; for (const t of [this.rtScene, this.rtCloud, this.rtHdr, ...this.mips]) t?.dispose(); (this.rtScene?.depthTexture as any)?.dispose?.();
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false } as const;
    const d = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter;
    this.rtScene = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true, depthTexture: d, samples: this.q.msaa });
    const cw = Math.max(32, Math.round(W * this.q.cloudRes)), ch = Math.max(32, Math.round(H * this.q.cloudRes)); this.rtCloud = new THREE.WebGLRenderTarget(cw, ch, { ...o, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.rtHdr = new THREE.WebGLRenderTarget(W, H, o); this.mips = []; let mw = W, mh = H; for (let i = 0; i < 6; i++) { mw = Math.max(4, mw >> 1); mh = Math.max(4, mh >> 1); this.mips.push(new THREE.WebGLRenderTarget(mw, mh, o)); }
    this.u.uRes.value.set(W, H); this.u.uCRes.value.set(cw, ch); this.u.uScene.value = this.rtScene.texture; this.u.uDepth.value = d; this.u.uCloud.value = this.rtCloud.texture; this.camera.aspect = W / H;
  }
  private pass(m: THREE.ShaderMaterial, rt: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.renderer.setRenderTarget(rt); this.renderer.render(this.qs, this.qc); }
  /** Point the camera and refresh everything that depends on where it is and what time it is. */
  setView(v: View, simTime: number) {
    this.view = v; const u = this.u, r = len(v.pos), up = mul(v.pos, 1 / r), h = Math.max(0.0006, (r - R) / 1000); this.alt = h;
    const f = norm(v.fwd); let rt = norm([f[1] * v.up[2] - f[2] * v.up[1], f[2] * v.up[0] - f[0] * v.up[2], f[0] * v.up[1] - f[1] * v.up[0]]); const cu: V3 = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]];
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...rt), new THREE.Vector3(...cu), new THREE.Vector3(-f[0], -f[1], -f[2])); this.camera.position.set(0, 0, 0); this.camera.quaternion.setFromRotationMatrix(m); this.camera.fov = v.fov; this.camera.near = v.near ?? 0.3; this.camera.far = FAR; this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld(true);
    (u.uCam.value as THREE.Matrix3).setFromMatrix4(m); const ty = Math.tan(v.fov * Math.PI / 360); u.uTan.value.set(ty * this.camera.aspect, ty); u.uPix.value = 2 * ty / this.h; u.uH.value = h; u.uUp.value.set(...up); u.uGnd.value.set(up[0], up[1], up[2], Math.max(0.3, r - R));
    const s = sunDir(v.unix), mp = moonPos(v.unix); u.uSun.value.set(...s); u.uMoonDir.value.set(...norm(sub(mp, v.pos))); u.uTime.value = simTime % 4000;
    const km = mul(v.pos, 0.001), fr = (k: string, F: number) => u[k].value.set(...km.map(x => { const y = x * F; return y - Math.floor(y); }) as V3); fr('uO1', 1 / 17); fr('uO2', 1 / 2.3); fr('uO3', 1 / 210); fr('uO4', 1 / 0.43); fr('uO5', 1 / 58);
    const rel = sub(v.pos, mul(this.site.up, R)); u.uCamL.value.set(dot(rel, this.site.e) / 1000, dot(rel, this.site.n) / 1000, dot(rel, this.site.up) / 1000);
    const cs = dot(up, s); this.sunUp = cs; this.sunLight = sunThrough(h, cs).map(x => x * E0); this.skyLight = skyIrradiance(Math.min(60, h), cs);
    u.uCovR.value = 1400 * smooth(5000, 1200, h) + 1; const S = Math.max(...this.sunLight), col = this.sunLight.map(x => x / (S || 1)); this.sun.color.setRGB(col[0], col[1], col[2]); this.sun.intensity = S;
    u.uVolMax.value = this.cloudsOn ? clamp(260 + h * 3.2, 260, 1100) * smooth(1100, 700, h) + 0.001 : 0.001;
    this.expose();
  }
  /** Eye adaptation, worked out from the light in the scene instead of read back from the GPU. Runs again once the flames of this very frame are known: with those of the last one, the first picture after a cut away from a burning engine comes out black. */
  expose() {
    const v = this.view, u = this.u, h = this.alt, cs = this.sunUp, S = Math.max(...this.sunLight);
    const lit = Math.max((Math.max(0, cs) * S * 0.5 + this.skyLight[1] * 1.2) / Math.PI, S * 0.27 / Math.PI), hi = smooth(20, 90, h), day = Math.max(lit, hi * smooth(-0.35, 0.05, cs) * 0.75, 0.016); this.auto = 0.62 / Math.pow(day, 0.72); this.exposure = clamp(this.auto, 0.42, 5.5) * Math.pow(2, this.ev) / (1 + 2.4 * this.flare * smooth(0.9, 3.6, this.auto));
    if (this.borders?.visible || this.net?.visible) { const b = (this.borders!.material as THREE.ShaderMaterial).uniforms; b.uCamK.value.set(v.pos[0] / 1000, v.pos[1] / 1000, v.pos[2] / 1000); b.uC.value = 0.62 / this.exposure; }
    if (this.stars) { const q = (this.stars.material as THREE.ShaderMaterial).uniforms, a = -gmst(v.unix), c2 = Math.cos(a), s2 = Math.sin(a); q.uRot.value.set(c2, -s2, 0, s2, c2, 0, 0, 0, 1); const skyB = this.skyLight[1] / 3.14 * Math.exp(-h / 14); q.uStar.value = 4.6 / this.exposure * clamp(1 - skyB * 9) * mix(1, 0.34 * smooth(34, 85, h), smooth(-0.16, 0.0, cs)) * (1 - 0.6 * this.flare); q.uPx.value = Math.max(1.15, this.h / 700); u.uMw.value = this.alt > 1500 ? 0 : 0.085 / this.exposure * clamp(1 - skyB * 14) * smooth(-0.02, -0.2, cs) * (1 - 0.8 * this.flare); const turn = (ra: number, de: number): V3 => { const r = ra * Math.PI / 180, d = de * Math.PI / 180, x = Math.cos(d) * Math.cos(r), y = Math.cos(d) * Math.sin(r); return [c2 * x - s2 * y, s2 * x + c2 * y, Math.sin(d)]; }; u.uGalP.value.set(...turn(192.86, 27.13)); u.uGalC.value.set(...turn(266.42, -29)); }
  }
  focusLight(center: V3, radius: number) {   // centre in metres relative to the camera
    const s = this.u.uSun.value as THREE.Vector3, c = new THREE.Vector3(...center), L = this.sun; L.target.position.copy(c); L.position.copy(c).addScaledVector(s, 1200); L.target.updateMatrixWorld(); const k = L.shadow.camera; k.left = k.bottom = -radius; k.right = k.top = radius; k.near = 1; k.far = 2600; k.updateProjectionMatrix(); L.shadow.normalBias = radius / this.q.shadow * 2.2; this.renderer.shadowMap.autoUpdate = this.sun.intensity > 0.02;
  }
  /** The Sun shining into a cabin a few metres wide. The outside view covers half a kilometre with the same shadow picture, which is far too coarse for a window. */
  cabinLight(center: V3, radius: number) { const s = this.u.uSun.value as THREE.Vector3, L = this.sun, c = L.target.position.set(...center); L.position.copy(c).addScaledVector(s, radius * 4); L.target.updateMatrixWorld(); const k = L.shadow.camera; k.left = k.bottom = -radius; k.right = k.top = radius; k.near = radius; k.far = radius * 8; k.updateProjectionMatrix(); L.shadow.normalBias = radius / this.q.shadow * 1.5; this.renderer.shadowMap.autoUpdate = this.sun.intensity > 0.02; }
  updateEnv(force = false) {
    const v = this.view, key = [Math.round(Math.log2(this.alt + 0.05) * 3), Math.round(v.pos[0] / 6e4), Math.round(v.pos[1] / 6e4), Math.round(v.pos[2] / 6e4), Math.round(this.sunUp * 60)].join(); const cut = len(sub(v.pos, this.envPos)) > Math.max(4000, this.alt * 400); if (!force && !cut && (key === this.envKey || this.frame - this.envAt < 12)) return; this.envPos = v.pos; this.envKey = key; this.envAt = this.frame;
    const fw = this.u.uFire.value.w; this.u.uFire.value.w = 0; const vm = this.u.uVolMax.value; this.u.uVolMax.value = 0.001; this.cubeCam.update(this.renderer, this.envScene); this.u.uVolMax.value = vm; this.u.uFire.value.w = fw;
    const old = this.envRT; this.envRT = (this.pmrem as any).fromCubemap(this.cubeRT.texture, old ?? undefined); this.scene.environment = this.envRT!.texture;
  }
  /** Compiles what is in the scenes for the targets they are drawn into; gives up waiting after six seconds. */
  async warm() { this.fit(); const r = this.renderer; if (!this.scene.environment) this.updateEnv(true); r.setRenderTarget(this.rtScene); const a = r.compileAsync(this.scene, this.camera); r.setRenderTarget(this.rtHdr); const b = r.compileAsync(this.fx, this.camera); r.setRenderTarget(null); await Promise.race([Promise.all([a, b]), new Promise(ok => setTimeout(ok, 6000))]); }
  /** Off for the picture, on for the operator's line drawing of the same scene. */
  drawing = false; private lines = new THREE.Scene(); lineCol: [number, number, number] = [0.95, 0.41, 0.11];
  private draw() {
    const r = this.renderer, S = this.stars, B = this.borders; if (!this.scene.environment) this.updateEnv(true); LINE.value = 1; const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rtScene); r.setClearColor(0x000000, 0); r.clear(true, true, false); r.render(this.scene, this.camera); LINE.value = 0; r.shadowMap.autoUpdate = au;
    r.setRenderTarget(this.rtCloud); r.setClearColor(0x000000, 1); r.clear(true, false, false); for (const f of this.onFx) f(this); const s0 = S?.visible, b0 = B?.visible, n0 = this.net?.visible; if (S) S.visible = false; if (B) B.visible = false; if (this.net) this.net.visible = false; r.setRenderTarget(this.rtHdr); r.setClearColor(0x000000, 0); r.clear(true, false, false); r.render(this.fx, this.camera); if (S) S.visible = s0!; if (B) B.visible = b0!; if (this.net) this.net.visible = n0!;
    let src = this.rtHdr.texture; for (let i = 0; i < 2; i++) { const D = this.mDown.uniforms; D.t.value = src; D.first.value = 1 - i; D.px.value.set(1 / (src.image as any).width, 1 / (src.image as any).height); this.pass(this.mDown, this.mips[i]); src = this.mips[i].texture; }
    const D = this.mDraw.uniforms, k = this.cw / Math.max(1, this.want.w), m = this.camera.matrixWorld.elements, s = this.u.uSun.value as THREE.Vector3; D.uRes.value.set(this.cw, this.ch); D.uPix.value = this.u.uPix.value * this.h / this.ch; D.tFx.value = this.rtHdr.texture; D.tB0.value = this.mips[0].texture; D.tB1.value = this.mips[1].texture; D.uExp.value = this.exposure; D.uW.value = Math.max(1.25, 1.15 * k); D.uCol.value.set(...this.lineCol); D.uSunS.value.set(s.x * m[0] + s.y * m[1] + s.z * m[2], s.x * m[4] + s.y * m[5] + s.z * m[6], s.x * m[8] + s.y * m[9] + s.z * m[10]); this.pass(this.mDraw, null);
    if (B) { const b = this.lines.children[0] as THREE.LineSegments | undefined ?? this.outlines(B); const U = (b.material as THREE.ShaderMaterial).uniforms; U.uCamK.value.set(this.view.pos[0] / 1000, this.view.pos[1] / 1000, this.view.pos[2] / 1000); U.uRes.value.set(this.cw, this.ch); U.uA.value = 0.5 * smooth(40, 400, this.alt); if (U.uA.value > 0.01) { r.setRenderTarget(null); r.render(this.lines, this.camera); } } this.after?.(true);
  }
  private outlines(B: THREE.LineSegments) { const m = (B.material as THREE.ShaderMaterial).clone(); m.uniforms = { uCamK: { value: new THREE.Vector3() }, uUp: this.u.uUp, uH: this.u.uH, uA: { value: 0 }, uC: { value: 1 }, uScene: this.u.uScene, uRes: { value: new THREE.Vector2(1, 1) } }; m.fragmentShader = `in float vA; out vec4 o; uniform float uA; uniform sampler2D uScene; uniform vec2 uRes; void main(){ float a=clamp(vA,0.,1.)*uA*(1.-textureLod(uScene,gl_FragCoord.xy/uRes,0.).a); o=vec4(vec3(.62,.72,.75)*a,a); }`; const l = new THREE.LineSegments(B.geometry, m); l.frustumCulled = false; this.lines.add(l); return l; }
  render() {
    const r = this.renderer; this.frame++; r.info.reset(); if (this.drawing) { this.draw(); return; } this.updateEnv();
    r.setRenderTarget(this.rtScene); r.setClearColor(0x000000, 0); r.clear(true, true, false); r.render(this.scene, this.camera);
    if (this.cloudsOn && this.u.uVolMax.value > 1) this.pass(this.mCloud, this.rtCloud); else { r.setRenderTarget(this.rtCloud); r.setClearColor(0x000000, 1); r.clear(true, false, false); }
    this.pass(this.mPlanet, this.rtHdr); for (const f of this.onFx) f(this);
    r.setRenderTarget(this.rtHdr); r.render(this.fx, this.camera);
    let src = this.rtHdr.texture; for (let i = 0; i < this.mips.length; i++) { this.mDown.uniforms.t.value = src; this.mDown.uniforms.first.value = i ? 0 : 1; this.mDown.uniforms.px.value.set(1 / (src.image as any).width, 1 / (src.image as any).height); this.pass(this.mDown, this.mips[i]); src = this.mips[i].texture; }
    for (let i = this.mips.length - 1; i > 0; i--) { this.mUp.uniforms.t.value = this.mips[i].texture; this.mUp.uniforms.px.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); this.mUp.uniforms.k.value = 0.85; this.pass(this.mUp, this.mips[i - 1]); }
    const F = this.mFinal.uniforms; F.tHdr.value = this.rtHdr.texture; F.tBloom.value = this.mips[0].texture; F.uExp.value = this.exposure; F.uSeed.value = this.frame % 97; F.uFade.value = this.fade; this.pass(this.mFinal, null); this.after?.(false);
  }
}
