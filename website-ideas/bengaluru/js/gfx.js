// Shaders and passes. Lamps are baked per vertex; only the headlight, lightning and nearest-lamp shine are live.
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DoubleSide, FrontSide, HalfFloatType, InstancedBufferAttribute,
  InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoColorSpace, OrthographicCamera, PerspectiveCamera, PlaneGeometry,
  RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, UnsignedByteType, Vector2, Vector3, Vector4, WebGLRenderTarget,
} from 'three';

export const U = {
  uTime: { value: 0 }, uRainT: { value: 0 }, uSod: { value: 1 }, uShop: { value: 1 }, uLit: { value: .7 }, uPow: { value: 1 }, uFlash: { value: 0 },
  uSky: { value: new Color() }, uGnd: { value: new Color() }, uHor: { value: new Color() }, uTop: { value: new Color() }, uFogD: { value: .012 },
  uSodC: { value: new Color(1, .47, .13) }, uHeadP: { value: new Vector3() }, uHeadD: { value: new Vector3(0, 0, -1) }, uHeadK: { value: 0 },
  uPL: { value: [0, 0, 0, 0, 0, 0].map(() => new Vector4(0, 0, 0, 1)) }, uPC: { value: [0, 0, 0, 0, 0, 0].map(() => new Vector3()) },
  uNoise: { value: null }, uExp: { value: 1 }, uRes: { value: new Vector2(1, 1) }, uCab: { value: 0 }, uCabF: { value: new Vector3(0, 0, -1) }, uFlip: { value: 0 }, uFade: { value: 1 },
  uScene: { value: null }, uRefl: { value: null }, uReflM: { value: new Matrix4() }, uCount: { value: 0 }, uGrain: { value: 1 },
};

/* tiling value noise, four independent octave stacks */
export function makeNoise() {
  const N = 256, d = new Uint8Array(N * N * 4); let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(N * N); let amp = 1, tot = 0;
    for (let o = 0, cells = [4, 8, 6, 16][c]; cells <= 128 && o < 5; o++, cells *= 2) {
      const g = new Float32Array(cells * cells).map(rnd);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / N * cells, fy = y / N * cells, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const i1 = (i + 1) % cells, j1 = (j + 1) % cells, a = g[j * cells + i], b = g[j * cells + i1], e = g[j1 * cells + i], h = g[j1 * cells + i1];
        f[y * N + x] += amp * (a + (b - a) * u + (e - a) * v + (a - b - e + h) * u * v);
      }
      tot += amp; amp *= .55;
    }
    for (let i = 0; i < N * N; i++) d[i * 4 + c] = Math.min(255, Math.max(0, ((f[i] / tot - .5) * 1.7 + .5) * 255));
  }
  const t = new DataTexture(d, N, N, RGBAFormat, UnsignedByteType); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.colorSpace = NoColorSpace; return t;
}
export function tex(canvas, repeat, aniso = 8) { const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; if (repeat) t.wrapS = t.wrapT = RepeatWrapping; return t; }

const FOG = `
uniform vec3 uSky,uGnd,uHor,uTop,uSodC,uHeadP,uHeadD; uniform float uSod,uShop,uLit,uPow,uFlash,uFogD,uHeadK,uTime,uFade; uniform sampler2D uNoise;
vec3 airCol(vec3 d){ float h=clamp(d.y*1.6+.06,0.,1.); return mix(uHor,uTop,pow(h,.55))*(1.+uFlash*3.)+vec3(.35,.42,.6)*uFlash*.35; }
vec3 addFog(vec3 c,vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v); v/=d; float low=mix(1.25,.55,clamp(wp.y*.06,0.,1.)); float f=1.-exp(-pow(d*uFogD*low,1.25)); return mix(c,airCol(vec3(v.x,abs(v.y)*.5,v.z)),f*uFade); }
vec3 headLight(vec3 wp,vec3 n){ vec3 l=uHeadP-wp; float d=length(l); l/=d; float a=dot(-l,uHeadD); float cone=smoothstep(.72,.97,a)*(.35+.65*smoothstep(.95,.995,a)); return vec3(1.,.82,.52)*uHeadK*cone*max(0.,dot(n,l)*.8+.2)*14./(4.+d*d*.12); }`;
const TONE = `
uniform float uExp;
vec3 tone(vec3 x){ x*=uExp; x=max(vec3(0.),x); vec3 a=x*(2.51*x+.03),b=x*(2.43*x+.59)+.14; x=clamp(a/b,0.,1.);
 float l=dot(x,vec3(.3,.59,.11)); x=mix(vec3(l),x,1.06); x=mix(x,x*vec3(.95,1.015,1.02)+vec3(.002,.007,.009),(1.-l)*(1.-l)); return pow(x,vec3(1./2.2)); }`;

