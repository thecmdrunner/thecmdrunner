import * as THREE from "three";
import { art, sheet, solid, C, txt, para, hatch, rr, serif, fat, hand, sig, cfg } from "./cut.js";
import { material } from "./engine.js";
import { Thread, Flex } from "./kit.js";
import { W, H } from "./fold.js";

const smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
export const N = 10, GAP = 0.025, BASE = 0.035, GY = 0.06; // ten spreads, eleven leaves

// A leaf: two printed faces on a sheet that bows a little when it is swung.
class Leaf {
  constructor(front, back, { w = W, h = H, t = 0.011, stock, bendy = 1, gloss = 0 } = {}) {
    this.w = w; this.h = h; this.t = t; this.bendy = bendy; this.bend = 0;
    const xs = []; for (let i = 0; i <= 20; i++) xs.push((i / 20) * (w - 0.05)); for (let i = 1; i <= 7; i++) xs.push(w - 0.05 + 0.05 * Math.sin((i / 7) * 1.5708)); this.xs = xs;
    const zh = (x) => { const k = Math.max(0, x - (w - 0.05)); return h / 2 - (0.05 - Math.sqrt(Math.max(0, 0.0025 - k * k))); };
    const tri = [], n = xs.length, V = []; // vertex records: [xi, z, face(0 top,1 bottom,2 edge), u, v, nz]
    const push = (...v) => V.push(v);
    for (let i = 0; i < n - 1; i++) {
      const a = zh(xs[i]), b = zh(xs[i + 1]), u0 = xs[i] / w, u1 = xs[i + 1] / w, v = (z) => 0.5 - z / h;
      push(i, a, 0, u0, v(a)); push(i + 1, b, 0, u1, v(b)); push(i + 1, -b, 0, u1, v(-b)); push(i, a, 0, u0, v(a)); push(i + 1, -b, 0, u1, v(-b)); push(i, -a, 0, u0, v(-a));
      push(i, a, 1, 1 - u0, v(a)); push(i + 1, -b, 1, 1 - u1, v(-b)); push(i + 1, b, 1, 1 - u1, v(b)); push(i, a, 1, 1 - u0, v(a)); push(i, -a, 1, 1 - u0, v(-a)); push(i + 1, -b, 1, 1 - u1, v(-b));
      for (const s of [1, -1]) { const q = [[i, s * a, 2], [i + 1, s * b, 2], [i + 1, s * b, 3], [i, s * a, 2], [i + 1, s * b, 3], [i, s * a, 3]]; if (s < 0) { [q[1], q[2]] = [q[2], q[1]]; [q[4], q[5]] = [q[5], q[4]]; } for (const e of q) push(e[0], e[1], e[2], 0, 0, s, i === n - 2 ? 1 : 0); }
    }
    this.V = V; const g = (this.geo = new THREE.BufferGeometry()), c = V.length;
    this.pos = new Float32Array(c * 3); this.nor = new Float32Array(c * 3); const uv = new Float32Array(c * 2), side = new Float32Array(c);
    V.forEach((v, i) => { uv[i * 2] = v[3]; uv[i * 2 + 1] = v[4]; side[i] = Math.min(2, v[2]); });
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("side", new THREE.BufferAttribute(side, 1));
    // faces lie in the XZ plane, so the fibre lookup uses UV-like local coords through a swizzle in vO
    this.mesh = new THREE.Mesh(g, material({ map: front?.tex, mapB: back?.tex, trans: 0.05, gloss, stock, ax: "xz" })); this.mesh.frustumCulled = false; this.shape(0, true);
  }
  off(x) { const k = x / this.w; return this.bend * k * k; }
  shape(bend, force) {
    if (!force && Math.abs(bend - this.bend) < 1e-4) return; this.bend = bend; const { V, xs, pos, nor, t, w } = this;
    for (let i = 0; i < V.length; i++) {
      const v = V[i], x = xs[v[0]], f = v[2], sl = (2 * bend * x) / (w * w), q = 1 / Math.hypot(1, sl), up = f === 0 || f === 3 ? 0.5 : -0.5;
      pos[i * 3] = x - sl * q * up * t - (bend * bend * 0.6 * x) / w; pos[i * 3 + 1] = this.off(x) + up * t * q; pos[i * 3 + 2] = v[1];
      if (f < 2) { const s = f === 0 ? 1 : -1; nor[i * 3] = -sl * q * s; nor[i * 3 + 1] = q * s; nor[i * 3 + 2] = 0; } else { nor[i * 3] = v[6] ? 1 : 0; nor[i * 3 + 1] = 0; nor[i * 3 + 2] = v[6] ? 0 : v[5]; }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}

export class Book {
  constructor(app) {
    this.app = app; this.g = new THREE.Group(); this.leaves = []; this.angles = new Float32Array(N + 1).fill(0); this.sag = 0; this.lift = 0;
    const cloth = "#23406a";
    this.coverArt = art(144, 198, (x, w, h) => {
      x.fillStyle = cloth; x.fillRect(0, 0, w, h); x.fillStyle = hatch(x, "rgba(255,255,255,.07)", 0.7, 0, 0.3); x.fillRect(0, 0, w, h); x.fillStyle = hatch(x, "rgba(0,0,0,.10)", 0.7, 90, 0.3); x.fillRect(0, 0, w, h);
      const go = "#e2b673"; x.strokeStyle = go; x.lineWidth = 0.7; rr(x, 9, 9, w - 18, h - 18, 2); x.stroke(); x.lineWidth = 0.3; rr(x, 11, 11, w - 22, h - 22, 1.4); x.stroke();
      txt(x, "A letter", w / 2, 62, 23, { font: fat, color: go, align: "center" }); txt(x, "from Bengaluru", w / 2, 78, 13.5, { font: serif, style: "italic", color: go, align: "center" });
      // a book of folds: the mark
      x.save(); x.translate(w / 2, 122); x.strokeStyle = go; x.lineWidth = 0.7; for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI; x.beginPath(); x.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); x.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); x.stroke(); }
      x.beginPath(); x.arc(0, 0, 5, Math.PI, 0); x.moveTo(-30, 0); x.lineTo(30, 0); x.moveTo(-30, 0); x.quadraticCurveTo(-14, 5, 0, 9); x.quadraticCurveTo(14, 5, 30, 0); x.stroke(); x.restore();
      txt(x, "Pranav", w / 2, 168, 9.5, { font: serif, color: go, align: "center" });
    });
    this.pagesR = []; this.pagesL = [];
    // page block wedges
    this.blocks = [1, -1].map((s) => { const m = solid(new THREE.BoxGeometry(1, 1, 1), { kind: 4, stock: "#f3ead6" }); m.userData.s = s; this.g.add(m); return m; });
    for (const b of this.blocks) { b.userData.base = b.geometry.attributes.position.array.slice(); const p = b.geometry.attributes.position, uv = b.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i) + 0.5); }
    const cw = art(144, 198, (x, w, h) => { x.fillStyle = cloth; x.fillRect(0, 0, w, h); }, { q: 0.3 });
    this.back = new Leaf(cw, cw, { w: W + 0.04, h: H + 0.08, t: 0.03, stock: cloth }); this.back.mesh.material.uniforms.core.value.set(cloth); this.back.mesh.position.set(0, 0.016, 0); this.g.add(this.back.mesh);
    this.gut = solid(new THREE.CylinderGeometry(0.009, 0.009, H, 10).rotateX(Math.PI / 2), { stock: "#e9dfca" }); this.g.add(this.gut);
    this.spine = solid(new THREE.BoxGeometry(0.03, 1, H + 0.08), { stock: cloth, trans: 0 }); this.g.add(this.spine);
  }
  // spread i needs a left and right page print; leaves are built once both sides exist
  build(i, right, left) {
    // leaf i: front = right page of spread i, back = left page of spread i+1. Leaf 0 is the cover.
    const cover = i === 0, l = new Leaf(cover ? this.coverArt : right, left, cover ? { w: W + 0.04, h: H + 0.08, t: 0.028, stock: "#23406a" } : {}); if (cover) l.mesh.material.uniforms.trans.value = 0; if (cover) l.mesh.material.uniforms.core.value.set("#23406a");
    this.leaves[i] = l; this.g.add(l.mesh);
  }
  pose(s, vel) {
    const q0 = Math.min(1, Math.max(0, (s - 0.72) / 0.28)), open = smooth(q0, 0, 0.8), A = this.angles, hinge = [];
    for (let i = 0; i <= N; i++) {
      const q = i === 0 ? q0 : Math.min(1, Math.max(0, s - i)), hR = BASE + (N - i) * GAP, hL = 0.018 + i * GAP, hy = lerp(hR, GY, open); hinge[i] = hy;
      const rR = Math.asin((hR - hy) / W), rL = Math.PI - Math.asin((hL - hy) / W);
      let th = lerp(rR, rL, q); if (i < s - 0.5) th -= this.sag; else th += this.sag; if (i === this.liftLeaf) th += this.lift * (th < 1.5708 ? 1 : -1);
      A[i] = th; const l = this.leaves[i]; if (!l) continue;
      const near = i >= Math.floor(s) - 1 && i <= Math.ceil(s) + 0.001; l.mesh.visible = near || i === 0 || Math.abs(i - s) < 1.01;
      const mv = i === 0 ? 0 : q > 0 && q < 1 ? THREE.MathUtils.clamp(-vel * 0.16, -0.2, 0.2) * Math.sin(q * Math.PI) - 0.05 * Math.sin(q * Math.PI * 2) : 0; l.shape(mv * l.bendy);
      l.mesh.position.set(0, hy - (i === 0 ? 0.013 * open : 0), 0); l.mesh.rotation.set(0, 0, th);
    }
    this.gy = lerp(BASE + N * GAP, GY, open); this.open = open; this.gut.visible = s > 0.9; this.gut.position.set(0, this.gy - 0.007, 0);
    const k = Math.min(N, Math.max(0, s)), top = Math.min(N, Math.ceil(s - 1e-3)), hr = BASE + (N - Math.max(top, 0)) * GAP - 0.008, hl = 0.018 + Math.max(0, Math.floor(s + 1e-3) - 1) * GAP - 0.009, c = this.gy;
    for (const b of this.blocks) {
      const S = b.userData.s, base = b.userData.base, p = b.geometry.attributes.position, outer = S > 0 ? hr : hl; b.visible = S > 0 ? hr > 0.035 : s > 1.999;
      const inner = S > 0 ? Math.max(0.034, c - 0.012 * open - 0.004) : c - 0.012, lo = S > 0 ? 0.032 : 0.02;
      for (let i = 0; i < p.count; i++) { const X = (base[i * 3] + 0.5) * (W - 0.012), Y = base[i * 3 + 1] > 0, k2 = X / (W - 0.012); p.setXYZ(i, X * S, Y ? lerp(inner, Math.max(outer, lo + 0.001), k2) : lerp(Math.min(lo, inner - 0.001), lo, k2), base[i * 3 + 2] * (H - 0.012)); }
      if (S < 0 && !b.userData.flip) { b.userData.flip = 1; const a = b.geometry.attributes; for (const n of ["position", "normal", "uv"]) { const z = a[n].itemSize, r = a[n].array; for (let t = 0; t < a[n].count; t += 3) for (let e = 0; e < z; e++) { const x0 = r[(t + 1) * z + e]; r[(t + 1) * z + e] = r[(t + 2) * z + e]; r[(t + 2) * z + e] = x0; } } const o = b.userData.base; for (let t = 0; t < p.count; t += 3) for (let e = 0; e < 3; e++) { const x0 = o[(t + 1) * 3 + e]; o[(t + 1) * 3 + e] = o[(t + 2) * 3 + e]; o[(t + 2) * 3 + e] = x0; } const nn = a.normal.array; for (let t = 0; t < p.count; t++) nn[t * 3] *= -1; }
      p.needsUpdate = true;
    }
    const sh = lerp(BASE + N * GAP + 0.012, 0.03, open); this.spine.scale.y = sh; this.spine.position.set(lerp(-0.012, 0, open), sh / 2, 0); this.spine.scale.x = lerp(1, 5, open);
  }
}

