import * as THREE from 'three';
import { TAU, rng, canvas, clamp, damp, lerp, smooth, shift } from '../lib.js';
import { goldMaterial, etchTexture, labelCanvas, bandRadius, BANDS } from '../record.js';

const WORDS = [['বাংলা', 'Noto Sans Bengali'], ['ગુજરાતી', 'Noto Sans Gujarati'], ['ଓଡ଼ିଆ', 'Noto Sans Oriya'], ['মণিপুরী', 'Noto Sans Bengali'], ['कश्मीरी', 'Noto Sans Devanagari'], ['नेपाली', 'Noto Sans Devanagari'], ['অসমীয়া', 'Noto Sans Bengali'], ['Español', 'National Park'], ['Français', 'National Park'], ['العربية', 'Noto Sans Arabic']];
const PLACE = [0.50, 0.63, 0.46, 0.60, 0.43, 0.64, 0.49, 0.38, 0.57, 0.44];
const S = 10, LEFT = -TAU / 4 - 0.72, RIGHT = -TAU / 4 + 0.72;

/** Ten bands, unrolled. Each is a voice cut as a groove, with the name of its language where the talking starts. */
const cut = (small) => canvas(small ? 2048 : 4096, small ? 1024 : 2048, (g, W, H) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const row = H / BANDS;
  WORDS.forEach(([w, font], i) => {
    const y = (i + 0.5) * row, r = rng(i * 91 + 5); g.fillStyle = '#fff'; g.font = `500 ${row * 0.6}px "${font}", sans-serif`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    const m = g.measureText(w), tw = m.width, x0 = PLACE[i] * W, mid = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; g.fillText(w, x0, y + mid);
    // speech: syllables, with breaths between phrases
    g.lineCap = 'round'; const step = W / 760; g.lineWidth = step * 0.5; let env = 0, want = 0, hold = 0;
    for (let x = step; x < W; x += step) { if (hold-- <= 0) { hold = 3 + r() * 11; want = r() < 0.26 ? 0 : 0.2 + r() * 0.8; } env += (want - env) * 0.34; if (x > x0 - step * 5 && x < x0 + tw + step * 5) continue; const h = Math.max(row * 0.018, env * (0.55 + r() * 0.45) * row * 0.36); g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y + h); g.strokeStyle = '#d0d0d0'; g.stroke(); }
  });
});

export default function namma({ M, ctxSmall = innerWidth < 761, onBand, envMap }, self = {}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  const tex = etchTexture(cut(ctxSmall)); tex.anisotropy = 16;
  const mat = goldMaterial({ uEtch: etchTexture(labelCanvas('A')), uEtchR: 0.405, uLines: 640, uName: 0, uPolar: tex, uPolarOn: 1, uSunI: 2.5, uHead: 0.9, uExp: 1 });
  mat.uniforms.uPolarBox.value.set(RIGHT, LEFT, 0.95, 0.44); mat.uniforms.uSun.value.set(0.80, 0.34, 0.40).normalize(); mat.uniforms.uBoxDir.value.set(0.25, 0.8, 0.42).normalize(); mat.uniforms.uBoxC.value.setRGB(0.5, 0.47, 0.42); mat.uniforms.uEarthC.value.setRGB(0.05, 0.055, 0.07);
  mat.uniforms.uCut.value.set(0.90, 0.43, 0, 5.4); mat.uniforms.uCutSoft.value = 0.10;
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.045, 1, 512, 1), mat); disc.scale.setScalar(S); disc.scale.z = 1; scene.add(disc);
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  let band = 0, ang = 0, run = 0, picked = -1, hold = 0;
  return {
    scene, camera,
    update({ x, t, dt, aspect, ptr, portrait, calm }) {
      disc.rotation.z = -x * 0.8;
      camera.up.set(0, 0, 1); camera.aspect = aspect;
      if (portrait) { camera.fov = 44; camera.position.set(0.9, -14.2, 7.6 + Math.abs(x) * 5); camera.lookAt(0.7, -6.4, 0); shift(camera, 0, 0.44); }
      else { camera.fov = 34; camera.position.set(1.0, -14.6 + x * 3, 6.6 + Math.abs(x) * 5); camera.lookAt(-0.4, -6.0, 0); shift(camera, 0, 0.06); }
      mat.uniforms.uCut.value.set(...(portrait ? [0.1, 0.99, 0, 9.0] : [0.90, 0.43, 0, 4.95])); mat.uniforms.uCutSoft.value = portrait ? 0.45 : 0.10; mat.uniforms.uExp.value = portrait ? 0.72 : 0.92;
      camera.updateMatrixWorld();
      // the stylus lamp runs along whichever voice is speaking
      if (ptr.inside && !calm) { ray.ray.origin.setFromMatrixPosition(camera.matrixWorld); ray.ray.direction.set(ptr.x, ptr.y, 0.5).unproject(camera).sub(ray.ray.origin).normalize(); if (ray.ray.intersectPlane(plane, hit)) { const r = Math.hypot(hit.x, hit.y) / S; let b = -1; for (let i = 0; i < BANDS; i++) if (Math.abs(bandRadius(i) - r) < 0.026) b = BANDS - 1 - i; if (b >= 0 && b !== picked) { picked = b; band = b; run = 0; hold = 5; } } }
      hold -= dt; run += dt / 2.6; if (run > 1) { run = 0; if (hold < 0) { band = (band + 1) % BANDS; picked = -1; } }
      if (calm) run = 0.5;
      ang = lerp(LEFT + 0.12, RIGHT - 0.02, run) ; const rr = bandRadius(BANDS - 1 - band) * S, k = smooth(0, 0.12, run) * smooth(1, 0.86, run) * smooth(0.45, 0.1, Math.abs(x));
      mat.uniforms.uLamp.value.set(Math.cos(ang) * rr, Math.sin(ang) * rr, 0.34); mat.uniforms.uLampC.value.setRGB(5.2 * k, 3.7 * k, 2.1 * k);
      onLit(Math.abs(x) < 0.3 ? band : -1);
    },
  };
  function onLit(b) { if (b !== self.b) { self.b = b; onBand?.(b); } }
}
