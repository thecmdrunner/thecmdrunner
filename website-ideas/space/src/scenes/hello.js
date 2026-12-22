import * as THREE from 'three';
import { TAU, Kit, box, cyl, clamp, lerp, smooth, shift } from '../lib.js';
import { goldMaterial, discGeometry, etchTexture, labelCanvas } from '../record.js';
import { Earth, BENGALURU, latLon, sunDirection } from '../earth.js';

const g_ = {};
function probe(M) {
  const k = new Kit();
  // bus: ten sides, wrapped in foil
  k.add(M.foil, cyl(1.42, 1.42, 1.15, 10), { at: [0, -0.05, -1.62], rot: [0, TAU / 20, 0] });
  k.add(M.dark, cyl(1.47, 1.47, 0.07, 10), { at: [0, 0.55, -1.62], rot: [0, TAU / 20, 0] }).add(M.dark, cyl(1.47, 1.47, 0.07, 10), { at: [0, -0.65, -1.62], rot: [0, TAU / 20, 0] });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, s = Math.sin(a), c = Math.cos(a); if (i % 3 !== 0) k.add(i % 2 ? M.black : M.alu, box(0.62, 0.72, 0.06, 0.012), { at: [s * 1.39, -0.05, -1.62 + c * 1.39], rot: [0, a, 0] });
    if (i % 2) for (let j = 0; j < 9; j++) k.add(M.alu, box(0.58, 0.022, 0.05, 0.004), { at: [s * 1.44, -0.34 + j * 0.072, -1.62 + c * 1.44], rot: [0.5, a, 0] }); }
  // standoff that carries the record
  k.add(M.alu, cyl(0.42, 0.5, 0.3, 48), { at: [0, 0, -0.16], rot: [TAU / 4, 0, 0] }).add(M.dark, cyl(0.9, 0.9, 0.03, 80), { at: [0, 0, -0.05], rot: [TAU / 4, 0, 0] });
  // high-gain dish
  const pts = []; for (let i = 0; i <= 28; i++) { const x = (i / 28) * 2.05; pts.push(new THREE.Vector2(x + 0.0001, x * x * 0.2)); } for (let i = 28; i >= 0; i--) { const x = (i / 28) * 2.05; pts.push(new THREE.Vector2(x + 0.0001, x * x * 0.2 - 0.05)); }
  const dish = new THREE.Group(), d = new Kit();
  d.add(M.white, new THREE.LatheGeometry(pts, 96)); d.add(M.alu, new THREE.TorusGeometry(2.05, 0.022, 10, 120), { at: [0, 0.82, 0], rot: [TAU / 4, 0, 0] });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; d.rod(M.alu, [Math.cos(a) * 1.35, 0.36, Math.sin(a) * 1.35], [Math.cos(a) * 0.18, 1.5, Math.sin(a) * 0.18], 0.022); }
  d.add(M.white, cyl(0.34, 0.2, 0.14, 40), { at: [0, 1.55, 0] }).add(M.foil, cyl(0.12, 0.2, 0.55, 24), { at: [0, 0.25, 0] });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, at = (r) => [Math.cos(a) * r, r * r * 0.2 - 0.075, Math.sin(a) * r]; for (let j = 0; j < 6; j++) d.rod(M.alu, at(0.3 + j * 0.28), at(0.3 + (j + 1) * 0.28), 0.021, 5); }
  d.add(M.alu, new THREE.TorusGeometry(1.05, 0.03, 8, 64), { at: [0, 0.14, 0], rot: [TAU / 4, 0, 0] }).add(M.alu, new THREE.TorusGeometry(1.6, 0.022, 8, 80), { at: [0, 0.43, 0], rot: [TAU / 4, 0, 0] });
  dish.add(d.build()); dish.position.set(0, 1.02, -1.72); dish.rotation.set(-0.16, 0, 0.1); g_.dish = dish;
  k.add(M.dark, cyl(0.4, 0.7, 0.42, 20), { at: [0, 0.76, -1.66] });
  // booms and boxes
  k.truss(M.alu, [1.2, -0.1, -1.7], [7.5, 0.7, -3.4], 0.17, 20, 0.011);
  k.truss(M.alu, [-1.2, -0.3, -1.8], [-4.2, -1.5, -4.0], 0.14, 11, 0.011);
  k.add(M.foil, box(0.56, 0.62, 0.62, 0.05), { at: [2.0, -0.06, -1.78], rot: [0.2, 0.3, 0.1] }).add(M.white, cyl(0.15, 0.15, 0.42, 32), { at: [2.05, 0.08, -1.34], rot: [TAU / 4 + 0.1, 0, 0] }).add(M.black, cyl(0.12, 0.12, 0.43, 32), { at: [2.05, 0.08, -1.33], rot: [TAU / 4 + 0.1, 0, 0] });
  k.add(M.white, box(0.5, 0.34, 0.5, 0.03), { at: [-1.75, -0.28, -1.75] }).add(M.white, cyl(0.17, 0.14, 0.5, 32), { at: [-1.78, -0.26, -1.4], rot: [TAU / 4, 0, 0.2] }).add(M.black, cyl(0.145, 0.145, 0.51, 32), { at: [-1.78, -0.26, -1.4], rot: [TAU / 4, 0, 0.2] });
  for (const s of [-1, 1]) { k.rod(M.dark, [s * 0.75, -0.68, -1.0], [s * 1.15, -1.25, -0.8], 0.02); k.add(M.dark, cyl(0.035, 0.08, 0.16, 20), { at: [s * 1.17, -1.33, -0.8] }).add(M.dark, cyl(0.035, 0.08, 0.16, 20), { at: [s * 1.29, -1.22, -0.8], rot: [0, 0, s * TAU / 4] }); }
  k.rod(M.alu, [0.3, -0.6, -2], [1.9, -4.2, -3.6], 0.018).rod(M.alu, [-0.3, -0.6, -2], [-2.6, -4.0, -3.6], 0.018);
  const g = k.build(); g.add(dish); return g;
}

