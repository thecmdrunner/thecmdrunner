import * as THREE from 'three';
import { TAU, canvas, clamp, damp, lerp, smooth, shift } from '../lib.js';
import { goldMaterial, etchTexture, labelCanvas } from '../record.js';
import { latLon } from '../earth.js';

const R0 = 0.415, R1 = 0.60, S = 10;
// Voyager's makers scratched a line by hand in the run-out groove. So did I.
const hand = (small) => canvas(small ? 2048 : 4096, 1200, (g, W, H) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = small ? 5 : 9; g.lineJoin = 'round';
  const lines = small ? ['Prod is fine,', 'trust me.'] : ['Prod is fine, trust me.'], row = H / lines.length;
  lines.forEach((line, i) => { g.font = '1000px "Reenie Beanie", cursive'; const size = Math.min(row * 1.02, (1000 * W * 0.92) / g.measureText(line).width); g.font = `${size}px "Reenie Beanie", cursive`; g.fillText(line, W / 2, row * (i + 0.5)); g.strokeText(line, W / 2, row * (i + 0.5)); });
});

const skyFrag = /* glsl */ `
varying vec2 vN; uniform float uAsp,uT,uLit; uniform vec2 uDot; uniform float uPort;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 p=vec2(vN.x*uAsp,vN.y)-uDot*vec2(uAsp,1.); float c=cos(.42),s=sin(.42); vec2 q=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);
  // sunlight scattered in the lens, falling in bands across the frame
  float a=exp(-pow(q.x/.085,2.))*.95, b=exp(-pow((q.x-.62)/.16,2.))*.55, d=exp(-pow((q.x+.66)/.24,2.))*.34, e=exp(-pow((q.x-1.25)/.2,2.))*.3;
  float len=smoothstep(-2.4,.9,q.y);
  vec3 col=(vec3(.60,.42,.27)*a+vec3(.34,.38,.24)*b+vec3(.27,.30,.36)*d+vec3(.42,.28,.20)*e)*len*.22;
  float g=h(floor(gl_FragCoord.xy)+floor(uT*8.)); col*=.86+.28*g; col+=(g-.5)*.004;
  float r=length(p); float px=fwidth(p.y); col+=vec3(.62,.80,1.)*(smoothstep(px*2.3,px*.8,r)*(.85+.25*uLit)+exp(-r*r/(px*px*50.))*.35);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`;

export default function write({ M, tex, ctxSmall = innerWidth < 761 }) {
  const scene = new THREE.Scene(), bg = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  const su = { uAsp: { value: 1 }, uT: { value: 0 }, uLit: { value: 0 }, uDot: { value: new THREE.Vector2() }, uPort: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: su, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vN; void main(){vN=position.xy;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: skyFrag })); sky.frustumCulled = false; bg.add(sky);
  const A = ctxSmall ? 0.33 : 0.60, rows = ctxSmall ? 2 : 1;
  const t0 = etchTexture(hand(ctxSmall)); t0.anisotropy = 16;
  const mat = goldMaterial({ uEtch: etchTexture(labelCanvas('A')), uEtchR: 0.405, uLines: 520, uName: 0, uPolar: t0, uPolarOn: 1, uPlain: 0.61, uSunI: 2.7, uHead: 1.6, uBite: 1.9, uRows: rows });
  mat.uniforms.uPolarBox.value.set(TAU / 4 - A, TAU / 4 + A, R0, R1); mat.uniforms.uSun.value.set(0.80, 0.56, 0.17).normalize(); mat.uniforms.uBoxDir.value.set(-0.2, 0.86, 0.36).normalize(); mat.uniforms.uBoxC.value.setRGB(0.24, 0.21, 0.17); mat.uniforms.uEarthC.value.setRGB(0.03, 0.03, 0.035); mat.uniforms.uCutSoft.value = 0.12;
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.045, 1, 512, 1), mat); disc.scale.set(S, S, 1); scene.add(disc);
  let written = 0, st = {};
  return {
    scene, camera, bg,
    update({ x, t, dt, aspect, ptr, portrait, calm }) {
      const here = Math.abs(x) < 0.12; written = calm ? 1.2 : here ? Math.min(1.2, written + dt / 3.4) : damp(written, 0, 3, dt);
      disc.rotation.z = -x * 1.1 + (portrait ? 0.02 : 0.06); camera.up.set(0, 0, 1); camera.aspect = aspect; const a = 1 - smooth(-0.5, 0, x);
      if (portrait) { camera.fov = 52; camera.position.set(0.12, -2.1, 5.9 + a * 2.5); camera.lookAt(0.22, 7.4, 0); shift(camera, 0, -0.34); }
      else { camera.fov = 42; camera.position.set(0.12, -0.5, 3.6 + a * 2.5); camera.lookAt(0.12, 8, -0.4); shift(camera, 0, aspect > 2 ? -0.42 : -0.10); }
      const w = clamp(written), row = Math.min(rows - 1, Math.floor(w * rows)), e = lerp(0.04, 0.97, w * rows - row); mat.uniforms.uReveal.value = written >= 1 ? 2 : (row + e) / rows; const ang = TAU / 4 + A - e * 2 * A + disc.rotation.z, r = lerp(R1, R0, (row + 0.5) / rows) * S, k = smooth(0, 0.06, written);
      // once the line is cut, the lamp keeps passing over it
      const rest = smooth(1, 1.2, written), sweep = TAU / 4 + (calm ? 0.1 : Math.sin(t * 0.35)) * A * 0.75 + disc.rotation.z, la = lerp(ang, sweep, rest), lr = lerp(r, (R0 + R1) / 2 * S, rest);
      mat.uniforms.uLamp.value.set(Math.cos(la) * lr, Math.sin(la) * lr, lerp(0.3, 0.9, rest)); mat.uniforms.uLampC.value.setRGB(6 * k, 4.2 * k, 2.3 * k);
      mat.uniforms.uCut.value.set(0.55, 0.83, 0, portrait ? -0.6 : -0.1);
      su.uAsp.value = aspect; su.uT.value = calm ? 0 : t; su.uPort.value = portrait ? 1 : 0; st.dx = portrait ? -0.12 : 0.34; st.dy = portrait ? 0.17 : 0.40; su.uDot.value.set(st.dx, st.dy); su.uLit.value = Math.sin(t * 2) * 0.5 + 0.5; st.o = smooth(0.3, 0.05, Math.abs(x));
    },
    pins({ setPin, clock, portrait }) { setPin('home', '', st.dx, st.dy, `Bengaluru, ${clock}`, st.o); },
  };
}
