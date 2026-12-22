import * as THREE from 'three';
import { TAU, Kit, box, cyl, rng, canvasTex, clamp, damp, lerp, smooth, shift, glow } from '../lib.js';
import { starField } from '../stars.js';

const PROBE = new THREE.Vector3(-9, 15, -17); // where every dish is looking
function groundTex() { // desert hardpan: cracks, pebbles, dust
  const S = 1024, r = rng(33); return canvasTex(S, S, (g) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 5200; i++) { const x = r() * S, y = r() * S, s = 0.6 + Math.pow(r(), 9) * 11; g.fillStyle = `rgba(255,255,255,${0.08 + r() * 0.4})`; g.beginPath(); g.ellipse(x, y, s, s * (0.6 + r() * 0.4), r() * 3, 0, 7); g.fill(); g.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.25})`; g.beginPath(); g.ellipse(x + s * 0.3, y + s * 0.4, s * 0.7, s * 0.5, 0, 0, 7); g.fill(); }
    const id = g.getImageData(0, 0, S, S); for (let i = 0; i < id.data.length; i += 4) { const v = (r() - 0.5) * 34; id.data[i] += v; id.data[i + 1] += v; id.data[i + 2] += v; } g.putImageData(id, 0, 0);
  }, false);
}
const pulseMat = (color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, t: { value: 0 }, on: { value: 1 }, n: { value: 3 }, base: { value: 0.1 } }, vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vUv; uniform vec3 c; uniform float t,on,n,base; void main(){ float k=fract(vUv.x*n-t); float a=base+smoothstep(.86,1.,k); gl_FragColor=vec4(c*a*on*smoothstep(1.,.75,vUv.x),1.);
#include <colorspace_fragment>
}` });

