import * as THREE from "three";

/** Uniforms every material in the sea shares. */
export const U = {
  uT: { value: 0 },
  uD: { value: 0 },
  uDk: { value: 0.6 },
  uCam: { value: new THREE.Vector3() },
  uSplit: { value: 1 },
  uExpo: { value: 1 },
  uSunDir: { value: new THREE.Vector3(0.35, 0.7, -0.6).normalize() },
  uSunDirW: { value: new THREE.Vector3(0.25, 0.85, -0.45).normalize() },
  uSea: { value: new THREE.Vector3(3, 2.9, 2.6) },
  uSunCol: { value: new THREE.Vector3(3, 2.9, 2.6) },
  uSkyZ: { value: new THREE.Vector3() },
  uSkyH: { value: new THREE.Vector3() },
  uCloud: { value: new THREE.Vector3() },
  uNight: { value: 0 },
  uLampPos: { value: new THREE.Vector3() },
  uLampDir: { value: new THREE.Vector3(0, 0, -1) },
  uLamp: { value: 0 },
  uCone: { value: new THREE.Vector2(0.9, 0.985) },
  uGlowP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 9999, 0, 1)) },
  uGlowC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
};

export const LENS = 1.6;

/** Same swell as `wave()` in GLSL, so floating things sit on the drawn water. */
export function waveHeight(x, z, t) {
  return (
    0.05 * Math.sin(x * 0.8 + z * 0.35 + t * 1.05) +
    0.026 * Math.sin(-x * 1.1 + z * 1.5 + t * 1.6) +
    0.014 * Math.sin(x * 2.6 + z * 1.2 - t * 2.2)
  );
}

export const COMMON = /* glsl */ `
precision highp float;
uniform float uT,uD,uDk,uSplit,uExpo,uNight,uLamp;
uniform vec3 uCam,uSea,uSunDir,uSunDirW,uSunCol,uSkyZ,uSkyH,uCloud,uLampPos,uLampDir;
uniform vec2 uCone;
uniform vec4 uGlowP[4]; uniform vec3 uGlowC[4];
#define PI 3.14159265
const vec3 Kd=vec3(.135,.044,.033);
const vec3 Kv=vec3(.050,.026,.022);
const vec3 Kl=vec3(.030,.014,.011);
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.55+n3(p*2.03+7.1)*.28+n3(p*4.1+3.7)*.17;}
float wave(vec2 p){
  return .05*sin(dot(p,vec2(.8,.35))+uT*1.05)+.026*sin(dot(p,vec2(-1.1,1.5))+uT*1.6)+.014*sin(dot(p,vec2(2.6,1.2))-uT*2.2);}
float lensH(vec2 p){return wave(p)*.62+.009*sin(p.x*6.3+uT*1.3)+.004*sin(p.x*15.-uT*2.1+p.y*4.);}
float lensGap(vec3 rd){vec3 P=uCam+rd*${LENS.toFixed(2)};return P.y-lensH(P.xz);}

/* Beams fan out from the point the sun refracts to, so fog and objects share one light. */
float shafts(vec3 d){
  vec3 s=uSunDirW;
  vec3 u=normalize(cross(s,vec3(0.,0.,1.))),v=cross(s,u);
  vec2 q=vec2(dot(d,u),dot(d,v));
  float r=length(q)/max(dot(d,s)+1.05,.05);
  float a=atan(q.y,q.x);
  float drift=(uCam.x+uCam.z+uCam.y*.35)*.05;
  float n=n1(a*7.+uT*.13+drift)*n1(a*19.-uT*.21+drift*2.+40.);
  n+=.45*n1(a*41.+uT*.3)*n1(a*13.-uT*.1+9.);
  return smoothstep(.16,.95,n)*exp(-r*1.15);
}
vec3 waterBg(vec3 d){
  float De=max(0.,uD-d.y*mix(26.,11.,smoothstep(0.,20.,uD)));
  vec3 c=uSea*vec3(.050,.215,.30)*exp(-Kd*De)*(.27+.33*smoothstep(-.8,.9,d.y));
  float f=max(dot(d,uSunDirW),0.);
  c*=1.+1.5*f*f*f;
  float day=exp(-uD*.036);c*=1.-.28*smoothstep(3.,8.,uD);
  if(uD<85.)c+=uSea*vec3(.10,.30,.33)*exp(-Kd*De*1.15)*shafts(d)*.88*day;
  return c+vec3(.00035,.0009,.0016);
}
vec3 skyCol(vec3 d){
  float y=max(d.y,0.);
  vec3 c=mix(uSkyH,uSkyZ,1.-exp(-y*3.4));
  float sd=max(dot(d,uSunDir),0.);
  c+=uSunCol*(.10*pow(sd,6.)+.28*pow(sd,60.));
  if(d.y>.004){
    vec2 p=d.xz/(d.y+.09);
    vec2 w=p*vec2(.55,.9)+vec2(uT*.006,3.);
    float n=n2(w)*.5+n2(w*2.1+5.)*.26+n2(w*4.3-uT*.01)*.15+n2(w*9.1)*.09;
    float k=smoothstep(.50,.74,n)*smoothstep(.0,.10,d.y);
    float lit=smoothstep(.45,.95,n2(w*2.1+vec2(.25,-.35)+5.)*.6+.3);
    c=mix(c,uCloud*(.62+.55*lit)+uSunCol*.07*pow(sd,5.),k*.72);
  }
  if(uNight>.01){
    vec3 g=d*140.;vec3 id=floor(g);float r=h3(id);
    float st=step(.9965,r)*smoothstep(.5,.05,length(fract(g)-.5))*smoothstep(.02,.25,d.y);
    c+=st*uNight*vec3(.75,.85,1.)*(.4+.6*sin(uT*2.+r*900.));
  }
  c+=uSunCol*smoothstep(.99965,.9998,sd)*mix(6.,2.2,uNight);
  return c;
}
vec3 finish(vec3 c,vec2 px){
  c*=uExpo;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  return c+(h2(px+fract(uT)*61.)-.5)/160.;
}
float caustic(vec3 w){
  vec2 p=(w.xz+w.y*uSunDirW.xz/uSunDirW.y*-1.)*.55;vec2 i=p;float c=1.;float t=uT*.55;
  for(int n=0;n<3;n++){float k=t*(1.-3.5/float(n+1));
    i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));
    c+=1./length(vec2(p.x/(sin(i.x+k)/.006),p.y/(cos(i.y+k)/.006)));}
  c/=3.;c=1.17-pow(c,1.4);return min(pow(abs(c),8.),1.6);
}
/* Lamp light reaching a point, before the trip back to the camera. */
vec3 lampAt(vec3 w,out vec3 L){
  L=uLampPos-w;float d=length(L);L/=max(d,.001);
  float c=dot(-L,uLampDir);
  float k=smoothstep(uCone.x,uCone.y,c);k=k*k*.8+.2*k;
  k*=.72+.4*smoothstep(uCone.y,1.,c);
  return vec3(1.,.93,.80)*uLamp*k*exp(-Kl*d)/(1.+d*d*.012);
}
`;