const STAT_V = `
attribute vec3 tint; attribute vec4 dat,lit; varying vec2 vUv; varying vec3 vT,vN,vW; varying vec4 vD,vL;
#ifdef SWAY
uniform float uTime,uGust;
#endif
void main(){ vUv=uv; vT=tint; vD=dat; vL=lit; vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal);
#ifdef SWAY
 float k=dat.y>0.?0.:dat.w; w.xyz+=k*uGust*vec3(sin(uTime*1.7+w.x*.7+w.y),sin(uTime*2.3+w.z*.9)*.5,cos(uTime*1.3+w.x*.6))*.12;
#endif
 vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const STAT_F = `
uniform sampler2D map; varying vec2 vUv; varying vec3 vT,vN,vW; varying vec4 vD,vL;
#ifdef SCREENS
uniform float uFlip;
#endif
${FOG}
float h1(float n){ return fract(sin(n*91.7)*43758.5); }
void main(){
 vec2 uv=vUv; float kind=vD.w, seed=vD.z;
#ifdef SCREENS
 float st=floor(seed*37.), ph=uFlip+seed*9., nf=floor(ph), k=smoothstep(0.,.22,fract(ph)); vec2 cell=uv; 
 float a0=floor(h1(st+nf-1.)*16.), a1=floor(h1(st+nf)*16.); float pick=step(cell.x,k*1.02); float id=mix(a0,a1,pick);
 vec4 t=texture2D(map,(vec2(mod(id,4.),3.-floor(id/4.))+clamp(cell,.006,.994))/4.); t.rgb*=1.+.5*smoothstep(.06,0.,abs(cell.x-k*1.02))*step(k,.99);
 vec2 px=fract(cell*vec2(120.,68.)); t.rgb*=.86+.14*step(.12,px.x)*step(.12,px.y);
#else
 vec4 t=texture2D(map,uv);
#endif
#ifdef CUT
 float A=t.a; A=(A-.5)/max(fwidth(A),1e-3)+.5; if(A<.02) discard;
#endif
 vec3 alb=t.rgb*vT, n=normalize(vN);
#ifdef TWO
 if(!gl_FrontFacing) n=-n;
#endif
 vec3 v=normalize(cameraPosition-vW);
 vec3 L=mix(uGnd,uSky,n.y*.5+.5)*vD.x;
 float lum=dot(alb,vec3(.34,.56,.1));
 vec3 col=alb*L+mix(alb,vec3(lum),.28)*uSodC*vL.a*uSod*uPow+alb*vL.rgb*uShop*uPow+alb*headLight(vW,n);
 col+=alb*vec3(.62,.72,1.)*uFlash*(.35+.65*max(0.,dot(n,normalize(vec3(.4,.8,.45)))))*vD.x*1.3;
 col+=(.04+.1*pow(1.-max(0.,dot(n,v)),4.))*uHor*vD.x*.6;
 float g=vD.y; if(kind>.5){ if(kind<1.5) g*=uShop; else if(kind<2.5) g*=step(seed,uLit); else if(kind<4.5&&kind>3.5) g*=uSod; } if(kind<5.5) g*=uPow;
 col+=t.rgb*vT*g;
 gl_FragColor=vec4(addFog(col,vW),
#ifdef CUT
 A
#else
 1.
#endif
 ); }`;

export function statMat(map, { cut = false, screens = false, two = false, sway = false } = {}) {
  const defines = {}; if (cut) defines.CUT = 1; if (screens) defines.SCREENS = 1; if (two) defines.TWO = 1; if (sway) defines.SWAY = 1;
  const m = new ShaderMaterial({ defines, uniforms: { ...U, map: { value: map }, uGust }, vertexShader: STAT_V, fragmentShader: STAT_F, side: two ? DoubleSide : FrontSide });
  if (cut) m.alphaToCoverage = true; return m;
}
export const uGust = { value: 1 };

/* live-lit material for vehicles, the cabin and the desk. dat = rough, metal, glow, kind */
const OBJ_F = tone => `
uniform sampler2D map; uniform vec4 uPL[6]; uniform vec3 uPC[6]; uniform float uCab; uniform vec3 uCabF; varying vec2 vUv; varying vec3 vT,vN,vW; varying vec4 vD,vL;
${FOG}${TONE}
void main(){
 vec4 t=texture2D(map,vUv); vec3 alb=t.rgb*vT; float R=clamp(vD.x,.06,1.),M=vD.y,g=vD.z,kind=vD.w;
 vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 v=normalize(cameraPosition-vW);
 vec3 f0=mix(vec3(.045),alb,M), dif=alb*(1.-M);
 float occ=mix(1.,.26+.74*pow(max(0.,dot(n,uCabF)*.5+.5),2.),uCab);
 vec3 amb=mix(uGnd,uSky,n.y*.5+.5); vec3 col=dif*amb*occ;
 vec3 r=reflect(-v,n); float fr=pow(1.-max(0.,dot(n,v)),5.);
 vec3 env=airCol(normalize(vec3(r.x,abs(r.y),r.z)))*mix(1.,mix(.55,1.5,M),uCab); col+=env*(f0+(1.-f0)*fr*(1.-R))*mix(1.,.25,R)*occ;
 float sp=exp2(1.+10.*(1.-R));
 for(int i=0;i<6;i++){ vec3 l=uPL[i].xyz-vW; float d2=dot(l,l); l/=sqrt(d2); float sh=mix(1.,smoothstep(.92,.55,l.y),uCab); float at=uPL[i].w/(1.2+d2)*sh; vec3 h=normalize(l+v);
  float nl=max(0.,dot(n,l)*.9+.1); col+=uPC[i]*at*(dif*nl+f0*(sp+2.)*.14*pow(max(0.,dot(n,h)),sp)*step(0.,dot(n,l))); }
 col+=alb*headLight(vW,n)*(1.-uCab);
 col+=(dif*.8+f0)*vec3(.62,.72,1.)*uFlash*occ*(.3+.7*max(0.,dot(n,normalize(vec3(.4,.8,.45)))));
 col+=t.rgb*vT*g*(kind>5.5?1.:mix(1.,uPow,step(4.5,kind)));
 ${tone ? 'gl_FragColor=vec4(tone(col),1.);' : 'gl_FragColor=vec4(addFog(col,vW),1.);'} }`;
export function objMat(map, tone, two = true) { const m = new ShaderMaterial({ uniforms: { ...U, map: { value: map } }, vertexShader: STAT_V, fragmentShader: OBJ_F(tone), side: two ? DoubleSide : FrontSide }); m.userData.dynamic = true; return m; }

/* wet asphalt */
export function groundMat(map) {
  return new ShaderMaterial({
    uniforms: { ...U, map: { value: map } },
    vertexShader: `attribute vec4 lit; attribute vec3 rd; varying vec4 vL,vP; varying vec3 vW,vR; uniform mat4 uReflM; void main(){ vL=lit; vR=rd; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vP=uReflM*vec4(w.x,0.,w.z,1.); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D map,uRefl; uniform float uRainT; varying vec4 vL,vP; varying vec3 vW,vR; ${FOG}
float h2(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
vec2 rip(vec2 p,float t){ vec2 g=vec2(0.); for(int k=0;k<2;k++){ vec2 q=p*(k==0?1.:1.7)+float(k)*3.7, c=floor(q), f=fract(q)-.5; float r0=h2(c+float(k)); float tt=t*1.15+r0*7., ph=fract(tt); vec2 o=(vec2(h2(c+floor(tt)*1.7),h2(c+9.1+floor(tt)*2.3))-.5)*.5; vec2 d=f-o; float r=length(d); float w=sin((r-ph*.42)*58.)*smoothstep(.09,0.,abs(r-ph*.42))*(1.-ph)*(1.-ph); g+=d/max(r,.01)*w; } return g; }
void main(){
 vec2 w=vW.xz; vec3 V=cameraPosition-vW; float D=length(V); V/=D; float road=1.-step(.5,vR.z), dirt=step(1.5,vR.z);
 vec4 nA=texture2D(uNoise,w*.035), nB=texture2D(uNoise,w*.21+.3), nC=texture2D(uNoise,w*1.3);
 vec3 alb; float sx=vR.x, s=vR.y;
 if(road>.5){ alb=vec3(.052,.052,.056)*(.65+.7*nB.r)*(.7+.6*nC.g); 
  float patch_=smoothstep(.60,.62,nA.b); alb=mix(alb,vec3(.03,.03,.034)*(.8+.5*nC.r),patch_*.7);
  float wear=smoothstep(.32,.6,nB.g*.6+nC.r*.5); float dash=step(fract(s/6.),.42)*smoothstep(.085,.06,abs(sx)); float edge=smoothstep(.07,.05,abs(abs(sx)-3.85));
  alb=mix(alb,vec3(.5,.49,.45),dash*wear*.85); alb=mix(alb,vec3(.5,.36,.08),edge*wear*.5); }
 else { vec3 t=texture2D(map,vec2(sx,s)*.42).rgb; alb=mix(t*vec3(.36,.34,.31),vec3(.09,.075,.06)*(.5+nB.r),dirt); }
 float ruts=exp(-pow((abs(abs(sx)-1.95)-.72)*2.6,2.))*road*.16+exp(-pow((abs(sx)-4.1)*2.4,2.))*road*.24;
 float pud=smoothstep(.55,.70,nA.r*.7+nA.g*.32+ruts+nB.g*.10); if(road<.5) pud*=.55; if(dirt>.5) pud*=.6;
 float near=smoothstep(26.,5.,D);
 vec2 g=vec2(0.); if(near>.01) g=rip(w*2.6,uRainT)*near*(.35+pud*.9);
 vec2 micro=(texture2D(uNoise,w*2.9).rg-.5)*(1.-pud)*.55+(nC.ab-.5)*.12; 
 vec3 n=normalize(vec3(g.x*.55+micro.x*.35,1.,g.y*.55+micro.y*.35));
 float nv=max(.001,dot(vec3(0.,1.,0.),V)); float fr=.035+.965*pow(1.-nv,4.6);
 vec2 uv=vP.xy/vP.w; float R=mix(.78,.05,pud); vec2 o=vec2(n.x*.22,n.z*.22+0.)*mix(.7,1.,pud); uv+=o*min(1.,6./D+.12);
 vec3 rf=vec3(0.); float sm=R*mix(.05,.16,smoothstep(2.,30.,D)); float lod=R*3.6+.4;
 rf+=textureLod(uRefl,uv,lod).rgb*.30; rf+=textureLod(uRefl,uv+vec2(0.,sm*.5),lod).rgb*.22; rf+=textureLod(uRefl,uv-vec2(0.,sm*.5),lod).rgb*.22; rf+=textureLod(uRefl,uv+vec2(0.,sm*1.2),lod+.6).rgb*.13; rf+=textureLod(uRefl,uv-vec2(0.,sm*1.2),lod+.6).rgb*.13;
 float refl=fr*mix(.62,1.,pud)*mix(.5,1.,road); refl=clamp(refl*1.25,0.,.92);
 vec3 L=uSky*.8; float lum=dot(alb,vec3(.33)); vec3 col=alb*(1.-pud*.55)*(L+vL.rgb*uShop*uPow+headLight(vW,vec3(0.,1.,0.))*1.6)+mix(alb,vec3(lum),.6)*uSodC*vL.a*uSod*uPow*(1.-pud*.4);
 col+=alb*vec3(.6,.7,1.)*uFlash; col=mix(col,rf,refl);
 float sparkle=pow(max(0.,abs(g.x)+abs(g.y)-.35),2.)*near; col+=sparkle*(vL.rgb*uShop+uSodC*vL.a*uSod+uSky*.8)*.35;
 gl_FragColor=vec4(addFog(col,vW),1.); }`,
  });
}

export function skyMesh() {
  const m = new Mesh(new SphereGeometry(600, 32, 16), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: { ...U, uCam: { value: new Vector3() } },
    vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*viewMatrix*vec4(position*.5+cameraPosition,1.); gl_Position=p; }`,
    fragmentShader: `varying vec3 d; ${FOG} void main(){ vec3 v=normalize(d); float y=max(.02,v.y); vec2 p=v.xz/(y+.22)*.09; float t=uTime*.0016;
 float c=texture2D(uNoise,p+vec2(t,t*.4)).r*.6+texture2D(uNoise,p*2.7-vec2(t*1.4,0.)).g*.4; float k=smoothstep(.3,.72,c);
 vec3 col=airCol(v); col*=mix(.62,1.32,k); col+=uHor*.35*k*smoothstep(.55,.0,v.y); float fl=smoothstep(.45,.8,c)*uFlash; col+=vec3(.6,.7,1.)*fl*1.6; gl_FragColor=vec4(col,1.); }`,
  }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

export function haloMesh(list) {
  const g = new InstancedBufferGeometry(), q = new PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position);
  const n = list.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4); list.forEach((h, i) => { a.set([h.p.x, h.p.y, h.p.z, h.size], i * 4); b.set([h.c[0] * h.k, h.c[1] * h.k, h.c[2] * h.k, h.kind], i * 4); });
  g.setAttribute('A', new InstancedBufferAttribute(a, 4)); g.setAttribute('C', new InstancedBufferAttribute(b, 4)); g.instanceCount = n;
  const m = new Mesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: U,
    vertexShader: `attribute vec4 A,C; uniform float uSod,uShop,uPow,uFogD; varying vec2 q; varying vec3 c; void main(){ q=position.xy*2.; vec4 v=viewMatrix*vec4(A.xyz,1.); float d=length(v.xyz); v.xyz*=1.-min(.45,A.w*.22)/d*1.; v.xy+=position.xy*A.w; float k=C.w<.5?uSod:C.w<1.5?uShop:1.; if(C.w<4.5) k*=uPow; c=C.rgb*k*exp(-d*uFogD*.55)*smoothstep(.6,2.5,d); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `varying vec2 q; varying vec3 c; void main(){ float r=length(q); if(r>1.) discard; float a=1.-r; gl_FragColor=vec4(c*(a*a*a*.55+pow(a,9.)*1.5),1.); }`,
  })); m.frustumCulled = false; m.renderOrder = 5; return m;
}

export function wireMesh(list, pulse) {
  const P = [], T = [], D = [], I = [];
  for (const w of list) {
    let len = 0; const b = P.length / 3; w.p.forEach((p, i) => {
      const t = new Vector3().subVectors(w.p[Math.min(w.p.length - 1, i + 1)], w.p[Math.max(0, i - 1)]).normalize(); if (i) len += p.distanceTo(w.p[i - 1]);
      for (const e of [-1, 1]) { P.push(p.x, p.y, p.z); T.push(t.x, t.y, t.z); D.push(e, w.r, len); }
      if (i) { const k = b + i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); }
    });
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('T', new BufferAttribute(new Float32Array(T), 3)); g.setAttribute('D', new BufferAttribute(new Float32Array(D), 3)); g.setIndex(I);
  const m = new Mesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: { ...U, uPulse: { value: pulse ? 1 : 0 } },
    vertexShader: `attribute vec3 T,D; uniform vec2 uRes; varying vec3 vW; varying float vA,vS; void main(){ vec3 v=normalize(cameraPosition-position), s=normalize(cross(T,v)); float d=distance(cameraPosition,position); float px=2.*d/(projectionMatrix[1][1]*uRes.y); float r=max(D.y,px*.6); vA=min(1.,D.y/r); vW=position+s*r*D.x; vS=D.z; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: `varying vec3 vW; varying float vA,vS; uniform float uPulse; ${FOG} void main(){ vec3 c=uSky*.06+vec3(.004); float a=vA; if(uPulse>.5){ float p=fract(vS*.045-uTime*.5); float k=smoothstep(.86,1.,p)+.10; c+=vec3(.55,1.,.62)*k*5.*uFade; a=max(a,k*.8);} gl_FragColor=vec4(addFog(c,vW),a); }`,
  })); m.frustumCulled = false; m.renderOrder = 3; return m;
}