export default function hello({ M, tex, envMap, now, STEP }) {
  const scene = new THREE.Scene(), bg = new THREE.Scene(), earth = new Earth(tex.earthDay, tex.earthNight); bg.add(earth.mesh);
  const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 60);
  scene.environment = envMap; scene.environmentIntensity = 0.85;
  const craft = new THREE.Group(); scene.add(craft); craft.add(probe(M));
  const sunDir = new THREE.Vector3(-0.60, 0.50, 0.52).normalize();
  const sun = new THREE.DirectionalLight(0xfff4e2, 5.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; sun.shadow.radius = 1.4;
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 22 }); sun.position.copy(sunDir).multiplyScalar(10); sun.target.position.set(0, 0, -0.9); scene.add(sun, sun.target);
  const shine = new THREE.HemisphereLight(0x05060a, 0x5f7590, 0.2); scene.add(shine);

  const mount = new THREE.Group(), disc = new THREE.Group(); craft.add(mount); mount.add(disc);
  const mk = (side) => { const m = new THREE.Mesh(discGeometry(), goldMaterial({ uEtch: etchTexture(labelCanvas(side)), uEtchR: 0.405, uName: side === 'A' ? 1 : 0, uSunI: 3.1 })); m.receiveShadow = true; return m; };
  const A = mk('A'), B = mk('B'); B.rotation.set(0, Math.PI, STEP); B.position.z = -0.014; disc.add(A, B);
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.014, 200, 1, true), M.gold); edge.rotation.x = Math.PI / 2; edge.position.z = -0.007; edge.castShadow = true; disc.add(edge);
  const nut = new Kit().add(M.alu, cyl(0.062, 0.07, 0.03, 6), { at: [0, 0, 0.012], rot: [TAU / 4, 0, 0] }).add(M.alu, cyl(0.03, 0.03, 0.06, 24), { at: [0, 0, 0.03], rot: [TAU / 4, 0, 0] }).build(); mount.add(nut);
  // cartridge and stylus, parked on the name
  const arm = new Kit().add(M.alu, box(0.05, 0.5, 0.05, 0.012), { at: [0, 0.22, 0.13] }).add(M.dark, box(0.13, 0.2, 0.09, 0.02), { at: [0, -0.02, 0.12] }).add(M.alu, cyl(0.006, 0.014, 0.1, 10), { at: [0, -0.08, 0.055], rot: [TAU / 4 - 0.25, 0, 0] }).add(M.alu, cyl(0.055, 0.055, 0.2, 24), { at: [0, 0.46, 0.03], rot: [TAU / 4, 0, 0] }).build();
  const armPivot = new THREE.Group(); armPivot.add(arm); mount.add(armPivot); armPivot.rotation.z = -Math.PI / 2 - 0.62;
  arm.position.y = 1.0;

  const bl = latLon(...BENGALURU);
  return {
    scene, camera, bg, disc: mount, sunDir, 
    update({ x, t, spin, aspect, ptr, portrait, dt }) {
      const out = smooth(0.02, 0.5, x), flip = smooth(-0.15, -0.85, x);
      mount.rotation.y = flip * Math.PI; mount.position.z = Math.sin(flip * Math.PI) * 1.25;
      armPivot.position.x = flip * 0.7; armPivot.visible = flip < 0.6; nut.visible = true;
      disc.rotation.z = -spin * (flip > 0.5 ? 1 : 1);
      craft.rotation.set(-0.10 + Math.sin(t * 0.13) * 0.008 - ptr.y * 0.03, -0.42 + Math.sin(t * 0.1) * 0.012 + ptr.x * 0.05, 0.13 + Math.sin(t * 0.08) * 0.006);
      craft.updateMatrixWorld();
      const L = sunDir;
      for (const m of [A, B]) { const u = m.material.uniforms; u.uSun.value.copy(L); u.uEarthDir.value.set(-0.25, -0.85, 0.35).normalize(); u.uBoxDir.value.set(0.35 + ptr.x * 0.12, 0.72, 0.6).normalize(); }
      g_.dish.visible = !portrait; const sunUp = smooth(-0.1, 0.3, earth.u.uSun.value.dot(bl)); scene.environmentIntensity = lerp(0.5, 0.8, sunUp); shine.intensity = lerp(0.03, 0.16, sunUp);
      camera.fov = portrait ? 34 : 27; camera.aspect = aspect;
      const dist = portrait ? 7.2 : 6.6; camera.position.set(lerp(-0.25, 0.25, out), lerp(-0.12, 0.05, out), lerp(dist, 1.55, out * out)); camera.lookAt(lerp(0, 0.35, out), lerp(0.05, 0.2, out), 0);
      shift(camera, portrait ? 0.22 : 0.40 * (1 - out), portrait ? -0.2 : 0.02);
      earth.u.uSun.value.copy(sunDirection(now()));
      earth.u.uExp.value = 1.0;
      earth.aim({ lat: -9 + out * 6, lon: portrait ? 78 : 84, alt: 0.36 + out * 0.2, heading: portrait ? -2 : -8, pitch: portrait ? 40 : 38, roll: portrait ? 4 : 9, fov: portrait ? 60 : 44, aspect, sx: 0, sy: portrait ? -0.42 : -0.30 });
      this.pin = earth.project(BENGALURU);
    },
  };
}