// postmark, dated today in Bengaluru; it runs over the stamp, so both sheets print it
const postmark = (x) => {
  const d = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date());
  x.save(); x.translate(122, 34); x.rotate(-0.16); x.globalAlpha = 0.8; x.strokeStyle = C.ink; x.lineWidth = 0.7; x.beginPath(); x.arc(0, 0, 17, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 11.5, 0, 7); x.stroke();
  const T = "Bengaluru GPO   Bengaluru GPO   "; for (let i = 0; i < T.length; i++) { x.save(); x.rotate((i / T.length) * 6.283); txt(x, T[i], 0, -12.8, 4, { align: "center" }); x.restore(); }
  txt(x, d.split(" ").slice(0, 2).join(" "), 0, 0, 6, { align: "center", weight: 600 }); txt(x, d.split(" ")[2], 0, 6, 5.4, { align: "center" });
  for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(20, -10 + i * 5); for (let k = 0; k <= 40; k++) x.lineTo(20 + k * 1.15, -10 + i * 5 + Math.sin(k * 0.55) * 1.3); x.stroke(); } x.restore();
};

// ---- envelope: flips, unties, opens, lets the book out ----
export class Envelope {
  constructor(app, stamp) {
    this.g = new THREE.Group(); const w = 212, h = 154, st = "#eadfc6";
    const airmail = (x) => { x.save(); x.lineWidth = 5; const per = 2 * (w + h), n = Math.round(per / 15); x.beginPath(); x.rect(2.5, 2.5, w - 5, h - 5); x.setLineDash([per / n / 2, per / n / 2]); x.strokeStyle = C.red; x.stroke(); x.lineDashOffset = per / n / 2; x.strokeStyle = C.navy; x.stroke(); x.fillStyle = st; x.restore(); };
    this.front = art(w, h, (x) => {
      x.fillStyle = st; x.fillRect(0, 0, w, h); x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip(); airmail(x); x.restore();
      txt(x, "To whoever opens this,", 44, 84, 15.5, { font: hand, color: "#1d2f52", rot: -0.025, sx: 1.12 });
      txt(x, "wherever you are", 58, 102, 15.5, { font: hand, color: "#1d2f52", rot: -0.025, sx: 1.12 });
      txt(x, "from Pranav,", 14, 22, 11.5, { font: hand, color: "#1d2f52", sx: 1.1 }); txt(x, "Bengaluru, India", 14, 33, 11.5, { font: hand, color: "#1d2f52", sx: 1.1 });
      postmark(x);
    });
    this.backArt = art(w, h, (x) => {
      x.fillStyle = st; x.fillRect(0, 0, w, h); const fold = (pts, sh) => { x.save(); x.shadowColor = "rgba(60,40,20,.35)"; x.shadowBlur = 8; x.shadowOffsetY = 2; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fillStyle = sh; x.fill(); x.restore(); };
      fold([[0, 0], [92, 74], [0, h]], "#e8dcc2"); fold([[w, 0], [w - 92, 74], [w, h]], "#e8dcc2"); fold([[0, h], [98, 62], [w - 98, 62], [w, h]], "#ecE1c8");
      txt(x, "pranava.dev", w / 2, h - 12, 7, { align: "center", color: C.navy, style: "italic" });
    });
    this.inner = art(w, h, (x) => { x.fillStyle = C.navy; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(240,213,164,.5)"; x.lineWidth = 0.4; for (let j = -1; j < 18; j++) for (let i = -1; i < 24; i++) { const X = i * 9.6 + (j % 2) * 4.8, Y = j * 9; x.beginPath(); x.arc(X, Y, 4.6, Math.PI, 0); x.stroke(); x.beginPath(); x.arc(X, Y, 2.4, Math.PI, 0); x.stroke(); } }, { q: 0.7 });
    this.flapArt = art(w, 92, (x) => { x.fillStyle = "#eee3cb"; x.beginPath(); x.rect(0, 0, w, 92); x.fill(); }, { q: 0.4 });
    this.flapIn = art(w, 92, (x) => { x.drawImage(this.flapArt.cv, 0, 0, w, 92); x.save(); x.beginPath(); x.moveTo(8, 0); x.lineTo(w - 8, 0); x.lineTo(w / 2 + 11, 80); x.quadraticCurveTo(w / 2, 86, w / 2 - 11, 80); x.closePath(); x.clip(); x.drawImage(this.inner.cv, 0, 0, w, h); x.restore(); }, { q: 0.7 });
    const S = (a, o) => { const m = sheet(a, { margin: 0, slip: 0, ox: w / 2, oy: h / 2, ...o }); m.matrixAutoUpdate = true; return m; };
    this.body = new THREE.Group(); this.g.add(this.body);
    // local frame: front face up (+z after tilt). Panels stack in z.
    const pillow = (a) => { const F = new Flex(a, 26, 20, { mapB: this.inner.tex, stock: st, trans: 0.2 }); F.set((u, v, P) => P.set(((u - 0.5) * w) / 100, ((0.5 - v) * h) / 100, 0.085 * (1 - Math.abs(2 * u - 1) ** 5) * (1 - Math.abs(2 * v - 1) ** 5))); return F.mesh; };
    this.f = pillow(this.front); this.body.add(this.f); this.b = pillow(this.backArt); this.b.rotation.x = Math.PI; this.body.add(this.b);
    this.flapG = new THREE.Group(); this.body.add(this.flapG); this.flapG.position.set(0, h / 200, 0);
    this.fl = new Flex(this.flapIn, 14, 14, { mapB: this.flapArt.tex, stock: "#eee3cb", trans: 0.25 }); this.flapG.add(this.fl.mesh); this.drape = -1;
    const franked = art(stamp.w, stamp.h, (x) => { x.drawImage(stamp.cv, 0, 0, stamp.w, stamp.h); x.globalCompositeOperation = "source-atop"; x.rotate(0.035); x.translate(-136, -11.5); postmark(x); }, { q: 1.6 });
    const pil = (x, y) => 0.085 * (1 - Math.abs((x * 200) / w) ** 5) * (1 - Math.abs((y * 200) / h) ** 5), SF = new Flex(franked, 10, 8, { stock: "#fffdf6", trans: 0.1, cutout: true }), sw = stamp.w / 100, shh = stamp.h / 100, cr = Math.cos(-0.035), sr = Math.sin(-0.035);
    SF.set((u, v, P) => { const a1 = u * sw, b1 = -v * shh, X = w / 200 - 0.76 + a1 * cr - b1 * sr, Y = h / 200 - 0.115 + a1 * sr + b1 * cr; P.set(X, Y, pil(X, Y) + 0.006); }); this.stamp = SF.mesh; this.stamp.userData.noShadow = true; this.body.add(this.stamp);
    // wax seal
    const pts = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * 1.5708; pts.push(new THREE.Vector2(Math.cos(a) * 0.028 + 0.105, Math.sin(a) * 0.026)); } pts.push(new THREE.Vector2(0.1, 0.026), new THREE.Vector2(0.092, 0.014), new THREE.Vector2(0.0001, 0.014));
    const lg = new THREE.LatheGeometry(pts, 60), P = lg.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Z = P.getZ(i), a = Math.atan2(Z, X), k = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5) + 0.02 * Math.sin(a * 9 + 2); P.setX(i, X * k); P.setZ(i, Z * k); } lg.computeVertexNormals();
    const wax = { stock: "#8e2214", trans: 0, gloss: 0.6, grain: 0.12, double: true }; this.seal = solid(lg, wax); this.seal.rotation.x = -Math.PI / 2; this.seal.position.set(0, -0.79, -0.006); this.flapG.add(this.seal);
    const pa = art(16, 16, (x) => txt(x, "P", 8, 13, 15, { font: fat, align: "center", color: "#a93a28" }), { q: 2 }); const pm = sheet(pa, { ox: 8, oy: 8, margin: 0, t: 0.012, mat: { stock: "#a93a28", core: "#7c1c10", trans: 0, gloss: 0.6, grain: 0 } }); pm.matrixAutoUpdate = true; pm.rotation.set(Math.PI, 0, 0); pm.position.set(0, -0.79, -0.024); this.flapG.add(pm);
    const uvs = this.fl.geo.attributes.uv; this.layFlap = (k) => { this.fl.set((u, v, P) => { const t = v * (2 - v), y = t * 0.92, hw = Math.max(0.001, (w / 200) * (1 - t + 0.3 * t ** 7 * Math.sqrt(1 - t))), x = (u - 0.5) * 2 * Math.min(hw, w / 200 - 0.004); P.set(x, -y, -pil(x, h / 200 - y) * k - 0.007); }); const p = this.fl.pos; for (let i = 0; i < uvs.count; i++) { const a = (p[i * 3] * 100) / w + 0.5; uvs.setXY(i, this.fl.side[i] ? 1 - a : a, 1 + (p[i * 3 + 1] * 100) / 92); } uvs.needsUpdate = true; }; this.pil = pil; this.pm = pm;
    // string tie
    this.tie = [new Thread(70, 0.0095), new Thread(30, 0.0095), new Thread(30, 0.0095)]; for (const t of this.tie) this.g.add(t.mesh);
  }
  pose(s, book, tight) {
    const w = 2.12, h = 1.54, e = Math.min(1, s / 0.72), untie = smooth(e, 0.0, 0.2), flip = smooth(e, 0.16, 0.42), flap = smooth(e, 0.42, 0.6), out = smooth(e, 0.56, 0.86), away = smooth(s, 0.5, 0.86), th = 0.125;
    this.g.visible = s < 1.6; if (!this.g.visible) { const B = book.g; B.visible = true; B.position.set(0, 0, 0); B.rotation.set(0, 0, 0); B.scale.y = 1; return; }
    const bulge = lerp(1, 0.25, out), a = flip * Math.PI; // turn over the long edge
    const z0 = 0.085 * bulge; this.f.scale.z = this.b.scale.z = bulge; this.f.position.z = 0.003; this.b.position.z = -0.003; this.stamp.scale.z = bulge; this.stamp.position.z = 0.005;
    this.body.rotation.set(-Math.PI / 2 + a, 0, 0);
    this.g.position.set(lerp(0, tight ? -0.95 : -1.55, away), 0.1 * bulge + 0.012 + Math.sin(flip * Math.PI) * 0.86, lerp(0, tight ? -2.75 : -2.15, away)); this.g.rotation.y = lerp(0.045, -0.3, away); this.g.scale.setScalar(1);
    const dr0 = bulge * (1 - flap); if (Math.abs(dr0 - this.drape) > 0.002) { this.drape = dr0; this.layFlap(dr0); const sz = -this.pil(0, h / 2 - 0.79) * dr0 - 0.011; this.seal.position.z = sz; this.pm.position.z = sz - 0.017; } this.flapG.position.z = -0.006; this.flapG.rotation.x = flap * 3.165;
    // book rides inside, turned a quarter, then swings upright
    const B = book.g, land = smooth(s, 0.5, 0.74);
    const inP = new THREE.Vector3(0, 0, 0).applyEuler(this.body.rotation).add(this.g.position);
    const slide = out * 1.75, over = Math.sin(land * Math.PI) * 0.45;
    B.visible = s > 0.24; B.scale.y = lerp(0.3, 1, out); B.rotation.set(0, lerp(Math.PI / 2 + 0.045, 0, land), 0);
    const cx = lerp(0, 0, land), cz = lerp(slide, 0, land); // centre of the closed book
    const half = W / 2, ry = B.rotation.y; B.position.set(cx - Math.cos(ry) * half + half * smooth(s, 0.74, 1), lerp(0.02 + Math.sin(out * 3.14) * 0.06, 0, land) + over, cz + Math.sin(ry) * half);
    // thread
    for (const t of this.tie) t.mesh.visible = untie < 0.995;
    if (untie < 0.995) {
      const y = this.g.position.y + z0 + 0.016, u = untie, dr = (p) => new THREE.Vector3(p[0] + u * u * 1.2, Math.max(0.012, lerp(p[1], 0.012, smooth(u, 0.1, 0.8))), p[2] + u * (1.3 + p[0] * 0.3)), k = 1 - u * 0.4;
      const zz = 0.5, X = w / 2 + 0.012, R = (l) => l.map(dr);
      this.tie[0].set(R([[-X, 0.02, zz - 0.02], [-X - 0.004, y * 0.6, zz], [-X + 0.02, y, zz], [-0.5, y + 0.001, zz + 0.012], [0.32, y + 0.003, zz - 0.004], [0.8, y, zz + 0.006], [X - 0.02, y, zz], [X + 0.004, y * 0.6, zz], [X, 0.02, zz - 0.02]]));
      const L = (s2) => [[0.32, y + 0.012, zz], [0.32 + s2 * 0.1, y + 0.05 * k, zz - 0.06], [0.32 + s2 * 0.24, y + 0.035 * k, zz - 0.045], [0.32 + s2 * 0.22, y + 0.012, zz + 0.05], [0.32 + s2 * 0.07, y + 0.02, zz + 0.03], [0.32, y + 0.02, zz], [0.32 - s2 * 0.05, y + 0.012, zz + 0.09], [0.32 - s2 * 0.12 + 0.02, y + 0.008, zz + 0.2], [0.32 - s2 * 0.1, y + 0.006, zz + 0.3]];
      this.tie[1].set(R(L(1))); this.tie[2].set(R(L(-1)));
    }
  }
}

