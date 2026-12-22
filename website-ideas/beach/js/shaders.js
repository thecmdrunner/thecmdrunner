// All GLSL for the beach. World units are centimetres: x right, y towards the sea, z up.

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
`;

export const QUAD_VS = HEAD + `
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos*.5+.5; gl_Position = vec4(aPos,0.,1.); }`;

// Tileable noise atlas. R fbm, G foam-lace cells, B small bubbles, A second fbm.
export const NOISE_FS = HEAD + `
in vec2 vUv; out vec4 o;
vec2 h2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
float vn(vec2 p,float per){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  float a=h2(mod(i,per)).x,b=h2(mod(i+vec2(1,0),per)).x,c=h2(mod(i+vec2(0,1),per)).x,d=h2(mod(i+1.,per)).x;
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float fbm(vec2 u,float per,float s){ float a=.5,r=0.; for(int i=0;i<7;i++){ r+=a*vn(u*per+s*17.,per); per*=2.; a*=.5; s+=3.; } return r; }
float cells(vec2 u,float k,float s){ vec2 p=u*k,i=floor(p),f=fract(p); float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 q=g+.12+.76*h2(mod(i+g,k)+s)-f; float d=length(q); if(d<a){b=a;a=d;}else if(d<b)b=d; }
  return b-a; }
