import * as THREE from 'three';
import { TAU, Kit, box, cyl, canvasTex, clamp, lerp, smooth, shift } from '../lib.js';
import { starField } from '../stars.js';

const AZ = 1.12, UP = 0.56, DOWN = 0.62; // how far the visor wraps, in radians
const edgeAt = (a) => { const c = Math.cos(a), s = Math.sin(a), n = 2.9, k = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n); return [c * k * AZ, s * k * (s > 0 ? UP : DOWN) - 0.02]; };
const onSphere = (az, el, r) => new THREE.Vector3(Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r);

const visorFrag = /* glsl */ `
varying vec3 vN,vW; uniform sampler2D uPic; uniform vec3 uSun; uniform float uAim,uUp;
float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
void main(){
  vec3 N=normalize(vN),V=normalize(cameraPosition-vW),R=reflect(-V,N);
  float az=atan(R.x,R.z)+uAim, el=asin(clamp(R.y,-1.,1.))+uUp;
  vec2 q=vec2(az/2.9+.5,el/1.62+.5);
  vec3 c=vec3(0.);
  vec2 e=smoothstep(vec2(0.),vec2(.05,.03),q)*smoothstep(vec2(1.),vec2(.95,.97),q);
  vec3 pic=pow(texture2D(uPic,q).rgb,vec3(2.2)); float l=dot(pic,vec3(.3,.59,.11));
  c+=mix(vec3(l)*vec3(1.35,.80,.30),pic*vec3(1.35,.92,.55),.42)*2.6*e.x*e.y;
  vec2 g=vec2(az,el)*34.; vec2 i=floor(g); float s=h(i); vec2 f=fract(g)-.5-(vec2(h(i+3.),h(i+7.))-.5)*.6; c+=vec3(1.,.8,.5)*step(.93,s)*smoothstep(.10,.0,length(f))*.7*(1.-e.x*e.y);
  float sd=max(dot(R,uSun),0.); c+=vec3(1.,.86,.6)*(smoothstep(.9988,.9996,sd)*30.+pow(sd,420.)*3.+pow(sd,30.)*.16);
  float fr=pow(1.-max(dot(N,V),0.),3.); c+=vec3(.55,.33,.10)*(.05+fr*.5)*(.35+.65*smoothstep(-.4,.6,dot(N,uSun)));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export default function copverse({ M, tex, envMap }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60); scene.environment = envMap; scene.environmentIntensity = 0.16;
  const stars = starField(tex.stars, { size: 1.5, gain: 0.8 }); stars.rotation.set(0.5, 2.1, 0.3); scene.add(stars);
  const sunDir = new THREE.Vector3(0.80, 0.52, 0.28).normalize(), sun = new THREE.DirectionalLight(0xfff3e2, 6.2); sun.position.copy(sunDir).multiplyScalar(8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 16 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9fb4d0, 0.5); rim.position.set(-5, 1.5, -3); scene.add(rim);
  const head = new THREE.Group(), body = new THREE.Group(); scene.add(body); body.add(head);

  const u = { uPic: { value: tex.copverse }, uSun: { value: sunDir }, uAim: { value: 0 }, uUp: { value: 0 } };
  const visor = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vN,vW; void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: visorFrag })); visor.scale.set(1, 1.02, 1); head.add(visor);
  // shell with the opening cut out of it
  const mask = canvasTex(2048, 1024, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000'; g.beginPath(); for (let i = 0; i <= 200; i++) { const [a, e] = edgeAt((i / 200) * TAU); g.lineTo((0.25 + a / TAU) * W, (0.5 - e / Math.PI) * H); } g.fill(); }, false);
  const cloth = tex.foil.clone(); cloth.repeat.set(5, 3.4); cloth.needsUpdate = true;
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xe4e2dc, roughness: 0.46, alphaMap: mask, alphaTest: 0.5, side: THREE.DoubleSide }), suit = new THREE.MeshStandardMaterial({ color: 0xcfccc4, roughness: 0.95, normalMap: cloth, normalScale: new THREE.Vector2(0.07, 0.07) });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.075, 128, 96), shellMat); shell.castShadow = shell.receiveShadow = true; head.add(shell);
  const loop = (r, off = 0) => new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => { const [a, e] = edgeAt((i / 90) * TAU); return onSphere(a * (1 + off), e * (1 + off), r); }), true);
  const k = new Kit();
  k.add(M.alu, new THREE.TubeGeometry(loop(1.062), 260, 0.034, 12, true)).add(M.black, new THREE.TubeGeometry(loop(1.03, -0.02), 260, 0.03, 10, true)).add(M.white, new THREE.TubeGeometry(loop(1.075, 0.07), 260, 0.02, 10, true));
  for (const s of [-1, 1]) k.add(M.alu, cyl(0.21, 0.23, 0.1, 48), { at: [s * 1.07, 0.02, -0.12], rot: [0, 0, TAU / 4] }).add(M.dark, cyl(0.13, 0.13, 0.13, 32), { at: [s * 1.09, 0.02, -0.12], rot: [0, 0, TAU / 4] }).add(M.alu, box(0.05, 0.3, 0.07, 0.015), { at: [s * 1.14, 0.0, -0.12] });
  // lamp and camera on the left temple
  k.add(M.white, box(0.2, 0.3, 0.46, 0.05), { at: [-1.13, 0.52, 0.08], rot: [0, -0.1, 0.32] }).add(M.black, cyl(0.075, 0.075, 0.1, 28), { at: [-1.12, 0.58, 0.32], rot: [TAU / 4, 0, 0] }).add(M.alu, new THREE.TorusGeometry(0.08, 0.014, 10, 32), { at: [-1.12, 0.58, 0.37] });
  head.add(k.build());
  const b = new Kit(); b.add(M.alu, new THREE.TorusGeometry(0.8, 0.07, 16, 96), { at: [0, -0.92, 0], rot: [TAU / 4, 0, 0] }).add(M.dark, new THREE.TorusGeometry(0.82, 0.045, 12, 96), { at: [0, -1.02, 0], rot: [TAU / 4, 0, 0] }).add(M.alu, new THREE.TorusGeometry(0.86, 0.05, 12, 96), { at: [0, -1.1, 0], rot: [TAU / 4, 0, 0] });
  b.add(suit, new THREE.SphereGeometry(1, 96, 64), { at: [0, -2.05, -0.1], scale: [1.45, 1.12, 0.92] }).add(suit, new THREE.SphereGeometry(1, 64, 48), { at: [-1.35, -2.15, -0.05], scale: [0.66, 0.8, 0.66] }).add(suit, new THREE.SphereGeometry(1, 64, 48), { at: [1.35, -2.15, -0.05], scale: [0.66, 0.8, 0.66] });
  b.add(M.white, box(2.3, 2.6, 0.7, 0.12), { at: [0, -1.7, -1.15] }).add(M.alu, box(0.9, 0.5, 0.3, 0.05), { at: [0, -2.1, 0.86], rot: [-0.18, 0, 0] }).add(M.dark, cyl(0.09, 0.09, 0.1, 24), { at: [-0.25, -1.98, 1.03], rot: [TAU / 4 - 0.18, 0, 0] }).add(M.dark, cyl(0.09, 0.09, 0.1, 24), { at: [0.05, -1.98, 1.03], rot: [TAU / 4 - 0.18, 0, 0] });
  body.add(b.build());
  return {
    scene, camera,
    update({ x, t, aspect, ptr, portrait }) {
      const lookX = clamp(ptr.x - (portrait ? 0 : 0.3), -1, 1), a = smooth(-0.5, 0, x);
      head.rotation.set(-0.04 - ptr.y * 0.10 + Math.sin(t * 0.4) * 0.008, -0.16 + lookX * 0.24 - (1 - a) * 0.9, 0.05); body.rotation.set(0.02, -0.1 - (1 - a) * 0.3, -0.05 + Math.sin(t * 0.21) * 0.012); body.position.y = 0.12 + Math.sin(t * 0.3) * 0.02;
      u.uAim.value = -x * 1.3; u.uUp.value = 0.02;
      const out = smooth(0.05, 0.5, x); camera.fov = portrait ? 30 : 25; camera.aspect = aspect; camera.position.set(0.0, 0.0, (portrait ? 11.6 : 6.6) + (1 - a) * 2.5 - out * 3.4); camera.lookAt(0, portrait ? -0.2 : -0.12, 0); shift(camera, portrait ? 0.0 : 0.40 * (1 - out), portrait ? 0.42 : 0.06); stars.rotation.y = 2.1 + x * 0.12;
    },
  };
}
