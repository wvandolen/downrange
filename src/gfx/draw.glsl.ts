// The operator's camera: the same scene as an engineer's drawing. Hulls become outlines, the Earth a chart with coasts, heights and a grid, and fire and smoke are drawn as contour lines of their own brightness.
import { ATMO, HEAD, NOISE } from './chunks';
import { VIEW } from './planet.glsl';
export const DRAW = HEAD + ATMO + NOISE + VIEW + /* glsl */`
out vec4 o;
uniform sampler2D uScene,uDepth,tFx,tB0,tB1,uCoast,uHeight,uPatchI,uPatchO; uniform float uFar,uExp,uW,uHasPatch,uTexK,uCloudK; uniform vec3 uSE,uSN,uCamL,uInk,uDim,uCol,uMoonDir,uSunS; uniform vec2 uHalf,uRange;
float lin(vec2 u){return exp2(textureLod(uDepth,u,0.).r*log2(uFar+1.))-1.;}
// a line of even width where v passes through zero, whatever the slope of v
float ln(float v,float w){float g=max(fwidth(v),1e-9); return 1.-smoothstep(w*.5-.5,w*.5+.5,abs(v)/g);}
float lnG(float v,float g,float w){return 1.-smoothstep(w*.5-.5,w*.5+.5,abs(v)/max(g,1e-9));}
vec2 ae(vec3 n){float e=dot(n,uSE),m=dot(n,uSN),u=dot(n,uSiteN),s=length(vec2(e,m));return vec2(e,m)*(s>1e-6?atan(s,u)/s:1.)*R;}
// grid lines every s units: g is the size of a pixel in the same units
float grid(vec2 p,float s,float g,float w){ vec2 q=abs(fract(p/s+.5)-.5)*s/g; float a=smoothstep(14.,46.,s/g)*(1.-smoothstep(900.,2600.,s/g)); vec2 l=1.-smoothstep(vec2(w*.5-.5),vec2(w*.5+.5),q); return max(l.x,l.y)*a; }
float coastD(vec3 n,vec2 uv,float fp){ float lodG=max(.9,log2(fp/uTexK)+.4), sd=(textureLod(uCoast,uv,lodG).r*255.-127.5)*.2*2.443; if(uHasPatch>.5){ vec2 q=ae(n); float m=max(abs(q.x),abs(q.y)), wO=smoothstep(uHalf.y*.98,uHalf.y*.86,m), wI=smoothstep(uHalf.x*.98,uHalf.x*.84,m); if(wO>0.) sd=mix(sd,(textureLod(uPatchO,q/uHalf.y*.5+.5,max(1.5,log2(fp*2048./(2.*uHalf.y))+.5)).r-.5)*2.*uRange.y,wO); if(wI>0.){ float s=(textureLod(uPatchI,q/uHalf.x*.5+.5,max(2.,log2(fp*2048./(2.*uHalf.x))+.5)).r-.5)*2.*uRange.x, far=step(uRange.x*.96,abs(s)); sd=mix(sd,mix(s,sd,far*step(0.,s*sd)),wI); } } return sd; }
float cloudA(vec3 p,vec3 n,float fp){ float lod=max(1.,log2(fp/9.8)+1.), c=coverage(p,n,lod); vec4 q2=textureLod(uN3,uO3+p*F3*2.7,max(0.,log2(fp/.6))); float m=sat(c*1.12-.06+(q2.g*.65+.2-.6)*mix(.75,.4,c)); return 1.-exp(-m*m*4.2); }
void main(){
  vec2 px=1./uRes, u=vUv; float w=uW; vec4 c=textureLod(uScene,u,0.); vec3 col=vec3(0.); vec2 a=px*max(1.,w*.5);
  vec4 l=textureLod(uScene,u-vec2(a.x,0.),0.),r=textureLod(uScene,u+vec2(a.x,0.),0.),t=textureLod(uScene,u+vec2(0.,a.y),0.),b=textureLod(uScene,u-vec2(0.,a.y),0.);
  float cov=max(c.a,max(max(l.a,r.a),max(t.a,b.a)));
  vec3 d=rayDir(u); float cs0=dot(uUp,uSun);
  // ---- the chart underneath
  float whole=min(1.,c.a*1.25); if(whole<.999){
    float mu=dot(d,uUp), r0=R+uH, bb=r0*mu, cc=uH*(2.*R+uH), D=bb*bb-cc, imp=r0*sqrt(max(0.,1.-mu*mu))-R; bool hit=mu<0.&&D>=0.; float fi=max(fwidth(imp),1e-6); vec3 g=vec3(0.);
    if(mu<0.) { g+=uInk*.95*lnG(imp,fi,w*1.15); // the limb, then the top of the weather, the ozone layer and the edge of space
      { float up=step(0.,imp); if(uH>16.) g+=uDim*.8*lnG(imp-12.,fi,w)*up*smoothstep(3.,7.,12./fi/w); if(uH>60.) g+=uDim*.6*lnG(imp-50.,fi,w)*up*smoothstep(3.,7.,38./fi/w); if(uH>104.){ float dash=step(.42,fract(atan(dot(d,uSE),dot(d,uSN))*90.)); g+=uDim*lnG(imp-100.,fi,w)*up*dash*smoothstep(3.,7.,50./fi/w); } } }
    if(hit){
      float tg=cc/(-bb+sqrt(D)), cv=max(.02,-mu*1.); vec3 n=normalize(uUp*r0+d*tg); cv=max(.02,-dot(d,n)); float fp=tg*uPix/sqrt(max(cv,.05)), edge=smoothstep(.03,.2,cv), cs=dot(n,uSun); vec2 uv=llUV(n);
      vec2 ll=vec2(atan(n.y,n.x),asin(clamp(n.z,-1.,1.)))*57.29578; float cl=max(.12,sqrt(max(0.,1.-n.z*n.z))), gd=fp/111.2; float gr=0.;
      { vec2 gg=vec2(gd/cl,gd); vec2 S=vec2(15.); for(int i=0;i<3;i++){ float s=i==0?15.:i==1?5.:1.; vec2 q=abs(fract(ll/s+.5)-.5)*s/gg; float al=smoothstep(26.,90.,s/gd)*(i==0?1.:1.-smoothstep(1400.,2600.,s/gd)); vec2 k=1.-smoothstep(vec2(w*.5-.5),vec2(w*.5+.5),q); gr=max(gr,max(k.x*step(abs(ll.y),i==0?75.5:75.),k.y*step(abs(ll.y),80.))*al*(i==0?1.:.7)); } }
      if(uH<140.){ vec2 loc=uCamL.xy+vec2(dot(d*tg,uSE),dot(d*tg,uSN)); float k=1.-smoothstep(60.,140.,uH); gr=gr*(1.-k)+k*max(max(grid(loc,100.,fp,w),grid(loc,10.,fp,w)*.8),grid(loc,1.,fp,w)*.6); }
      g+=uDim*.42*gr*edge;
      float sd=coastD(n,uv,fp), sp=sd/fp, far=smoothstep(.02,.1,cv); g+=uInk*.78*lnG(sd,fp,w*1.1)*far; // coast, with three finer lines out at sea
      if(sd<0.){ for(int i=1;i<4;i++){ float at=float(i)*(5.+1.8*float(i))*w*.5; g+=uDim*lnG(sp+at,1.,w)*(.62-.16*float(i))*smoothstep(.05,.2,cv)*smoothstep(80.,14.,fp); } }
      else { float ht=textureLod(uHeight,uv,max(0.,log2(fp/uTexK))+.6).r, hg=max(fwidth(ht),1e-5), st=fp>7.?.12:.06; float z=abs(fract(ht/st+.5)-.5)*st/hg; g+=uDim*.5*(1.-smoothstep(w*.5-.5,w*.5+.5,z))*step(st*.5,ht)*smoothstep(.5,2.5,fp)*smoothstep(.35,.12,hg/st)*far; }
      { float tm=lnG(cs,max(fwidth(cs),1e-6),w); g+=uInk*.5*tm*edge; if(cs<0.){ vec2 q=gl_FragCoord.xy; float k=fract((q.x+q.y)/(w*9.)); g+=uDim*.34*step(k,.11)*smoothstep(0.,-.05,cs)*edge; } }
      if(uCloudK>0.&&fp<60.){ float ts=uH>4.?tg-3.*tg/max(uH,3.):tg; vec3 pp=d*ts; float ca=cloudA(pp,normalize(uUp*r0+pp),fp), cg=fwidth(ca); g+=uDim*.75*uCloudK*lnG(ca-.55,max(cg,.02),w)*smoothstep(.0008,.01,cg)*edge*smoothstep(.5,2.,uH); }
    } else {
      float sa=acos(clamp(dot(d,uSun),-1.,1.)), fa=max(fwidth(sa),1e-6); if(dot(d,uSun)>.8){ g+=uInk*lnG(sa-.02,fa,w); g+=uInk*.9*step(sa,.0056); vec3 e1=normalize(cross(uSun,uUp)); float th=atan(dot(d,normalize(cross(e1,uSun))),dot(d,e1)); float ry=abs(fract(th/PI*4.+.5)-.5)*PI/4.*sa/fa; g+=uDim*(1.-smoothstep(w*.5-.5,w*.5+.5,ry))*step(.026,sa)*step(sa,.036); }
      float ma=acos(clamp(dot(d,uMoonDir),-1.,1.)); if(dot(d,uMoonDir)>.9) g+=uInk*.8*lnG(ma-.009,max(fwidth(ma),1e-6),w);
    }
    col+=g*(1.-whole);
  }
  // ---- hulls, towers: outlines, creases and painted marks
  if(cov>.02){
    float z=1./max(lin(u),1e-3), z1=1./max(lin(u-vec2(a.x,0.)),1e-3), z2=1./max(lin(u+vec2(a.x,0.)),1e-3), z3=1./max(lin(u+vec2(0.,a.y)),1e-3), z4=1./max(lin(u-vec2(0.,a.y)),1e-3);
    float eA=max(abs(l.a-r.a),abs(t.a-b.a)), eN=length(l.xy-r.xy)+length(t.xy-b.xy), eL=abs(l.b-r.b)+abs(t.b-b.b), eZ=(abs(z1+z2-2.*z)+abs(z3+z4-2.*z))/z;
    float in4=min(min(l.a,r.a),min(t.a,b.a)); float e=max(smoothstep(.1,.4,eA),in4*max(max(smoothstep(.34,.85,eN),smoothstep(.02,.07,eZ)),.62*smoothstep(.1,.32,eL)));
    vec3 n=vec3(c.xy*2.-1.,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy))); float lam=dot(n,uSunS); vec2 q=gl_FragCoord.xy; float h=fract((q.x-q.y)/(w*4.6)); // hatching on the side away from the Sun
    float own=smoothstep(.82,.98,max(max(c.a,max(l.a,r.a)),max(t.a,b.a))); vec3 body=uDim*mix(.05,.1,own)+uDim*mix(.3,.5,own)*step(h,.2)*smoothstep(.12,-.1,lam)*step(.78,c.a); col=mix(col,body,whole); col=mix(col,mix(uDim*1.15,uInk*1.05,own),e);
  }
  // ---- fire and smoke
  { vec4 f=textureLod(tFx,u,0.), s0=textureLod(tB0,u,0.), s1=textureLod(tB1,u,0.); float al=sat(f.a); vec3 q=ok(s0.rgb*.6+s1.rgb*.4); float Lr=max(q.r,max(q.g,q.b)), L=Lr*uExp;
    col*=1.-al*.9; float sm=smoothstep(.075,.16,al/max(Lr,1e-4))*(1.-smoothstep(3.4,5.6,q.r/max(q.b,1e-4))*smoothstep(.05,.3,L)), v=log2(1.+L*9.)*mix(1.55,1.05,sm), k=fwidth(v), z=abs(fract(v)-.5)/max(k,1e-5); float line=(1.-smoothstep(w*.5-.5,w*.5+.5,z))*smoothstep(.42,.2,k)*smoothstep(.0004,.004,k)*smoothstep(.34,.6,v);
    float hot=smoothstep(3.6,7.5,v); vec3 lc=mix(mix(uCol,vec3(1.),hot*.85),uDim*1.35,sm); col+=lc*line*mix(1.,.8,sm); col+=mix(uCol,vec3(1.,.96,.9),smoothstep(5.,9.,v))*smoothstep(1.,9.5,v)*.34*(1.-sm*.75); }
  o=vec4(ok(col),1.);
}`;