export function rainMesh(n) {
  const g = new InstancedBufferGeometry(), q = new PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position);
  const a = new Float32Array(n * 4).map(() => Math.random()); g.setAttribute('A', new InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new Mesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { ...U, uVel: { value: new Vector3() }, uDry: { value: new Matrix4() }, uDryOn: { value: 0 }, uAmt: { value: 1 } },
    vertexShader: `attribute vec4 A; uniform float uRainT,uSod,uPow,uFlash,uDryOn,uAmt; uniform vec2 uRes; uniform vec3 uVel,uSky,uSodC,uHeadP,uHeadD; uniform float uHeadK; uniform vec4 uPL[6]; uniform vec3 uPC[6]; uniform mat4 uDry; varying vec3 c; varying vec2 q;
void main(){ q=position.xy; vec3 B=vec3(26.,15.,26.); vec3 fall=vec3(.8,-9.5-A.w*3.,.4); vec3 p=A.xyz*B+fall*uRainT; p=mod(p-cameraPosition,B)-B*.5+cameraPosition+vec3(0.,2.,0.); vec3 rel=normalize(fall-uVel); float len=.22+.3*A.w; vec3 v=cameraPosition-p; float d=length(v); vec3 s=normalize(cross(rel,v)); float px=2.*d/(projectionMatrix[1][1]*uRes.y); float w=max(.0035,px*.55);
 vec3 wp=p+rel*position.y*len+s*position.x*2.*w; vec3 L=uSky*.55; for(int i=0;i<6;i++){ vec3 l=uPL[i].xyz-p; L+=uPC[i]*uPL[i].w*.55/(1.5+dot(l,l)); } vec3 l=p-uHeadP; float hd=length(l); L+=vec3(1.,.85,.6)*uHeadK*smoothstep(.86,.97,dot(l/hd,uHeadD))*5./(3.+hd*hd*.3); L+=vec3(.6,.7,1.)*uFlash*1.5;
 float a=min(1.,.0035/w)*smoothstep(.5,1.6,d)*smoothstep(13.,7.,d)*step(A.w*.999,uAmt); vec4 r=uDry*vec4(p,1.); if(uDryOn>.5&&all(lessThan(abs(r.xyz),vec3(1.)))) a=0.; if(p.y<.02) a=0.; c=L*a*.85; gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); if(a<=.001) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec3 c; varying vec2 q; void main(){ float k=(1.-abs(q.x)*2.)*smoothstep(.5,.1,abs(q.y)); gl_FragColor=vec4(c*k,1.); }`,
  })); m.frustumCulled = false; m.renderOrder = 6; return m;
}