const SHADE = /* glsl */ `
struct Surf{vec3 alb;float rough;float metal;vec3 emit;vec3 n;float thin;};
float spec(vec3 n,vec3 v,vec3 l,float r){
  vec3 h=normalize(v+l);float a=max(r*r,.02);float a2=a*a;float nh=max(dot(n,h),0.);
  float d=nh*nh*(a2-1.)+1.;return min(a2/(PI*d*d)*.25,14.)*max(dot(n,l),0.);
}
vec3 shade(Surf s,vec3 w,out float T1){
  vec3 V=uCam-w;float dist=length(V);V/=dist;T1=1.;
  if(uSplit>.5){
    float g=lensGap(-V);float over=w.y-wave(w.xz);
    if(g>0.){
      if(over<0.)discard;
      vec3 amb=mix(uSkyH,uSkyZ,.5+.5*s.n.y)*(.62+.38*s.n.y);
      vec3 bounce=uSkyH*vec3(.25,.42,.45)*max(-s.n.y,0.)*.6;
      float nl=max(dot(s.n,uSunDir),0.);
      vec3 F0=mix(vec3(.04),s.alb,s.metal);
      vec3 R=reflect(-V,s.n);float fr=pow(1.-max(dot(s.n,V),0.),5.);
      vec3 env=mix(uSkyH,uSkyZ,clamp(R.y,0.,1.));
      return s.alb*(1.-s.metal)*(amb+bounce+uSunCol*nl*.42)+uSunCol*F0*spec(s.n,V,uSunDir,s.rough)
        +env*(F0+(1.-F0)*fr*(1.-s.rough))*(1.-s.rough*.7)+s.emit;
    }
    if(over>0.)discard;
  }
  float Dz=max(0.,uD+(uCam.y-w.y)*uDk);
  vec3 sun=uSea*exp(-Kd*Dz);
  float nl=dot(s.n,uSunDirW);
  float ca=Dz<34.?mix(1.,.45+caustic(w)*1.5,exp(-Dz*.09)):1.;
  float wrap=clamp((nl+.45)/1.45,0.,1.);wrap*=wrap;
  vec3 dif=sun*vec3(.55,.9,1.)*(.13+.09*s.n.y)+sun*wrap*mix(.75,ca,.55)*.30+sun*max(-nl,0.)*s.thin*.3;
  vec3 F0=mix(vec3(.035),s.alb,s.metal);
  vec3 sp=sun*F0*spec(s.n,V,uSunDirW,s.rough)*.7;
  float fr=pow(1.-max(dot(s.n,V),0.),4.);
  sp+=waterBg(reflect(-V,s.n))*(F0+fr*(1.-s.rough)*.5);
  vec3 L;vec3 lm=lampAt(w,L);
  float ll=dot(s.n,L);
  dif+=lm*(max(ll,0.)+max(-ll,0.)*s.thin*.5);
  sp+=lm*F0*spec(s.n,V,L,s.rough)*2.;
  for(int i=0;i<4;i++){
    vec3 G=uGlowP[i].xyz-w;float d=length(G);G/=max(d,.01);
    float a=1./(1.+d*d*uGlowP[i].w);
    float gl=max(dot(s.n,G),0.)*.85+.15;
    dif+=uGlowC[i]*a*gl*exp(-Kl*d);
    sp+=uGlowC[i]*a*F0*spec(s.n,V,G,s.rough);
  }
  vec3 c=s.alb*(1.-s.metal*.85)*dif+sp+s.emit;
  vec3 T=exp(-Kv*dist);T1=T.g;
  return c*T+waterBg(-V)*(1.-T);
}
vec3 bump(vec3 n,vec3 w,float h,float k){
  vec3 dx=dFdx(w),dy=dFdy(w);float hx=dFdx(h),hy=dFdy(h);
  vec3 r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);
  vec3 g=sign(det)*(hx*r1+hy*r2);
  return normalize(abs(det)*n-k*g+1e-7*n);
}
`;