void main(){
  vec2 u=vUv; float f1=fbm(u,4.,1.), f2=fbm(u,6.,9.);
  vec2 w=vec2(fbm(u,5.,21.),fbm(u,5.,33.))-.5;
  float big=cells(u+w*.16,11.,3.), mid=cells(u+w*.1+.3,25.,7.);
  float lace=min(big, mid*.8+.12);
  o=vec4(f1,clamp(lace*1.5,0.,1.),clamp(cells(u+w*.03,64.,5.)*1.3,0.,1.),f2);
}`;

// Water front shared by the simulation and the renderer.
const TIDE = `
uniform sampler2D uNoise;
uniform float uFront,uLobe,uPhase,uTime,uBore,uStretch,uFoam;
float frontY(float x){
  float a=texture(uNoise,vec2(x*.0021+.13,uPhase*.021)).r-.5;
  float b=texture(uNoise,vec2(x*.0083+.57,uPhase*.043+.3)).a-.5;
  float c=texture(uNoise,vec2(x*.045,uPhase*.09+.7)).r-.5;
  return uFront+uLobe*(a*2.1+b*.75)+c*2.2;
}
float sheet(float sd){ // water depth above flat sand, cm
  float s=max(sd,0.);
  float bore=1.5*(1.-exp(-s*1.1))*(1.+.7*exp(-s*.12));
  float thin=.035*s+.0002*s*s+.22*(1.-exp(-s*.5));
  return min(mix(thin,bore+.018*s,uBore),9.);
}`;

// ---------------------------------------------------------------- sculpting
export const BLUR_FS = HEAD + `
in vec2 vUv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uDir; uniform float uSig;
void main(){ vec4 s=vec4(0.); float w=0.;
  for(int i=-32;i<=32;i++){ float t=float(i)/32.*2.6; float g=exp(-.5*t*t); s+=g*texture(uSrc,vUv+uDir*t*uSig); w+=g; }
  o=s/w; }`;

// uSmall/uWide are the painted plan at two softnesses. R groove, G raised form, B fine rake.
export const BUILD_FS = HEAD + `
in vec2 vUv; out vec4 o; uniform sampler2D uPlan,uSmall,uWide,uNoise; uniform vec2 uPatch; uniform float uDepth,uRim,uMaxH,uRough,uSoftR; uniform vec4 uPile[3]; uniform int uPileN;
void main(){
  vec2 p=(vUv-.5)*uPatch;
  vec2 w=vec2(texture(uNoise,p*.021).r,texture(uNoise,p*.021+.4).a)-.5;
  vec2 w2=vec2(texture(uNoise,p*.11+.2).r,texture(uNoise,p*.11+.7).a)-.5;
  vec2 u=vUv+(w*.55+w2*.55)*uRough/uPatch;
  float cs=texture(uSmall,u).r, cw=texture(uWide,u).r;
  float clump=texture(uNoise,p*.05+.1).a, clump2=texture(uNoise,p*.16+.6).r;
  float rim=max(cw-cs*1.05,0.)*(.55+.9*smoothstep(.36,.66,clump)*(.5+clump2));
  float hump=texture(uPlan,u).g; float hs=texture(uSmall,u).g;
  float raise=mix(mix(hs,hump,.72),texture(uWide,u).g,uSoftR)*uMaxH;
  float rake=texture(uPlan,u).b;
  float base=(texture(uNoise,p*.0055+.3).r-.5)*1.1+(texture(uNoise,p*.017).a-.5)*.42;
  float smoothMask=1.-clamp(raise*3.,0.,1.);
  float h=base*smoothMask-uDepth*smoothstep(0.,1.,cs*1.12)+rim*uRim+raise-rake*.42;
  for(int i=0;i<3;i++){ if(i>=uPileN)break; vec4 k=uPile[i]; vec2 d=p-k.xy; float a=atan(d.y,d.x), rr=length(d);
    float rag=(texture(uNoise,vec2(a*.159*3.,.13+float(i)*.31)).r-.5)*.09+(clump2-.5)*.05; float x=rr/(k.z*(1.+rag*smoothstep(.2,1.,rr/k.z)));
    float cone=k.w*(sqrt(pow(max(1.-x,0.),2.)+.0009)-.03); cone*=1.-.05*exp(-x*x*90.); cone+=k.w*.05*smoothstep(1.35,.9,x)*smoothstep(.6,1.,x)*(.4+clump);
    h=mix(h,h*.3,smoothstep(1.4,.9,x))+cone; }
  o=vec4(h,0.,0.,1.);
}`;

// ---------------------------------------------------------------- simulation
export const SIM_FS = HEAD + `
in vec2 vUv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform sampler2D uS0,uS1,uTarget,uObj; uniform vec2 uPatch,uPx; uniform float uDt,uEmerge,uRefill,uPig,uHasObj,uSweep,uShakeT,uCanal; uniform vec4 uPress;
uniform vec4 uBrush[4]; uniform vec4 uBrushP[4]; uniform int uBrushN; uniform vec4 uObjRect;
${TIDE}
float seg(vec2 p,vec2 a,vec2 b,out float t){ vec2 d=b-a; float l=dot(d,d); t=l>1e-6?clamp(dot(p-a,d)/l,0.,1.):1.; return length(p-a-d*t); }
void main(){
  vec2 p=(vUv-.5)*uPatch; vec2 cm=uPatch*uPx;
  vec4 s=texture(uS0,vUv), q=texture(uS1,vUv);
  float h=s.x,wet=s.y,pool=s.z,loose=s.w; vec2 off=q.xy; float cov=q.z,foam=q.w;
  float T=texture(uTarget,vUv).r;

  // dry sand slides until it reaches its angle of repose
  float flow=0.;
  for(int i=0;i<4;i++){ vec2 e=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);
    vec4 n=texture(uS0,vUv+e*uPx); float l=max(loose,n.w); if(l<.02)continue;
    float tal=mix(.72,1.15,min(wet,n.y))*cm.x; float dh=n.x-h; flow+=l*sign(dh)*max(abs(dh)-tal,0.); }
  h+=flow*.2; loose=max(0.,loose-uDt*.02);

  float clump=texture(uNoise,p*.17).r, grit=texture(uNoise,p*.6+.3).a;
  for(int i=0;i<4;i++){ if(i>=uBrushN)break;
    vec4 b=uBrush[i],bp=uBrushP[i]; float t; float r=bp.x*(.9+.25*clump); float d=seg(p,b.xy,b.zw,t); if(d>r*3.2)continue;
    vec2 dv=b.zw-b.xy; float len=length(dv); vec2 dir=len>1e-4?dv/len:vec2(0.);
    if(bp.z<.5){ // finger
      float base=max(T,0.); float x=d/r; float prof=1.-x*x;
      if(prof>0.){ h=min(h,mix(h,base-bp.y*prof,bp.w)); wet=max(wet,.74*prof); pool*=.6; }
      float along=dot(p-b.xy,dir), ahead=along-len; float ring=exp(-pow((d-r*1.28)/(r*.36),2.));
      float cap=base+bp.y*.52*(.6+.9*smoothstep(.3,.7,texture(uNoise,p*.055+.3).r));
      // each point beside the stroke gets its share from exactly one segment, so the rim stays even at any speed
      float share=len>1e-3?step(0.,along)*step(along,len)*.34+.05*min(len,2.)*smoothstep(0.,r,ahead):.02;
      float add=ring*share*(.55+1.1*grit)*smoothstep(.72,1.05,x);
      if(h<cap) h=min(h+add*bp.y*bp.w,cap);
      loose=max(loose,smoothstep(2.4,1.2,x)*.85);
      float fall=smoothstep(1.5,.2,x); off-=dir*len*fall*.9; cov*=1.-clamp(len*.28*smoothstep(1.05,.3,x),0.,.8);
    } else { // open hand: sweeps loose sand off whatever is under it
      float x=d/r; float k=smoothstep(1.,.25,x)*bp.w*min(len*.22+.05,.8); 
      float floorH=T-9.; h-=k*bp.y*(.75+.55*grit+.35*clump); h=max(h,floorH);
      float ring=exp(-pow((x-1.25)/.3,2.)); h+=ring*min(len,3.)*.03*grit*bp.y; loose=max(loose,smoothstep(1.8,.9,x)*.6);
    }
  }

  // wind and gravity tidy up after you
  h+=(T-h)*(1.-exp(-uRefill*uDt*(.4+1.2*clump)));
  if(uPress.w>0.){ vec2 pd=abs(p-uPress.xy); float k=uPress.z>0.?smoothstep(uPress.z,uPress.z*.8,length(pd)):smoothstep(-uPress.z,-uPress.z*.5,pd.x); h+=(T-h)*(1.-exp(-uPress.w*uDt*k*(.6+.8*grit))); }
  if(uShakeT>0.) h+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime*3.7)*97.,vec2(12.9898,78.233)))*43758.5453)-.5+(texture(uNoise,p*.06+fract(uTime*7.3)).r-.5)*1.4)*uShakeT*uDt*9.;
  if(uCanal>.5&&T<-.42){ pool=max(pool,min(.55,-h*.6)); wet=1.; }

  float sd=p.y-frontY(p.x);
  if(sd>0.){
    float deep=smoothstep(0.,3.,sd);
    float goal=mix((texture(uNoise,p*.0055+.3).r-.5)*1.1,T,uEmerge);
    h+=(goal-h)*(1.-exp(-uSweep*deep*uDt)); loose*=1.-deep;
    wet=1.; pool=clamp(-h*.9+.02,0.,2.4); foam=1.;
    cov=mix(cov,uPig*step(.5,uEmerge),1.-exp(-uSweep*.7*deep*uDt));
    off=mix(off+vec2((clump-.5)*2.,-uBore*2.+.8)*uDt*14.,vec2(0.),step(.5,uEmerge)*deep);
  } else {
    pool=max(0.,pool-uDt*(.075+.05*clump));
    float dry=wet>.72?.075:.011; dry*=.55+.9*clump+clamp(h,-.5,2.)*.35;
    float damp=.2+.35*smoothstep(-uPatch.y*.1,uPatch.y*.6,p.y);
    if(pool<.01) wet=max(wet-uDt*dry,min(wet,damp));
    foam=max(0.,foam-uDt*.5);
  }
  if(uHasObj>.5){ vec2 ou=(p-uObjRect.xy)/uObjRect.zw+.5; if(all(greaterThan(ou,vec2(0.)))&&all(lessThan(ou,vec2(1.)))) h=max(h,texture(uObj,ou).a-.015); }
  o0=vec4(h,wet,pool,loose); o1=vec4(off,cov,foam);
}`;

// Sun shadow and ambient occlusion baked in patch space.
export const LIGHT_FS = HEAD + `
in vec2 vUv; out vec4 o; uniform sampler2D uS0,uObj; uniform vec2 uPatch; uniform vec3 uSun; uniform float uSoft,uHasObj; uniform vec4 uObjRect;
float H(vec2 u){ return texture(uS0,u).x; }
void main(){
  float h=H(vUv); vec2 d=normalize(uSun.xy); float tanE=uSun.z/length(uSun.xy);
  float jit=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  float occ=-1.; float dist=.12+.1*jit;
  for(int i=0;i<22;i++){ float k=(H(vUv+d*dist/uPatch)-h)/dist-tanE; occ=max(occ,k*(1.-dist/34.)); dist*=1.24; }
  float sh=1.-smoothstep(-uSoft*.5,uSoft,occ);
  float ao=0.; for(int i=0;i<8;i++){ float a=float(i)*.7854+jit*.7; vec2 e=vec2(cos(a),sin(a));
    ao+=clamp((H(vUv+e*.7/uPatch)-h)/.7,0.,1.2)*.5+clamp((H(vUv+e*2.4/uPatch)-h)/2.4,0.,1.2)*.7; }
  o=vec4(sh,1.-clamp(ao/8.*1.15,0.,.85),0.,1.);
}`;

// ---------------------------------------------------------------- picture
const SURFACE = `
uniform sampler2D uS0; uniform vec2 uPatch; uniform float uSwell,uSea;
float inPatch(vec2 p){ vec2 a=abs(p)/(uPatch*.5); return smoothstep(1.,.96,max(a.x,a.y)); }
float outBase(vec2 p){ return (texture(uNoise,p*.0055+.3).r-.5)*1.1+(texture(uNoise,p*.017).a-.5)*.42; }
float sandH(vec2 p){ float k=inPatch(p); float o=outBase(p); if(k<=0.)return o; return mix(o,texture(uS0,p/uPatch+.5).x,k); }
// small shore-break behind the swash, growing out to sea
float swell(vec2 p,out float crest){
  float y=p.y-uSea; crest=0.; if(y<0.)return 0.;
  float w=(texture(uNoise,vec2(p.x*.0011,uTime*.004)).r-.5)*150.+(texture(uNoise,vec2(p.x*.004,.4+uTime*.006)).a-.5)*46.;
  float env=smoothstep(0.,110.,y)*(1.-.55*smoothstep(260.,1500.,y));
  float ph=(y+w)/128.+uTime*.21; float f=fract(ph); float id=floor(ph);
  float along=texture(uNoise,vec2(p.x*.0016+id*.37,id*.171)).r; float amp=(.25+1.1*fract(sin(id*12.9)*437.5))*smoothstep(.30,.62,along+.12*smoothstep(400.,60.,y))*1.35;
  float c=smoothstep(0.,.16,f)*pow(1.-smoothstep(.1,1.,f),1.7);
  float ph2=(y*1.0+w*.6+p.x*.35)/47.+uTime*.36; float c2=.5+.5*sin(ph2*6.283);
  crest=c*amp*env; return env*(c*amp*9.+c2*1.3)*uSwell;
}
float seaLevel(vec2 p,float sd,out float crest){ return sheet(sd)+swell(p,crest); }
`;

export const MAIN_VS = HEAD + `
in vec2 aPos; uniform mat4 uVP; uniform vec3 uGridC; uniform vec2 uGridS; out vec3 vP;
${TIDE}${SURFACE}
float warp(float a){ float s=sign(a); a=abs(a); return s*(a<.8?a:.8+(a-.8)+pow((a-.8)/.2,3.)*220.); }
void main(){
  vec2 p=uGridC.xy+vec2(warp(aPos.x),warp(aPos.y))*uGridS;
  float h=sandH(p); float sd=p.y-frontY(p.x); float z=h; float c;
  if(sd>0.) z=max(h,seaLevel(p,sd,c));
  vP=vec3(p,z); gl_Position=uVP*vec4(vP,1.);
}`;

export const SKY = `
uniform vec3 uSun,uSunCol,uZen,uHor,uAmb,uDeep,uShal; uniform float uNight,uCloud;
vec3 sky(vec3 d,float disk){
  float z=max(d.z,0.); float sd=max(dot(d,uSun),0.);
  vec3 c=mix(uHor,uZen,1.-exp(-z*4.2));
  vec3 warm=uSunCol/max(max(uSunCol.r,uSunCol.g),max(uSunCol.b,1e-3));
  c+=warm*(pow(sd,6.)*.22+pow(sd,48.)*.42)*dot(uHor,vec3(.4))*(1.-.6*uNight);
  vec2 cu=d.xy/(z+.09); float n=texture(uNoise,cu*.045+vec2(uTime*.0004,0.)).r*.65+texture(uNoise,cu*vec2(.13,.17)+.3).a*.35;
  float cl=smoothstep(.47,.70,n)*smoothstep(.006,.07,z)*uCloud;
  float edge=smoothstep(.74,.5,n);
  c=mix(c,uHor*.92+warm*(.12+.7*pow(sd,5.)+.2*edge)*dot(uHor,vec3(.35)),cl*.7);
  if(uNight>.4){ vec2 sg=floor(d.xy/(d.z+.35)*210.); float r=fract(sin(dot(sg,vec2(12.98,78.23)))*43758.5); c+=vec3(.75,.85,1.)*smoothstep(.9965,1.,r)*smoothstep(.04,.3,z)*(uNight-.4)*.6*(1.-cl)*disk; }
  c+=uSunCol*disk*(smoothstep(.99978,.99992,dot(d,uSun))*14.+pow(sd,900.)*1.2);
  return c;
}`;

export const SKY_FS = HEAD + `
in vec2 vUv; out vec4 o; uniform mat4 uIVP; uniform vec3 uEye; uniform sampler2D uNoise; uniform float uTime;
${SKY}
void main(){ vec4 a=uIVP*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w-uEye); d.z=max(d.z,.0005); o=vec4(sky(normalize(d),1.),20000.); }`;

export const MAIN_FS = HEAD + `
in vec3 vP; out vec4 o;
uniform vec3 uEye; uniform sampler2D uS1,uLight,uPigTex,uObj,uObjN; float PX;
uniform float uMacro,uHasObj,uHasPig,uSift,uPxCm,uShake; uniform vec4 uPigRect,uObjRect; uniform vec2 uPigN; uniform vec4 uBird; uniform vec4 uTouch; uniform vec4 uLock; uniform vec3 uFleck[24]; uniform int uFleckN; uniform vec2 uStar;
${TIDE}${SURFACE}${SKY}
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 h3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
const float G=.05; // one grain of sand, cm