const SCENE_FN = `
uniform sampler2D uScene; uniform vec2 uRes; uniform float uCount,uGrain;
vec3 bic(vec2 uv,float lod){ vec2 sz=vec2(textureSize(uScene,int(lod))); vec2 p=uv*sz-.5,f=fract(p); p-=f; vec2 f2=f*f,f3=f2*f; vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w2=(1.+3.*f+3.*f2-3.*f3)/6.,w3=f3/6.; vec2 g0=w0+w1,g1=w2+w3,a=p-.5+w1/g0+0.,b=p+1.5+w3/g1; a=(p+vec2(-.5)+w1/g0)/sz; b=(p+vec2(1.5)+w3/g1)/sz;
 return (textureLod(uScene,vec2(a.x,a.y),lod).rgb*g0.x+textureLod(uScene,vec2(b.x,a.y),lod).rgb*g1.x)*g0.y+(textureLod(uScene,vec2(a.x,b.y),lod).rgb*g0.x+textureLod(uScene,vec2(b.x,b.y),lod).rgb*g1.x)*g1.y; }
vec3 bloom(vec2 uv){ vec3 a=bic(uv,3.),b=bic(uv,4.),c=bic(uv,5.),d=bic(uv,6.); return a*.05+b*.06*vec3(1.,.95,.9)+c*.07*vec3(1.05,.9,.8)+d*.06*vec3(1.1,.85,.7); }
float hsh(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345+uCount); return fract(p.x*p.y); }
vec3 vig(vec3 c,vec2 uv){ vec2 q=(uv-.5)*vec2(1.,.92); return c*(1.-.62*smoothstep(.25,.95,dot(q,q)*2.1)); }
vec3 fin(vec3 c,vec2 px){ return c+(hsh(px)-.5)*.028*uGrain; }`;

