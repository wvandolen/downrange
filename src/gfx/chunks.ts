// GLSL shared by the planet, cloud, plume and smoke shaders. Distances in km, directions in the Earth-fixed frame.
export const HEAD = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;
#define PI 3.14159265
const float R=6371.0, RT=6471.0;
// Infinity and not-a-number, told by their bits. Phone GPU compilers may assume isnan() never happens and drop it; one such pixel turns the whole picture black by way of the glow.
bool bad(float x){return (floatBitsToUint(x)&0x7f800000u)==0x7f800000u;}
float ok(float x){return bad(x)?${(globalThis as any).__bad ? '5.9e4' /* tools/scan.mjs counts these */ : '0.'}:clamp(x,0.,6e4);}
vec3 ok(vec3 c){return vec3(ok(c.r),ok(c.g),ok(c.b));}
vec4 okA(vec3 c,float a){return vec4(ok(c),bad(a)?0.:clamp(a,0.,1.));}
`;
export const ATMO = /* glsl */`
uniform sampler2D uTrans, uMS, uIrr;
uniform float uH; uniform vec3 uUp, uSun; uniform float uE0;
const vec3 bR=vec3(5.802e-3,13.558e-3,33.1e-3); const float bM=3.996e-3, bMa=0.44e-3; const vec3 bO=vec3(0.65e-3,1.881e-3,0.085e-3);
float sat(float x){return clamp(x,0.,1.);}
float remap(float v,float a,float b,float c,float d){return c+(v-a)*(d-c)/(b-a);}
vec3 ext(float h){return bR*exp(-h/8.)+(bM+bMa)*exp(-h/1.2)+bO*max(0.,1.-abs(h-25.)/15.);}
vec3 sunT(float h,float mu){
  float hc=clamp(h,0.,99.9), r=R+hc, mH=-sqrt(max(0.,1.-(R/(R+max(h,0.)))*(R/(R+max(h,0.)))));
  float vis=smoothstep(-.0047,.0047,mu-mH); if(vis<=0.) return vec3(0.);
  if(h>100.){float b=(R+h)*mu, rm=(R+h)*(R+h)-b*b; if(mu>0.||rm>RT*RT) return vec3(vis);}
  float H=sqrt(RT*RT-R*R), rho=sqrt(max(0.,hc*(2.*R+hc))), dd=-r*mu+sqrt(max(0.,r*r*(mu*mu-1.)+RT*RT)), a=RT-r, b2=rho+H;
  vec2 uv=vec2((dd-a)/(b2-a),rho/H); uv=(uv*vec2(255.,63.)+.5)/vec2(256.,64.);
  return textureLod(uTrans,uv,0.).rgb*vis;
}
vec3 msL(float h,float cs){return textureLod(uMS,(vec2(cs*.5+.5,sat(h/99.5))*31.+.5)/32.,0.).rgb;}
vec3 skyIrr(float h,float cs){return textureLod(uIrr,vec2((sat((cs+.4)/1.4)*63.+.5)/64.,(sqrt(sat(h/60.))*15.+.5)/16.),0.).rgb;}
float phR(float c){return .0596831*(1.+c*c);}
float hg(float c,float g){float k=1.+g*g-2.*g*c;return .0795775*(1.-g*g)/(k*sqrt(k));}
float phM(float c){float g=.8;return .1193662*((1.-g*g)*(1.+c*c))/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5));}
// height above the sphere at distance t along a ray, written so it stays exact close to the ground
float hAt(float t,float mu){float q=uH*(2.*R+uH)+2.*(R+uH)*mu*t+t*t;return q/(sqrt(R*R+q)+R);}
void scatter(vec3 d,float t0,float t1,int N,float jit,float shadow,out vec3 L,out vec3 T){
  L=vec3(0.);T=vec3(1.); if(t1<=t0) return;
  float mu=dot(d,uUp), c=dot(d,uSun), pr=phR(c), pm=phM(c), pt=0.; float fn=float(N);
  for(int i=0;i<N;i++){
    float u=(float(i)+1.)/fn; float t=(t1-t0)*u*mix(u,1.,.35); float w=t-pt; float tm=t0+pt+w*mix(.5,jit,.0); pt=t;
    float h=max(0.,hAt(tm,mu)); vec3 n=normalize(uUp*(R+uH)+d*tm); float cs=dot(n,uSun);
    float dr=exp(-h/8.), dm=exp(-h/1.2); vec3 sr=bR*dr; float sm=bM*dm; vec3 e=ext(h);
    vec3 S=(sr*pr+sm*pm)*sunT(h,cs)*shadow+(sr+sm)*msL(h,cs); vec3 st=exp(-e*w);
    L+=T*S*(1.-st)/max(e,vec3(1e-9)); T*=st;
  }
  L*=uE0;
}
// where the ray meets a sphere of radius R+H: x = near, y = far, both < 0 when missed
vec2 shell(float mu,float H){
  float r0=R+uH, b=r0*mu, c=(uH-H)*(2.*R+uH+H), D=b*b-c; if(D<0.) return vec2(-1.);
  float s=sqrt(D); return b>0.?vec2(-b-s,c/(-b-s)):vec2(c/(-b+s),-b+s);
}
`;
export const NOISE = /* glsl */`
uniform sampler3D uN3; uniform sampler2D uN2; uniform sampler2D uCloudMap;
uniform vec3 uO1,uO2,uO3,uO4,uO5; // fract(camera position * frequency), per noise scale, so nothing jitters far from the origin
uniform float uCov, uCovR; uniform vec3 uSiteN; uniform float uCirrus;
const float F1=1./17., F2=1./2.3, F3=1./210., F4=1./.43, F5=1./58.;
const float CB=0.9, CT=8.2;
vec2 llUV(vec3 n){return vec2(atan(n.y,n.x)/(2.*PI)+.5,.5+asin(clamp(n.z,-1.,1.))/PI);}
// wide-area cloud cover: the real cloud map far away, a tunable broken field near the launch site
vec3 gW=vec3(0.); float gM=.5;   // sideways drift and texture mix for the cloud cells, refreshed by each coverage() call
float coverage(vec3 p,vec3 n,float lod){
  float g=textureLod(uCloudMap,llUV(n),lod).r; g=smoothstep(.1,.86,g);
  vec4 a=textureLod(uN3,uO3+p*F3,0.), m=textureLod(uN3,uO5+p*F5,max(0.,lod+2.2)); float k=(m.g-.5)*.5+(m.b-.47)*.36+(m.a-.47)*.22;
  gW=(m.gba-.48)*vec3(7.,7.,5.)+(a.gba-.5)*14.; gM=smoothstep(.32,.62,m.r+(a.b-.5)*.5); float l=sat((a.r-.6)*2.2+(a.g-.5)*.9+uCov+k);
  float w=smoothstep(uCovR,uCovR*.35,acos(clamp(dot(n,uSiteN),-1.,1.))*R);
  g=sat(g*1.05+(a.r-.6)*.35+k*.8*smoothstep(.02,.3,g));
  return mix(g,l,w);
}
float cloudTop(float c){return mix(1.7,2.7,smoothstep(.1,.55,c))+5.2*smoothstep(.76,1.,c);}
float cloudD(vec3 p,float h,float c,float lod,bool fine){
  float top=cloudTop(c), hf=(h-CB)/(top-CB); if(hf<=0.||hf>=1.||c<=.02) return 0.;
  vec4 n=textureLod(uN3,uO1+(p+gW)*F1,max(0.,lod)); float f=mix(n.g*.5+n.b*.32+n.a*.18,n.b*.45+n.a*.4+n.g*.15,gM);
  float b=sat((n.r*mix(.45,.95,gM)+f*mix(.85,.42,gM)-mix(.5,.53,gM))/.44), gr=smoothstep(0.,.07,hf)*(1.-.62*hf*hf)*smoothstep(1.,.72,hf), x=b*gr-(1.-c);
  if(fine){ if(x<=0.) return 0.; if(x<.4){ vec4 m=textureLod(uN3,uO2+p*F2,max(0.,lod+2.88)); float e=m.g*.5+m.b*.3+m.a*.2; e=mix(e,1.-e,sat(hf*4.)); x-=e*.27;
    if(lod<.8&&x>0.&&x<.16){ vec4 q=textureLod(uN3,uO4+p*F4,max(0.,lod+5.3)); x-=(1.-q.g*.55-q.b*.45)*.085*sat(1.-lod); } } } else x-=.12;
  float d=sat(x*7.); float lf=smoothstep(1.,3.6,lod); return mix(d,smoothstep(.25,1.,c)*.22*gr,lf);
}
`;

/** Distance along a ray (world axes, from the camera) to the smooth surface of the Earth. The ground is painted by the planet shader and is not in the depth buffer, so anything that glows or drifts has to ask here whether it is below it. `uGnd`: up at the camera, and its height in metres. */
export const GROUND = /* glsl */`
uniform vec4 uGnd; float groundD(vec3 d){ float r=6371000.+uGnd.w, m=dot(d,uGnd.xyz)*r, c=uGnd.w*(12742000.+uGnd.w), D=m*m-c; return m<0.&&D>0.?c/(sqrt(D)-m):1e9; }`;
