import * as THREE from "three";
import { U, COMMON, LENS, seaMat, glowMat } from "./water.js";
import { rng } from "./util.js";

/** Sky, sea surface and open water, all in one full-screen pass behind everything. */
export function backdrop() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 1, 3, -1, 1, -1, 3, 1], 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uInv: { value: new THREE.Matrix4() }, uTrench: { value: new THREE.Vector4(0, -9999, 0, 0) }, uBoat: { value: new THREE.Vector3(0, 0, -7) } },
    depthTest: false,
    depthWrite: false,
    vertexShader: `uniform mat4 uInv;varying vec3 vRay;
void main(){vec4 a=uInv*vec4(position.xy,1.,1.);vRay=a.xyz/a.w;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `${COMMON}
varying vec3 vRay;uniform vec4 uTrench;uniform vec3 uBoat;
vec2 slope(vec2 p,float fade){
  vec2 e=vec2(.05,0.);float a=wave(p);
  vec2 g=vec2(wave(p+e.xy)-a,wave(p+e.yx)-a)/e.x;
  vec2 q=p*1.7+vec2(uT*.35,uT*.22),r=p*4.3-vec2(uT*.5,-uT*.31);
  float b=n2(q),c=n2(r);
  g+=vec2(n2(q+vec2(.12,0.))-b,n2(q+vec2(0.,.12))-b)*1.5*fade;
  g+=vec2(n2(r+vec2(.12,0.))-c,n2(r+vec2(0.,.12))-c)*.75*fade;
  return g;
}
vec3 seaAbove(vec3 rd){
  float t=(uCam.y+.05)/max(-rd.y,.0015);
  for(int i=0;i<2;i++){vec3 q=uCam+rd*t;t=(uCam.y-wave(q.xz))/max(-rd.y,.0015);}
  t=clamp(t,.05,900.);
  vec3 p=uCam+rd*t;
  float fade=1./(1.+t*.05);
  vec2 g=slope(p.xz,fade)*mix(.12,1.,fade);
  vec3 n=normalize(vec3(-g.x,1.,-g.y));
  float cs=max(dot(-rd,n),0.);
  float fr=.02+.98*pow(1.-cs,5.);
  vec3 r=reflect(rd,n);r.y=abs(r.y)+.015;
  vec3 deep=uSunCol*vec3(.012,.075,.095)+uSkyH*vec3(.02,.07,.09);
  deep+=uSunCol*vec3(.02,.11,.11)*smoothstep(-.02,.09,wave(p.xz))*.7;
  vec3 c=mix(deep,skyCol(normalize(r)),clamp(fr,0.,1.));
  float sd=max(dot(normalize(r),uSunDir),0.);
  c+=uSunCol*(pow(sd,420.)*5.+pow(sd,50.)*.22);
  // the hull in the water below it, broken up by the ripples
  if(p.z>uBoat.z){
    float bt=(uBoat.z+.3-p.z)/min(r.z,-.02);vec3 q=p+r*bt;q.x+=(n2(p.xz*vec2(3.,9.)+uT)-.5)*.25;
    float bx=(q.x-uBoat.x)/2.1;float top=.36+.42*pow(abs(bx),3.2);
    float in1=smoothstep(1.02,.94,abs(bx))*smoothstep(top+.12,top-.05,q.y)*step(0.,bt);
    vec3 hull=mix(vec3(.03,.13,.16),vec3(.28,.07,.03),smoothstep(top-.2,top-.1,q.y))*(uSkyH+uSunCol*.1)*.55;
    c=mix(c,mix(deep,hull,.55),in1*.8);
  }
  vec2 sh=vec2((p.x-uBoat.x)/2.0,(p.z-uBoat.z)/.75);c*=1.-.55*smoothstep(1.25,.5,length(sh));
  return mix(c,skyCol(normalize(vec3(rd.x,.01,rd.z))),1.-exp(-t*.006));
}
vec3 seaBelow(vec3 ro,vec3 rd){
  vec3 w=waterBg(rd);
  if(rd.y<.002)return w;
  float t=(-ro.y+.0)/rd.y;
  if(t<0.)t=.02;
  vec3 p=ro+rd*t;
  t=max((wave(p.xz)-ro.y)/rd.y,.02);p=ro+rd*t;
  if(t>160.)return w;
  float fade=1./(1.+t*.03);
  vec2 g=slope(p.xz,fade)*1.15;
  vec3 n=normalize(vec3(g.x,-1.,g.y));
  vec3 rf=refract(rd,n,1.333);
  float cs=max(dot(-rd,n),0.);
  vec3 rl=reflect(rd,n);
  vec3 c=waterBg(rl)*.92;
  if(dot(rf,rf)>0.){
    float f=.02+.98*pow(1.-cs,5.);
    vec3 s=skyCol(normalize(rf))*vec3(.62,.92,.95);
    c=mix(s,c,clamp(f*1.2,0.,1.));
  }
  c+=uSunCol*pow(max(dot(normalize(rl*vec3(1.,-1.,1.)),uSunDirW),0.),24.)*.18;
  vec3 T=exp(-Kv*t*.75);
  return c*T+w*(1.-T);
}
void main(){
  vec3 rd=normalize(vRay-uCam);vec3 c;
  if(uSplit>.5){
    float g=lensGap(rd);
    float px=max(fwidth(g),1e-5);
    vec3 a=rd.y>-.0005?skyCol(rd):seaAbove(rd);
    vec3 b=seaBelow(uCam+rd*min(${LENS.toFixed(2)},1.6),rd);
    if(uCam.y<-2.5)c=b;
    else{
      c=mix(b,a,smoothstep(-px,px,g));
      float m=g/px;
      float line=smoothstep(-7.,-1.,m)*smoothstep(2.5,0.,m);
      c=mix(c,c*.42+uSkyH*.10,line*.85);
      c+=uSkyH*.34*smoothstep(-13.,-8.,m)*smoothstep(-5.,-8.,m);
    }
  }else c=waterBg(rd);
  if(uTrench.w>.001){
    vec3 d=uTrench.xyz-uCam;float l=length(d);d/=l;
    float k=max(dot(rd,d),0.);
    float n=.8+.4*n2(vec2(atan(rd.z,rd.x)*9.,uT*.12));
    vec3 up=vec3(0.,1.,0.);vec2 q=vec2(dot(rd,normalize(cross(d,up))),rd.y-d.y);
    float ray=n1(q.x/(max(q.y,0.)+.16)*3.4+uT*.07+20.)*n1(q.x/(max(q.y,0.)+.16)*8.-uT*.1);
    c+=uTrench.w*(vec3(1.,.60,.26)*pow(k,34.)*.50*n+vec3(.85,.34,.10)*pow(k,8.)*.055*n+vec3(1.,.82,.55)*pow(k,240.)*1.1
      +vec3(1.,.56,.24)*ray*.55*exp(-max(q.y,0.)*3.6)*exp(-abs(q.x)*3.)*smoothstep(-.12,.02,q.y));
  }
  gl_FragColor=vec4(finish(c,gl_FragCoord.xy),1.);
}`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = -100;
  return m;
}

/** Marine snow: dim everywhere, bright only where the lamp crosses it. */
export function snow(count) {
  const r = rng(5);
  const pos = new Float32Array(count * 3), rnd = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    pos.set([r(), r(), r()], i * 3);
    rnd.set([r(), r(), r(), r()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aR", new THREE.BufferAttribute(rnd, 4));
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uFall: { value: 0 }, uPx: { value: 900 }, uMid: { value: new THREE.Vector3() }, uWarm: { value: 0 }, uWake: { value: new THREE.Vector4(0, 0, 0, 0) } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `${COMMON}
attribute vec4 aR;uniform float uFall,uPx,uWarm;uniform vec3 uMid;uniform vec4 uWake;varying vec3 vC;varying float vSoft;
void main(){
  vec3 B=vec3(30.,22.,30.);
  vec3 q=position*B+vec3(sin(uT*.13+aR.x*40.)*.6,-uFall*(.5+aR.y),cos(uT*.11+aR.y*50.)*.6);
  vec3 w=uMid+mod(q-uMid,B)-B*.5;
  vec4 v=viewMatrix*vec4(w,1.);float d=max(-v.z,.1);
  gl_Position=projectionMatrix*v;
  float s=mix(.010,.048,pow(aR.z,4.));
  float blur=smoothstep(5.,1.,d);
  float px=uPx*(s+blur*.045)/d;
  gl_PointSize=clamp(px,1.,46.);
  float a=min(px,1.)*mix(1.,.08,blur);
  vec3 L;vec3 lm=lampAt(w,L);
  vec3 e=abs(w-uMid)/(B*.5);float edge=1.-smoothstep(.75,1.,max(e.x,max(e.y,e.z)));
  vec3 c=waterBg(normalize(w-uCam))*.42*(1.-blur*exp(-uD*.02))+lm*2.6;
  c+=vec3(1.,.62,.3)*uWarm*(.35+aR.w);
  float wk=length(w-uWake.xyz);
  c+=vec3(.12,.75,1.)*uWake.w*exp(-wk*wk*.55)*(aR.w>.35?1.:0.)*7.*(.6+.4*sin(uT*9.+aR.x*60.));
  if(uSplit>.5&&(w.y>-.12||lensGap(normalize(w-uCam))>0.))a=0.;
  vC=c*a*edge*exp(-Kv*d)*uExpo;vSoft=blur;
}`,
    fragmentShader: `precision highp float;varying vec3 vC;varying float vSoft;
