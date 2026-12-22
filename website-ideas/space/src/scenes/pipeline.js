import * as THREE from 'three';
import { TAU, Kit, box, cyl, canvasTex, clamp, damp, lerp, smooth, shift, glow } from '../lib.js';

const N = 16, PW = 0.9, PH = 1.6, WORDS = ['script', 'voiceover', 'captions', 'render'];
// One short film, a frame to a panel: something small leaves the ground at dawn.
const film = () => canvasTex(2048, 912, (g) => {
  const W = 256, H = 456; const hex = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
  for (let i = 0; i < N; i++) {
    const X = (i % 8) * W, Y = (i >> 3) * H, t = i / (N - 1); g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.translate(X, Y);
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, hex([10, 14, 24], [28, 62, 96], t)); s.addColorStop(0.62, hex([38, 44, 60], [196, 150, 98], t)); s.addColorStop(0.8, hex([92, 66, 58], [250, 206, 138], t)); g.fillStyle = s; g.fillRect(0, 0, W, H);
    g.fillStyle = hex([150, 92, 66], [255, 240, 204], t); g.beginPath(); g.arc(176, 372 - t * 118, 30, 0, 7); g.fill();
    g.fillStyle = '#0c0d10'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, 366); g.quadraticCurveTo(64, 340, 130, 362); g.quadraticCurveTo(200, 384, 256, 352); g.lineTo(256, H); g.fill();
    const y = 344 - Math.pow(Math.max(0, i - 2) / 13, 1.6) * 330, x = 84 + t * t * 34; if (i > 2) { const q = g.createLinearGradient(0, y, 0, 360); q.addColorStop(0, 'rgba(255,244,220,.95)'); q.addColorStop(1, 'rgba(255,220,180,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 3, y + 14); g.lineTo(x + 3, y + 14); g.lineTo(98, 356); g.lineTo(76, 356); g.fill(); }
    g.fillStyle = '#f7f3ea'; g.beginPath(); g.moveTo(x, y - 16); g.quadraticCurveTo(x + 7, y - 4, x + 5, y + 15); g.lineTo(x - 5, y + 15); g.quadraticCurveTo(x - 7, y - 4, x, y - 16); g.fill();
    g.font = '800 43px "National Park", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#000'; const w = WORDS[i % 4]; g.strokeText(w, 128, 252); g.fillStyle = i % 4 === 2 ? '#ffd34d' : '#fff'; g.fillText(w, 128, 252);
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(16, 438, 224, 5); g.fillStyle = '#fff'; g.fillRect(16, 438, 224 * ((i + 1) / N), 5);
    // it is still a solar panel
    g.fillStyle = 'rgba(4,8,18,.34)'; for (let a = 0; a <= 4; a++) g.fillRect(a * 64 - 1, 0, 2, H); for (let b = 0; b <= 7; b++) g.fillRect(0, b * 65.1 - 1, W, 2); g.fillStyle = 'rgba(210,220,235,.10)'; for (let a = 0; a < 8; a++) g.fillRect(a * 32 + 15, 0, 1, H);
    g.restore();
  }
});