export const bgMat = () => new ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: { ...U },
  vertexShader: `varying vec2 q; void main(){ q=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `varying vec2 q; ${TONE}${SCENE_FN} void main(){ vec3 c=textureLod(uScene,q,0.).rgb+bloom(q); gl_FragColor=vec4(fin(tone(vig(c,q)),gl_FragCoord.xy),1.); }`,
});

/* windscreen: standing drops that act as small inverted lenses, runners, and a wiper that clears an arc */
export const uWipe = { value: 0 }, uGlassOn = { value: 1 }, uSpeed = { value: 0 };
export const glassMat = () => new ShaderMaterial({
  uniforms: { ...U, uWipe, uGlassOn, uSpeed }, side: DoubleSide, transparent: true,
  vertexShader: `varying vec2 g; void main(){ g=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 g; uniform float uRainT,uWipe,uGlassOn,uSpeed; ${TONE}${SCENE_FN}
vec2 r2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5); }
vec3 grid(vec2 p,float k,float amt,float t){ vec2 q=p*k,c=floor(q),f=fract(q); vec2 r=r2(c); float life=fract(t*(.05+.07*r.y)+r.x); vec2 o=(r2(c+7.)*.6+.2); if(r.x*.7+r.y*.3>amt) return vec3(0.); float R=(.09+.21*r.y)*smoothstep(0.,.12,life)*(1.-smoothstep(.8,1.,life))+.012; vec2 d=f-o; d.x*=1.+.25*sin(f.y*9.+r.x*6.); float l=length(d); float m=1.-smoothstep(R*.72,R,l); return vec3(d/R*m,m); }
vec3 run(vec2 p,float amt,float t){ float cols=11.; float cx=floor(p.x*cols); vec2 r=r2(vec2(cx,3.)); float x=fract(p.x*cols)-.5; float sp=.12+.2*r.x; float y=p.y*1.1+t*sp+r.y*7.+sin(t*.9+r.x*20.)*.05; float cy=floor(y),fy=fract(y); vec2 q=r2(vec2(cx,cy)); if(q.x>amt*.62) return vec3(0.); float wob=sin(p.y*34.+q.x*20.)*.1+(q.y-.5)*.45; float dx=(x-wob)/cols*1.; float dy=(fy-.12)/1.1; vec2 d=vec2(dx,dy*.72)/.0135; float l=length(d); float m=1.-smoothstep(.72,1.,l); vec3 o=vec3(d*m,m); float tr=smoothstep(.0085,.004,abs(dx))*step(.12,fy)*smoothstep(.75,.15,fy); float bd=smoothstep(.55,.2,length(vec2(dx*110.,(fract(p.y*62.)-.5)*1.5+0.)));  o+=vec3(dx*60.,0.,.55)*tr*(1.-m); return o; }
void main(){
 vec2 uv=gl_FragCoord.xy/uRes; vec2 piv=vec2(.0,-.335); vec2 d=g-piv; float rad=length(d), an=atan(d.x,d.y); float A=1.02; float ph=uWipe;
 float since=9.; if(abs(an)<A&&rad>.07&&rad<.66){ float p=acos(clamp(an/A,-1.,1.)); float a=mod(ph-p,6.28318),b=mod(ph-(6.28318-p),6.28318); since=min(a,b)/6.28318; }
 float edge=smoothstep(.66,.635,rad)*smoothstep(A,A-.03,abs(an)); float dirty=mix(1.,smoothstep(.12,1.25,since),edge*step(since,8.));
 float amt=mix(.10,.62,dirty); float t=uRainT;
 vec3 a=grid(g,62.,amt*.85,t*1.3), b=grid(g+.3,27.,amt*.55,t), c=run(g+vec2(0.,0.),dirty,t); vec3 k=c.z>.25?c:(b.z>.1?b:a);
 float m=clamp(k.z,0.,1.); vec2 off=-k.xy*(k.z>.0?1.:0.)*vec2(uRes.y/uRes.x,1.)*(c.z>.25?.10:b.z>.1?.085:.045);
 float streak=smoothstep(.09,.0,since)*edge*step(since,8.); vec2 sm=vec2(sin(an*90.+rad*8.),0.)*.0016*streak;
 float lod=mix(mix(.0,1.5,dirty),.4,m); vec2 u2=clamp(uv+off+sm,.002,.998); vec3 s=textureLod(uScene,u2,lod).rgb+bloom(uv);
 s*=mix(1.,.94,dirty*(1.-m)); s*=1.-.35*m*smoothstep(.55,1.,length(k.xy)); s+=m*pow(max(0.,1.-length(k.xy-vec2(-.35,.45))*1.7),3.)*(s*1.3+.02);
 float grime=dirty*.012; s+=grime*textureLod(uScene,uv,6.).rgb*6.;
 gl_FragColor=vec4(fin(tone(vig(s,uv)),gl_FragCoord.xy),1.); }`,
});

export class Passes {
  constructor(renderer, phone) {
    this.r = renderer; this.phone = phone; this.scale = 1; this.samples = phone ? 2 : 4; this.bg = new Mesh(new PlaneGeometry(2, 2), bgMat()); this.bg.frustumCulled = false; this.scr = new Scene(); this.scr.add(this.bg); this.oc = new OrthographicCamera(-1, 1, 1, -1, 0, 1); this.vc = new PerspectiveCamera(); this.reflOn = true;
  }
  size(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false);
    const W = Math.max(2, Math.round(w * dpr * this.scale)), H = Math.max(2, Math.round(h * dpr * this.scale)); this.main?.dispose(); this.refl?.dispose();
    const o = { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter };
    this.main = new WebGLRenderTarget(W, H, { ...o, samples: this.samples }); const k = this.phone ? .5 : .55; this.refl = new WebGLRenderTarget(Math.round(W * k), Math.round(H * k), { ...o, samples: 0 });
    U.uScene.value = this.main.texture; U.uRefl.value = this.refl.texture; U.uRes.value.set(w * dpr, h * dpr);
  }
  render(scene, cam, cabin) {
    const r = this.r, v = this.vc; cam.updateMatrixWorld(); r.autoClear = true;
    if (this.reflOn) {
      const P = new Vector3().setFromMatrixPosition(cam.matrixWorld), F = new Vector3(0, 0, -1).transformDirection(cam.matrixWorld), Up = new Vector3(0, 1, 0).transformDirection(cam.matrixWorld);
      P.y = -P.y; F.y = -F.y; Up.y = -Up.y;
      v.position.copy(P); v.up.copy(Up); v.lookAt(P.clone().add(F)); v.projectionMatrix.copy(cam.projectionMatrix); v.projectionMatrixInverse.copy(cam.projectionMatrixInverse); v.updateMatrixWorld(); v.layers.set(0); v.layers.enable(1);
      U.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
      r.setRenderTarget(this.refl); r.render(scene, v);
    }
    r.setRenderTarget(this.main); r.render(scene, cam); r.setRenderTarget(null); r.render(this.scr, this.oc);
    if (cabin) { r.autoClear = false; r.clearDepth(); r.render(cabin, cam); r.autoClear = true; }
  }
}
