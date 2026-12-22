import * as THREE from "three";
import { school } from "../nature.js";
import { rng, clamp } from "../util.js";

const N = 5000, W = 384, H = 216, WIDE = 9.7;

/** Draw a slide, then hand every fish a pixel of it. */
function slide(draw, seed) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
  x.fillStyle = x.strokeStyle = "#fff";
  x.lineWidth = 3.2;
  x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, 9); x.stroke();
  draw(x);
  const d = x.getImageData(0, 0, W, H).data, r = rng(seed), out = new Float32Array(N * 3);
  const cdf = new Float32Array(W * H);
  let sum = 0;
  for (let i = 0; i < W * H; i++) { sum += Math.pow(d[i * 4] / 255, 1.6); cdf[i] = sum; }
  for (let i = 0; i < N; i++) {
    const t = ((i + r()) / N) * sum;
    let lo = 0, hi = W * H - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < t) lo = m + 1; else hi = m; }
    const px = (lo % W) + r(), py = Math.floor(lo / W) + r();
    out[i * 3] = (px / W - 0.5) * WIDE;
    out[i * 3 + 1] = -(py / H - 0.5) * WIDE * (H / W);
    out[i * 3 + 2] = (r() - 0.5) * 0.36;
  }
  // shuffle, so a fish crosses the slide rather than sliding along its own row
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    for (let k = 0; k < 3; k++) { const a = out[i * 3 + k]; out[i * 3 + k] = out[j * 3 + k]; out[j * 3 + k] = a; }
  }
  return out;
}

const text = (x, s, px, py, size, w = 700) => { x.font = `${w} ${size}px "Anek Latin", sans-serif`; x.textBaseline = "alphabetic"; x.fillText(s, px, py); };
const DECK = [
  (x) => { text(x, "5M+", 24, 142, 138); text(x, "users", 30, 188, 44, 600); },
  (x) => { text(x, "10M+", 22, 92, 86); text(x, "decks", 26, 128, 36, 600); [26, 44, 58, 84, 118, 152].forEach((h, i) => x.fillRect(196 + i * 28, 192 - h, 19, h)); },
  (x) => {
    // the logo's disc
    const g = x.createConicGradient(Math.PI * 0.7, W / 2, H / 2);
    g.addColorStop(0, "#fff"); g.addColorStop(0.34, "#d8d8d8"); g.addColorStop(0.62, "#777"); g.addColorStop(1, "#1c1c1c");
    x.fillStyle = g; x.beginPath(); x.arc(W / 2, H / 2, 84, 0, 7); x.fill();
    x.lineWidth = 3; x.beginPath(); x.arc(W / 2, H / 2, 84, 0, 7); x.stroke();
  },
  (x) => {
    x.fillRect(26, 28, 190, 20);
    [0, 1, 2, 3].forEach((i) => { x.beginPath(); x.arc(33, 82 + i * 30, 5, 0, 7); x.fill(); x.fillRect(48, 77 + i * 30, [130, 106, 142, 88][i], 9); });
    x.lineWidth = 3; x.strokeRect(222, 70, 134, 116);
    x.beginPath(); x.moveTo(224, 184); x.lineTo(268, 118); x.lineTo(296, 154); x.lineTo(318, 130); x.lineTo(354, 184); x.fill();
    x.beginPath(); x.arc(326, 96, 11, 0, 7); x.fill();
  },
  (x) => {
    x.fillRect(26, 28, 128, 18);
    x.lineWidth = 3; x.beginPath(); x.moveTo(30, 66); x.lineTo(30, 188); x.lineTo(356, 188); x.stroke();
    x.lineWidth = 9; x.lineJoin = "round"; x.beginPath();
    [[36, 172], [90, 160], [144, 164], [198, 128], [252, 108], [300, 74], [346, 38]].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
    x.stroke();
    x.beginPath(); x.arc(346, 38, 10, 0, 7); x.fill();
  },
];

export function slidesgpt(ctx) {
  const group = new THREE.Group();
  const s = school(N, { size: 0.3 });
  s.mesh.position.set(0, 0.1, -15.4);
  group.add(s.mesh);
  const r = rng(9), ball = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = r() * 6.283, z = r() * 2 - 1, q = Math.cbrt(0.12 + 0.88 * r()), k = Math.sqrt(1 - z * z);
    ball.set([Math.cos(a) * k * q * 3.9, z * q * 2.7, Math.sin(a) * k * q * 3.4], i * 3);
  }
  s.settle(ball, 1);
  const cache = [];
  const get = (i) => (cache[i] ??= slide(DECK[i], 40 + i));
  let page = -1, wait = 0;
  const hit = new THREE.Vector3(), inv = new THREE.Matrix4();
  const local = (ndc) => {
    hit.set(ndc.x, ndc.y, 0.5).unproject(ctx.camera).sub(ctx.camera.position).normalize();
    inv.copy(s.mesh.matrixWorld).invert();
    const o = ctx.camera.position.clone().applyMatrix4(inv);
    hit.transformDirection(inv);
    return hit.multiplyScalar(-o.z / hit.z).add(o);
  };
  const next = (ndc) => {
    page = (page + 1) % DECK.length;
    s.un.uHit.value.copy(ndc ? local(ndc) : hit.set(0, 0, 0.5));
    s.un.uBurst.value = ctx.calm.matches ? 0 : 3.4;
    s.move(get(page), 0);
    ctx.sound.whoosh();
  };
  return {
    group,
    act: next,
    away() { if (page >= 0) { page = -1; wait = 0; s.settle(ball, 1); } },
    update(dt, t, { near, here, fresh }) {
      s.un.uSpin.value += dt * 0.55;
      s.un.uMix.value = clamp(s.un.uMix.value + dt / (ctx.calm.matches ? 0.01 : 2.1));
      if (page < 0 && here && near > 0.86) { wait += dt; if (wait > 0.7) { s.un.uBurst.value = 0.8; page = 0; s.un.uHit.value.set(0, 0, 0); s.move(get(0), 0); } }
      const k = ctx.pointer && !ctx.pointer.touch && here ? 1 : 0;
      if (k) s.un.uPtr.value.copy(local({ x: ctx.pointer.sx, y: ctx.pointer.sy }));
      s.un.uPtrK.value += (k * 0.55 - s.un.uPtrK.value) * Math.min(1, dt * 4);
    },
  };
}