vec3 grainTint(vec2 id){ // real beach sand is a mix: honey quartz, milky quartz, shell, garnet, basalt
  vec3 r=h3(id+17.); float k=r.x;
  vec3 c=k<.55?vec3(.80,.60,.37):k<.76?vec3(.84,.74,.60):k<.88?vec3(.74,.45,.25):k<.94?vec3(.92,.85,.78):k<.975?vec3(.52,.24,.20):vec3(.18,.16,.16);
  return c*(.72+.56*r.y);
}
bool pigAt(vec2 p,out vec2 u){ u=(p-uPigRect.xy)/uPigRect.zw+.5; return uHasPig>.5&&all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.))); }
vec3 pigment(vec2 p,vec3 base,vec4 s1){
  vec2 cell=floor(p/G); vec2 c=(cell+.5)*G; vec2 u; vec2 j=(h3(cell).xy-.5)*G*.8;
  if(!pigAt(c+s1.xy+j,u))return base; float r=h1(cell+4.);
  float a=step(r,s1.z*uSift*1.02); vec3 t=texture(uPigTex,vec2(u.x,1.-u.y)).rgb; t=pow(t,vec3(2.));
  return mix(base,t*1.25+.012,a*.97);
}

struct Hit{ float t; vec3 n; vec2 id; vec2 cell; vec3 lp; };
bool ell(vec3 ro,vec3 rd,vec2 id,float layer,out float t,out vec3 n,out vec3 lp){
  vec3 r=h3(id+layer*31.7), r2=h3(id*1.7+layer*11.3+5.);
  vec3 c=vec3(id+.5+(r.xy-.5)*.55,(r.z-.5)*.34-layer*.62);
  float a=r2.x*6.283, b=(r2.y-.5)*1.1; float ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  mat3 R=mat3(ca,-sa*cb,sa*sb, sa,ca*cb,-ca*sb, 0.,sb,cb);
  vec3 rad=vec3(.60+.12*r2.z,.47+.12*r.x,.42+.1*r.y); bool star=layer<.5&&all(lessThan(abs(id-uStar),vec2(.5))); if(star){ c=vec3(id+.5,.42); rad=vec3(.60,.50,.48); }
  vec3 o1=R*(ro-c)/rad, d1=R*rd/rad;
  float A=dot(d1,d1),B=dot(o1,d1),C=dot(o1,o1)-1.; float D=B*B-A*C; if(D<0.)return false;
  float q=sqrt(D), t0=(-B-q)/A, t1=(-B+q)/A; vec3 fn=vec3(0.);
  for(int i=0;i<6;i++){ vec3 w=h3(id*3.1+float(i)*vec2(19.7,7.3)+layer*3.)*2.-1.; vec3 pn=normalize(w+vec3(i==0?1.4:i==1?-1.4:0.,i==2?1.4:i==3?-1.4:0.,i>3?1.7:0.)); float pd=.60+.26*fract(w.x*17.+w.y*9.);
    float dn=dot(d1,pn), dd=pd-dot(o1,pn); if(abs(dn)<1e-5){ if(dd<0.)return false; continue; } float tt=dd/dn; if(dn<0.){ if(tt>t0){t0=tt;fn=pn;} } else t1=min(t1,tt); }
  if(t0>t1)return false; t=t0; lp=o1+d1*t; vec3 sn=lp; if(dot(fn,fn)>0.) sn=mix(fn,normalize(lp),.30); n=normalize((sn/rad)*R); return true;
}
bool grains(vec3 ro,vec3 rd,vec2 ctr,out Hit hit){
  hit.t=1e9; vec2 b=floor(ctr); for(int l=0;l<2;l++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 id=b+vec2(x,y); float t; vec3 n,lp; vec2 o2=l==1?vec2(.5):vec2(0.);
    if(ell(ro-vec3(o2,0.),rd,id,float(l),t,n,lp)&&t<hit.t&&t>-6.){ hit.t=t;hit.n=n;hit.id=id+float(l)*71.;hit.cell=id;hit.lp=lp; } }
  return hit.t<1e8;
}