void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,mix(.25,.7,vSoft),r);
vec3 c=vC*a;gl_FragColor=vec4(pow(c/(1.+c*.6),vec3(1./2.2)),1.);}`,
  });
  const p = new THREE.Points(g, mat);
  p.frustumCulled = false;
  p.renderOrder = 20;
  return p;
}

/** The lamp's visible beam: a cone marched through, so it thickens and frays like silt does. */
export function beam() {
  const g = new THREE.CylinderGeometry(1, 0.02, 1, 28, 1, false);
  g.translate(0, 0.5, 0);
  g.rotateX(Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `${COMMON}
varying vec3 vW;
void main(){
  if(uLamp<.004)discard;
  vec3 rd=normalize(vW-uCam);
  if(uSplit>.5&&lensGap(rd)>0.)discard;
  float c2=uCone.x*uCone.x;vec3 co=uCam-uLampPos;
  float dv=dot(rd,uLampDir),cv=dot(co,uLampDir);
  float a=dv*dv-c2,b=2.*(dv*cv-dot(rd,co)*c2),c=cv*cv-dot(co,co)*c2;
  float q=b*b-4.*a*c;float t0=0.,t1=length(vW-uCam);
  if(q>0.){q=sqrt(q);float r0=(-b-q)/(2.*a),r1=(-b+q)/(2.*a);if(r0>r1){float s=r0;r0=r1;r1=s;}
    float h0=cv+r0*dv,h1b=cv+r1*dv;
    if(h0>0.&&h1b>0.&&c<0.){t0=max(r0,0.);t1=min(t1,r1);}
    else if(h0>0.&&c<0.)t0=max(r0,0.);
    else if(h1b>0.&&c<0.)t0=max(r1,0.);
  }
  if(t1<=t0)discard;
  float dt=(t1-t0)/9.;float t=t0+dt*h2(gl_FragCoord.xy+fract(uT)*37.);
  vec3 s=vec3(0.);
  for(int i=0;i<9;i++){
    vec3 p=uCam+rd*t,L;
    float n=.45+.9*n3(p*vec3(.7,.9,.7)+vec3(uT*.12,uT*.05,0.));
    float d=length(p-uLampPos);
    s+=lampAt(p,L)*n*exp(-Kv*t)*smoothstep(0.,.5,d)*(1./(1.+d*.22))*1.5;t+=dt;
  }
  s*=dt*.0075*uExpo;
  gl_FragColor=vec4(pow(s/(1.+s*.7),vec3(1./2.2)),1.);
}`,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 15;
  return m;
}

/** Soft round glow, always facing the camera. */
export function halo(color, size, power = 2) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uCol: { value: new THREE.Vector3(...color) }, uK: { value: 1 }, uSize: { value: size } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uSize;uniform vec3 uCam;varying vec2 vP;varying float vD;void main(){vP=position.xy*2.;vec4 c=modelMatrix*vec4(0.,0.,0.,1.);vD=length(c.xyz-uCam);vec4 v=viewMatrix*c;v.xy+=position.xy*2.*uSize;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `precision highp float;uniform vec3 uCol;uniform float uK,uExpo;varying vec2 vP;varying float vD;void main(){float r=length(vP);float a=pow(max(1.-r,0.),${power.toFixed(1)});vec3 c=uCol*uK*a*exp(-vD*vec3(.045,.024,.020))*uExpo;gl_FragColor=vec4(pow(c/(1.+c*.5),vec3(1./2.2)),1.);}`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.frustumCulled = false;
  m.renderOrder = 12;
  m.k = mat.uniforms.uK;
  return m;
}
