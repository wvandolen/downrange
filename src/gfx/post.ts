import { HEAD } from './chunks';
export const DOWN = HEAD + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float first;
vec3 s(float x,float y){vec3 c=textureLod(t,vUv+vec2(x,y)*px,0.).rgb; if(isnan(c.r+c.g+c.b)||isinf(c.r+c.g+c.b)) return vec3(0.); return first>.5?min(c,vec3(90.)):c;}
float k(vec3 c){return first>.5?1./(1.+max(c.r,max(c.g,c.b))*.35):1.;}
void main(){ vec3 a=s(-2.,2.),b=s(0.,2.),c=s(2.,2.),d=s(-2.,0.),e=s(0.,0.),f=s(2.,0.),g=s(-2.,-2.),h=s(0.,-2.),i=s(2.,-2.),j=s(-1.,1.),l=s(1.,1.),m=s(-1.,-1.),n=s(1.,-1.);
 vec3 q0=(j+l+m+n)*.25,q1=(a+b+d+e)*.25,q2=(b+c+e+f)*.25,q3=(d+e+g+h)*.25,q4=(e+f+h+i)*.25; float w0=.5*k(q0),w1=.125*k(q1),w2=.125*k(q2),w3=.125*k(q3),w4=.125*k(q4);
 o=vec4((q0*w0+q1*w1+q2*w2+q3*w3+q4*w4)/(w0+w1+w2+w3+w4),1.); }`;
export const UP = HEAD + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float k;
void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=textureLod(t,vUv+vec2(x,y)*px*1.0,0.).rgb*(2.-abs(float(x)))*(2.-abs(float(y))); o=vec4(c/16.*k,1.); }`;
export const FINAL = HEAD + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D tHdr,tBloom; uniform float uExp,uBloom,uSeed,uSatr,uFade; uniform vec2 uRes;
vec3 aces(vec3 c){ const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
 c=I*c; vec3 a=c*(c+.0245786)-.000090537, b=c*(.983729*c+.4329510)+.238081; return clamp(O*(a/b),0.,1.); }
vec3 srgb(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); }
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+uSeed)*43758.5453);}
void main(){ vec3 c=textureLod(tHdr,vUv,0.).rgb; vec3 b=textureLod(tBloom,vUv,0.).rgb; if(isnan(c.r+c.g+c.b)||isinf(c.r+c.g+c.b)) c=b; c=mix(c,b,uBloom); c*=uExp*1.35; float l=dot(c,vec3(.2126,.7152,.0722)); c=max(vec3(0.),l+(c-l)*uSatr); c=srgb(aces(c)); c=mix(c,c*c*(3.-2.*c),.28)*uFade; float n=h(gl_FragCoord.xy)-.5; c+=n*(1.5/255.)+n*.012*(1.-smoothstep(0.,.55,dot(c,vec3(.33)))); o=vec4(c,1.); }`;