vec3 objectShade(vec2 p,vec3 V,float sh,float ao,out bool on,float h){
  on=false; if(uHasObj<.5)return vec3(0.);
  vec2 u=(p-uObjRect.xy)/uObjRect.zw+.5; if(any(lessThan(u,vec2(.002)))||any(greaterThan(u,vec2(.998))))return vec3(0.);
  if(uShake!=0.){ vec2 lq=(p-uLock.xy)/uLock.zw; if(max(abs(lq.x),abs(lq.y))<1.){ float a=uShake*smoothstep(1.,.8,max(abs(lq.x),abs(lq.y))); vec2 d=p-uLock.xy-vec2(0.,uLock.w); d=mat2(cos(a),sin(a),-sin(a),cos(a))*d; u=(uLock.xy+vec2(0.,uLock.w)+d-uObjRect.xy)/uObjRect.zw+.5; } }
  vec4 t=texture(uObj,u); float oh=t.a; float cover=h-oh; 
  float dust=texture(uNoise,p*.11).r*.6+texture(uNoise,p*.9).a*.4+h1(floor(p/G))*.35;
  float th=.05*(.25+dust*1.5); if(cover>th||oh<-5.)return vec3(0.); on=true;
  vec2 e=vec2(1.)/vec2(textureSize(uObj,0)); vec2 cm=e*uObjRect.zw*2.;
  vec3 N=normalize(vec3(-(texture(uObj,u+vec2(e.x,0.)).a-texture(uObj,u-vec2(e.x,0.)).a)/cm.x,-(texture(uObj,u+vec2(0.,e.y)).a-texture(uObj,u-vec2(0.,e.y)).a)/cm.y,1.));
  vec3 mat=texture(uObjN,u).rgb; vec3 alb=t.rgb*t.rgb;
  float scr=texture(uNoise,p*vec2(.35,.02)).a; N.xy+=(scr-.5)*.05+(vec2(texture(uNoise,p*.07).r,texture(uNoise,p*.07+.5).a)-.5)*.12; N=normalize(N);
  float nl=max(dot(N,uSun),0.); vec3 H=normalize(uSun+V); vec3 R=reflect(-V,N); R.z=abs(R.z);
  float rough=mix(.5,.16,mat.g); float ex=2./(rough*rough);
  float F=.04+mat.g*.38; F+=(1.-F)*pow(1.-max(dot(N,V),0.),5.);
  vec3 c=alb*(uSunCol*nl*sh+uAmb*(.55+.45*N.z)*ao)*(1.-mat.g*.6);
  c+=sky(R,0.)*F*mix(vec3(1.),alb*2.2,mat.g)*ao*(.75+.4*scr)+uSunCol*pow(max(dot(N,H),0.),ex)*ex*.045*F*sh;
  c=mix(c,vec3(.55,.42,.28)*(uSunCol*nl*sh+uAmb*ao)*.8,clamp(dust*1.35-.72+cover*3.,0.,.8)*(1.-mat.b*.5));
  return c;
}