/**
 * Lit material. `surf` writes to `s` (alb, rough, metal, emit, n, thin).
 * `vert` may move `p` and `n`; `alpha` is an optional expression.
 */
export function seaMat({ uniforms = {}, head = "", vhead = "", vert = "", surf = "", alpha = "1.", out = "", paint = false, ...rest } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...uniforms },
    defines: paint ? { PAINT: 1 } : {},
    vertexShader: `${COMMON}
varying vec3 vW,vN,vL,vC,vM;varying vec2 vUv;
#ifdef PAINT
attribute vec3 aCol;attribute vec3 aMat;
#endif
${vhead}
void main(){
  vec3 p=position,n=normal;vUv=uv;vL=position;vC=vec3(1.);vM=vec3(.6,0.,0.);
  #ifdef PAINT
  vC=aCol;vM=aMat;
  #endif
  mat4 im=mat4(1.);
  #ifdef USE_INSTANCING
  im=instanceMatrix;
  #endif
  {${vert}}
  vec4 w=modelMatrix*im*vec4(p,1.);
  vW=w.xyz;vN=normalize(mat3(modelMatrix)*mat3(im)*n);
  gl_Position=projectionMatrix*viewMatrix*w;
}`,
    fragmentShader: `${COMMON}${SHADE}
varying vec3 vW,vN,vL,vC,vM;varying vec2 vUv;
${head}
void main(){
  Surf s;s.alb=vC;s.rough=vM.x;s.metal=vM.y;s.emit=vC*vM.z;s.n=normalize(vN)*(gl_FrontFacing?1.:-1.);s.thin=0.;
  {${surf}}
  float T;vec3 c=shade(s,vW,T);
  float a=${alpha};
  ${out}
  gl_FragColor=vec4(finish(c,gl_FragCoord.xy),a);
}`,
    ...rest,
  });
}

/** Glowing, additive material for living light. `body` writes `vec3 c` (linear). */
export function glowMat({ uniforms = {}, vhead = "", vert = "", head = "", body = "", ...rest } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...uniforms },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `${COMMON}
varying vec3 vW,vN,vL;varying vec2 vUv;
${vhead}
void main(){
  vec3 p=position,n=normal;vUv=uv;vL=position;
  mat4 im=mat4(1.);
  #ifdef USE_INSTANCING
  im=instanceMatrix;
  #endif
  {${vert}}
  vec4 w=modelMatrix*im*vec4(p,1.);
  vW=w.xyz;vN=normalize(mat3(modelMatrix)*mat3(im)*n);
  gl_Position=projectionMatrix*viewMatrix*w;
}`,
    fragmentShader: `${COMMON}
varying vec3 vW,vN,vL;varying vec2 vUv;
${head}
void main(){
  vec3 c=vec3(0.);vec3 V=normalize(uCam-vW);vec3 N=normalize(vN);
  if(uSplit>.5&&(lensGap(-V)>0.||vW.y>wave(vW.xz)))discard;
  {${body}}
  c*=exp(-Kv*length(uCam-vW)*.8)*uExpo;
  gl_FragColor=vec4(pow(c/(1.+c*.55),vec3(1./2.2)),1.);
}`,
    ...rest,
  });
}
