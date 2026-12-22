// Print, then die-cut. Art is drawn on a canvas in millimetres (100 mm = 1 world unit);
// the cutter traces its silhouette, leaves a paper margin, and returns a sheet with thickness.
import * as THREE from "three";
import { material } from "./engine.js";

export const C = { paper: "#f6efdf", cream: "#fff5df", navy: "#203e65", deep: "#14283f", red: "#9b2f1f", gold: "#c98a3c", sand: "#f0d5a4", ink: "#1d1b17", khaki: "#b39a6b", mist: "#a9b4bc" };
export const cfg = { density: 5, aniso: 8 };

export function art(w, h, draw, o = {}) {
  const d = cfg.density * (o.q ?? 1), cv = document.createElement("canvas");
  cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  const x = cv.getContext("2d"); x.scale(d, d); x.lineJoin = "round"; x.lineCap = "butt"; x.textBaseline = "alphabetic";
  const a = { cv, w, h, d, x, draw };
  draw(x, w, h);
  const t = (a.tex = new THREE.CanvasTexture(cv));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = cfg.aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  a.redraw = (f = draw) => { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.restore(); x.save(); f(x, w, h); x.restore(); t.needsUpdate = true; };
  return a;
}

function contours(a, margin, x0, x1) {
  const pad = 3, long = Math.max(a.w, a.h), s = Math.min(3.2, 420 / long), W = Math.ceil(a.w * s) + pad * 2, H = Math.ceil(a.h * s) + pad * 2;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high";
  const put = (ox, oy) => g.drawImage(a.cv, pad + ox * s, pad + oy * s, a.w * s, a.h * s);
  put(0, 0);
  if (margin) for (const r of [margin, margin * 0.55]) for (let i = 0; i < 20; i++) put(Math.cos((i / 20) * 6.2832) * r, Math.sin((i / 20) * 6.2832) * r);
  const d = g.getImageData(0, 0, W, H).data, m = new Float32Array(W * H);
  const cl = (x0 ?? 0) * s + pad, cr = (x1 ?? a.w) * s + pad;
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) if (i >= Math.floor(cl) - 0.01 && i <= Math.ceil(cr) + 0.01 && i >= pad - 1 && i <= W - pad && j >= pad - 1 && j <= H - pad) m[j * W + i] = d[(j * W + i) * 4 + 3] / 255;
  const T = 0.5, segs = new Map(), P = [];
  const id = (i, j, v) => (j * W + i) * 2 + v; // edge ids: 0 horizontal from (i,j), 1 vertical
  const pt = (e) => { if (P[e]) return P[e]; const v = e & 1, k = e >> 1, i = k % W, j = (k / W) | 0, A = m[k], B = m[v ? k + W : k + 1], f = (T - A) / (B - A || 1e-6); return (P[e] = v ? [i, j + f] : [i + f, j]); };
  const add = (a1, b1) => segs.set(a1, b1);
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const k = j * W + i, q = (m[k] > T ? 1 : 0) | (m[k + 1] > T ? 2 : 0) | (m[k + W + 1] > T ? 4 : 0) | (m[k + W] > T ? 8 : 0);
    if (!q || q === 15) continue;
    const t = id(i, j, 0), r = id(i + 1, j, 1), b = id(i, j + 1, 0), l = id(i, j, 1);
    // inside kept on the right hand while walking
    switch (q) {
      case 1: add(l, t); break; case 2: add(t, r); break; case 3: add(l, r); break; case 4: add(r, b); break;
      case 5: add(l, t); add(r, b); break; case 6: add(t, b); break; case 7: add(l, b); break; case 8: add(b, l); break;
      case 9: add(b, t); break; case 10: add(t, r); add(b, l); break; case 11: add(b, r); break; case 12: add(r, l); break; case 13: add(r, t); break; case 14: add(t, l); break;
    }
  }
  const loops = [];
  while (segs.size) {
    const st = segs.keys().next().value; let e = st; const L = [];
    while (segs.has(e)) { const n = segs.get(e); segs.delete(e); L.push(pt(e)); e = n; }
    if (e !== st || L.length < 4) continue;
    let q = rdp(L, 0.42).map(([X, Y]) => [Math.min(Math.max(X, cl), cr), Y]);
    q = q.map(([X, Y]) => [Math.abs(X - cl) < 1.05 ? cl : Math.abs(X - cr) < 1.05 ? cr : X, Y]).map(([X, Y]) => [(X - pad) / s, (Y - pad) / s]);
    const ar = THREE.ShapeUtils.area(q.map((p) => ({ x: p[0], y: p[1] })));
    if (Math.abs(ar) > 1.2) loops.push({ q, ar });
  }
  return loops;
}
function rdp(p, eps) {
  let far = 0, fd = 0; for (let i = 1; i < p.length; i++) { const d = (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const run = (a) => {
    const keep = new Uint8Array(a.length); keep[0] = keep[a.length - 1] = 1; const st = [[0, a.length - 1]];
    while (st.length) {
      const [i, j] = st.pop(), [ax, ay] = a[i], dx = a[j][0] - ax, dy = a[j][1] - ay, L = Math.hypot(dx, dy) || 1; let b = 0, bi = -1;
      for (let k = i + 1; k < j; k++) { const d = Math.abs((a[k][0] - ax) * dy - (a[k][1] - ay) * dx) / L; if (d > b) { b = d; bi = k; } }
      if (b > eps) { keep[bi] = 1; st.push([i, bi], [bi, j]); }
    }
    return a.filter((_, i) => keep[i]);
  };
  const A = run(p.slice(0, far + 1)), B = run([...p.slice(far), p[0]]);
  return [...A.slice(0, -1), ...B.slice(0, -1)];
}
const inside = (p, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > p[1] !== q[j][1] > p[1] && p[0] < ((q[j][0] - q[i][0]) * (p[1] - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };

const cache = new Map();
export function cutGeometry(a, o = {}) {
  const { ox = a.w / 2, oy = a.h, margin = 1.1, t = 0.007, x0, x1 } = o;
  const loops = contours(a, margin, x0, x1); if (!loops.length) return new THREE.BufferGeometry();
  const sign = Math.sign(loops.reduce((m, l) => (Math.abs(l.ar) > Math.abs(m.ar) ? l : m)).ar);
  const outs = loops.filter((l) => Math.sign(l.ar) === sign).map((l) => ({ q: l.q, holes: [] }));
  if (!o.solid) for (const h of loops) if (Math.sign(h.ar) !== sign) outs.find((k) => inside(h.q[0], k.q))?.holes.push(h.q);
  const pos = [], nor = [], uv = [], side = [], T = t / 2;
  const P = ([X, Y]) => [(X - ox) / 100, (oy - Y) / 100], U = ([X, Y]) => [X / a.w, 1 - Y / a.h];
  for (const s of outs) {
    const v2 = (q) => q.map((p) => new THREE.Vector2(p[0], -p[1]));
    let c = s.q, hs = s.holes; if (THREE.ShapeUtils.isClockWise(v2(c))) c = c.slice().reverse(); hs = hs.map((h) => (THREE.ShapeUtils.isClockWise(v2(h)) ? h : h.slice().reverse()));
    const tris = THREE.ShapeUtils.triangulateShape(v2(c), hs.map(v2)), all = [...c, ...hs.flat()];
    for (const f of tris) {
      for (const i of f) { const p = P(all[i]), u = U(all[i]); pos.push(p[0], p[1], T); nor.push(0, 0, 1); uv.push(...u); side.push(0); }
      for (const i of [f[0], f[2], f[1]]) { const p = P(all[i]), u = U(all[i]); pos.push(p[0], p[1], -T); nor.push(0, 0, -1); uv.push(1 - u[0], u[1]); side.push(1); }
    }
    for (const L of [c, ...hs]) for (let i = 0; i < L.length; i++) {
      const A = P(L[i]), B = P(L[(i + 1) % L.length]), dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, n = [dy / l, -dx / l, 0];
      for (const [q, z] of [[A, -T], [B, -T], [B, T], [A, -T], [B, T], [A, T]]) { pos.push(q[0], q[1], z); nor.push(...n); uv.push(0, 0); side.push(2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("side", new THREE.Float32BufferAttribute(side, 1));
  return g;
}

let reg = 3; const rnd = () => ((reg = (reg * 48271) % 2147483647) / 2147483647) - 0.5;
export function sheet(a, o = {}) {
  const key = `${o.ox}|${o.oy}|${o.margin}|${o.t}|${o.x0}|${o.x1}|${o.solid}`;
  a.geos ||= new Map(); if (!a.geos.has(key)) a.geos.set(key, cutGeometry(a, o));
  const m = new THREE.Mesh(a.geos.get(key), material({ map: a.tex, mapB: o.back?.tex, ...o.mat }));
  // the print never lands exactly on the cut
  if (o.slip !== 0) m.material.uniforms.shift.value.set((rnd() * 0.55) / a.w, (rnd() * 0.55) / a.h);
  m.matrixAutoUpdate = false; m.frustumCulled = false;
  return m;
}

// generic mesh helpers for the few things that are not flat sheets
export function solid(geo, o = {}) {
  if (geo.index) geo = geo.toNonIndexed();
  if (!geo.attributes.side) geo.setAttribute("side", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(o.side ?? 0), 1));
  const m = new THREE.Mesh(geo, material(o)); m.frustumCulled = false; return m;
}

// ---- ink ----
const pats = new Map();
export function hatch(x, color, gap = 1, ang = 45, w = 0.3) {
  const key = color + gap + ang + w; let c = pats.get(key);
  if (!c) { c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.strokeStyle = color; g.lineWidth = (w / gap) * 32; g.beginPath(); for (const y of [16, 48]) { g.moveTo(-4, y); g.lineTo(68, y); } g.stroke(); pats.set(key, c); }
  const p = x.createPattern(c, "repeat"); const s = (gap * 2) / 64; p.setTransform(new DOMMatrix().rotate(ang).scale(s)); return p;
}
export function dots(x, color, gap = 1.4, r = 0.35, ang = 30) {
  const key = "d" + color + r / gap; let c = pats.get(key);
  if (!c) { c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.fillStyle = color; g.beginPath(); g.arc(32, 32, (r / gap) * 64, 0, 7); g.fill(); pats.set(key, c); }
  const p = x.createPattern(c, "repeat"); p.setTransform(new DOMMatrix().rotate(ang).scale(gap / 64)); return p;
}
export function rr(x, X, Y, w, h, r = 0) { x.beginPath(); x.roundRect(X, Y, w, h, r); }
export const serif = "Newsreader, Georgia, serif", fat = "'Rozha One', Newsreader, Georgia, serif", hand = "'Nanum Pen Script', cursive", sig = "'Mrs Saint Delafield', cursive";
export function txt(x, s, X, Y, size, o = {}) {
  x.save(); x.font = `${o.style ?? ""} ${o.weight ?? 400} ${size}px ${o.font ?? serif}`; x.fillStyle = o.color ?? C.ink; x.textAlign = o.align ?? "left"; if (o.ls) x.letterSpacing = o.ls + "px";
  x.translate(X, Y); if (o.rot) x.rotate(o.rot); if (o.sx) x.scale(o.sx, 1);
  let sc = 1; if (o.max) { const w = x.measureText(s).width; if (w > o.max) sc = o.max / w; } x.scale(sc, sc);
  if (o.stroke) { x.strokeStyle = o.stroke; x.lineWidth = o.lw ?? 1; x.lineJoin = "round"; x.strokeText(s, 0, 0); }
  x.fillText(s, 0, 0); const w = x.measureText(s).width * sc; x.restore(); return w;
}
export function para(x, s, X, Y, size, width, o = {}) {
  x.save(); x.font = `${o.style ?? ""} ${o.weight ?? 400} ${size}px ${o.font ?? serif}`; const lines = []; let l = "";
  for (const w of s.split(" ")) { const t = l ? l + " " + w : w; if (x.measureText(t).width > width && l) { lines.push(l); l = w; } else l = t; } lines.push(l); x.restore();
  lines.forEach((q, i) => txt(x, q, X, Y + i * size * (o.lh ?? 1.36), size, o)); return Y + lines.length * size * (o.lh ?? 1.36);
}
