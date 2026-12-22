import * as THREE from 'three';
import { canvas } from './lib.js';
import { NAME_PEAKS } from './name.js';

export const BANDS = 10, BAND_OUT = 0.95, BAND_IN = 0.44;
export const bandRadius = (i) => BAND_OUT - ((i + 0.5) / BANDS) * (BAND_OUT - BAND_IN);

const peaks = new THREE.DataTexture(new Uint8Array(NAME_PEAKS.map((p) => Math.round(Math.abs(p) * 255))), NAME_PEAKS.length, 1, THREE.RedFormat);
peaks.minFilter = peaks.magFilter = THREE.LinearFilter; peaks.wrapS = THREE.RepeatWrapping; peaks.needsUpdate = true;

const vert = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
varying vec2 vP; varying vec3 vW, vN, vX, vY;
void main(){
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vP=position.xy; vW=(modelMatrix*vec4(position,1.)).xyz;
  vX=normalize(modelMatrix[0].xyz); vY=normalize(modelMatrix[1].xyz); vN=normalize(modelMatrix[2].xyz);
}`;

const frag = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec2 vP; varying vec3 vW, vN, vX, vY;
uniform vec3 uSun, uEarthDir, uEarthC, uBoxDir, uBoxC; uniform float uSunI, uExp, uCur, uLines, uName, uAlpha;
uniform sampler2D uEtch, uPeaks, uPolar; uniform vec4 uPolarBox; uniform float uEtchR, uPolarOn, uReveal;
uniform vec3 uLamp, uLampC; uniform float uPlain, uBite, uRows; uniform vec4 uCut; uniform float uCutSoft; uniform float uHead, uStylus;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec3 env(vec3 d){
  float e=smoothstep(.05,.95,dot(d,uEarthDir));
  float b=dot(d,uBoxDir);
  return uEarthC*e + uBoxC*(smoothstep(.72,.96,b)+.07*smoothstep(.3,.9,b)) + vec3(.006);
}
float polar(vec2 q){ return (q.x<0.||q.x>1.||q.y<0.||q.y>1.)?0.:texture2D(uPolar,q).r; }
float ward(vec3 L,vec3 V,vec3 N,vec3 R,vec3 T,float at,float ar){
  vec3 H=normalize(L+V); float hn=max(dot(H,N),1e-3), ht=dot(H,T)/at, hr=dot(H,R)/ar;
  float nl=max(dot(N,L),0.), nv=max(dot(N,V),.04);
  return exp(-(ht*ht+hr*hr)/(hn*hn))*sqrt(nl/nv)/(12.566*at*ar)*step(0.,nl);
}
void main(){
  float r=length(vP); vec2 er=vP/max(r,1e-4); float ang=atan(vP.y,vP.x);
  vec3 N=normalize(vN), R=normalize(vX*er.x+vY*er.y), T=cross(N,R), V=normalize(cameraPosition-vW);
  if(dot(N,V)<0.) discard;
  float b=(${BAND_OUT.toFixed(3)}-r)/${(BAND_OUT - BAND_IN).toFixed(3)}*${BANDS}.;
  float inG=step(0.,b)*step(b,${BANDS}.)*step(uPlain,r); float fb=fract(b); float id=floor(b);
  float lw=min(.05+fwidth(b)*.8,.45); float land=1.-smoothstep(.0,lw,fb)*(1.-smoothstep(1.-lw,1.,fb));
  float grooves=inG*(1.-land);
  // cut depth: resolved groove walls up close, a wide radial spread from further away
  float load=n2(vec2(ang*7.+id*13.,id*3.1))*.6+n2(vec2(ang*42.,b*9.))*.4;
  float g=r*uLines, fw=fwidth(g), near=1.-smoothstep(.18,.62,fw);
  float wig=near*(n2(vec2(ang*220.,id))-.5)*.7;
  float slope=cos((g+wig)*6.2832)*near*grooves*.42;
  float spread=mix(.055,mix(.52+.2*load,.13,near),grooves);
  float along=mix(.055,.028+.018*load,grooves);
  float matte=0.; vec3 tilt=vec3(0.);
  // the outer groove: a real recording of a name
  float nb=1.-abs(fb-.5)*2.; float nameOn=uName*inG*step(id,.5);
  if(nameOn>.5){
    float a=fract((ang-uStylus)/6.2832+1.); float pk=sqrt(texture2D(uPeaks,vec2(a,.5)).r)*.95+.03; float d=abs(fb-.5)*2.;
    float bar=abs(fract(a*360.)-.5)*2.; float aw=fwidth(a*360.); float bars=mix(smoothstep(.72,.5,bar),.62,smoothstep(.3,.9,aw));
    float w=smoothstep(pk+.05,pk-.05,d)*bars; matte+=w; spread=mix(.07,.3,w); slope*=0.;
  }
  if(uEtchR>0.&&r<uEtchR){
    vec2 q=vP/uEtchR*.5+.5; float e=1.6/1024.; float c=texture2D(uEtch,q).r;
    float hx=texture2D(uEtch,q+vec2(e,0)).r-texture2D(uEtch,q-vec2(e,0)).r, hy=texture2D(uEtch,q+vec2(0,e)).r-texture2D(uEtch,q-vec2(0,e)).r;
    tilt+=(vX*hx+vY*hy)*.7; matte+=c; spread=mix(spread,.3,c);
  }
  if(uPolarOn>.5){
    vec2 q=vec2((uPolarBox.y-ang)/(uPolarBox.y-uPolarBox.x),(r-uPolarBox.z)/(uPolarBox.w-uPolarBox.z)); vec2 e=vec2(1.3/2048.);
    float cut=(floor((1.-q.y)*uRows)+q.x)/uRows<uReveal?1.:0.; float c=polar(q)*cut;
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
      float hx=polar(q+vec2(e.x,0))-polar(q-vec2(e.x,0)), hy=polar(q+vec2(0,e.y))-polar(q-vec2(0,e.y));
      tilt+=(-T*hx*sign(uPolarBox.y-uPolarBox.x)+R*hy*sign(uPolarBox.w-uPolarBox.z))*uBite*cut; float k=smoothstep(.05,.4,c); matte+=k*.9; slope*=1.-k; spread=mix(spread,.34,k); along=mix(along,.2,k);
    }
  }
  vec3 Ng=normalize(N+R*slope+tilt);
  float rough=n2(vP*90.)*.5+n2(vP*340.)*.5;
  vec3 gold=mix(vec3(1.,.60,.17),vec3(1.,.70,.27),rough*.6+.2);
  float sh=getShadowMask();
  float nl=max(dot(Ng,uSun),0.);
  float s=ward(uSun,V,Ng,R,T,along,spread);
  vec3 c=gold*uSunI*(min(s,26.)*.42+nl*(.035+matte*.17))*sh;
  // sky and craft, smeared across the groove walls
  vec3 e=vec3(0.); float wsum=0.;
  for(int i=-3;i<=3;i++){ float k=float(i)/3.; float w=exp(-k*k*1.6); vec3 nn=normalize(Ng+R*k*spread*1.1+T*(k*.02)); e+=env(reflect(-V,nn))*w; wsum+=w; }
  c+=gold*e/wsum*(1.-.45*land*inG)*(.8+.35*load*grooves)*(1.-.35*matte);
  // the hard edge of the craft's own shadow
  c*=mix(.018,1.,smoothstep(-uCutSoft,uCutSoft,dot(vW,uCut.xyz)+uCut.w));
  // stylus lamp
  if(uLampC.r>0.){ vec3 l=uLamp-vW; float d2=dot(l,l); l=normalize(l); float at=1./(1.+d2*uHead); c+=gold*uLampC*at*(max(dot(Ng,l),0.)*(.10+.5*matte)+min(ward(l,V,Ng,R,T,.10,.4),9.)*.35); }
  float cur=smoothstep(.75,.25,abs(b-uCur-.5)); c+=vec3(1.,.62,.22)*cur*inG*.05*step(0.,uCur);
  c*=mix(1.,.32,smoothstep(.9965,1.,r)*0.+land*inG*.7);
  c*=mix(.9,1.06,rough);
  gl_FragColor=vec4(c*uExp,uAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function goldMaterial(over = {}) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, {
    uSun: { value: new THREE.Vector3(0, 0, 1) }, uSunI: { value: 3 }, uEarthDir: { value: new THREE.Vector3(0, -1, 0) }, uEarthC: { value: new THREE.Color(0.16, 0.17, 0.2) },
    uBoxDir: { value: new THREE.Vector3(-0.6, 0.5, 0.6).normalize() }, uBoxC: { value: new THREE.Color(1.0, 0.95, 0.86) }, uExp: { value: 1 }, uCur: { value: -9 }, uLines: { value: 420 }, uName: { value: 1 }, uAlpha: { value: 1 },
    uEtchR: { value: 0 }, uPolarOn: { value: 0 }, uPolarBox: { value: new THREE.Vector4(-0.5, 0.5, 0.5, 0.9) }, uReveal: { value: 2 }, uLamp: { value: new THREE.Vector3() }, uLampC: { value: new THREE.Color(0, 0, 0) }, uHead: { value: 60 }, uCut: { value: new THREE.Vector4(0, 0, 0, 1) }, uCutSoft: { value: 0.05 }, uPlain: { value: 0 }, uBite: { value: 0.8 }, uRows: { value: 1 }, uStylus: { value: -0.62 },
  }]);
  u.uPeaks = { value: peaks }; u.uEtch = { value: null }; u.uPolar = { value: null };
  for (const k in over) u[k].value = over[k];
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, lights: true });
}

export function etchTexture(c) {
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t;
}

const FACE = '"National Park", sans-serif';
function around(g, text, cx, cy, r, mid, size, weight = 500, inward = false) {
  g.font = `${weight} ${size}px ${FACE}`; const w = [...text].map((ch) => g.measureText(ch).width + size * 0.09); const total = w.reduce((a, b) => a + b, 0);
  let a = mid - ((inward ? -1 : 1) * total) / 2 / r;
  [...text].forEach((ch, i) => { const d = w[i] / r; a += ((inward ? -1 : 1) * d) / 2; g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + (inward ? -Math.PI / 2 : Math.PI / 2)); g.fillText(ch, 0, 0); g.restore(); a += ((inward ? -1 : 1) * d) / 2; });
}
/** The plate in the middle. Cut like the original: plain routed capitals are avoided, everything else is period. */
export function labelCanvas(side) {
  return canvas(1024, 1024, (g, W) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, W); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const c = W / 2, ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); };
    ring(488, 4); ring(470, 2); ring(104, 3);
    if (side === 'A') {
      around(g, 'Pranav', c, c, 372, -Math.PI / 2, 116, 500);
      around(g, 'Bengaluru, India', c, c, 398, Math.PI / 2, 54, 500, true);
    } else {
      around(g, 'Things you can clone', c, c, 380, -Math.PI / 2, 76, 500);
      around(g, 'github.com/thecmdrunner', c, c, 398, Math.PI / 2, 50, 500, true);
    }
    g.font = `500 58px ${FACE}`; g.fillText(`Side ${side}`, c, c - 208);
    // the sun on one side, this record on the other
    g.lineWidth = 4; g.beginPath(); g.arc(c - 236, c + 60, 34, 0, 7); g.stroke(); g.beginPath(); g.arc(c - 236, c + 60, 6, 0, 7); g.fill();
    g.beginPath(); g.moveTo(c - 196, c + 60); g.lineTo(c - 120, c + 60); g.moveTo(c + 120, c + 60); g.lineTo(c + 262, c + 60); g.stroke();
    for (let i = 0; i < 10; i++) { const x = c + 132 + i * 14; g.beginPath(); g.moveTo(x, c + 60); g.lineTo(x, c + (i % 5 ? 46 : 34)); g.stroke(); }
  });
}
export const discGeometry = (hole = 0.045) => new THREE.RingGeometry(hole, 1, 220, 1);