export default function machines(ctx) {
  const { M, tex, envMap } = ctx, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 90); scene.environment = envMap; scene.environmentIntensity = 0.26;
  const stars = starField(tex.stars, { size: 1.25, gain: 0.7, radius: 60 }); stars.rotation.set(0.5, 0.7, 0.9); scene.add(stars);
  const moon = new THREE.DirectionalLight(0xdfe6f2, 5.2); moon.position.set(8, 4.6, 3.4); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -6, right: 6, top: 6, bottom: -5, near: 1, far: 26 }); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.045; scene.add(moon);
  const gt = groundTex(); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(16, 16);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(46, 96), new THREE.MeshStandardMaterial({ color: 0x57504a, roughness: 1, map: gt, bumpMap: gt, bumpScale: 5 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  ground.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float far_=smoothstep(9.,34.,-vViewPosition.z*-1.); outgoingLight*=1.-far_*.985;\n#include <opaque_fragment>'); };

  const k = new Kit(), dishes = [], pts = {}; const lamp = new THREE.MeshBasicMaterial({ color: 0xffb95e }), ledGreen = new THREE.MeshBasicMaterial({ color: 0x9fe3b4 });
  const dish = (x, y, z, R, post) => { // a small steerable antenna standing on a machine
    const g = new THREE.Group(), d = new Kit(), pf = []; for (let i = 0; i <= 20; i++) { const u = (i / 20) * R; pf.push(new THREE.Vector2(u + 1e-4, (u * u) / R * 0.36)); } for (let i = 20; i >= 0; i--) { const u = (i / 20) * R; pf.push(new THREE.Vector2(u + 1e-4, (u * u) / R * 0.36 - R * 0.035)); }
    d.add(M.white, new THREE.LatheGeometry(pf, 64)).add(M.alu, new THREE.TorusGeometry(R, R * 0.018, 8, 64), { at: [0, R * 0.36, 0], rot: [TAU / 4, 0, 0] }); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; d.rod(M.alu, [Math.cos(a) * R * 0.8, R * 0.24, Math.sin(a) * R * 0.8], [0, R * 0.92, 0], R * 0.014, 6); } d.add(M.dark, cyl(R * 0.09, R * 0.06, R * 0.16, 20), { at: [0, R * 0.92, 0] }).add(M.dark, cyl(R * 0.2, R * 0.12, R * 0.2, 20), { at: [0, -R * 0.1, 0] });
    const m = d.build(); g.add(m); g.position.set(x, y + post, z); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), PROBE.clone().sub(g.position).normalize()); scene.add(g); k.add(M.alu, cyl(R * 0.07, R * 0.1, post, 16), { at: [x, y + post / 2 - R * 0.08, z] }).add(M.dark, cyl(R * 0.24, R * 0.3, R * 0.12, 24), { at: [x, y + 0.02, z] });
    dishes.push(g.position.clone()); return g;
  };

  // workstation: a tower with a mesh front and two fans behind it
  { const x = 0.95, z = -0.75; k.add(M.black, box(0.74, 1.62, 1.5, 0.03), { at: [x, 0.86, z] }).add(M.dark, box(0.66, 1.46, 0.03, 0.01), { at: [x, 0.88, z + 0.755] });
    for (let i = 0; i < 26; i++) k.add(M.alu, box(0.60, 0.012, 0.02, 0.003), { at: [x, 0.2 + i * 0.054, z + 0.775] }); for (const y of [0.52, 1.14]) k.add(M.alu, new THREE.TorusGeometry(0.25, 0.012, 8, 48), { at: [x, y, z + 0.79] }).add(M.dark, cyl(0.08, 0.08, 0.02, 24), { at: [x, y, z + 0.79], rot: [TAU / 4, 0, 0] });
    k.add(lamp, box(0.10, 0.018, 0.012, 0.003), { at: [x + 0.22, 1.63, z + 0.77] }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(M.dark, cyl(0.05, 0.05, 0.06, 14), { at: [x + sx * 0.3, 0.03, z + sz * 0.62] }); dish(x, 1.67, z, 0.72, 0.52); pts.workstation = new THREE.Vector3(x, 0.2, z + 0.9); }
  // raspberry pi, in a mini pc case
  const pi = { on: 1, t: 0 }; const piLed = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), new THREE.MeshBasicMaterial({ color: 0x9fe3b4 })), piGlow = glow(0x9fe3b4, 0.28, 0.8);
  { const x = 0.62, z = 1.2; k.add(M.alu, box(0.62, 0.2, 0.6, 0.05), { at: [x, 0.13, z] }).add(M.black, box(0.55, 0.13, 0.02, 0.01), { at: [x, 0.13, z + 0.3] }); for (const [dx, w, h] of [[-0.17, 0.09, 0.075], [-0.05, 0.09, 0.075], [0.07, 0.10, 0.085]]) k.add(M.alu, box(w, h, 0.012, 0.004), { at: [x + dx, 0.125, z + 0.312] }).add(M.black, box(w - 0.02, h - 0.03, 0.014, 0.003), { at: [x + dx, 0.125, z + 0.315] }); k.add(M.alu, cyl(0.026, 0.026, 0.02, 20), { at: [x + 0.2, 0.13, z + 0.31], rot: [TAU / 4, 0, 0] });
    piLed.position.set(x + 0.2, 0.13, z + 0.325); piGlow.position.copy(piLed.position); scene.add(piLed, piGlow); dish(x, 0.23, z - 0.05, 0.30, 0.26); pts.pi = new THREE.Vector3(x, 0.1, z + 0.32); }
  // hetzner: one slice of a rack
  { const x = 2.25, z = -1.9; k.add(M.black, box(1.1, 3.1, 1.2, 0.02), { at: [x, 1.57, z] }); for (const sx of [-1, 1]) k.add(M.dark, box(0.06, 2.96, 0.05, 0.005), { at: [x + sx * 0.48, 1.57, z + 0.61] });
    const r = rng(8); for (let i = 0; i < 21; i++) { const y = 0.22 + i * 0.136, mine = i === 8; k.add(mine ? M.gold : i % 5 === 3 ? M.dark : M.black, box(0.88, 0.115, 0.05, 0.006), { at: [x, y, z + (mine ? 0.70 : 0.615)] }); if (mine) k.add(M.dark, box(0.88, 0.1, 0.12, 0.004), { at: [x, y, z + 0.63] }); for (let j = 0; j < 9; j++) k.add(mine ? M.dark : M.dark, box(0.045, 0.06, 0.006, 0.002), { at: [x - 0.32 + j * 0.062, y, z + (mine ? 0.727 : 0.642)] }); if (r() < 0.75 || mine) k.add(mine ? lamp : ledGreen, box(mine ? 0.05 : 0.016, 0.014, 0.008, 0.002), { at: [x + 0.36, y + 0.01, z + (mine ? 0.728 : 0.644)] }); }
    pts.slice = new THREE.Vector3(x + 0.36, 0.22 + 8 * 0.136, z + 0.76); dish(x, 3.13, z, 0.95, 0.62); pts.hetzner = new THREE.Vector3(x, 0.15, z + 0.7); }
  // laptop
  const lap = new THREE.Group(); lap.position.set(-0.95, 0, 0.95); lap.rotation.y = 0.42; scene.add(lap);
  const keys = new Kit().add(M.alu, box(1.24, 0.045, 0.86, 0.02), { at: [0, 0.035, 0] }).add(M.black, box(1.0, 0.012, 0.36, 0.004), { at: [0, 0.056, -0.14] }).add(M.dark, box(0.42, 0.006, 0.25, 0.004), { at: [0, 0.057, 0.24] }); for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) keys.add(M.dark, box(0.058, 0.012, 0.056, 0.006), { at: [-0.455 + c * 0.07, 0.066, -0.28 + r * 0.07] }); lap.add(keys.build());
  const hinge = new THREE.Group(); hinge.position.set(0, 0.06, -0.42); lap.add(hinge); hinge.add(new Kit().add(M.alu, box(1.24, 0.82, 0.022, 0.012), { at: [0, 0.41, 0] }).add(M.black, box(1.2, 0.78, 0.008, 0.008), { at: [0, 0.415, 0.0105] }).build());
  const scr = canvasTex(1024, 640, (g, W, H) => { g.fillStyle = '#07090d'; g.fillRect(0, 0, W, H); g.font = '500 44px "National Park", sans-serif'; g.fillStyle = '#e9e4d8'; g.fillText('~ $ ls agents', 54, 92); g.fillStyle = '#a9a498'; ['Workstation', 'Raspberry Pi 5', 'Hetzner'].forEach((n, i) => { g.fillStyle = '#a9a498'; g.fillText(n, 54, 180 + i * 74); g.fillStyle = '#e9b566'; g.fillText('running', 420, 180 + i * 74); }); g.strokeStyle = '#e9b566'; g.lineWidth = 4; g.beginPath(); for (let x = 54; x < W - 54; x += 3) { const a = Math.exp(-Math.pow((x - 560) / 210, 2)); g.lineTo(x, 520 + Math.sin(x * 0.16) * 58 * a * Math.sin(x * 0.021)); } g.stroke(); });
  const screenMat = new THREE.MeshBasicMaterial({ map: scr, toneMapped: true }), screen = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.72), screenMat); screen.position.set(0, 0.42, 0.0155); hinge.add(screen); const spill = new THREE.PointLight(0xffe2b8, 1.2, 3, 2); spill.position.set(0, 0.4, 0.5); hinge.add(spill);
  // iphone and ipad, propped on a stone
  k.add(M.dark, box(0.19, 0.40, 0.022, 0.02), { at: [-2.05, 0.19, 1.42], rot: [-0.32, 0.55, 0] }).add(M.black, box(0.172, 0.38, 0.006, 0.014), { at: [-2.04, 0.194, 1.434], rot: [-0.32, 0.55, 0] });
  k.add(M.alu, box(0.86, 0.62, 0.022, 0.03), { at: [-2.12, 0.29, 0.55], rot: [-0.30, 0.62, 0] }).add(M.black, box(0.81, 0.57, 0.006, 0.016), { at: [-2.113, 0.293, 0.561], rot: [-0.30, 0.62, 0] });
  const rockGeo = new THREE.IcosahedronGeometry(0.2, 2); { const p = rockGeo.attributes.position; for (let i = 0; i < p.count; i++) { const s = 0.82 + 0.3 * Math.abs(Math.sin(p.getX(i) * 21 + p.getY(i) * 13) * Math.cos(p.getZ(i) * 17)); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } rockGeo.computeVertexNormals(); }
  const stone = new THREE.MeshStandardMaterial({ color: 0x57504a, roughness: 1 }); const rr = rng(4); k.add(stone, rockGeo, { at: [-2.18, 0.08, 1.24], scale: [1, 0.9, 0.7] }).add(stone, rockGeo, { at: [-2.3, 0.1, 0.32], scale: [1.4, 1.3, 0.8] }); for (let i = 0; i < 46; i++) { const a = rr() * TAU, d = 2.6 + rr() * 9; k.add(stone, rockGeo, { at: [Math.cos(a) * d, 0.0, Math.sin(a) * d - 1], rot: [rr() * 6, rr() * 6, rr() * 6], scale: 0.08 + Math.pow(rr(), 4) * 1.5 }); }
  scene.add(k.build());

  // the wires from the laptop, and the beams that do not need it
  const wires = [['workstation', 0.0], ['pi', 0.2], ['hetzner', 0.4]].map(([id, d]) => { const a = new THREE.Vector3(-0.62, 0.02, 0.7), b = pts[id], c = new THREE.CatmullRomCurve3([a, new THREE.Vector3(lerp(a.x, b.x, 0.35), 0.012, a.z + 0.36 + d * 0.9), new THREE.Vector3(lerp(a.x, b.x, 0.75), 0.012, b.z + 0.5 + d), new THREE.Vector3(b.x, 0.02, b.z)]); const core = new THREE.Mesh(new THREE.TubeGeometry(c, 60, 0.011, 6), M.black); core.receiveShadow = true; scene.add(core); const m = pulseMat(0xffc36a); m.uniforms.n.value = 1.6; m.uniforms.base.value = 0.03; const q = new THREE.Mesh(new THREE.TubeGeometry(c, 80, 0.016, 6), m); scene.add(q); return m; });
  const beams = dishes.map((p) => { const dir = PROBE.clone().sub(p).normalize(), a = p.clone().addScaledVector(dir, 0.5), c = new THREE.LineCurve3(a, PROBE); const m = pulseMat(0xdfe8f5); m.uniforms.n.value = 7; m.uniforms.base.value = 0.10; scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 2, 0.011, 5), m)); return m; });
  const star = glow(0xfff0d0, 1.5, 1.3); star.position.copy(PROBE); scene.add(star); const sliceGlow = glow(0xffb95e, 0.5, 0.9); sliceGlow.position.copy(pts.slice); scene.add(sliceGlow);

  let lid = 0, lv = 0; const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  const piBox = new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, 1)), lapBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1, 1.2)); piBox.position.set(0.62, 0.35, 1.2); lapBox.position.set(-0.95, 0.4, 0.85); piBox.updateMatrixWorld(); lapBox.updateMatrixWorld();
  return {
    scene, camera,
    tap(x, y) { v2.set(x, y); camera.updateMatrixWorld(); ray.setFromCamera(v2, camera); if (ray.intersectObject(lapBox).length) ctx.toggleLid(); else if (ray.intersectObject(piBox).length && pi.on) { pi.on = 0; pi.t = 1.3; ctx.onPi(false); } },
    update({ x, t, dt, aspect, ptr, portrait, calm }) {
      const shut = ctx.state.lid; if (calm) lid = shut; else { lv += ((shut - lid) * 130 - lv * 17) * Math.min(dt, 0.033); lid = clamp(lid + lv * Math.min(dt, 0.033), 0, 1); if (lid === 1 && lv > 0) lv *= -0.18; }
      hinge.rotation.x = lerp(-0.30, Math.PI / 2 - 0.012, lid); const lit = clamp(1 - lid * 1.25); screenMat.color.setScalar(lit * 1.15); spill.intensity = lit * 1.3;
      if (pi.t > 0) { pi.t -= dt; if (pi.t <= 0) { pi.on = 1; pi.back = 4; ctx.onPi(true); } } else if (pi.back > 0) { pi.back -= dt; if (pi.back <= 0) ctx.onPi(null); }
      const blink = calm ? 1 : 0.55 + 0.45 * Math.sin(t * 3.1); piLed.visible = !!pi.on; piGlow.material.uniforms.uI.value = pi.on * 0.8; sliceGlow.material.uniforms.uI.value = 0.55 + blink * 0.5; star.material.uniforms.uI.value = 1.0 + blink * 0.4;
      wires.forEach((m, i) => { m.uniforms.t.value = calm ? 0.35 : t * 0.55 + i * 0.3; m.uniforms.on.value = lit; }); beams.forEach((m, i) => { m.uniforms.t.value = calm ? 0.2 : t * 0.5 + i * 0.37; m.uniforms.on.value = (i === 1 ? pi.on : 1) * smooth(-0.3, 0, x); });
      camera.fov = portrait ? 38 : 30; camera.aspect = aspect; const a = 1 - smooth(-0.5, 0, x);
      if (portrait) { camera.position.set(-1.0 + ptr.x * 0.3 + x * 3, 2.6 + a * 1.5, aspect > 0.52 ? 20 : 15.6); camera.lookAt(0.35, 1.7, -0.4); shift(camera, 0, aspect > 0.52 ? 0.7 : 0.50); } else { camera.position.set(-1.5 + ptr.x * 0.45 + x * 5, 1.75 + a * 2, 10.2); camera.lookAt(-0.2, 1.5, -0.4); shift(camera, 0.26, 0.0); }
      camera.updateMatrixWorld();
    },
  };
}