export default function pipeline({ M, envMap }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.05, 80); scene.environment = envMap; scene.environmentIntensity = 0.42;
  const sun = new THREE.DirectionalLight(0xfff2df, 4.6); sun.position.set(3.4, 4.6, 5.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 5, top: 4, bottom: -4, near: 1, far: 26 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.015; scene.add(sun); sun.target.position.set(-4, 0, 0); scene.add(sun.target); sun.position.x -= 4;
  const wing = new THREE.Group(); scene.add(wing);
  const map = film(), panels = [];
  const frameKit = new Kit(); frameKit.add(M.alu, box(PW, 0.028, 0.035, 0.005), { at: [PW / 2, PH / 2, -0.005] }).add(M.alu, box(PW, 0.028, 0.035, 0.005), { at: [PW / 2, -PH / 2, -0.005] }).add(M.alu, box(0.02, PH, 0.03, 0.004), { at: [0.01, 0, -0.005] }).add(M.alu, box(0.02, PH, 0.03, 0.004), { at: [PW - 0.01, 0, -0.005] }).add(M.black, box(PW - 0.02, PH, 0.012, 0.002), { at: [PW / 2, 0, -0.012] });
  for (const y of [-0.55, 0, 0.55]) frameKit.add(M.dark, cyl(0.022, 0.022, 0.12, 12), { at: [0, y, 0] });
  const frame = frameKit.build();
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group(), geo = new THREE.PlaneGeometry(PW - 0.035, PH - 0.03), uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, ((i % 8) + uv.getX(k)) / 8, (1 - (i >> 3) + uv.getY(k)) / 2);
    const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.05, metalness: 0.35, roughness: 0.34 }); const m = new THREE.Mesh(geo, mat); m.position.set(PW / 2, 0, 0.012); m.receiveShadow = true; g.add(m, frame.clone()); wing.add(g); panels.push({ g, mat, lit: 0 });
  }
  // the boom, and four rails cut to the lengths of a timeline
  const k = new Kit(), L = N * PW; k.truss(M.alu, [0.4, -1.02, -0.34], [-L - 0.3, -1.02, -0.34], 0.13, 34, 0.010);
  [[28, 34, 30], [16, 18, 14, 20, 18], [88], [94]].forEach((segs, r) => { let x = 0; const y = -0.98 - r * 0.085; for (const s of segs) { const w = (s / 100) * L; k.add(r === 2 ? M.gold : r % 2 ? M.white : M.alu, box(w - 0.06, 0.05, 0.03, 0.01), { at: [-x - w / 2, y, 0.02] }); x += w; } });
  const blanket = M.foil.clone(); blanket.normalMap = M.foil.normalMap.clone(); blanket.normalMap.repeat.set(1.3, 2.2); blanket.normalMap.needsUpdate = true; blanket.envMapIntensity = 1.5; blanket.roughness = 0.34;
  k.add(blanket, box(1.25, 2.3, 1.4, 0.06), { at: [1.15, -0.2, -0.3] }).add(M.alu, box(0.16, 2.5, 0.5, 0.03), { at: [0.36, -0.2, -0.1] }).add(M.white, box(0.7, 0.9, 0.1, 0.02), { at: [1.15, 0.1, 0.43] }).add(M.black, cyl(0.2, 0.2, 0.3, 40), { at: [1.15, 0.15, 0.55], rot: [TAU / 4, 0, 0] }).add(M.alu, new THREE.TorusGeometry(0.21, 0.025, 12, 48), { at: [1.15, 0.15, 0.7] }).add(M.dark, cyl(0.05, 0.05, 1.6, 16), { at: [0.9, 1.6, -0.3] }).add(M.white, cyl(0.24, 0.02, 0.12, 32), { at: [0.9, 2.42, -0.3] });
  wing.add(k.build());
  const head = new Kit().add(M.gold, box(0.03, 0.46, 0.05, 0.008), { at: [0, -1.1, 0.07] }).add(M.gold, box(0.11, 0.07, 0.08, 0.02), { at: [0, -0.88, 0.07] }).build(); wing.add(head); const spark = glow(0xffc46b, 0.7, 0.8); spark.position.set(0, -0.88, 0.14); head.add(spark);
  let at = 0.2, idle = 9, lx = 0;
  return {
    scene, camera,
    update({ x, t, dt, aspect, ptr, portrait, calm }) {
      const open = smooth(-0.48, -0.02, x), shutting = smooth(0.12, 0.5, x);
      let px = 0, pz = 0;
      for (let i = 0; i < N; i++) { const o = clamp(open * 1.9 - (i / N) * 0.9), fold = lerp(1.49, 0.10, o * o * (3 - 2 * o)) + shutting * 0.25, s = i % 2 ? 1 : -1; const g = panels[i].g; const a = s * fold; px -= Math.cos(a) * PW; const nz = pz + Math.sin(a) * PW; g.position.set(px, 0.02, nz); g.rotation.y = Math.atan2(nz - pz, PW * Math.cos(a)); pz = nz; }
      const reach = -px; if (Math.abs(ptr.tx - lx) > 0.002 && ptr.inside) { idle = 0; lx = ptr.tx; } idle += dt;
      if (idle < 2.5) at = damp(at, clamp(0.5 - (ptr.x - 0.25) * 0.75), 7, dt); else if (!calm) at = (at + dt * 0.075) % 1;
      head.position.x = -at * reach; head.visible = open > 0.5;
      panels.forEach((p, i) => { const d = Math.abs((i + 0.5) / N - at) * N; p.lit = damp(p.lit, d < 0.62 ? 1 : 0, d < 0.62 ? 18 : 2.2, dt); p.mat.emissiveIntensity = 0.10 + p.lit * 0.9 * open; });
      wing.rotation.set(0.04, -0.72, 0.03 + Math.sin(t * 0.14) * 0.008); if (portrait) wing.rotation.set(0.05, -0.95, 0.10);
      camera.fov = portrait ? 40 : 32; camera.aspect = aspect; camera.position.set(portrait ? -0.55 : -1.4 - shutting * 5, 0.35 + (1 - open) * 0.4, portrait ? 7.6 : 6.9 + (1 - open) * 1.4); camera.lookAt(portrait ? -0.75 : -1.9 - shutting * 6, portrait ? 0 : -0.1, 0); shift(camera, portrait ? 0 : 0.14, portrait ? 0.3 : 0.14);
    },
  };
}
