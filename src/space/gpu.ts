// Draws the solar system. Nothing here has a depth buffer: worlds are balls worked out per pixel and painted from far to near, and lines and points ask the balls whether they are hidden.
// Places arrive as doubles relative to the eye, in kilometres along the axes of the ecliptic, so that a satellite and Neptune fit in the same picture.
import * as THREE from 'three';
import type { Engine } from '../gfx/engine';
import type { Axes, V3 } from './orbit';
export interface Eye { pos: V3; r: V3; u: V3; f: V3; tx: number; ty: number; /** where on the screen the eye points, -1 to 1: off centre when a card covers part of the picture */ ox: number; oy: number; w: number; h: number; /** angle of one pixel */ pix: number }
const HEAD = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);}
vec3 film(vec3 c){ c=1.-exp(-max(c,vec3(0.))*1.5); return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); }
`, HIDE = /* glsl */`uniform vec4 uSph[6]; uniform int uNs;
bool hid(vec3 p){ float L=length(p); vec3 d=p/L; for(int i=0;i<6;i++){ if(i>=uNs) break; vec3 c=uSph[i].xyz; float R=uSph[i].w, b=dot(c,d); if(b<=0.) continue; vec3 q=c-d*b; float k=R*R-dot(q,q); if(k>0.&&b-sqrt(k)<L*.9999) return true; } return false; }
`;
const BODY_V = /* glsl */`precision highp float; in vec3 position; uniform vec4 uBox; out vec2 vN; void main(){ vN=uBox.xy+position.xy*uBox.zw; gl_Position=vec4(vN,0.,1.); }`;
const BODY_F = HEAD + /* glsl */`in vec2 vN; out vec4 o;
uniform vec3 uF,uR,uU,uC,uAx,uAy,uAz,uRad,uS,uTint,uCol; uniform vec2 uT,uOff; uniform vec4 uAir,uOcc[4]; uniform float uPix,uHas,uFill,uAirH,uGas,uLine,uSunA,uRed,uTexW; uniform int uNo; uniform sampler2D uMap;
#ifdef MOON
uniform sampler2D uSe,uSn,uHt,uT0,uT1,uT2,uT3,uT4,uT5; uniform sampler2D uPc,uPr; uniform vec2 uTk[6]; uniform float uRel,uPs;
#endif
#ifdef EARTH
uniform sampler2D uNight,uClouds,uCoast; uniform float uCity;
#endif
#ifdef RINGS
uniform sampler2D uRing; uniform vec2 uRg;
vec4 ring(float r,float fp){ float x=(r-uRg.x)/(uRg.y-uRg.x); if(x<0.||x>1.) return vec4(0.); float l=max(0.,log2(fp/(uRg.y-uRg.x)*1024.)); return vec4(textureLod(uRing,vec2(x,.25),l).rgb,textureLod(uRing,vec2(x,.75),l).r)*smoothstep(0.,.004,x)*smoothstep(1.,.996,x); }
#endif
#ifdef SUN
uniform sampler3D uN3; uniform float uTime;
#endif
// how much of the Sun is covered as seen from p, by the worlds that may stand in the way
float shade(vec3 p,vec3 S){ float k=0.; for(int i=0;i<4;i++){ if(i>=uNo) break; vec3 v=uOcc[i].xyz-p; float al=dot(v,S); if(al<=0.) continue; float R=uOcc[i].w, w=al*uSunA, d=length(v-S*al); k=max(k,(1.-smoothstep(abs(R-w),R+w,d))*min(1.,R*R/(w*w))); } return k; }
float ln(float px,float w){ return 1.-smoothstep(w*.5-.5,w*.5+.5,px); }
void main(){
  vec3 d=normalize(uF+uR*(vN.x-uOff.x)*uT.x+uU*(vN.y-uOff.y)*uT.y), dd=vec3(dot(d,uAx),dot(d,uAy),dot(d,uAz)), oo=-vec3(dot(uC,uAx),dot(uC,uAy),dot(uC,uAz)), S=vec3(dot(uS,uAx),dot(uS,uAy),dot(uS,uAz));
  vec3 o1=oo/uRad, d1=dd/uRad; float a=dot(d1,d1), b=dot(o1,d1); vec3 q=o1-d1*(b/a); float q1=length(q), rm=min(uRad.x,min(uRad.y,uRad.z)), dist=length(uC), near=max(-b/a,dist*.02), ed=(1.-q1)*rm/(near*uPix); float cov=b<0.?sat(ed+.5):0.;
  vec4 sp=vec4(0.); float ts=1e30;
  if(cov>0.){
    float t=(-b-sqrt(max(0.,(1.-q1*q1)*a)))/a; ts=t; vec3 p1=q1<1.?o1+d1*t:q/q1, n=normalize(p1/uRad), P=p1*uRad; float mu=sat(dot(n,-dd)), m0=dot(n,S), cl=sqrt(max(1e-7,1.-p1.z*p1.z)); vec2 uv=vec2(atan(p1.y,p1.x)/(2.*PI)+.5,asin(clamp(p1.z,-1.,1.))/PI+.5);
    float fp=t*uPix/sqrt(max(mu,.05)); vec2 g=vec2(fp/(2.*PI*uRad.x*max(cl,.0015)),fp/(PI*uRad.x)); vec3 col=mix(uTint,textureGrad(uMap,uv,vec2(g.x,0.),vec2(0.,g.y)).rgb,uHas); float sh=shade(P,S);
#ifdef MOON
    if(uTk[0].x>-.5){ vec2 k=floor(vec2(uv.x*8.,(1.-uv.y)*4.)), f=vec2(fract(uv.x*8.),1.-fract((1.-uv.y)*4.)); vec2 gx=vec2(g.x*8.,0.), gy=vec2(0.,g.y*4.); vec3 c=col;
      if(uTk[0]==k) c=textureGrad(uT0,f,gx,gy).rgb; else if(uTk[1]==k) c=textureGrad(uT1,f,gx,gy).rgb; else if(uTk[2]==k) c=textureGrad(uT2,f,gx,gy).rgb; else if(uTk[3]==k) c=textureGrad(uT3,f,gx,gy).rgb; else if(uTk[4]==k) c=textureGrad(uT4,f,gx,gy).rgb; else if(uTk[5]==k) c=textureGrad(uT5,f,gx,gy).rgb; col=c; }
    float pw=0.; vec2 pq=vec2(0.); if(uPs!=0.&&p1.z*uPs>.952){ pw=smoothstep(.952,.964,p1.z*uPs); pq=normalize(p1.xy+vec2(1e-7,0.))*acos(min(1.,p1.z*uPs))/.314159*.98; col=mix(col,textureLod(uPc,pq*.5+.5,max(0.,log2(fp/.725))).rgb,pw); }
    { vec3 av=textureGrad(uMap,uv,vec2(g.x*28.,0.),vec2(0.,g.y*28.)).rgb; col=max(vec3(.02),av+(col-av)*mix(1.12,1.32,smoothstep(3.,.5,fp))); } // near the ground the small differences are brought out
    col=pow(col,vec3(1.45))*1.05; vec3 n0=n;
    { vec2 s=vec2(textureGrad(uSe,uv,vec2(g.x,0.),vec2(0.,g.y)).r,textureGrad(uSn,uv,vec2(g.x,0.),vec2(0.,g.y)).r)*2.-1.; s=sign(s)*s*s*.9*uRel; vec3 E=normalize(vec3(-p1.y,p1.x,0.)+vec3(1e-6,0.,0.)), Nn=cross(n,E); vec3 dn=E*s.x+Nn*s.y; if(pw>0.){ float l=max(0.,log2(fp/1.09)); vec2 k=pq*.5+.5; vec2 h=vec2(textureLod(uPr,vec2(k.x*.5,k.y),l).r,textureLod(uPr,vec2(k.x*.5+.5,k.y),l).r)*2.-1.; h=sign(h)*h*h*.9*uRel; vec3 X=normalize(vec3(1.,0.,0.)-n*n.x), Y=normalize(vec3(0.,1.,0.)-n*n.y); dn=mix(dn,X*h.x+Y*h.y,pw); } n=normalize(n-dn); m0=dot(n,S); mu=sat(dot(n,-dd)); }
#endif
    if(uLine>.5){ // the operator's chart: rim, grid, and lines where the ground gets lighter or darker
      float ppd=uRad.x*PI/180./(t*uPix), st=ppd>26.?2.:ppd>10.?5.:ppd>4.?10.:ppd>1.2?30.:90.; vec2 dg=vec2((uv.x-.5)*360.,(uv.y-.5)*180.), l=abs(fract(dg/st+.5)-.5)*st*ppd*vec2(cl,1.)*sqrt(max(mu,.08)); float grid=max(ln(l.x,1.)*step(abs(dg.y),89.),ln(l.y,1.))*smoothstep(.02,.3,mu);
#ifdef MOON
      float v=textureGrad(uHt,uv,vec2(g.x,0.),vec2(0.,g.y)).r*14.+.35;
#elif defined(EARTH)
      float v=(textureGrad(uCoast,uv,vec2(max(g.x,.0006),0.),vec2(0.,max(g.y,.0012))).r-.5)*.9;
#else
      float v=dot(textureGrad(uMap,uv,vec2(max(g.x,.0022),0.),vec2(0.,max(g.y,.0044))).rgb,vec3(.33))*5.*uHas;
#endif
      float iso=ln(abs(fract(v+.5)-.5)/max(fwidth(v),1e-4),1.2)*smoothstep(.02,.35,mu), hat=ln(abs(fract((gl_FragCoord.x+gl_FragCoord.y)/9.)-.5)*9.*.707,1.)*smoothstep(.03,-.03,m0)*.3; vec3 c=vec3(.42,.52,.55)*(grid*.4+iso*.8*smoothstep(-.25,.2,m0)+hat); c=mix(c,vec3(.87,.92,.93),ln(abs(ed-1.),2.)); c+=vec3(.05,.075,.085)*smoothstep(0.,.9,m0); sp=vec4(c*cov,cov);
    } else {
#ifdef SUN
      float gr=textureLod(uN3,p1*2.3+uTime*.002,max(0.,log2(fp/uRad.x*300.))).r*.5+textureLod(uN3,p1*9.+uTime*.004,max(0.,log2(fp/uRad.x*1200.))).g*.5; col=vec3(1.,.93,.8)*(2.6-1.7*pow(1.-mu,1.5))*(.72+.56*gr); sp=vec4(film(col)*cov,cov);
#else
      col*=uCol; float day=smoothstep(-.012,.02,dot(normalize(P/uRad/uRad),S)); vec3 lit;
  #ifdef EARTH
      { float c=textureGrad(uClouds,uv,vec2(g.x,0.),vec2(0.,g.y)).r; vec3 H=normalize(S-dd); float sea=smoothstep(.0,.05,col.b-col.r*1.02)*(1.-c); col*=1.45; float mm=sat(m0*1.05+.02); vec3 warm=mix(vec3(1.,.45,.22),vec3(1.),smoothstep(0.,.28,m0)); lit=mix(col,vec3(.82),smoothstep(.12,.95,c)*.92)*mm*1.55*warm+sea*pow(sat(dot(n,H)),260.)*1.6*warm*step(0.,m0); lit+=vec3(.016,.05,.105)*mm*(1.-.6*c); float ni=textureGrad(uNight,uv,vec2(g.x,0.),vec2(0.,g.y)).r; lit*=1.-sh; lit+=vec3(1.,.72,.38)*ni*ni*1.5*(1.-smoothstep(-.12,.06,m0))*(1.-c*.7)*uCity; }
  #else
      float r0=mix(1.55*max(m0,0.)/max(max(m0,0.)+mu,.05)*mix(1.,.72+.28*mu,.5),pow(max(m0,0.),.8)*(.74+.26*pow(mu,.5))*1.25,uGas); lit=col*r0*1.62*mix(day,1.,uGas); vec3 red=vec3(.105,.03,.012); lit*=mix(vec3(1.),mix(vec3(0.),red,uRed),sh);
  #endif
  #ifdef MOON
      { vec3 V=-dd, up=vec3(dot(uU,uAx),dot(uU,uAy),dot(uU,uAz)), rt=vec3(dot(uR,uAx),dot(uR,uAy),dot(uR,uAz)); vec3 lamp=normalize(V*.55+up*.5-rt*.67); float rk=clamp(pow(max(dot(n,lamp),0.)/max(dot(n0,lamp),.2),2.2),.3,2.1); lit*=mix(1.,rk,.8*step(.1,uFill)*smoothstep(.25,.85,m0))*mix(.8,.5,smoothstep(3.,.6,fp)); /* a high Sun hides all relief, so a slanting lamp helps out */ lit+=col*uFill*(.1+3.3*pow(sat(dot(n,lamp)),2.5))*(.55+.45*smoothstep(.0,.5,mu)); }
  #else
      lit+=col*uFill*(.35+.65*mu)*(1.-.9*sh);
  #endif
  #ifdef RINGS
      { float tr=-P.z/(abs(S.z)<1e-4?1e-4:S.z); if(tr>0.){ vec3 h=P+S*tr; lit*=1.-.82*ring(length(h.xy),fp).a; } }
  #endif
      if(uAir.a>0.){ float rim=pow(1.-mu,3.5); lit=mix(lit,uAir.rgb*1.15*smoothstep(-.18,.45,m0),rim*uAir.a*.75); }
      sp=vec4(film(lit)*cov,cov);
#endif
    }
  }
  if(uAir.a>0.&&uLine<.5&&b<0.){ float hh=(q1-1.)*uRad.x, w=uAirH+near*uPix*.8; vec3 qn=normalize(q/uRad); float gl=exp(-max(hh,0.)/w)*smoothstep(-.3,.4,dot(qn,S))*uAir.a; sp.rgb+=film(uAir.rgb*gl*.62)*(1.-cov); }
#ifdef RINGS
  { float tr=-oo.z/(abs(dd.z)<1e-6?1e-6:dd.z); if(tr>0.){ vec3 h=oo+dd*tr; float r=length(h.xy), fp=tr*uPix/max(abs(dd.z),.06); vec4 k=ring(r,fp); if(k.a>0.){ float same=S.z*oo.z>0.?1.:0., perp=length(h-S*dot(h,S)), dark=dot(h,S)<0.?smoothstep(uRad.x*1.004,uRad.x*.985,perp):0.; float br=mix((1.-k.a)*.9+.12,1.,same)*(.35+.65*smoothstep(0.,.12,abs(S.z))); vec3 c=k.rgb*k.rgb*1.5*br*(1.-dark*.97)+k.rgb*k.rgb*uFill*.5; float al=k.a; if(uLine>.5){ float e=ln(abs(fract((r-uRg.x)/6000.+.5)-.5)*6000./fp,1.2); c=vec3(0.); al=k.a*.85; vec4 rg=vec4(vec3(.42,.52,.55)*e*(1.-dark*.7),al); sp=tr<ts||cov<.5?rg+sp*(1.-rg.a):sp+rg*(1.-sp.a); } else { vec4 rg=vec4(film(c)*al,al); sp=tr<ts||cov<.5&&tr<near?rg+sp*(1.-rg.a):sp+rg*(1.-sp.a); } } } }
#endif
  o=sp;
}`;
const LINE_V = HEAD + /* glsl */`in vec3 position; in vec3 a,b; in vec2 k; uniform vec3 uO,uR,uU,uF; uniform vec2 uT,uRes,uOff; uniform float uW,uNear,uKm; out vec3 vP; out float vY,vK;
void main(){ vec3 A=uO+a*uKm, B=uO+b*uKm, va=vec3(dot(A,uR),dot(A,uU),dot(A,uF)), vb=vec3(dot(B,uR),dot(B,uU),dot(B,uF)); float ka=k.x,kb=k.y; if(va.z<uNear&&vb.z<uNear){ gl_Position=vec4(2.,2.,2.,1.); return; }
 if(va.z<uNear){ float s=(uNear-va.z)/(vb.z-va.z); va=mix(va,vb,s); A=mix(A,B,s); ka=mix(ka,kb,s); } else if(vb.z<uNear){ float s=(uNear-vb.z)/(va.z-vb.z); vb=mix(vb,va,s); B=mix(B,A,s); kb=mix(kb,ka,s); }
 vec2 pa=va.xy/va.z/uT, pb=vb.xy/vb.z/uT, e=(pb-pa)*uRes; float L=length(e); e=L>1e-4?e/L:vec2(1.,0.); float s=position.x, y=position.y*(uW*.5+1.); vec3 v=mix(va,vb,s); vec2 p=mix(pa,pb,s)+uOff+vec2(-e.y,e.x)*y*2./uRes; vP=mix(A,B,s); vK=mix(ka,kb,s); vY=y; gl_Position=vec4(p*v.z,0.,v.z); }`;
const LINE_F = HEAD + HIDE + /* glsl */`in vec3 vP; in float vY,vK; out vec4 o; uniform vec4 uCl,uBody; uniform float uW,uPh,uTail,uDash,uSolid;
void main(){ float al=sat(uW*.5+.5-abs(vY))*uCl.a; float k=fract(vK-uPh+1.); if(uTail>0.) al*=mix(1.,pow(1.-k,1.4),uTail); if(uDash>0.) al*=smoothstep(.45,.55,abs(fract(vK*uDash)-.5)*2.); if(uBody.w>0.) al*=smoothstep(uBody.w,uBody.w*2.6,length(vP-uBody.xyz)); if(al<.004||hid(vP)) discard; o=vec4(uCl.rgb*al,al*uSolid); }`;
const KEPLER = /* glsl */`
vec2 ell(float q,float e,float M){ M-=6.2831853*floor(M/6.2831853+.5); float E=M+e*.85*sign(M); for(int i=0;i<7;i++){ E-=(E-e*sin(E)-M)/(1.-e*cos(E)); } float a=q/(1.-e); return vec2(a*(cos(E)-e),a*sqrt(1.-e*e)*sin(E)); }
vec3 lie(vec2 p,float w,float N,float i){ float cw=cos(w),sw=sin(w),cN=cos(N),sN=sin(N),ci=cos(i),si=sin(i),u=p.x*cw-p.y*sw,v=p.x*sw+p.y*cw; return vec3(u*cN-v*ci*sN,u*sN+v*ci*cN,v*si); }
`;
const DOT_F = HEAD + /* glsl */`in vec4 vC; in float vS; out vec4 o; uniform float uLine; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q), a=uLine>.5?step(max(abs(q.x),abs(q.y)),.72):1.-smoothstep(1.-2./vS,1.,r); a*=vC.a; if(a<.01) discard; o=vec4(vC.rgb*a,a); }`;
const SAT_V = HEAD + HIDE + KEPLER + /* glsl */`in vec3 position; in vec4 el; in vec3 sty; uniform float uDt,uDay,uPx,uDim,uPix; uniform vec3 uC,uE0,uE1,uE2,uR,uU,uF; uniform vec2 uT,uOff; uniform vec4 uPal[12]; out vec4 vC; out float vS;
void main(){ float a=el.x,e=el.y,i=el.z,n=el.w,p=a*(1.-e*e),j=1.62399e-3*pow(6378.137/p,2.)*n,ci=cos(i); vec2 r=ell(a*(1.-e),e,position.z+n*uDt); vec3 q=lie(r,position.y+j*(2.5*ci*ci-.5)*uDt,position.x-j*ci*uDt,i), P=uC+uE0*q.x+uE1*q.y+uE2*q.z, v=vec3(dot(P,uR),dot(P,uU),dot(P,uF)); int g=int(sty.x+.5); vec4 c=uPal[g]; float L=length(P), s=uPx*(sty.y>0.?1.:.72)*(1.6+3.4*smoothstep(4.2,2.9,log(L)/2.302585)+1.2*smoothstep(5.1,4.2,log(L)/2.302585)); vS=max(s,1.5); vC=vec4(c.rgb,c.a*uDim*min(1.,s/1.5)*(sty.y>0.?1.:.8)*mix(.14,1.,smoothstep(30.,150.,a/(max(v.z,1.)*uPix)/uPx)));
 if(c.a<=0.||sty.z>uDay||v.z<=0.||hid(P)){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; return; } gl_Position=vec4(v.xy/uT+uOff*v.z,0.,v.z); gl_PointSize=vS; }`;
const ROCK_V = HEAD + HIDE + KEPLER + /* glsl */`in vec3 position; in vec4 el; in vec2 sty; uniform float uDt,uPx,uDim; uniform vec3 uC,uR,uU,uF; uniform vec2 uT,uOff; uniform vec4 uPal[9]; out vec4 vC; out float vS;
vec2 uni(float q,float e,float T){ float t=abs(T),al=1.-e,r=pow(3.*t+sqrt(9.*t*t+8.),1./3.),s=r-2./r,c2=.5,c3=.1666667,z=0.; if(e<1.) s=min(s,3.14159/sqrt(al)); for(int i=0;i<12;i++){ z=al*s*s; float h=sqrt(abs(z)); if(abs(z)<.35){ c2=.5-z/24.+z*z/720.-z*z*z/40320.; c3=1./6.-z/120.+z*z/5040.-z*z*z/362880.; } else if(z>0.){ c2=(1.-cos(h))/z; c3=(h-sin(h))/(h*h*h); } else { c2=(cosh(h)-1.)/-z; c3=(sinh(h)-h)/(h*h*h); } s-=(s+e*s*s*s*c3-t)/(1.+e*s*s*c2); } return vec2(q*(1.-s*s*c2),q*sqrt(1.+e)*s*(1.-z*c3)*sign(T)); }
void main(){ float q=el.x,e=el.y; vec4 c=uPal[int(sty.x+.5)]; float M=position.y+position.z*uDt; vec2 r=e<.9?ell(q,e,M):uni(q,e,M); vec3 P=uC+lie(r,el.w,position.x,el.z)*149597870.7, v=vec3(dot(P,uR),dot(P,uU),dot(P,uF)); float s=uPx*(1.15+clamp((13.-sty.y)*.3,0.,3.2)); vS=max(s,1.5); vC=vec4(c.rgb,c.a*uDim*min(1.,s/1.5)); if(c.a<=0.||v.z<=0.||hid(P)){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; return; } gl_Position=vec4(v.xy/uT+uOff*v.z,0.,v.z); gl_PointSize=vS; }`;
const SKY_F = HEAD + /* glsl */`in vec2 vN; out vec4 o; uniform vec3 uF,uR,uU,uGalP,uGalC,uSunD; uniform vec2 uT,uOff; uniform sampler3D uN3; uniform float uMw,uGlare,uDisc,uPix;
void main(){ vec3 d=normalize(uF+uR*(vN.x-uOff.x)*uT.x+uU*(vN.y-uOff.y)*uT.y), c=vec3(0.); if(uMw>0.){ float gb=dot(d,uGalP); vec2 gl=vec2(dot(d,uGalC),dot(d,cross(uGalP,uGalC))); float l=abs(atan(gl.y,gl.x)); vec4 m1=textureLod(uN3,d*1.1,0.),m2=textureLod(uN3,d*3.7+.4,0.); float n=m1.a*.3+m2.g*.3+m2.b*.25+m2.a*.15,wob=(m1.r-.5)*.1,band=exp(-gb*gb/.021)*(.42+.58*exp(-l*l*.5)),core=exp(-gb*gb/.03-l*l/.12),dust=1.-.82*exp(-pow((gb+wob)/.05,2.))*smoothstep(.36,.62,m2.r*.5+m1.b*.5)*exp(-l*l*.35); c+=vec3(.92,.88,.9)*uMw*(band*(.5+.7*n)+core*1.1*vec3(1.1,.95,.78))*dust; }
 if(uGlare>0.&&dot(d,uSunD)>0.){ float s=length(cross(d,uSunD)), x=max(0.,s-uDisc)/uPix; c+=vec3(1.,.93,.82)*uGlare*(.9*exp(-x/7.)+.2*exp(-x/30.)+.03*exp(-x/110.)+.0022*exp(-x/480.)); } float h=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(film(c)+h/255.,1.); }`;
const STAR_V = HEAD + /* glsl */`in vec3 position; in vec4 col; uniform vec3 uR,uU,uF; uniform vec2 uT,uOff; uniform float uPx,uStar; out vec4 vC; out float vS; void main(){ vec3 p=vec3(position.x,position.y*.9174821+position.z*.3977772,position.z*.9174821-position.y*.3977772), v=vec3(dot(p,uR),dot(p,uU),dot(p,uF)); float b=pow(col.a,.55); vC=vec4(col.rgb,1.)*min(1.4,b*uStar); vS=uPx*(1.3+1.6*clamp(col.a*1.6,0.,2.2)); if(v.z<=0.||b*uStar<.02){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; return; } gl_Position=vec4(v.xy/uT+uOff*v.z,0.,v.z); gl_PointSize=vS; }`;
const STAR_F = HEAD + /* glsl */`in vec4 vC; in float vS; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; o=vec4(vC.rgb*exp(-dot(q,q)*3.),0.); }`;
type U = Record<string, THREE.IUniform>; const v3 = () => ({ value: new THREE.Vector3() }), v2 = () => ({ value: new THREE.Vector2() }), v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) }), nm = (x: number) => ({ value: x });
const put = (u: THREE.IUniform, v: V3) => { (u.value as THREE.Vector3).set(v[0], v[1], v[2]); };
const mat = (vs: string, fs: string, uniforms: U, defines: Record<string, any> = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms, defines, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
const flat = (d: THREE.Object3D, order: number) => { d.frustumCulled = false; d.matrixAutoUpdate = false; d.renderOrder = order; return d; };
export type Skin = 'plain' | 'moon' | 'earth' | 'rings' | 'sun';
/** One world as the painter wants it. */
export interface Ball { c: V3; R: V3; axes: Axes; sun: V3; /** half the width of the Sun, radians */ sunA: number; fill: number; occ: { c: V3; r: number }[]; red: boolean }
export class BallMesh {
  u: U; mesh: THREE.Mesh; reach = 1; constructor(g: Gpu, public skin: Skin, o: { tint: string; air?: [string, number, number]; gas?: boolean }) {
    const c = new THREE.Color(o.tint), a = new THREE.Color(o.air?.[0] ?? '#000'); this.u = { ...g.cam, uBox: v4(), uC: v3(), uAx: v3(), uAy: v3(), uAz: v3(), uRad: v3(), uS: v3(), uTint: { value: new THREE.Vector3(c.r, c.g, c.b) }, uCol: { value: new THREE.Vector3(1, 1, 1) }, uAir: v4(a.r, a.g, a.b, o.air?.[2] ?? 0), uAirH: nm((o.air?.[1] ?? 0) * 0.45), uOcc: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uNo: nm(0), uHas: nm(0), uFill: nm(0), uGas: nm(o.gas ? 1 : 0), uSunA: nm(0.0047), uRed: nm(0), uTexW: nm(1024), uMap: { value: g.white } }; const D: Record<string, any> = {};
    if (skin === 'moon') { D.MOON = 1; for (const k of ['uSe', 'uSn', 'uHt']) this.u[k] = { value: g.mid }; for (let i = 0; i < 6; i++) this.u['uT' + i] = { value: g.white }; this.u.uTk = { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector2(-1, -1)) }; this.u.uRel = nm(1.5); this.u.uPs = nm(0); this.u.uPc = { value: g.white }; this.u.uPr = { value: g.mid }; } if (skin === 'earth') { D.EARTH = 1; this.u.uNight = g.e.u.uNight; this.u.uClouds = g.e.u.uCloudMap; this.u.uCoast = g.e.u.uCoast; this.u.uCity = nm(1); this.u.uMap = g.e.u.uDay; this.u.uHas.value = 1; } if (skin === 'rings') { D.RINGS = 1; this.u.uRing = { value: g.clear }; this.u.uRg = { value: new THREE.Vector2(74658, 140500) }; } if (skin === 'sun') { D.SUN = 1; this.u.uN3 = g.e.u.uN3; this.u.uTime = nm(0); }
    this.reach = skin === 'rings' ? 2.34 : 1 + (o.air?.[1] ?? 0) * 6 / 6000; this.mesh = flat(new THREE.Mesh(g.quad, mat(BODY_V, BODY_F, this.u, D)), 0) as THREE.Mesh;
  }
  /** Where it goes on the screen. False when it is out of sight. */
  set(b: Ball, e: Eye): boolean {
    const u = this.u, x = dot3(b.c, e.r), y = dot3(b.c, e.u), z = dot3(b.c, e.f), D = Math.hypot(x, y, z), R = Math.max(...b.R) * this.reach * 1.02 + D * e.pix * 3; const box = u.uBox.value as THREE.Vector4; if (D < R * 1.02) box.set(0, 0, 1, 1); else { const side = (p: number): [number, number] => { const h = Math.hypot(p, z), t = Math.atan2(p, z), s = Math.asin(Math.min(1, R / h)), a = t - s, c = t + s, L = 1.5; return h <= R || (a < -L && c > -L) || (c > L && a < L) || Math.abs(t) > 3 ? [-9, 9] : a >= L || c <= -L ? [9, 9] : [Math.tan(a), Math.tan(c)]; }; const X = side(x), Y = side(y), x0 = Math.max(-1, X[0] / e.tx + e.ox), x1 = Math.min(1, X[1] / e.tx + e.ox), y0 = Math.max(-1, Y[0] / e.ty + e.oy), y1 = Math.min(1, Y[1] / e.ty + e.oy); if (x0 >= x1 || y0 >= y1 || z < -R) return false; box.set((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2); }
    put(u.uC, b.c); put(u.uAx, b.axes.x); put(u.uAy, b.axes.y); put(u.uAz, b.axes.z); put(u.uRad, b.R); put(u.uS, b.sun); u.uSunA.value = b.sunA; u.uFill.value = b.fill; u.uRed.value = b.red ? 1 : 0; const n = Math.min(4, b.occ.length); u.uNo.value = n; for (let i = 0; i < n; i++) { const o = b.occ[i]; (u.uOcc.value[i] as THREE.Vector4).set(dot3(o.c, b.axes.x), dot3(o.c, b.axes.y), dot3(o.c, b.axes.z), o.r); } return true;
  }
  map(t: THREE.Texture | null, g: Gpu, k = 'uMap') { this.u[k].value = t ?? g.white; if (k === 'uMap') this.u.uHas.value = t ? 1 : 0; }
  dispose() { (this.mesh.material as THREE.Material).dispose(); }
}
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export class Lines {
  u: U; mesh: THREE.Mesh; private geo: THREE.InstancedBufferGeometry; n = 0;
  /** `pts` holds runs of points in units of `km`; each run is one unbroken line. */
  constructor(g: Gpu, runs: ArrayLike<number>[], o: { col: [number, number, number]; a?: number; w?: number; km?: number; tail?: number; dash?: number; glow?: boolean }) {
    let n = 0; for (const r of runs) n += Math.max(0, r.length / 3 - 1); this.n = n; const a = new Float32Array(n * 3), b = new Float32Array(n * 3), k = new Float32Array(n * 2); let i = 0; for (const r of runs) { const N = r.length / 3 - 1; for (let j = 0; j < N; j++, i++) { for (let c = 0; c < 3; c++) { a[i * 3 + c] = r[j * 3 + c]; b[i * 3 + c] = r[j * 3 + 3 + c]; } k[i * 2] = j / N; k[i * 2 + 1] = (j + 1) / N; } }
    const G = this.geo = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3)); G.setIndex([0, 1, 2, 2, 1, 3]); G.setAttribute('a', new THREE.InstancedBufferAttribute(a, 3)); G.setAttribute('b', new THREE.InstancedBufferAttribute(b, 3)); G.setAttribute('k', new THREE.InstancedBufferAttribute(k, 2)); G.instanceCount = n;
    this.u = { ...g.cam, uSph: g.sph, uNs: g.ns, uO: v3(), uRes: g.res, uNear: g.near, uW: nm(o.w ?? 1.6), uKm: nm(o.km ?? 1), uCl: v4(...o.col, o.a ?? 1), uBody: v4(), uPh: nm(0), uTail: nm(o.tail ?? 0), uDash: nm(o.dash ?? 0), uSolid: nm(o.glow ? 0 : 1) }; this.mesh = flat(new THREE.Mesh(G, mat(LINE_V, LINE_F, this.u)), 2000) as THREE.Mesh;
  }
  set origin(v: V3) { put(this.u.uO, v); } alpha(a: number) { (this.u.uCl.value as THREE.Vector4).w = a; this.mesh.visible = a > 0.004; } body(c: V3, r: number) { (this.u.uBody.value as THREE.Vector4).set(c[0], c[1], c[2], r); }
  colour(c: [number, number, number]) { const q = this.u.uCl.value as THREE.Vector4; q.set(c[0], c[1], c[2], q.w); } dispose() { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
const TAIL_V = HEAD + /* glsl */`in vec3 position; uniform vec3 uC,uD,uB,uR,uU,uF; uniform vec2 uT,uOff; uniform float uW; out vec2 vQ; void main(){ float s=position.x; vec3 P=uC+uD*s+uB*s*s, t=normalize(uD+uB*2.*s), k=normalize(cross(t,normalize(P))); P+=k*position.y*uW*(.035+pow(s,.72)); vec3 v=vec3(dot(P,uR),dot(P,uU),dot(P,uF)); vQ=vec2(s,position.y); gl_Position=v.z<=0.?vec4(2.,2.,2.,1.):vec4(v.xy/uT+uOff*v.z,0.,v.z); }`;
const TAIL_F = HEAD + /* glsl */`in vec2 vQ; uniform vec4 uCl; uniform float uRay; out vec4 o; void main(){ float s=vQ.x,y=vQ.y, a=exp(-y*y*4.5)*pow(1.-s,1.5)/(1.+s*7.); a*=1.+uRay*smoothstep(.02,.3,s)*(.16*sin(y*13.+sin(s*4.)*1.7)+.12*sin(y*29.-s*7.+1.3)+.08*sin(y*53.+s*11.)); o=vec4(uCl.rgb*a*uCl.a*(1.-smoothstep(.75,1.,abs(y))),0.); }`;
let strip: THREE.BufferGeometry | null = null;
/** One tail of a comet: a soft ribbon that leaves the head away from the Sun and bends back along the way it came. */
export class Tail {
  u: U; mesh: THREE.Mesh; constructor(g: Gpu, col: [number, number, number], ray: number) { if (!strip) { const N = 72, p: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) for (const y of [-1, 1]) p.push((i / N) ** 2.1, y, 0); for (let i = 0; i < N; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); strip.setIndex(ix); } this.u = { ...g.cam, uC: v3(), uD: v3(), uB: v3(), uW: nm(1), uCl: v4(...col, 1), uRay: nm(ray) }; const m = mat(TAIL_V, TAIL_F, this.u); m.side = THREE.DoubleSide; this.mesh = flat(new THREE.Mesh(strip, m), 1990) as THREE.Mesh; }
  set(c: V3, d: V3, b: V3, w: number, a: number) { put(this.u.uC, c); put(this.u.uD, d); put(this.u.uB, b); this.u.uW.value = w; (this.u.uCl.value as THREE.Vector4).w = a; this.mesh.visible = a > 0.01; }
}
/** A cloud of points that the graphics card moves along their orbits by itself. */
export class Swarm {
  u: U; mesh: THREE.Points; geo = new THREE.BufferGeometry(); ang: THREE.BufferAttribute; constructor(g: Gpu, sat: boolean, n: number, el: Float32Array, ang: Float32Array, sty: Float32Array, pal: number) {
    this.ang = new THREE.BufferAttribute(ang, 3); this.ang.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute('position', this.ang); this.geo.setAttribute('el', new THREE.BufferAttribute(el, 4)); this.geo.setAttribute('sty', new THREE.BufferAttribute(sty, sat ? 3 : 2)); this.geo.setDrawRange(0, n);
    this.u = { ...g.cam, uSph: g.sph, uNs: g.ns, uC: v3(), uDt: nm(0), uDay: nm(1e9), uPx: nm(1), uDim: nm(1), uE0: v3(), uE1: v3(), uE2: v3(), uPal: { value: Array.from({ length: pal }, () => new THREE.Vector4(1, 1, 1, 1)) } }; this.mesh = flat(new THREE.Points(this.geo, mat(sat ? SAT_V : ROCK_V, DOT_F, this.u)), sat ? 3001 : 3000) as THREE.Points;
  }
}
export class Gpu {
  cam: U = { uF: v3(), uR: v3(), uU: v3(), uT: v2(), uOff: v2(), uPix: nm(0.001), uLine: nm(0) }; sph = { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4()) }; ns = nm(0); res = v2(); near = nm(1); scene = new THREE.Scene(); quad = new THREE.PlaneGeometry(2, 2); white: THREE.Texture; mid: THREE.Texture; clear: THREE.Texture; sky: THREE.Mesh; skyU: U; stars?: THREE.Points; private starU: U; private oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private L = new THREE.TextureLoader();
  constructor(public e: Engine) {
    const px = (r: number, g: number, b: number, a = 255) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; }; this.white = px(255, 255, 255); this.mid = px(128, 128, 128); this.clear = px(0, 0, 0, 0); this.scene.matrixWorldAutoUpdate = false;
    this.skyU = { ...this.cam, uBox: v4(0, 0, 1, 1), uGalP: v3(), uGalC: v3(), uSunD: v3(), uN3: e.u.uN3, uMw: nm(0.05), uGlare: nm(1), uDisc: nm(0) }; const m = mat(BODY_V, SKY_F, this.skyU); m.blending = THREE.NoBlending; m.transparent = false; this.sky = flat(new THREE.Mesh(this.quad, m), -1000) as THREE.Mesh; this.scene.add(this.sky); const g = (ra: number, de: number, k: string) => { const r = ra * Math.PI / 180, d = de * Math.PI / 180, x = Math.cos(d) * Math.cos(r), y = Math.cos(d) * Math.sin(r), z = Math.sin(d); put(this.skyU[k], [x, y * 0.9174821 + z * 0.3977772, z * 0.9174821 - y * 0.3977772]); }; g(192.86, 27.13, 'uGalP'); g(266.42, -29, 'uGalC');
    this.starU = { ...this.cam, uPx: nm(1), uStar: nm(1) }; if (e.stars) { const s = mat(STAR_V, STAR_F, this.starU); this.stars = flat(new THREE.Points(e.stars.geometry, s), -999) as THREE.Points; this.scene.add(this.stars); }
  }
  async load(url: string, o: { srgb?: boolean; gray?: boolean; aniso?: number; flat?: boolean } = {}): Promise<THREE.Texture> { const t = await this.L.loadAsync(url); t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = o.flat ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(o.aniso ?? 8, this.e.renderer.capabilities.getMaxAnisotropy()); if (o.gray) { t.format = THREE.RedFormat; (t as any).internalFormat = 'R8'; } this.e.renderer.initTexture(t); return t; }
  /** Sets up the eye and the balls that can hide things, nearest first. */
  look(e: Eye, hide: { c: V3; r: number }[], o: { line: boolean; sun: V3; disc: number; glare: number; near: number }) {
    const c = this.cam; put(c.uF, e.f); put(c.uR, e.r); put(c.uU, e.u); (c.uT.value as THREE.Vector2).set(e.tx, e.ty); (c.uOff.value as THREE.Vector2).set(e.ox, e.oy); c.uPix.value = e.pix; c.uLine.value = o.line ? 1 : 0; (this.res.value as THREE.Vector2).set(e.w, e.h); this.near.value = o.near; const n = Math.min(6, hide.length); this.ns.value = n; for (let i = 0; i < n; i++) this.sph.value[i].set(hide[i].c[0], hide[i].c[1], hide[i].c[2], hide[i].r); put(this.skyU.uSunD, o.sun); this.skyU.uDisc.value = o.disc; this.skyU.uGlare.value = o.line ? 0 : o.glare; this.skyU.uMw.value = o.line ? 0 : 0.0085; this.starU.uPx.value = Math.max(1.3, e.h / 640); this.starU.uStar.value = o.line ? 0.42 : 1.25;
  }
  render() { const r = this.e.renderer; r.setRenderTarget(null); this.oc.updateMatrixWorld(); r.render(this.scene, this.oc); }
}
