// A small photographic renderer for paper: one key light with contact-hardening shadows,
// four sky lights for occlusion, light coming through sheets, and frames that keep
// accumulating while nothing moves, so a resting page resolves like a long exposure.
import * as THREE from "three";

export const G = {
  keyPos: { value: new THREE.Vector3(-2.6, 3.4, 1.2) },
  keyMat: { value: new THREE.Matrix4() },
  keyNF: { value: new THREE.Vector4() }, // near, far, tan(fov/2), light size
  keyCol: { value: new THREE.Color(1, 1, 1) },
  keyAim: { value: new THREE.Vector3() },
  tKey: { value: null },
  tSky: { value: null },
  skyMat: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) },
  skyDir: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, 1, 0)) },
  skyCol: { value: [0, 1, 2, 3].map(() => new THREE.Color(1, 1, 1)) },
  ambient: { value: new THREE.Color(0.1, 0.1, 0.1) },
  gobo: { value: 0 },
  spot: { value: 0 },
  tGobo: { value: null },
  tFibre: { value: null },
  seed: { value: 0 },
  eye: { value: new THREE.Vector3() },
  pool: { value: new THREE.Vector4(0, 0, 0, 0) }, // projector spill: xyz, strength
};

const VERT = /* glsl */ `
attribute float side;
varying vec3 vP; varying vec3 vN; varying vec2 vUv; varying float vSide; varying vec3 vO;
void main(){
  vUv = uv; vSide = side; vO = position;
  vec4 w = modelMatrix * vec4(position,1.);
  vP = w.xyz; vN = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
precision highp float;
varying vec3 vP; varying vec3 vN; varying vec2 vUv; varying float vSide; varying vec3 vO;
uniform sampler2D map, mapB, tFibre, tGobo; uniform highp sampler2D tKey, tSky;
uniform vec3 stock, core; uniform float hasMap, hasB, trans, gloss, glow, grain, pulse, fade;
uniform vec2 shift;
uniform vec3 keyPos, keyCol, ambient, eye, keyAim; uniform mat4 keyMat; uniform vec4 keyNF, pool;
uniform mat4 skyMat[4]; uniform vec3 skyDir[4]; uniform vec3 skyCol[4];
uniform float gobo, spot, seed; uniform vec4 cutR, cutL;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec2 vogel(int i, int n, float a){ float r = sqrt((float(i)+.5)/float(n)); float t = float(i)*2.39996323+a; return r*vec2(cos(t),sin(t)); }
float lin(float d){ float n=keyNF.x,f=keyNF.y; return 2.*n*f/(f+n-(d*2.-1.)*(f-n)); }
float keyVis(vec3 p, float a, out vec2 suv){
  vec4 c = keyMat*vec4(p,1.); vec3 q = c.xyz/c.w*.5+.5; suv = q.xy;
  if(q.x<.0||q.x>1.||q.y<0.||q.y>1.) return 1.;
  float dr = lin(q.z); float span = 2.*dr*keyNF.z;
  float sr = keyNF.w*.42/span, sum=0., nb=0.;
  for(int i=0;i<BLOCK;i++){ float d = lin(texture2D(tKey,q.xy+vogel(i,BLOCK,a)*sr).r); if(d<dr-.004){ sum+=d; nb+=1.; } }
  if(nb<.5) return 1.;
  float db = sum/nb; float pen = clamp((dr-db)/db*keyNF.w, .006, .34)/span; float v=0.;
  for(int i=0;i<FILT;i++){ float d = lin(texture2D(tKey,q.xy+vogel(i,FILT,a+1.7)*pen).r); v += step(dr-.003-pen*span*.12,d); }
  return v/float(FILT);
}
float skyVis(int i, vec3 p, float a){
  vec4 c = skyMat[i]*vec4(p,1.); vec3 q = c.xyz*.5+.5;
  if(q.x<.01||q.x>.99||q.y<.01||q.y>.99) return 1.;
  vec2 o = vec2(float(i-(i/2)*2), float(i/2)); float v=0.;
  for(int k=0;k<SKYT;k++){ vec2 u = clamp(q.xy+vogel(k,SKYT,a)*SKYR,.004,.996); v += step(q.z-.0022, texture2D(tSky,(u+o)*.5).r); }
  return v/float(SKYT);
}
vec3 envm(vec3 r){
  vec3 c = mix(vec3(.05,.07,.12), ambient*2.2, smoothstep(-.3,.9,r.y));
  vec3 l = normalize(keyPos); float d = max(dot(r,l),0.);
  c += keyCol*(smoothstep(.90,.97,d)*1.1 + pow(d,14.)*.22);
  float w = smoothstep(.1,.16,r.x+.75)*smoothstep(.1,.16,-.25-r.x)*smoothstep(.2,.24,r.y)*smoothstep(.85,.8,r.y);
  return c + keyCol*w*.35;
}
void main(){
  if(dot(vP,cutR.xyz)<cutR.w || dot(vP,cutL.xyz)<cutL.w) discard;
  if(fade < .999 && ign(gl_FragCoord.xy+seed) > fade) discard;
  vec3 N = normalize(vN), V = normalize(eye-vP);
#ifdef DBL
  if(dot(N,V)<0.) N=-N;
#endif
  float a = 6.2831853*ign(gl_FragCoord.xy + 5.588*seed);
  vec3 alb = stock, thru = stock; float tr = trans, gl = gloss;
  vec4 fb = texture2D(tFibre, (vSide>1.5 ? vP.xz : vO.AX)*FTILE);
  vec4 fb2 = texture2D(tFibre, (vSide>1.5 ? vP.xz : vO.AX.yx)*FTILE*.37+.31);
  vec3 emi = vec3(0.);
#if KIND == 0
  if(vSide<1.5){
    vec2 uvm = vUv+shift;
    vec4 m = hasMap>.5 ? texture2D(map,uvm) : vec4(1.,1.,1.,0.);
    
#ifdef CUTOUT
    if(m.a<.6) discard;
#endif
    vec3 front = mix(stock, m.rgb, m.a), back = stock;
    if(hasB>.5){ vec4 b = texture2D(mapB, vec2(1.-vUv.x,vUv.y)); back = mix(stock,b.rgb,b.a); }
    if(vSide>.5){
      vec3 t0=front; 
      if(hasB>.5){ vec4 b = texture2D(mapB,vUv); back = mix(stock,b.rgb,b.a); vec4 f = texture2D(map,vec2(1.-vUv.x,vUv.y)); front = mix(stock,f.rgb,f.a); t0 = front; front = back; back = t0; }
      else { back = front; front = stock; }
    }
    alb = front; thru = front*mix(vec3(1.),back,.75);
    alb *= mix(vec3(1.), back/max(stock,vec3(.05)), .035*step(.01,trans));
    float ink = clamp(1.-dot(front,vec3(.33))/max(dot(stock,vec3(.33)),.05),0.,1.);
    alb = mix(alb, stock, ink*grain*smoothstep(.62,.98,fb.b));
    alb *= 1.+grain*(fb.a-.5)*.2+grain*(fb2.a-.5)*.16;
    emi = front*glow;
  } else { alb = core*(.82+.3*fb.a); tr = 0.; gl = 0.; }
  vec3 up = abs(N.y)>.9 ? vec3(1.,0.,0.) : vec3(0.,1.,0.); vec3 T = normalize(cross(up,N)), B = cross(N,T);
  N = normalize(N + (T*(fb.r-.5)+B*(fb.g-.5))*grain*.8 + (T*(fb2.r-.5)+B*(fb2.g-.5))*grain*.4);
#elif KIND == 1
  // desk: dyed linen stretched over board
  vec2 q = vP.xz*92.; float wob = (fb2.a-.5)*1.6; q += wob*.35;
  vec2 c = floor(q); vec2 f = fract(q)-.5; float over = mod(c.x+c.y,2.);
  float th = over>.5 ? cos(f.x*3.14159)*(.75+.25*cos(f.y*6.283)) : cos(f.y*3.14159)*(.75+.25*cos(f.x*6.283));
  float fwx = fwidth(q.x)+fwidth(q.y); float det = clamp(1.4-fwx*1.1,0.,1.);
  float slub = texture2D(tFibre, vec2(vP.x*.09, vP.z*1.7)).a + texture2D(tFibre, vec2(vP.z*.09+.4, vP.x*1.7)).a - 1.;
  alb = stock*(mix(.88,.7+.4*th,det))*(1.+slub*.34+(fb2.a-.5)*.3);
  vec2 dn = over>.5 ? vec2(sin(f.x*3.14159),0.) : vec2(0.,sin(f.y*3.14159));
  N = normalize(vec3(dn.x*.3*det,1.,dn.y*.3*det));
#elif KIND == 2
  // metal
  vec3 R = reflect(-V,N); R = normalize(R+(fb.rgb-.5)*.06); float az = atan(R.z,R.x);
  float band = smoothstep(.1,.75,sin(az*2.+.9))*.8 + smoothstep(.55,.95,sin(az*5.+2.2))*.45; vec3 e = envm(R)*.55 + (ambient*3.2+keyCol*.42)*band*smoothstep(-.5,.3,R.y) + ambient*.35;
  float fr = pow(1.-max(dot(N,V),0.),4.);
  emi = e*mix(stock,vec3(1.),fr); alb = stock*.05;
#elif KIND == 3
  // red thread: a two-ply twist
  float tw = sin(vUv.x*TWIST + vUv.y*6.283); alb = stock*(.86+.2*tw)*(.85+.3*fb.a);
  float pl = exp(-pow((fract(vUv.x-pulse)-.5)*26.,2.)); emi = glow*pl*vec3(1.,.62,.2);
#elif KIND == 4
  // page block, seen from the side
  float ln = fract(vUv.y*30.); alb = stock*(.66+.34*smoothstep(.0,.35,ln)*smoothstep(1.,.75,ln)+.12*(fb2.a-.5));
#endif
  vec3 L = keyPos-vP; float dl = length(L); L/=dl;
  float ndl = dot(N,L); vec2 suv;
  float vis = keyVis(vP+L*.013, a, suv);
  float fall = spot>.001 ? mix(1., 13./(dl*dl)*1.0, spot) : 1.;
  if(spot>.001){ float cd = dot(-L, normalize(keyAim-keyPos)); fall *= mix(1., smoothstep(.62,.93,cd), spot); }
  float gb = mix(1., texture2D(tGobo, suv).r, gobo);
  vec3 key = keyCol*vis*fall*gb;
  vec3 col = alb*key*max(ndl,0.);
  vec3 warm = vec3(1.,.80,.55);
  col += thru*warm*key*tr*smoothstep(0.,.9,-ndl)*.9;
  for(int i=0;i<4;i++){
    float d = dot(N,skyDir[i]); 
    float v = skyVis(i, vP+skyDir[i]*.014, a);
    col += (alb*max(d,0.) + thru*warm*tr*.6*max(-d,0.))*skyCol[i]*v*.5;
  }
  col += alb*ambient*(.55+.45*N.y);
  vec3 pd = pool.xyz-vP; col += alb*vec3(1.,.86,.62)*pool.w*max(dot(N,normalize(pd)),0.)/(.12+dot(pd,pd));
  if(gl>0.){
    vec3 H = normalize(L+V); float nh=max(dot(N,H),0.);
    float fr = .04+.96*pow(1.-max(dot(N,V),0.),5.);
    col += key*(pow(nh,mix(18.,160.,gl))*gl*1.4)*step(0.,ndl) + envm(reflect(-V,N))*fr*gl*.8;
  }
  gl_FragColor = vec4(col+emi,1.);
}`;