vec3 sand(vec2 p,vec3 V,float under,float depth,out float gloss,out vec3 Nout){
  float ip=inPatch(p); vec2 uv=p/uPatch+.5; vec4 s0=vec4(outBase(p),texture(uS0,clamp(uv+(vec2(texture(uNoise,p*.006).r,texture(uNoise,p*.011+.3).a)-.5)*.16,.03,.97)).y,0.,0.),s1=vec4(0.); vec2 L=vec2(1.);
  vec2 px=1./vec2(textureSize(uS0,0)); vec2 cm=px*uPatch;
  if(ip>0.){ vec4 a=texture(uS0,uv); s0=mix(s0,a,ip); s1=texture(uS1,uv); L=mix(L,texture(uLight,uv).rg,ip); }
  float e=max(cm.x,PX*.8);
  float hx=sandH(p+vec2(e,0.))-sandH(p-vec2(e,0.)), hy=sandH(p+vec2(0.,e))-sandH(p-vec2(0.,e));
  vec3 N=normalize(vec3(-hx,-hy,2.*e));
  float wet=max(s0.y,under), pool=s0.z; gloss=smoothstep(.72,.98,wet)*(1.-under);
  bool on; vec3 oc=objectShade(p,V,L.x,L.y,on,s0.x); if(on){ Nout=N; gloss=0.; return oc; }

  // pebbly relief between the simulated shapes and the grains
  vec2 m=vec2(texture(uNoise,p*.055+.2).r+.5*texture(uNoise,p*.31).a,texture(uNoise,p*.055+.7).a+.5*texture(uNoise,p*.31+.4).r)-.72;
  float rough=(1.-.72*smoothstep(.55,1.,wet)); N=normalize(N+vec3(m*.20*rough*(1.-uMacro),0.));

  float tone=texture(uNoise,p*.0043+.6).r*.55+texture(uNoise,p*.019).a*.45;
  vec3 dryC=mix(vec3(.60,.475,.335),vec3(.70,.575,.42),smoothstep(.3,.7,tone));
  vec3 col; float sun=L.x, ao=L.y; vec3 H=normalize(uSun+V); float spark=0.; vec3 extra=vec3(0.);

  float fw=PX; float gpx=G/fw; // pixels per grain
  float macroK=uMacro*smoothstep(3.,6.,gpx);
  vec3 grainC=vec3(1.); vec3 Ng=N;
  { // statistical grain: pick the lattice that matches the pixel
    float lv=max(log2(fw*1.15/G),0.); float l0=floor(lv), f=lv-l0;
    for(int i=0;i<2;i++){ float sc=G*exp2(l0+float(i)); vec2 id=floor(p/sc+float(i)*7.3); vec3 r=h3(id); float w=(i==0?1.-f:f); float amp=1./(1.+.55*(l0+float(i)));
      vec3 t=grainTint(id)/vec3(.80,.62,.42); grainC+=w*amp*(t-1.)*.62; Ng.xy+=w*amp*(r.xy-.5)*(.95-.5*smoothstep(.5,1.,wet));
      float gl=step(.982,h3(id+91.).z); vec3 fn=normalize(N+vec3(r.xy-.5,0.)*1.5); spark+=w*gl*pow(max(dot(fn,H),0.),70.)*(2.6/(1.+l0*.5)); }
    Ng=normalize(Ng);
  }
  // scattered shell chips and dark grains
  { vec2 q=p/1.7; vec2 id=floor(q); vec3 r=h3(id+3.); if(r.x>.80){ vec2 c=(fract(q)-.2-.6*r.yz); float a=r.y*6.28; c=mat2(cos(a),sin(a),-sin(a),cos(a))*c; c.y*=1.5+r.z; float d=length(c)*1.7; float rr=.05+.13*r.z*r.z; 
      float k=smoothstep(rr,rr*.72,d)*(1.-macroK); if(k>0.){ vec3 tc=r.y<.62?vec3(1.35,1.32,1.28):r.y<.82?vec3(1.3,1.0,.9):vec3(.4,.38,.36); grainC=mix(grainC,tc,k*.8); Ng=normalize(mix(Ng,normalize(vec3(c*2.2/rr*1.7,1.)),k*.55)); } } }
  vec3 alb=dryC*max(grainC,.12);
  alb=pigment(p,alb,s1);
  if(macroK>0.){
    vec3 rd=vec3((-V).xy,-max(dot(V,N),.2)); vec3 ro=vec3(p/G,0.)-rd*1.4; Hit h; 
    vec3 mc=vec3(.02,.013,.008);
    if(grains(ro,rd,p/G,h)){
      vec3 hp=ro+rd*h.t; vec3 r=h3(h.id+2.); vec3 gt=grainTint(h.id); vec2 gp=(h.cell+.5)*G;
      vec3 pc=pigment(gp,gt,s1); 
      if(all(lessThan(abs(h.id-uStar),vec2(.5)))){ pc=vec3(.98,.60,.24); r=vec3(.12,.85,.4); }
      vec3 n=h.n; vec3 lq=h.lp*.16+r;
      vec2 b1=vec2(texture(uNoise,lq.xy+r.xy).r+texture(uNoise,lq.yz+r.yz).r-1.,texture(uNoise,lq.yz+r.yx).a+texture(uNoise,lq.zx+r.xz).a-1.); vec2 b2=vec2(texture(uNoise,lq.yx*3.7+r.zy).a+texture(uNoise,lq.zy*3.7).r-1.,texture(uNoise,lq.zx*3.7+r.xz).r+texture(uNoise,lq.xy*3.7).a-1.);
      n=normalize(n+vec3(b1*.55+b2*.75,0.));
      vec3 ln=normalize(vec3(uSun.xy-N.xy*.5,uSun.z)); 
      Hit sh; float lit=1.; if(grains(hp+h.n*.03+ln*.02,ln,hp.xy+ln.xy*.5,sh)&&sh.t>.02&&sh.t<2.5) lit=.16;
      lit*=mix(1.,L.x,.85);
      float clear=step(r.x,.76)*(.45+.55*r.y); float nl=dot(n,ln); float dif=max(nl,0.)*(1.-.62*clear);
      float inner=texture(uNoise,h.lp.xy*.10+h.lp.z*.07+r.xy).r*.6+texture(uNoise,h.lp.yx*.31+r.yz).a*.4; // flaws and veins inside the stone
      float thru=clear*(.10+pow(clamp(dot(h.n,-ln)*.5+.55,0.,1.),2.5)*1.25)*mix(1.5,.35,smoothstep(.38,.62,inner)); // light focused on the far side of clear quartz
      vec3 body=mix(pc,pc*pc*vec3(1.05,.92,.78),clear*.75); float aog=clamp(.22+.9*(hp.z+.5),.04,1.); vec3 vv=normalize(vec3(V.xy,max(V.z,.2)));
      float fr=.045+.955*pow(1.-max(dot(n,vv),0.),5.); vec3 hh=normalize(ln+vv);
      mc=body*(uSunCol*(dif*lit+thru*mix(.4,1.,lit))*.78+uAmb*aog*.8); mc*=mix(1.,.55+.8*inner,.8);
      mc+=sky(reflect(-vv,n)*vec3(1.,1.,sign(reflect(-vv,n).z)),0.)*fr*aog*.8+uSunCol*lit*(pow(max(dot(n,hh),0.),160.)*2.6+pow(max(dot(n,hh),0.),14.)*.05);
    }
    extra=mc;
  }

  // wet sand: darker, richer, tighter highlight
  float w=smoothstep(.12,.8,wet); alb=mix(alb,alb*alb*vec3(.66,.68,.74)*.62+alb*vec3(.15,.16,.17),w);
  float nl=dot(Ng,uSun); float dif=max(nl,0.);
  float ca=1.; if(under>0.){ vec2 cp=p*.013; float t=uTime*.035; float c1=texture(uNoise,cp+vec2(t,-t*.6)).g,c2=texture(uNoise,cp*1.17+vec2(-t*.8,t*.5)+.4).g; ca=.62+1.9*pow(1.-min(c1,c2),6.); ca=mix(1.,ca,under*smoothstep(.1,.8,depth)); }
  vec3 lit=uSunCol*dif*sun*ca+uAmb*(.6+.4*N.z)*mix(.35,1.,ao);
  lit+=uSunCol*vec3(.8,.62,.42)*.085*(1.-sun*.5)*ao; // bounce
  col=alb*lit;
  col+=uSunCol*spark*sun*(1.-under)*mix(.55,.2,w)*(1.-macroK);
  float sp=mix(10.,60.,w); col+=uSunCol*pow(max(dot(Ng,H),0.),sp)*sun*mix(.015,.16,w)*(1.-under)*(1.-gloss*.5);
  col=mix(col,extra,macroK);

  // the mirror the sea leaves behind, and puddles in anything you dug
  float pw=smoothstep(.0,.09,pool)*(1.-under); 
  if(gloss>0.||pw>0.){
    vec3 Nm=normalize(mix(vec3(N.xy*.55+(m*.05),1.),vec3((m)*.02,1.),pw)); vec3 R=reflect(-V,Nm); R.z=abs(R.z)+.01; R=normalize(R);
    float F=.022+.978*pow(1.-max(dot(Nm,V),0.),5.); float k=max(gloss*.85,pw);
    col*=1.-pw*.3; col+=(sky(R,0.)*F*(1.-.4*(1.-ao))+uSunCol*sun*pow(max(dot(R,uSun),0.),mix(90.,600.,pw))*mix(.35,2.2,pw)*F*8.)*k;
  }
  if(uFleckN>0&&pool>.05){ for(int i=0;i<24;i++){ if(i>=uFleckN)break; vec2 d=p-uFleck[i].xy; float rr=.40+.16*sin(uFleck[i].z*9.); float f=smoothstep(rr,rr*.55,length(d)+(texture(uNoise,p*.12+uFleck[i].z).b-.4)*.5);
      col=mix(col,(uSunCol*.7*max(uSun.z,.3)+uAmb),f*.95); col+=vec3(.05,.5,.9)*(f+.35*exp(-dot(d,d)*.25))*uNight*uNight; } }
  Nout=N; return col;
}

