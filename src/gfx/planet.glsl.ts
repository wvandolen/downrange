import { ATMO, HEAD, NOISE } from './chunks';
export const FSVS = `out vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const VIEW = /* glsl */`
in vec2 vUv; uniform mat3 uCam; uniform vec2 uTan; uniform float uPix; uniform vec2 uRes;
uniform float uTime,uMoonK;
// thunderstorms on the night side: a few cells of the map flicker, each in its own rhythm
float bolt(vec3 n,float cs){ if(cs>-.05||uH<20.||uH>1500.) return 0.; vec2 q=vec2(atan(n.y,n.x),asin(clamp(n.z,-1.,1.)))*22.918, c=floor(q); float h=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453); if(h<.86) return 0.; float t=uTime*1.6+h*61., k=floor(t), f=fract(t), on=step(.6,fract(sin(k*91.7+h*417.)*43758.5453)); vec2 e=vec2(fract(h*57.3+k*.37),fract(h*91.1+k*.73))*.6+.2; vec2 d=(fract(q)-e)*vec2(sqrt(max(0.,1.-n.z*n.z)),1.); return on*(exp(-f*9.)+.7*step(.13,f)*exp(-(f-.13)*13.))*exp(-dot(d,d)*46.)*smoothstep(-.05,-.14,cs); }
vec3 rayDir(vec2 uv){return normalize(uCam*vec3((uv*2.-1.)*uTan,-1.));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
export const PLANET = HEAD + ATMO + NOISE + VIEW + /* glsl */`
out vec4 o;
uniform sampler2D uDay,uNight,uCoast,uHeight,uMoon,uPatchI,uPatchO;
uniform vec3 uSE,uSN,uCamL; uniform vec2 uHalf,uRange; uniform float uHasPatch;
uniform vec3 uPal[4]; uniform vec4 uPalP; uniform vec3 uWater;
uniform vec3 uMoonDir; uniform float uVolMax,uGlow; uniform int uSteps; uniform float uN2s;
uniform vec4 uFire,uFlood; uniform vec3 uFireC,uGalP,uGalC; uniform float uTexK,uChart,uCoastK,uMw;
#ifdef COMPOSITE
uniform sampler2D uScene,uCloud; uniform vec2 uCRes;
#endif
vec2 ae(vec3 n){float e=dot(n,uSE),m=dot(n,uSN),u=dot(n,uSiteN),s=length(vec2(e,m));return vec2(e,m)*(s>1e-6?atan(s,u)/s:1.)*R;}
vec4 tn(vec2 p,float wl,float fp){return textureLod(uN2,p/wl,max(0.,log2(fp*uN2s/wl)));}
vec3 flatCloud(vec3 p,vec3 n,float fp,out float a){
  float lod=max(0.,log2(fp/9.8)); float c=coverage(p,n,lod);
  vec4 q=textureLod(uN3,uO1+p*F1,max(0.,log2(fp/.133))); vec4 q2=textureLod(uN3,uO3+p*F3*2.7,max(0.,log2(fp/.6)));
  float k=q.r*.5+q2.g*.3+q.g*.35; float m=sat(c*1.12-.06+(k-.6)*mix(.75,.4,c)); a=1.-exp(-m*m*4.2);
  vec3 e=normalize(cross(vec3(0,0,1),n)), t=cross(n,e); float s=.0022;
  float g1=textureLod(uCloudMap,llUV(normalize(n+e*s)),lod).r-textureLod(uCloudMap,llUV(normalize(n-e*s)),lod).r;
  float g2=textureLod(uCloudMap,llUV(normalize(n+t*s)),lod).r-textureLod(uCloudMap,llUV(normalize(n-t*s)),lod).r;
  vec3 nn=normalize(n-(e*g1+t*g2)*.55); float cs=dot(n,uSun); float l=sat(dot(nn,uSun)*.8+.2*sat(cs*4.));
  return uE0*sunT(5.,cs)*l*mix(.2,.29,m)+skyIrr(5.,cs)*.24+uE0*vec3(.0001,.00013,.0002)*(.3+max(0.,dot(n,uMoonDir)))*uMoonK+vec3(.75,.83,1.)*bolt(n,cs)*uMoonK*.014*m;
}
float lamps(vec2 q,float s,float fp,float dn){ vec2 c=floor(q/s), f=fract(q/s)-.5; float h=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453); vec2 j=(vec2(fract(h*57.31),fract(h*91.73))-.5)*.6; float w=max(.085,fp/s*.75), avg=dn*.022; float k=step(1.-dn,h)*exp(-dot(f-j,f-j)/(w*w))*.0072/(w*w)*(.5+fract(h*33.7)); return mix(k,avg,smoothstep(.35,.9,fp/s)); }
vec3 surface(vec3 d,float t,vec3 n,float cs){
  vec3 p=d*t; float cv=max(.02,-dot(d,n)); float fpx=t*uPix; float fp=fpx/sqrt(max(cv,.06));
  vec2 uv=llUV(n); float lon=max(.2,sqrt(1.-n.z*n.z));
  float lodG=max(0.,log2(fp/uTexK)); vec2 loc=uCamL.xy+vec2(dot(p,uSE),dot(p,uSN)); vec2 q=ae(n);
  // coast: signed distance in km, sharpest source that covers the point
  float sG=(textureLod(uCoast,uv,max(0.,lodG)).r*255.-127.5)*.2*2.443; vec2 px=vec2(1./4096.,1./2048.);
  vec2 gr=vec2(textureLod(uCoast,uv+vec2(px.x,0.),0.).r-textureLod(uCoast,uv-vec2(px.x,0.),0.).r,textureLod(uCoast,uv+vec2(0.,px.y),0.).r-textureLod(uCoast,uv-vec2(0.,px.y),0.).r);
  gr=length(gr)>1e-4?normalize(gr):vec2(0.);
  float sd=sG, urb=0., riv=0., wI=0., wO=0.;
  if(uHasPatch>.5){
    float mO=max(abs(q.x),abs(q.y)), mI=mO; wO=smoothstep(uHalf.y*.98,uHalf.y*.86,mO); wI=smoothstep(uHalf.x*.98,uHalf.x*.84,mI);
    if(wO>0.){vec4 a=textureLod(uPatchO,q/uHalf.y*.5+.5,max(0.,log2(fp*2048./(2.*uHalf.y)))); sd=mix(sd,(a.r-.5)*2.*uRange.y,wO); urb=a.g*wO; riv=a.b*wO;}
    if(wI>0.){vec4 a=textureLod(uPatchI,q/uHalf.x*.5+.5,max(0.,log2(fp*2048./(2.*uHalf.x)))); float s=(a.r-.5)*2.*uRange.x; float far=step(uRange.x*.96,abs(s)); sd=mix(sd,mix(s,sd,far*step(0.,s*sd)),wI); urb=mix(urb,a.g,wI); riv=mix(riv,a.b,wI);}
  }
  float near=max(wO,0.);
  const mat2 r1=mat2(.8,.6,-.6,.8), r2=mat2(.28,.96,-.96,.28); vec4 a1=tn(loc,61.,fp),a2=tn(r1*loc+3.1,13.,fp),a3=tn(r2*loc+7.7,3.7,fp),a4=tn(r1*loc.yx+1.3,.71,fp),a5=tn(r2*loc.yx,.123,fp),a6=tn(loc,.021,fp);
  sd+=(a2.r-.5)*mix(3.,.35,near)*mix(1.,.12,wI)+(a4.r-.5)*.05*(1.-wI);
  float land=smoothstep(-fp*.6-.004,fp*.6+.004,sd);
  float irr=dot(vec3(.3,.6,.1),skyIrr(0.,cs)); vec3 sunE=uE0*sunT(0.,cs), sky=skyIrr(0.,cs)+uE0*vec3(.00042,.00055,.0008)*(.25+max(0.,dot(n,uMoonDir)))*uMoonK;
  // cloud shadow
  float sh=1.; { float csc=max(cs,.1); vec3 qp=p+uSun*(1.6/csc)+n*.0; vec3 nq=normalize(uUp*(R+uH)+qp); float l=max(1.,log2(max(fp,.12)/.133)); float c=coverage(qp,nq,max(0.,log2(fp/9.8))); float hh=mix(1.35,1.7,c);
    float dn=cloudD(qp,hh,c,l,false)+cloudD(qp+uSun*.5/csc,hh+.5,c,l,false)*.7; float fl=smoothstep(.2,.9,c)*.75; float w=smoothstep(uVolMax*.6,uVolMax,t); sh=mix(max(.08,exp(-dn*7.)),1.-fl,w); sh=mix(1.,sh,smoothstep(0.,.05,cs)); }
  vec3 col;
  vec3 wat, lnd;
  { // land
    vec2 push=gr*vec2(1./lon,1.)*vec2(.5,1.)*clamp((9.-sG)/20000.,0.,.0011);
    vec3 b=textureLod(uDay,uv+push,lodG).rgb; float lum=dot(b,vec3(.3,.6,.1)); b=mix(vec3(lum),b,.78)*1.25+.004;
    float ht=textureLod(uHeight,uv,max(0.,lodG)).r; vec2 hp=vec2(1./8192.,1./4096.)*exp2(max(0.,lodG));
    float hx=textureLod(uHeight,uv+vec2(hp.x,0.),lodG).r-ht, hy=textureLod(uHeight,uv+vec2(0.,hp.y),lodG).r-ht;
    vec3 e=normalize(cross(vec3(0,0,1),n)), m=cross(n,e); float hk=22.*exp2(-max(0.,lodG)*.75);
    float rg=(a2.g-.5)*.12*smoothstep(.02,.1,ht)*near; vec3 nn=normalize(n-e*(hx*hk/lon+rg)-m*(hy*hk+rg*.7));
    float dt=(a1.r-.5)*.5+(a2.r-.5)*.55+(a3.r-.5)*.5+(a4.r-.5)*.4+(a5.a-.5)*.35; b*=clamp(1.+dt*.9,.45,1.7); b=mix(b,b*vec3(1.08,1.02,.86),sat(a2.b*1.2-.5)*.5);
    // the ground around a pad, built from the site palette
    float mid=smoothstep(.05,.5,fp); float v=smoothstep(.3,.72,a2.r*.36+a3.r*.34+a4.r*.3+uPalP.x-.5); v=mix(v,.25+.5*uPalP.x+(a2.r-.5)*.5,mid*.6); vec3 g=mix(uPal[0],uPal[1],v*.85);
    float bare=smoothstep(.5,.78,a2.r*.4+a3.r*.4+a4.g*.2)*(1.-uPalP.x*.5); g=mix(g,uPal[2],bare*mix(.6,.34,mid));
    float wet=smoothstep(uPalP.y,uPalP.y*.1,sd+(a3.r-.5)*uPalP.y*1.5)*step(.001,uPalP.y); g=mix(g,uPal[3],wet*(.45+.5*a4.r));
    vec2 cl=floor(loc/.62+a1.rg*2.); float fld=fract(sin(dot(cl,vec2(12.98,78.23)))*43758.5); g=mix(g,g*mix(vec3(.72,.8,.62),vec3(1.25,1.15,.9),fld),uPalP.z);
    g*=clamp(1.+(a5.r-.5)*.55+(a6.a-.5)*.45+(a4.r-.5)*.4+(a3.r-.5)*.3+(a2.r-.5)*.3,.45,1.65);
    float bw=uPalP.w*(.35+1.3*a4.r); float be=smoothstep(bw,bw*.2,sd+(a5.r-.5)*.02)*step(.001,uPalP.w)*(1.-.86*mid); g=mix(g,uPal[2]*(1.02+.2*(a6.r-.5)),be*.8);
    b=mix(b,mix(b*.55+g*.45,g,wI),max(wI*.92,near*.35));
    vec3 cc=vec3(.21,.205,.195)*(.82+.36*a5.r); b=mix(b,mix(b*.5+.09,cc,wI),sat(urb*1.25)*mix(.55,1.,wI));
    b=mix(b,uWater*.7+vec3(.006,.012,.018),smoothstep(.35,.75,riv)*.85);
    float ndl=max(0.,dot(nn,uSun))*smoothstep(-.02,.03,cs); lnd=b*(sunE*sh*ndl+sky)/PI;
  }
  { // water
    vec3 dc=textureLod(uDay,uv-gr*vec2(.5/lon,1.)*clamp((sG+16.)/20000.,0.,.0012),lodG+.5).rgb; vec3 deep=vec3(.0035,.0125,.0275)+dc*.35;
    float sha=exp(min(0.,sd)*mix(.35,.9,wI)); vec3 body=mix(deep,uWater*(.8+.4*a4.r),sha*max(near,.0)); body=mix(body,uPal[2]*.45,exp(min(0.,sd)*24.)*.6*wI);
    vec2 w=loc+vec2(uTime*.006,uTime*.003); vec4 w1=tn(w,.23,fp),w2=tn(w*1.07-vec2(uTime*.004,0.),.057,fp),w3=tn(w.yx,.011,fp);
    float amp=.42; vec2 sl=((w1.rg-.5)*.5+(w2.rg-.5)*.6+(w3.rg-.5)*.55)*amp*vec2(1.,1.); float rs=smoothstep(.02,.0005,fp); sl*=mix(.35,1.,rs);
    vec3 nn=normalize(n+uSE*sl.x+uSN*sl.y); vec3 h=normalize(uSun-d); float s2=mix(.034,.012,rs)*(1.+a1.r*.8);
    float ch=max(1e-3,dot(nn,h)), tb=(1.-ch*ch)/(ch*ch), pdf=exp(-tb/(2.*s2))/(2.*PI*s2); float vh=sat(dot(h,-d)); float F=.02+.98*pow(1.-vh,5.);
    float gl=F*pdf/(4.*max(cv,.045)*ch*ch*ch*ch); float cvn=max(.0,dot(nn,-d)); float Fv=.02+.98*pow(1.-max(cvn,cv*.7),5.); Fv=mix(Fv,min(Fv,.42),.8);
    vec3 rfl=(sky*.32+msL(0.,cs)*uE0*.6)*mix(vec3(1.),vec3(.8,.95,1.2),.5);
    wat=body*(sunE*sh*max(0.,cs)+sky)/PI+Fv*rfl+min(gl,60.)*sunE*sh*smoothstep(0.,.06,cs)*.8;
    float foam=smoothstep(-.035,-.004,sd+(a5.r-.5)*.03)*smoothstep(.45,.7,a5.a*.6+a6.r*.4); wat=mix(wat,vec3(.6)*(sunE*sh*max(cs,0.)+sky)/PI,foam*wI*.8);
  }
  col=mix(wat,lnd,land); col=mix(col,dot(col,vec3(.3,.6,.1))*vec3(.74,.93,1.25),.72*smoothstep(.02,-.12,cs)); // by moonlight the eye sees hardly any colour
  // lights at night
  float nt=smoothstep(.06,-.09,cs); if(nt>0.){ float L=textureLod(uNight,uv,lodG).r; float gn=.35+1.3*smoothstep(.35,.9,a3.b*.5+a4.b*.5); float far=smoothstep(.4,3.,fp); L=(pow(L,1.8)*1.5+L*.12)*mix(gn,1.,far); col+=land*nt*L*mix(vec3(1.,.6,.28),vec3(1.,.84,.6),sat(L*1.6))*.3*uGlow*smoothstep(.5,2.6,fp);
    float nr=1.-smoothstep(.6,2.2,fp); if(nr>0.){ float dn=sat(L*1.5)*smoothstep(.38,.62,a3.r*.5+a2.r*.5+L*.35); vec2 q=mat2(.92,.39,-.39,.92)*loc; col+=land*nt*nr*(lamps(q,.075,fp,dn*.55)*vec3(1.,.62,.3)*.55+lamps(q+3.3,.31,fp,dn*.5)*vec3(1.,.88,.7)*1.5+lamps(q*1.07+7.7,1.15,fp,dn*dn*.8)*vec3(1.,.72,.42)*2.6)*1.5*uGlow; } col+=urb*wI*land*nt*vec3(1.,.72,.42)*.012*smoothstep(.55,.9,a5.b+a6.b*.3); }
  if(uChart>0.) col+=nt*uChart*(mix(vec3(.017,.046,.08),vec3(.072,.088,.082),land)+vec3(.2,.22,.21)*uCoastK*(1.-smoothstep(1.2,2.6,abs(sd)/fp))); // a chart keeps its seas and coasts at night
  // light thrown on the ground by the engines
  if(uFire.w>0.){ vec3 q3=p-uFire.xyz; float r2=dot(q3,q3)+.0004; vec3 al=mix(vec3(.03),mix(uPal[0],vec3(.2),.4),land); col+=al*uFireC*uFire.w*max(.0,dot(normalize(-q3),n)*.9+.1)/r2; }
  if(uFlood.w>0.){ vec3 q3=p-uFlood.xyz; float r2=dot(q3,q3)+.0009; vec3 al=mix(vec3(.03),mix(uPal[0],vec3(.2),.5)*(.8+.4*a5.r),land); col+=al*vec3(1.,.93,.84)*uFlood.w*max(0.,dot(normalize(-q3),n))/r2; }
  return col;
}
vec3 planet(vec3 d,out float tHit){
  float mu=dot(d,uUp), r0=R+uH, b=r0*mu, c=uH*(2.*R+uH), D=b*b-c; bool hit=mu<0.&&D>=0.; float tg=hit?c/(-b+sqrt(D)):1e9; tHit=tg;
  vec2 at=shell(mu,100.); float t0=0.,t1; if(uH>=100.){ if(at.y<0.) t1=-1.; else {t0=at.x;t1=at.y;} } else t1=at.y; if(hit) t1=min(t1,tg);
  vec3 L,T; scatter(d,t0,t1,uSteps,.5,1.,L,T);
  vec3 col=vec3(0.);
  if(hit){
    vec3 n=normalize(uUp*r0+d*tg); float cs=dot(n,uSun); col=surface(d,tg,n,cs);
    float w=uH>4.?smoothstep(uVolMax*.6,uVolMax,tg):0.; if(w>0.){ vec2 s=shell(mu,4.); float ts=s.x>0.?s.x:s.y; vec3 pp=d*ts; vec3 nn=normalize(uUp*r0+pp); float al; vec3 cl=flatCloud(pp,nn,ts*uPix/sqrt(max(.05,-dot(d,nn))),al); float edge=smoothstep(.0,.12,-dot(d,nn)); col=mix(col,cl,al*w*mix(.75,1.,edge)); }
  } else {
    float sa=length(cross(d,uSun)); if(dot(d,uSun)>0.){ float rr=sa/.00465; if(rr<1.) col+=uE0*1400.*(1.-.6*(1.-sqrt(1.-rr*rr))); col+=uE0*.35*exp(-sa*180.)+uE0*.02*exp(-sa*26.); }
    float ma=length(cross(d,uMoonDir)); float mr=.0052; if(dot(d,uMoonDir)>0.&&ma<mr){ vec3 mz=-uMoonDir, mx=normalize(cross(vec3(0,0,1),mz)), my=cross(mz,mx); vec2 k=vec2(dot(d,mx),dot(d,my))/mr; float z=sqrt(max(0.,1.-dot(k,k))); vec3 mn=mx*k.x+my*k.y+mz*z; float tx=textureLod(uMoon,vec2(.5+atan(-k.x,z)/(2.*PI),.5+asin(clamp(k.y,-1.,1.))/PI),0.).r; col=vec3(1.,.97,.92)*tx*tx*.55*uE0/PI*sat(dot(mn,uSun)*1.4)+col*.0; }
    if(uMw>0.){ // the Milky Way, with its dust lane
      float gb=dot(d,uGalP); vec2 gl=vec2(dot(d,uGalC),dot(d,cross(uGalP,uGalC))); float l=abs(atan(gl.y,gl.x)); vec4 m1=textureLod(uN3,d*1.1,0.),m2=textureLod(uN3,d*3.7+.4,0.); float n=m1.a*.3+m2.g*.3+m2.b*.25+m2.a*.15, wob=(m1.r-.5)*.1; float band=exp(-gb*gb/.021)*(.42+.58*exp(-l*l*.5)), core=exp(-gb*gb/.03-l*l/.12); float dust=1.-.82*exp(-pow((gb+wob)/.05,2.))*smoothstep(.36,.62,m2.r*.5+m1.b*.5)*exp(-l*l*.35); col+=vec3(.92,.88,.9)*uMw*(band*(.5+.7*n)+core*1.1*vec3(1.1,.95,.78))*dust; }
    // airglow
    float hT=mu<0.?(r0*sqrt(max(0.,1.-mu*mu))-R):1e3; float ng=smoothstep(.05,-.2,dot(uUp,uSun)); if(uH>90.) col+=vec3(.25,.9,.3)*.006*ng*exp(-pow((hT-94.)/5.,2.))*uGlow; else col+=vec3(.35,.7,.4)*.0004*ng*uGlow;
  }
  // high thin cirrus, both from below and above
  { vec2 s=shell(mu,10.6); float ts=uH<10.6?s.y:s.x; if(ts>0.&&ts<tg&&ts<900.){ vec3 pp=d*ts; vec3 nn=normalize(uUp*r0+pp); vec2 l=uCamL.xy+vec2(dot(pp,uSE),dot(pp,uSN)); float f=ts*uPix; vec4 x1=tn(vec2(l.x*.32+l.y*.1,l.y),46.,f),x2=tn(vec2(l.x*.22+l.y*.12,l.y)+x1.rg*3.,15.,f); float al=smoothstep(.45,.95,x1.r*.62+x2.g*.42+uCirrus-.45)*(uH<10.6?.42:.2)*smoothstep(900.,250.,ts); float cs=dot(nn,uSun); float ph=hg(dot(d,uSun),.55)*2.2+.09; col=mix(col,uE0*sunT(10.6,cs)*ph+skyIrr(10.6,cs)*.25,al*sat(uCirrus*1.5)); } }
  return L+T*col;
}
#ifdef COMPOSITE
vec4 clouds(float a){ // smooth upscale of the smaller cloud image, never mixing texels that saw the vehicle with ones that saw the sky
  vec4 s=vec4(0.); float w=0.; vec2 tx=1./uCRes, g=vUv*uCRes-.5, b0=floor(g), f=g-b0;
  for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){ vec2 q=vec2(i,j), dl=q-f; vec2 u=(b0+q+.5)*tx; float b=step(.5,textureLod(uScene,u,0.).a); float k=(b==step(.5,a)?1.:.002)*exp(-dot(dl,dl)*1.05); s+=textureLod(uCloud,u,0.)*k; w+=k; }
  return s/w;
}
void main(){
  vec4 sc=textureLod(uScene,vUv,0.); float tg; vec3 c=vec3(0.); if(sc.a<.999) c=planet(rayDir(vUv),tg); c=ok(sc.rgb)+ok(c)*(1.-sc.a);
  vec4 cl=clouds(sc.a); o=vec4(ok(cl.rgb+cl.a*c),1.);
}
#else
void main(){ float tg; o=vec4(min(ok(planet(rayDir(vUv),tg)),vec3(60.)),1.); }
#endif
`;
export const CLOUDS = HEAD + ATMO + NOISE + VIEW + /* glsl */`
out vec4 o; uniform sampler2D uScene,uDepth; uniform vec3 uMoonDir; uniform float uFar,uVolMax; uniform int uCSteps; uniform vec4 uFire; uniform vec3 uFireC; uniform float uFrame;
const float SIG=22.;
void main(){
  vec3 d=rayDir(vUv); float mu=dot(d,uUp); o=vec4(0.,0.,0.,1.);
  float r0=R+uH,b=r0*mu,c=uH*(2.*R+uH),D=b*b-c; bool hit=mu<0.&&D>=0.; float tm=hit?c/(-b+sqrt(D)):1e9;
  if(textureLod(uScene,vUv,0.).a>.5){ float z=exp2(textureLod(uDepth,vUv,0.).r*log2(uFar+1.))-1.; vec3 f=-uCam[2]; tm=min(tm,z*.001/dot(d,f)); }
  vec2 lo=shell(mu,CB),hi=shell(mu,CT); float t0,t1;
  if(uH<CB){ if(hit) return; t0=lo.y; t1=hi.y; } else if(uH>CT){ if(hi.x<0.) return; t0=hi.x; t1=lo.x>0.?lo.x:hi.y; } else { t0=0.; t1=lo.x>0.?lo.x:hi.y; }
  t1=min(t1,min(tm,uVolMax)); if(t1<=t0) return;
  { // most of the layer is empty above fair-weather cloud, so skip down to the tallest top seen along the ray
    float mt=0.; for(int i=0;i<4;i++){ float t=mix(t0,t1,(float(i)+.5)/4.); vec3 p=d*t; mt=max(mt,cloudTop(coverage(p,normalize(uUp*r0+p),1.))); } mt=min(CT,mt+.25);
    if(uH>mt){ vec2 s=shell(mu,mt); if(s.x<0.) return; t0=max(t0,s.x); } else if(uH<CB){ t1=min(t1,shell(mu,mt).y); } if(t1<=t0) return; }
  // stride through empty air, then resolve each stretch that holds cloud with finer samples
  float j=fract(ign(gl_FragCoord.xy)+uFrame*.61803); int N=uCSteps; float seg=t1-t0, pw=t0<.5?2.1:1., T=1., tw=0., tc=0., pt=0.; vec3 L=vec3(0.); float cth=dot(d,uSun);
  for(int i=0;i<N;i++){
    float te=seg*pow((float(i)+1.)/float(N),pw), dt=te-pt, ta=t0+pt; pt=te;
    float t=ta+dt*j; vec3 p=d*t; float h=hAt(t,mu); vec3 n=normalize(uUp*r0+p); float fpx=t*uPix; float cv=coverage(p,n,max(0.,log2(fpx/9.8))); float l0=log2(max(fpx,dt*.05)/.133);
    if(cv<.04) continue; float q0=cloudD(p,h,cv,l0,false); float h2=hAt(ta+dt*fract(j+.5),mu); if(q0<=0.&&cloudD(d*(ta+dt*fract(j+.5)),h2,cv,l0,false)<=0.) continue;
    int M=dt<.12?1:FINE; float ds=dt/float(M); float cs=dot(n,uSun); vec3 E=uE0*sunT(h,cs), A0=skyIrr(h,cs)+uE0*vec3(.0011,.0013,.0016)*(.25+max(0.,dot(n,uMoonDir)))*max(1.,uMoonK*.8);
    for(int m=0;m<M;m++){
      t=ta+ds*(float(m)+j); p=d*t; h=hAt(t,mu); float lod=log2(max(fpx,ds*.08)/.133); float den=cloudD(p,h,cv,lod,true); if(den<=.002) continue;
      float tau=0.,ls=.07,lh=h; vec3 lp=p; for(int k=0;k<LSTEPS;k++){ lp+=uSun*ls; lh+=cs*ls; tau+=cloudD(lp,lh,cv,lod+.5,false)*ls*1.5; ls*=2.; }
      tau*=SIG; float hf=sat((h-CB)/(cloudTop(cv)-CB));
      float ms=0.,A=1.,B=1.,G=1.; for(int k=0;k<3;k++){ ms+=A*(mix(hg(cth,.72*G),hg(cth,-.2*G),.5))*exp(-tau*B); A*=.66;B*=.2;G*=.45; }
      float pw2=1.-.45*exp(-den*9.-tau*.5); vec3 S=E*ms*1.95*pw2+A0*mix(.08,.25,hf)+E*max(cs,0.)*.012*(1.-hf);
      if(uFire.w>0.){ vec3 q=p-uFire.xyz; float r2=dot(q,q)+.02; S+=uFireC*uFire.w*.12*exp(-sqrt(r2)*den*.6)/r2; }
      float st=exp(-den*SIG*ds); L+=T*S*(1.-st); tw+=T*(1.-st); tc+=T*(1.-st)*t; T*=st; if(T<.012) break;
    }
    if(T<.012){T=0.;break;}
  }
  if(tw<=0.) return; tc/=tw; vec3 La,Ta; scatter(d,0.,tc,7,.5,1.,La,Ta); { vec3 n=normalize(uUp*r0+d*tc); L+=vec3(.75,.83,1.)*bolt(n,dot(n,uSun))*uMoonK*.014*(1.-T); } L=L*Ta+La*(1.-T);
  float w=1.-smoothstep(uVolMax*.6,uVolMax,tc); o=vec4(ok(L*w),clamp(bad(T)?1.:mix(1.,T,w),0.,1.));
}
`;