const NOCUT = { value: new THREE.Vector4(0, 0, 0, -1) };
const mats = [];
let quality = { BLOCK: 8, FILT: 14, SKYT: 4 };
export function material(o = {}) {
  const v = (x) => ({ value: x });
  const col = (c) => new THREE.Color(c);
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    defines: { KIND: o.kind ?? 0, FTILE: (o.ftile ?? 1.9).toFixed(2), TWIST: (o.twist ?? 300).toFixed(1), SKYR: "0.02", AX: o.ax ?? "xy", ...(o.double ? { DBL: 1 } : {}), ...(o.cutout ? { CUTOUT: 1 } : {}), ...quality },
    uniforms: {
      ...G,
      map: v(o.map ?? null), mapB: v(o.mapB ?? null),
      hasMap: v(o.map ? 1 : 0), hasB: v(o.mapB ? 1 : 0),
      stock: v(col(o.stock ?? "#f6efdf")), core: v(col(o.core ?? "#fffaf0")),
      trans: v(o.trans ?? 0.3), gloss: v(o.gloss ?? 0), glow: v(o.glow ?? 0),
      grain: v(o.grain ?? 1), pulse: v(0), fade: v(1), shift: v(new THREE.Vector2()), cutR: NOCUT, cutL: NOCUT,
    },
  });
  mats.push(m);
  return m;
}
function setQuality(q) {
  quality = q;
  for (const m of mats) { Object.assign(m.defines, q); m.needsUpdate = true; }
}