vec3 waterN(vec2 p,float sd,float far){
  float t=uTime; vec2 q=vec2(p.x,p.y-uFront*.8);
  vec2 a=vec2(texture(uNoise,q*vec2(.024,.013)+vec2(t*.011,t*.02)).r,texture(uNoise,q*vec2(.024,.013)+vec2(-t*.009,t*.016)+.5).a)-.5;
  vec2 b=vec2(texture(uNoise,q*.071+vec2(t*.03,.0)).a,texture(uNoise,q*.071+vec2(.3,-t*.035)).r)-.5;
  vec2 c=vec2(texture(uNoise,p*.0031+vec2(t*.003,t*.004)).r,texture(uNoise,p*.0031+vec2(.5,t*.006)).a)-.5;
  vec2 n=a*.55+b*.30*(1.-far*.7)+c*.5*far; return normalize(vec3(n*mix(.42,.85,far),1.));
}
float laceMask(vec2 p,float dens){
  vec2 q=vec2(p.x,(p.y-uFront)/uStretch)*.0165; vec2 w=(vec2(texture(uNoise,q*.7+uTime*.004).r,texture(uNoise,q*.7+.5-uTime*.003).a)-.5)*.10;
  vec4 a=texture(uNoise,q+w), b=texture(uNoise,q*2.3+w*1.7+.37); float bub=texture(uNoise,q*5.1+w).b;
  float v=min(a.g,b.g*.75+.16)+(a.r-.5)*.55; 
  float m=smoothstep(0.,.17,dens*1.12-v-.08); return m*(1.-.42*smoothstep(.12,.5,bub)*(1.-smoothstep(.75,1.25,dens)));
}
float foamDensity(vec2 p,float sd){
  float n=texture(uNoise,vec2(p.x*.007,(p.y-uFront)*.006)+uPhase*.05).r-.5;
  float lead=exp(-sd*.11)*1.15+exp(-sd*.6)*.7*uBore; float trail=.62+n*1.7; trail*=exp(-max(sd-20.,0.)*.007);
  return uFoam*(lead*(.6+.4*uBore)+trail*mix(.62,1.,uBore));
}

