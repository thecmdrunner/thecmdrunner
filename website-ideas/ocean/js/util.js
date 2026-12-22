import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - i), v = f(y - j), w = f(z - k);
  const c = (a, b, d) => hash(i + a, j + b, k + d);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  );
}
export function fbm(x, y, z, oct = 4) {
  let a = 0.5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x, y, z);
    n += a;
    a *= 0.5;
    x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; z = z * 2.03 + 3.1;
  }
  return s / n;
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
/** Tint and place one piece of a hard-surface model, ready for `join`. */
export function part(geo, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, rough = 0.55, metal = 0, emit = 0 } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  const sc = Array.isArray(scale) ? scale : [scale, scale, scale];
  g.applyMatrix4(M.compose(new THREE.Vector3(...at), Q.setFromEuler(E.set(...rot)), new THREE.Vector3(...sc)));
  const n = g.attributes.position.count;
  const c = new THREE.Color(color);
  const col = new Float32Array(n * 3), mat = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col.set([c.r, c.g, c.b], i * 3);
    mat.set([rough, metal, emit], i * 3);
  }
  g.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aMat", new THREE.BufferAttribute(mat, 3));
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "aCol", "aMat"].includes(k)) g.deleteAttribute(k);
  return g;
}
export const join = (parts) => mergeGeometries(parts, false);

/** A box whose edges catch light. */
export function slab(w, h, d, r = 0.05, seg = 2) {
  const s = new THREE.Shape();
  const x = w / 2 - r, y = h / 2 - r;
  r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3);
  s.moveTo(-x, -h / 2);
  s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y);
  s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2);
  s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y);
  s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
  const b = Math.min(r * 0.6, d * 0.3);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 3 });
  g.translate(0, 0, -d / 2 + b);
  return g;
}

export function tube(points, r, seg = 24, sides = 7, closed = false) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed);
  return new THREE.TubeGeometry(c, seg, r, sides, closed);
}

/** Push vertices along their normals by noise and recompute smooth normals. */
export function roughen(geo, amp, freq, seed = 0, oct = 4) {
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = fbm(v.x * freq + seed, v.y * freq + seed * 1.7, v.z * freq - seed, oct) - 0.5;
    const l = v.length() || 1;
    v.multiplyScalar(1 + (n * 2 * amp) / l);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

/** A fish pointing down +x, length 1. */
export function fishGeometry(rings = 6, sides = 5, { deep = 0.17, thick = 0.075, fork = 0.13 } = {}) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    const x = 0.5 - u * 0.8;
    const k = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62) * 0.94 + 0.02), 0.85);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      pos.push(x, Math.sin(a) * deep * k * (Math.sin(a) < 0 ? 1.08 : 1), Math.cos(a) * thick * k);
      uv.push(u, Math.sin(a) * 0.5 + 0.5);
    }
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = a + sides, d = b + sides;
      idx.push(a, c, b, b, c, d);
    }
  const fin = (pts, v) => {
    const s = pos.length / 3;
    pts.forEach((p) => { pos.push(...p); uv.push(1.2, v); });
    for (let i = 1; i < pts.length - 1; i++) idx.push(s, s + i, s + i + 1);
  };
  fin([[-0.27, 0, 0], [-0.5, fork + 0.05, 0], [-0.4, 0, 0]], 0.7);
  fin([[-0.27, 0, 0], [-0.4, 0, 0], [-0.5, -fork - 0.05, 0]], 0.3);
  fin([[0.16, deep * 0.9, 0], [-0.02, deep * 1.55, 0], [-0.16, deep * 0.6, 0]], 0.9);
  fin([[0.02, -deep * 0.9, 0], [-0.12, -deep * 1.45, 0], [-0.18, -deep * 0.55, 0]], 0.1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
