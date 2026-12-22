// Tiling noise volumes and tiles, painted on the GPU at start-up so nothing has to be downloaded.
import * as THREE from 'three';
import { HEAD } from './chunks';
const VS = `out vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const HASH = /* glsl */`
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(ivec3 p,int per,uint s){p=((p%per)+per)%per;return vec3(pcg(uvec3(p)+uvec3(s,s*7u,s*13u)))/4294967295.;}
float worley(vec3 p,int per,uint s){ivec3 i=ivec3(floor(p));vec3 f=fract(p);float m=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec3 o=ivec3(x,y,z);vec3 q=vec3(o)+h3(i+o,per,s)-f;m=min(m,dot(q,q));}return 1.-min(1.,sqrt(m));}
float grad(ivec3 i,vec3 f,int per,uint s){return dot(h3(i,per,s)*2.-1.,f);}
float perlin(vec3 p,int per,uint s){ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 float a=mix(mix(mix(grad(i,f,per,s),grad(i+ivec3(1,0,0),f-vec3(1,0,0),per,s),u.x),mix(grad(i+ivec3(0,1,0),f-vec3(0,1,0),per,s),grad(i+ivec3(1,1,0),f-vec3(1,1,0),per,s),u.x),u.y),
 mix(mix(grad(i+ivec3(0,0,1),f-vec3(0,0,1),per,s),grad(i+ivec3(1,0,1),f-vec3(1,0,1),per,s),u.x),mix(grad(i+ivec3(0,1,1),f-vec3(0,1,1),per,s),grad(i+ivec3(1,1,1),f-vec3(1,1,1),per,s),u.x),u.y),u.z);return a;}
float pfbm(vec3 p,int per,int oct,uint s){float a=.5,v=0.;for(int i=0;i<oct;i++){v+=a*perlin(p,per,s+uint(i));p*=2.;per*=2;a*=.5;}return v;}
`;
export function buildNoise(renderer: THREE.WebGLRenderer, size: number) {
  const gl = renderer.getContext() as WebGL2RenderingContext, prev = renderer.getRenderTarget();
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  // R: perlin-worley, G B A: worley at rising frequency
  const m3 = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { z: { value: 0 } }, vertexShader: VS, fragmentShader: HEAD + HASH + /* glsl */`
    in vec2 vUv; out vec4 o; uniform float z;
    void main(){ vec3 p=vec3(vUv,z);
      float pf=clamp(pfbm(p*4.,4,5,11u)*1.25+.5,0.,1.);
      float a=worley(p*4.,4,3u),b=worley(p*8.,8,5u),c=worley(p*16.,16,7u),d=worley(p*32.,32,9u);
      float w=a*.625+b*.25+c*.125; float pw=clamp((pf-(-(1.-w)))/(1.-(-(1.-w)))*1.0,0.,1.); pw=mix(pw,pf,.35);
      o=vec4(pw,a*.6+b*.4,b*.55+c*.45,c*.5+d*.5); }` });
  const rt3 = new THREE.WebGL3DRenderTarget(size, size, size, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat });
  const t3 = rt3.texture; t3.wrapS = t3.wrapT = t3.wrapR = THREE.RepeatWrapping; t3.magFilter = THREE.LinearFilter; t3.minFilter = THREE.LinearFilter;
  quad.material = m3; for (let i = 0; i < size; i++) { m3.uniforms.z.value = (i + 0.5) / size; renderer.setRenderTarget(rt3, i); renderer.render(scene, cam); }
  const raw = (renderer.properties.get(t3) as any).__webglTexture; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, raw); gl.generateMipmap(gl.TEXTURE_3D);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.bindTexture(gl.TEXTURE_3D, null); renderer.state.reset(); renderer.setPixelRatio(renderer.getPixelRatio());
  // 2D tile. R: fbm, G: ridged, B: cell pattern, A: fine grain
  const n2 = Math.max(512, size * 4);
  const m2 = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: HEAD + HASH + /* glsl */`
    in vec2 vUv; out vec4 o;
    void main(){ vec3 p=vec3(vUv,.37); float f=pfbm(p*vec3(6.,6.,4.),6,6,21u); vec3 q=p+vec3(f*.06,f*.05,0.);
      float r=0.,a=.5; int per=5; vec3 s=p*vec3(5.,5.,4.); for(int i=0;i<5;i++){r+=a*(1.-abs(perlin(s,per,uint(40+i)))*2.4);s*=2.;per*=2;a*=.5;}
      float w=worley(q*vec3(14.,14.,14.),14,71u); float g=pfbm(p*vec3(48.,48.,8.),48,3,91u);
      o=vec4(clamp(f*1.3+.5,0.,1.),clamp(r,0.,1.),w,clamp(g*1.5+.5,0.,1.)); }` });
  const rt2 = new THREE.WebGLRenderTarget(n2, n2, { depthBuffer: false, type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 });
  quad.material = m2; renderer.setRenderTarget(rt2); renderer.render(scene, cam); renderer.setRenderTarget(prev); m3.dispose(); m2.dispose(); quad.geometry.dispose();
  return { n3: t3, n2: rt2.texture };
}