void main(){
  vec2 p=vP.xy; vec3 V=normalize(uEye-vP); float dist=length(uEye-vP); float sd=p.y-frontY(p.x); PX=uPxCm*dist*pow(max(V.z,.05),-.35);
  float gloss; vec3 N; vec3 col;
  float bird=0.; { vec2 b=p-uBird.xy; float c=cos(uBird.z),s=sin(uBird.z); b=mat2(c,-s,s,c)*b; float fl=uBird.w; b/=vec2(9.,9.); float x=abs(b.x); 
    float wing=smoothstep(.16,.0,abs(b.y-.18*x*fl+.55*x*x*(1.-.4*fl))-.20*(1.-x)*(1.-x*.4))*step(x,1.); float body=smoothstep(.18,0.,length(b*vec2(1.6,.55))-.18); bird=max(wing,body)*.62; }
  if(sd<=0.){
    col=sand(p,V,0.,0.,gloss,N);
    // shadow and damp halo right in front of the wave
    col*=1.-.38*exp(sd*.75)*uBore;
    if(inPatch(p)>0.){ float fr=texture(uS1,p/uPatch+.5).w; if(fr>.02){ float bub=texture(uNoise,p*.085).b, l=laceMask(p,fr*.62*uFoam); float m=l*smoothstep(.1,.5,fr)*.75*smoothstep(.65,.2,bub+(1.-fr)*.5); col=mix(col,(uSunCol*.55*max(uSun.z,.25)+uAmb)*.82,m); col+=vec3(.05,.5,.85)*m*uNight*uNight*.35; } }
  } else {
    float crest; float lvl=seaLevel(p,sd,crest); float h0=sandH(p); float off=smoothstep(0.,160.,p.y-uSea); float depth=max(lvl-h0,0.)+off*30.;
    float far=smoothstep(120.,900.,p.y-uSea); float e=max(.5,dist*.004); float c2;
    vec3 wn=waterN(p,sd,far);
    float zx=seaLevel(p+vec2(e,0.),sd,c2)-lvl, zy=seaLevel(p+vec2(0.,e),p.y+e-frontY(p.x),c2)-lvl;
    vec3 Nw=normalize(vec3(-zx/e+wn.x,-zy/e+wn.y,1.)); Nw=normalize(mix(Nw,vec3(0.,0.,1.),smoothstep(1500.,9000.,dist)*.75));
    vec2 rp=p+(wn.xy*min(depth,5.)*.65)-V.xy/max(V.z,.3)*min(depth,6.)*.18;
    float under=smoothstep(0.,.12,depth); vec3 bed=vec3(0.);
    if(depth<45.) bed=sand(rp,V,under,depth,gloss,N);
    float turb=.35+.65*uBore; vec3 tr=exp(-depth*(vec3(.30,.115,.10)+turb*.035));
    vec3 light=uSunCol*max(uSun.z,.12)*.8+uAmb; 
    vec3 scat=mix(uShal,uDeep,smoothstep(5.,34.,depth))*light;
    scat+=uShal*uSunCol*crest*.35*pow(max(dot(-V,uSun)*.5+.5,0.),2.); // light through the crest
    col=bed*tr+scat*(1.-tr);
    // foam shadow on the bed, then foam
    float dn=foamDensity(p,sd)*(1.-off)+ off*(smoothstep(.38,.95,crest)*1.5+ (texture(uNoise,p*.004+uTime*.002).r-.45)*1.1*(1.-smoothstep(150.,700.,p.y-uSea)));
    vec2 so=uSun.xy/max(uSun.z,.25)*min(depth,2.5)*.55; float fs=laceMask(p+so,dn*.95); col*=1.-.42*fs*(1.-off);
    float F=.02+.98*pow(1.-max(dot(Nw,V),0.),5.); vec3 R=reflect(-V,Nw); R.z=abs(R.z)+.004; R=normalize(R);
    float edge=smoothstep(0.,1.2,sd);
    col=mix(col,sky(R,0.),clamp(F,0.,1.)*edge);
    vec3 H=normalize(uSun+V); float nh=max(dot(Nw,H),0.); float gl=pow(nh,mix(420.,130.,far))*mix(5.5,2.6,far)+pow(nh,40.)*.10;
    gl=min(gl,1.6); col+=uSunCol*gl*edge*smoothstep(-.02,.08,uSun.z);
    float fm=laceMask(p,dn); float lip=smoothstep(1.3,0.,sd)*uBore; fm=max(fm,lip*.9*smoothstep(.2,.55,texture(uNoise,p*.13).r+.2));
    if(fm>.003){ float g1=laceMask(p+vec2(.22,0.)+uSun.xy*.35,dn); float bub=texture(uNoise,vec2(p.x,p.y-uFront)*.1).b; float relief=clamp(.80+(fm-g1)*.9+(bub-.4)*.10,.35,1.35);
      vec3 fc=vec3(.92,.94,.94)*(uSunCol*(.28+.62*max(uSun.z,.15))*relief+uAmb*1.05); fc+=uSunCol*.10*pow(max(dot(-V,uSun),0.),3.);
      col=mix(col,fc,clamp(fm,0.,1.)*.93); }
    // night swell: plankton lights up where the water is stirred
    if(uNight>.05){ float st=fm*(.35+.65*uBore)+exp(-pow(sd-.8,2.)*.7)*.8*uBore; st+=smoothstep(.35,.9,crest)*off*.9; vec2 td=p-uTouch.xy; st+=uTouch.z*exp(-dot(td,td)/90.)*(.35+.9*texture(uNoise,p*.05+uTime*.02).g); col+=vec3(.03,.42,.80)*st*uNight*uNight*.55*(.35+1.1*texture(uNoise,p*.03+uTime*.006).r); }
  }
  if(uNight>.05&&sd<=0.&&uTouch.z>0.){ float w=inPatch(p)>0.?texture(uS0,p/uPatch+.5).y:0.; vec2 td=p-uTouch.xy; col+=vec3(.03,.42,.8)*uTouch.z*exp(-dot(td,td)/26.)*smoothstep(.5,.95,w)*uNight*uNight*step(.6,h1(floor(p/.16)))*.9; }
  col*=1.-bird;
  float hz=1.-exp(-max(dist-500.,0.)*.00011); col=mix(col,uHor,clamp(hz,0.,.9));
  o=vec4(max(col,0.),dist);
}`;

export const POST_FS = HEAD + `
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uRes; uniform float uExp,uFocus,uAper,uTime,uShade,uNight,uSat; uniform vec4 uScrim;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec4 c=texture(uTex,vUv); vec3 col=c.rgb;
  if(uAper>0.){ float coc=clamp(abs(1.-uFocus/max(c.a,1e-3))*uAper,0.,1.)*uRes.y*.016;
    if(coc>.7){ vec3 s=col; float w=1.; for(int i=0;i<18;i++){ float a=float(i)*2.39996, r=sqrt((float(i)+.5)/18.); vec2 uv=vUv+vec2(cos(a),sin(a))*r*coc/uRes; vec4 t=textureLod(uTex,uv,max(log2(coc*.35),0.)); float k=1.+dot(min(t.rgb,4.),vec3(.35)); s+=t.rgb*k; w+=k; } col=s/w; } }
  vec3 bl=textureLod(uTex,vUv,3.5).rgb*.4+textureLod(uTex,vUv,5.).rgb*.35+textureLod(uTex,vUv,6.5).rgb*.25;
  col+=max(bl-1.0,0.)*.16+bl*.022;
  vec2 q=vUv-.5; col*=1.-dot(q,q)*.42;
  col*=uExp; col=aces(col);
  float l=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l),col,uSat); col=mix(col,col*col*(3.-2.*col),.22);
  col+=(1.-l)*(1.-l)*vec3(-.004,.002,.008);
  // caption shade
  float sx=smoothstep(uScrim.x,0.,vUv.x)*smoothstep(uScrim.y,0.,vUv.y); col*=1.-uShade*sx; col*=1.-uScrim.z*smoothstep(uScrim.w,0.,vUv.y);
  float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5; col+=g*.018;
  o=vec4(pow(max(col,0.),vec3(1./2.2)),1.);
}`;
