import * as THREE from 'three';
import { TAU, Kit, box, clamp, damp, lerp, smooth, shift } from '../lib.js';

const frag = /* glsl */ `
varying vec2 vUv; uniform sampler2D uTex; uniform vec3 uC; uniform float uScan,uT,uGain;
void main(){
  vec2 uv=vec2(mix(.2855,.7145,vUv.x),vUv.y);
  float line=vUv.x*340.; float lx=(floor(line)+.5)/340.; vec2 q=vec2(mix(.2855,.7145,lx),vUv.y);
  vec3 s=mix(texture2D(uTex,uv).rgb,texture2D(uTex,q).rgb,.55); float v=dot(s,uC);
  float done=step(vUv.x,uScan); float head=exp(-abs(vUv.x-uScan)*90.)*step(uScan,.999)*step(.001,uScan);
  float tooth=1.-.20*smoothstep(.25,.5,abs(fract(line)-.5));
  float a=pow(v,1.12)*done*tooth*1.22+head*(.35+.65*v);
  // register marks, the kind etched on a camera tube
  vec2 g=vec2(vUv.x*4.,vUv.y*4.66); vec2 f=abs(fract(g)-.5); vec2 w=fwidth(g); float cross_=max(step(f.x,w.x*.7)*step(f.y,.045*1.),step(f.y,w.y*.7)*step(f.x,.045));
  a+=cross_*.28*done;
  gl_FragColor=vec4(uC*a*uGain,1.);
  #include <colorspace_fragment>
}`;

export default function mirzapur({ M, tex, envMap }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40); scene.environment = envMap; scene.environmentIntensity = 0.55;
  const sun = new THREE.DirectionalLight(0xfff2de, 4); sun.position.set(-4, 5, 2); scene.add(sun);
  const W = 2.15, H = 2.5, stack = new THREE.Group(); scene.add(stack);
  const plates = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((c, i) => {
    const g = new THREE.Group(), u = { uTex: { value: tex.mirzapur }, uC: { value: new THREE.Vector3(...c) }, uScan: { value: 0 }, uT: { value: 0 }, uGain: { value: 1 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: frag, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    // each filter sits in a machined holder, tinted like the glass it carries
    const k = new Kit(), t = 0.035, d = 0.05, tint = new THREE.MeshStandardMaterial({ color: new THREE.Color(...c.map((v) => 0.10 + v * 0.11)), metalness: 0.9, roughness: 0.36 });
    k.add(tint, box(W + t * 2, t, d, 0.006), { at: [0, H / 2 + t / 2, 0] }).add(tint, box(W + t * 2, t, d, 0.006), { at: [0, -H / 2 - t / 2, 0] }).add(tint, box(t, H, d, 0.006), { at: [W / 2 + t / 2, 0, 0] }).add(tint, box(t, H, d, 0.006), { at: [-W / 2 - t / 2, 0, 0] });
    g.add(m, k.build({ cast: false, receive: false })); stack.add(g); return { g, u };
  });
  let pull = 0, vx = 0, vy = 0, px = 0, py = 0, sx = null;
  return {
    scene, camera, grabs: true,
    update({ x, t, dt, aspect, ptr, portrait }) {
      const lock = smooth(-0.3, -0.03, x), leave = smooth(0.1, 0.5, x), apart = (1 - lock) + leave;
      // pull the three pictures apart by hand; they find each other again
      if (ptr.down && Math.abs(x) < 0.3) { sx = { x: ptr.sx, y: ptr.sy }; px = damp(px, clamp((ptr.tx - sx.x) * 1.6, -1, 1), 14, dt); py = damp(py, clamp((ptr.ty - sx.y) * 1.2, -1, 1), 14, dt); vx = vy = 0; }
      else { sx = null; const h = Math.min(dt, 0.033); vx += (-px * 90 - vx * 9) * h; vy += (-py * 90 - vy * 9) * h; px += vx * h; py += vy * h; }
      plates.forEach(({ g, u }, i) => {
        const k = i - 1; u.uScan.value = smooth(-0.5 + i * 0.09, -0.3 + i * 0.09, x) * 1.002; u.uT.value = t;
        g.position.set(k * (apart * 1.35 + px * 0.55), k * (apart * -0.16 + py * 0.4), k * (0.02 + apart * 0.9 + Math.hypot(px, py) * 0.6)); g.rotation.y = -k * apart * 0.2;
      });
      stack.rotation.set(0.03 - ptr.y * 0.05, -0.24 + ptr.x * 0.1, 0.012);
      camera.fov = portrait ? 34 : 28; camera.aspect = aspect; camera.position.set(0, 0, portrait ? 9.6 : 7.1 + leave * 2); camera.lookAt(0, 0, 0); shift(camera, portrait ? 0 : 0.34, portrait ? 0.30 : 0.0);
    },
  };
}