export function desk(scene, app) {
  const d = solid(new THREE.PlaneGeometry(24, 24, 32, 32).rotateX(-Math.PI / 2), { kind: 1, stock: "#22344e" }); d.userData.noShadow = true; scene.add(d);
  // filter coffee: a steel tumbler sitting in its davara
  const P = (l) => l.map((p) => new THREE.Vector2(...p)), steel = { kind: 2, stock: "#cfd2d4", double: true }, cup = new THREE.Group();
  cup.add(solid(new THREE.LatheGeometry(P([[0.0001, 0.012], [0.2, 0.012], [0.235, 0.03], [0.262, 0.13], [0.268, 0.16], [0.31, 0.168], [0.315, 0.174], [0.31, 0.178], [0.262, 0.17], [0.25, 0.14], [0.225, 0.04], [0.0001, 0.028]]), 72), steel));
  cup.add(solid(new THREE.LatheGeometry(P([[0.0001, 0.034], [0.128, 0.034], [0.135, 0.04], [0.158, 0.36], [0.186, 0.405], [0.19, 0.412], [0.184, 0.414], [0.153, 0.366], [0.147, 0.3]]), 72), steel));
  const cof = solid(new THREE.CircleGeometry(0.151, 48).rotateX(-Math.PI / 2), { stock: "#8a5a34", gloss: 0.7, grain: 0.2, trans: 0 }); cof.position.y = 0.33; cup.add(cof);
  const foam = art(30, 30, (x) => { let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 260; i++) { const a = r() * 6.28, q = 14.4 - r() * r() * 7; x.beginPath(); x.fillStyle = `rgba(222,188,146,${0.3 + r() * 0.5})`; x.arc(15 + Math.cos(a) * q, 15 + Math.sin(a) * q, 0.2 + r() * 0.8, 0, 7); x.fill(); } }, { q: 1.4 });
  cof.material.uniforms.map.value = foam.tex; cof.material.uniforms.hasMap.value = 1;
  scene.add(cup);
  // pencil
  const pen = new THREE.Group(), hexa = solid(new THREE.CylinderGeometry(0.026, 0.026, 1.05, 6), { stock: "#8e2a1c", gloss: 0.55, grain: 0.1, trans: 0 }); hexa.rotation.z = Math.PI / 2; pen.add(hexa);
  const cone = solid(new THREE.CylinderGeometry(0.0065, 0.026, 0.11, 18), { stock: "#d9b588", trans: 0 }); cone.rotation.z = Math.PI / 2; cone.position.x = -0.58; pen.add(cone); const tip = solid(new THREE.CylinderGeometry(0.001, 0.0066, 0.03, 12), { stock: "#22211f", gloss: 0.5, trans: 0 }); tip.rotation.z = Math.PI / 2; tip.position.x = -0.65; pen.add(tip);
  const band = solid(new THREE.CylinderGeometry(0.0268, 0.0268, 0.05, 6), { stock: "#d9a653", gloss: 0.7, grain: 0, trans: 0 }); band.rotation.z = Math.PI / 2; band.position.x = 0.44; pen.add(band);
  scene.add(pen); return { desk: d, cup, pen };
}