function fibreTexture() {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "#808080"; x.fillRect(0, 0, S, S);
  let sd = 7; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5200; i++) {
    const l = 6 + R() * 34, px = R() * S, py = R() * S, a = R() * 6.28, b = a + (R() - 0.5) * 1.8, g = R() < 0.5 ? 255 : 0;
    x.strokeStyle = `rgba(${g},${g},${g},${0.04 + R() * 0.13})`; x.lineWidth = 0.6 + R() * 1.5;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (px + ox < -50 || px + ox > S + 50 || py + oy < -50 || py + oy > S + 50) continue;
      x.beginPath(); x.moveTo(px + ox, py + oy);
      x.quadraticCurveTo(px + ox + Math.cos(a) * l * 0.5, py + oy + Math.sin(a) * l * 0.5, px + ox + Math.cos(b) * l, py + oy + Math.sin(b) * l); x.stroke();
    }
  }
  const h = x.getImageData(0, 0, S, S).data, out = new Uint8Array(S * S * 4), at = (i, j) => h[(((j + S) % S) * S + ((i + S) % S)) * 4];
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = (j * S + i) * 4;
    out[k] = Math.max(0, Math.min(255, 128 + (at(i - 1, j) - at(i + 1, j)) * 1.5));
    out[k + 1] = Math.max(0, Math.min(255, 128 + (at(i, j - 1) - at(i, j + 1)) * 1.5));
    out[k + 2] = R() * 255 * 0.55 + at(i, j) * 0.45;
    out[k + 3] = Math.max(0, Math.min(255, 128 + (at(i, j) - 128) * 1.6));
  }
  const t = new THREE.DataTexture(out, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// Window bars with a rain tree outside: what the sun prints on the desk.
function goboTexture() {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d");
  x.fillStyle = "#808080"; x.fillRect(0, 0, S, S);
  x.save(); x.translate(S * 0.5, S * 0.44); x.rotate(-0.22); x.fillStyle = "#fff";
  for (let i = -2; i < 2; i++) for (let j = -1; j < 1; j++) x.fillRect(i * 128 + 9, j * 236 + 9, 110, 218);
  x.restore();
  let sd = 11; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  x.fillStyle = "rgba(110,110,110,.55)"; 
  for (let b = 0; b < 9; b++) {
    let px = S * (0.55 + R() * 0.5), py = -20 + R() * 90, a = 1.9 + R() * 1.1;
    for (let i = 0; i < 26; i++) {
      px += Math.cos(a) * 9; py += Math.sin(a) * 9; a += (R() - 0.45) * 0.25;
      for (const s of [-1, 1]) { x.beginPath(); x.ellipse(px + Math.cos(a + s) * 9, py + Math.sin(a + s) * 9, 9, 3.6, a + s, 0, 7); x.fill(); }
    }
  }
  const s = document.createElement("canvas"); s.width = s.height = 128; const y = s.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(c, 0, 0, 128, 128);
  const z = document.createElement("canvas"); z.width = z.height = 256; const w = z.getContext("2d");
  w.globalAlpha = 1; for (let i = 0; i < 24; i++) { w.globalAlpha = 1 / (i + 1); const an = i * 2.4, r = 3.4 * Math.sqrt(i / 24); w.drawImage(s, Math.cos(an) * r, Math.sin(an) * r, 256, 256); }
  const t = new THREE.CanvasTexture(z); t.colorSpace = THREE.NoColorSpace; return t;
}

const FS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }`;
export class Studio {
  constructor(canvas, { phone, soft }) {
    this.phone = phone;
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false }));
    r.autoClear = false; r.info.autoReset = false;
    if (!r.capabilities.isWebGL2 || !r.extensions.has("EXT_color_buffer_float") && !r.extensions.has("EXT_color_buffer_half_float")) throw new Error("no float targets");
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.cam = new THREE.PerspectiveCamera(22, 1, 1, 60);
    this.keyCam = new THREE.PerspectiveCamera(60, 1, 1, 12);
    this.skyCam = new THREE.OrthographicCamera(-2.7, 2.7, 2.7, -2.7, 0.1, 9);
    const depthRT = (s) => { const t = new THREE.WebGLRenderTarget(s, s, { depthTexture: new THREE.DepthTexture(s, s, THREE.UnsignedIntType), generateMipmaps: false }); t.texture.minFilter = t.texture.magFilter = THREE.NearestFilter; return t; };
    this.keyRT = depthRT(phone ? 1536 : 2048); this.skyRT = depthRT(phone ? 1024 : 1536);
    G.tKey.value = this.keyRT.depthTexture; G.tSky.value = this.skyRT.depthTexture;
    G.tFibre.value = fibreTexture(); G.tGobo.value = goboTexture();
    this.depthMat = new THREE.ShaderMaterial({ colorWrite: false, side: THREE.DoubleSide, uniforms: { cutR: { value: NOCUT.value }, cutL: { value: NOCUT.value } }, vertexShader: "varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }", fragmentShader: "varying vec3 vP; uniform vec4 cutR, cutL; void main(){ if(dot(vP,cutR.xyz)<cutR.w || dot(vP,cutL.xyz)<cutL.w) discard; gl_FragColor = vec4(1.); }" });

    this.lightSize = 0.42; this.scale = 1; this.n = 0; this.k = 0; this.slow = 0; this.fast = 0;
    this.msaa = soft ? 0 : 4;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.accMat = new THREE.ShaderMaterial({ vertexShader: FS, depthTest: false, depthWrite: false, uniforms: { a: { value: null }, b: { value: null }, w: { value: 1 } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D a,b; uniform float w; void main(){ gl_FragColor = mix(texture2D(a,vUv), min(texture2D(b,vUv),vec4(24.)), w); }` });
    this.outMat = new THREE.ShaderMaterial({ vertexShader: FS, depthTest: false, depthWrite: false,
      uniforms: { a: { value: null }, b: { value: null }, k: { value: 0 }, t: { value: 0 }, ex: { value: 1 }, warm: { value: 0 }, shade: { value: new THREE.Vector4(0.5, 0.5, 1, 1) }, asp: { value: 1 }, open: { value: 1 } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D a,b; uniform float k,t,ex,warm,asp,open; uniform vec4 shade;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453); }
      vec3 tm(vec3 x){ x = max(x,0.); vec3 y = x*(1.+x/9.)/(1.+x*.62); return y; }
      void main(){
        vec3 c = mix(texture2D(a,vUv).rgb, texture2D(b,vUv).rgb, k)*ex;
        c *= mix(1., smoothstep(shade.x, shade.y, vUv.x), shade.z)*mix(1., smoothstep(-.12,.42,vUv.y), shade.w);
        vec2 q = (vUv-.5)*vec2(min(asp,1.4),1.); c *= 1.-.42*smoothstep(.34,.98,length(q));
        c = tm(c); float l = dot(c,vec3(.2126,.7152,.0722));
        c = mix(vec3(l),c,1.08); c = mix(c*vec3(.95,.985,1.07), c*vec3(1.03,1.,.945), smoothstep(.02,.5,l));
        c = clamp(c,0.,1.); c = mix(c, c*c*(3.-2.*c), .28);
        c = mix(12.92*c, 1.055*pow(c,vec3(1./2.4))-.055, step(.0031308,c));
        c += (h(gl_FragCoord.xy)-.5)*.018;
        gl_FragColor = vec4(c*open,1.);
      }` });
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, this.phone ? 1.5 : 2);
    this.r.setPixelRatio(dpr); this.r.setSize(w, h, false);
    const W = Math.max(2, Math.round(w * dpr * this.scale)), H = Math.max(2, Math.round(h * dpr * this.scale));
    for (const t of ["rt", "a0", "a1"]) this[t]?.dispose();
    const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true, samples: this.msaa });
    this.a0 = new THREE.WebGLRenderTarget(W, H, o); this.a1 = new THREE.WebGLRenderTarget(W, H, o);
    this.cam.aspect = w / h; this.W = W; this.H = H; this.n = 0; this.k = 0;
    this.outMat.uniforms.asp.value = w / h;
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.quad, this.ocam); }
  halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
  // still: nothing moved since last frame. live: something small keeps moving (fans), so converge but keep going.
  frame(dt, still, live) {
    const r = this.r, sc = this.scene, i = still ? ++this.n : (this.n = 0);
    const cap = this.phone ? 40 : 64;
    if (still && !live && i > cap) { if (i === cap + 1) return; this.n = cap + 1; return; }
    const hx = this.halton(i, 2), hy = this.halton(i, 3), hz = this.halton(i, 5), hw = this.halton(i, 7);
    G.seed.value = still ? i % 64 : 0;
    // key light: a disc, sampled over the exposure
    const kc = this.keyCam, L = this.light; const ra = Math.sqrt(hx) * this.lightSize * 0.5 * (still ? 1 : 0), th = hy * 6.2831;
    kc.position.copy(L.pos); kc.fov = L.fov; kc.near = L.near; kc.far = L.far; kc.up.set(0, 0, -1); kc.lookAt(L.aim); kc.updateMatrixWorld();
    kc.translateX(Math.cos(th) * ra); kc.translateY(Math.sin(th) * ra); kc.updateProjectionMatrix(); kc.updateMatrixWorld();
    G.keyPos.value.copy(kc.position); G.keyAim.value.copy(L.aim);
    G.keyNF.value.set(kc.near, kc.far, Math.tan((kc.fov * Math.PI) / 360), this.lightSize * (still ? 0.45 : 1));
    G.keyMat.value.multiplyMatrices(kc.projectionMatrix, kc.matrixWorldInverse);
    sc.updateMatrixWorld(); sc.matrixWorldAutoUpdate = false;
    const hid = [], dm = this.depthMat; sc.traverse((o) => { if (o.isMesh && !o.userData.hook) { o.userData.hook = true; o.onBeforeRender = (r1, s1, c1, g1, m) => { if (m === dm) { const c = o.userData.cut; m.uniforms.cutR.value = c ? c.cutR.value : NOCUT.value; m.uniforms.cutL.value = c ? c.cutL.value : NOCUT.value; m.uniformsNeedUpdate = true; } }; } if (o.userData.noShadow && o.visible) { o.visible = false; hid.push(o); } });
    sc.overrideMaterial = this.depthMat;
    r.setRenderTarget(this.keyRT); r.clear(); r.render(sc, kc);
    r.setRenderTarget(this.skyRT); r.clear();
    const S = this.skyRT.width / 2, k2 = this.skyCam;
    for (let s = 0; s < 4; s++) {
      const az = (s + (still ? hz : 0.5)) * 1.5708 + 0.3, y = still ? 0.12 + 0.86 * ((hw + s * 0.25) % 1) : [0.62, 0.45, 0.55, 0.5][s], q = Math.sqrt(1 - y * y);
      const d = G.skyDir.value[s].set(Math.cos(az) * q, y, Math.sin(az) * q);
      k2.position.copy(d).multiplyScalar(4.5); k2.up.set(0, 0, -1); k2.lookAt(0, 0.1, 0); k2.updateMatrixWorld();
      G.skyMat.value[s].multiplyMatrices(k2.projectionMatrix, k2.matrixWorldInverse);
      G.skyCol.value[s].copy(L.sky).multiplyScalar(1 + 0.45 * d.dot(L.window));
      this.skyRT.viewport.set((s % 2) * S, (s >> 1) * S, S, S); r.setRenderTarget(this.skyRT); r.render(sc, k2);
    }
    sc.overrideMaterial = null; for (const o of hid) o.visible = true;
    // camera: subpixel and aperture jitter while exposing
    const c = this.cam, base = c.position.clone(), quat = c.quaternion.clone(), v = c.view;
    const off = this.viewOff || [0, 0];
    const jx = still ? hx - 0.5 : 0, jy = still ? hy - 0.5 : 0;
    c.setViewOffset(innerWidth, innerHeight, off[0] + (jx * innerWidth) / this.W, off[1] + (jy * innerHeight) / this.H, innerWidth, innerHeight);
    if (still && this.aperture) { const rr = Math.sqrt(hz) * this.aperture, tt = hw * 6.2831; c.translateX(Math.cos(tt) * rr); c.translateY(Math.sin(tt) * rr); c.lookAt(this.focus); }
    c.updateMatrixWorld(); G.eye.value.copy(c.position);
    r.setRenderTarget(this.rt); r.setClearColor(0x0b111c, 1); r.clear(); r.render(sc, c);
    c.position.copy(base); c.quaternion.copy(quat); c.updateMatrixWorld(); sc.matrixWorldAutoUpdate = true;
    if (still) {
      this.accMat.uniforms.a.value = this.a0.texture; this.accMat.uniforms.b.value = this.rt.texture;
      this.accMat.uniforms.w.value = Math.max(1 / i, live ? 1 / 14 : 0);
      this.pass(this.accMat, this.a1); [this.a0, this.a1] = [this.a1, this.a0];
      const f = Math.min(1, Math.max(0, (i - 5) / 14)); this.k = Math.max(this.k * 0.8, f * f * (3 - 2 * f));
      if (i === 1) { this.k = 0; }
    } else this.k = 0;
    // hold the last moving frame under the exposure until it is clean
    if (!still || !this.hold) { this.accMat.uniforms.a.value = this.rt.texture; this.accMat.uniforms.b.value = this.rt.texture; this.accMat.uniforms.w.value = 1; this.holdRT ||= null; if (!this.holdRT || this.holdRT.width !== this.W || this.holdRT.height !== this.H) { this.holdRT?.dispose(); this.holdRT = this.a0.clone(); } this.pass(this.accMat, this.holdRT); this.hold = true; }
    const u = this.outMat.uniforms; u.a.value = this.holdRT.texture; u.b.value = this.a0.texture; u.k.value = this.k; u.t.value = still && !live ? 1 : Math.random();
    this.pass(this.outMat, null); r.info.reset();
    if (!still) this.adapt(dt);
  }
  adapt(dt) {
    if (dt > 0.2) return;
    if (dt > 0.0215) { this.slow++; this.fast = 0; } else this.slow = Math.max(0, this.slow - 0.5);
    if (this.slow > 22) {
      this.slow = 0;
      if (quality.FILT > 9) setQuality({ BLOCK: 5, FILT: 8, SKYT: 2 });
      else if (this.scale > 0.6) { this.scale *= 0.84; this.resize(); }
      else if (this.msaa) { this.msaa = 0; this.resize(); }
    }
  }
}
export { THREE };
