// Geometry builder. Collects quads per material and 48 m chunk, bakes every lamp into vertices, then hands back meshes.
import { BufferAttribute, BufferGeometry, Color, Matrix4, Mesh, Vector3, Sphere } from 'three';

const CH = 48, cache = new Map();
export const hex = c => {
  if (Array.isArray(c)) return c;
  let v = cache.get(c); if (!v) { const k = new Color(c); v = [k.r, k.g, k.b]; cache.set(c, v); } return v;
};
export function rng(seed) { let a = seed * 7919 + 13 | 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const V = () => new Vector3(), a = V(), b = V(), c = V(), n = V();
const P = [V(), V(), V(), V()];

class Buf { constructor() { this.p = []; this.n = []; this.u = []; this.t = []; this.d = []; this.i = []; } }

export class Builder {
  constructor() { this.bufs = new Map(); this.lamps = []; this.halos = []; this.wires = []; this.m = new Matrix4(); this.chunk = 0; this.tag = ''; this.defaults = {}; }
  at(m, s, fn) { const pm = this.m, pc = this.chunk; this.m = pm.clone().identity().multiply(m); this.chunk = Math.floor(s / CH); fn(this); this.m = pm; this.chunk = pc; }
  sub(m, fn) { const pm = this.m; this.m = pm.clone().multiply(m); fn(this); this.m = pm; }
  move(x, y, z, ry, fn, rx = 0, rz = 0, k = 1) {
    const m = new Matrix4().makeRotationY(ry || 0); if (rx) m.multiply(new Matrix4().makeRotationX(rx)); if (rz) m.multiply(new Matrix4().makeRotationZ(rz));
    if (k !== 1) m.scale(new Vector3(k, k, k)); m.setPosition(x, y, z); this.sub(m, fn);
  }
  buf(mat) { const k = mat + '|' + this.chunk + '|' + this.tag; let q = this.bufs.get(k); if (!q) this.bufs.set(k, q = new Buf()); return q; }
  world(x, y, z) { return new Vector3(x, y, z).applyMatrix4(this.m); }

  /** Four corners, counter-clockwise from bottom left. o: tint, ao (number or fn(localY)), glow, kind, seed, seg, flat normal override. */
  quad(mat, p0, p1, p2, p3, uv = [0, 0, 1, 1], o = {}) {
    const q = this.buf(mat), m = this.m, seg = o.seg ?? 1.7;
    P[0].set(...p0); P[1].set(...p1); P[2].set(...p2); P[3].set(...p3);
    const w = Math.max(P[0].distanceTo(P[1]), P[3].distanceTo(P[2])), h = Math.max(P[0].distanceTo(P[3]), P[1].distanceTo(P[2]));
    const nx = Math.min(24, Math.max(1, Math.ceil(w / seg))), ny = Math.min(24, Math.max(1, Math.ceil(h / seg)));
    if (o.n) n.set(...o.n); else { n.crossVectors(a.subVectors(P[1], P[0]), b.subVectors(P[3], P[0])); if (n.lengthSq() < 1e-12) n.crossVectors(a.subVectors(P[2], P[1]), b.subVectors(P[3], P[1])); }
    n.transformDirection(m);
    const t = hex(o.tint ?? '#fff'), base = q.p.length / 3, glow = o.glow ?? 0, kind = o.kind ?? 0, seed = o.seed ?? 0, rough = o.rough;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny;
      a.lerpVectors(P[0], P[1], u); b.lerpVectors(P[3], P[2], u); c.lerpVectors(a, b, v);
      const ao = typeof o.ao === 'function' ? o.ao(c.y, c.x, c.z) : o.ao ?? 1;
      c.applyMatrix4(m); q.p.push(c.x, c.y, c.z); q.n.push(n.x, n.y, n.z);
      q.u.push(uv[0] + (uv[2] - uv[0]) * u, uv[1] + (uv[3] - uv[1]) * v);
      q.t.push(t[0], t[1], t[2]); q.d.push(rough ?? ao, rough !== undefined ? (o.metal ?? 0) : glow, rough !== undefined ? glow : seed, kind);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = base + j * (nx + 1) + i; q.i.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); }
  }
  /** Rectangle facing +z. */
  rect(mat, x0, y0, x1, y1, z, uv, o) { this.quad(mat, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], uv, o); }
  /** Box. o.skip is a string of faces to leave out: l r t b f k. o.uvs scales the tile in repeats per metre, o.fit maps 0..1. */
  box(mat, x0, y0, z0, x1, y1, z1, o = {}) {
    const k = o.uvs ?? .34, sk = o.skip || '', r = o.off ?? 0, U = (w, h) => o.uv ?? (o.fit ? [0, 0, 1, 1] : [r, r, r + w * k, r + h * k]);
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    if (!sk.includes('f')) this.quad(mat, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], U(w, h), o);
    if (!sk.includes('k')) this.quad(mat, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], U(w, h), o);
    if (!sk.includes('r')) this.quad(mat, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], U(d, h), o);
    if (!sk.includes('l')) this.quad(mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], U(d, h), o);
    if (!sk.includes('t')) this.quad(mat, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], U(w, d), o);
    if (!sk.includes('b')) this.quad(mat, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], U(w, d), o);
  }
  /** General grid surface: f(u,v) -> [x,y,z]. Smooth normals. */
  grid(mat, nu, nv, f, o = {}) {
    const q = this.buf(mat), base = q.p.length / 3, pts = [], uv = o.uv ?? [0, 0, 1, 1], t = hex(o.tint ?? '#fff');
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(new Vector3(...f(i / nu, j / nv)));
    const g = (i, j) => pts[(o.wrapU ? (i + nu) % nu : Math.min(nu, Math.max(0, i))) + Math.min(nv, Math.max(0, j)) * (nu + 1)];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      n.crossVectors(a.subVectors(g(i + 1, j), g(i - 1, j)), b.subVectors(g(i, j + 1), g(i, j - 1)));
      if (n.lengthSq() < 1e-14) n.set(0, j ? 1 : -1, 0); n.normalize(); if (o.flip) n.negate();
      n.transformDirection(this.m); c.copy(g(i, j)); if (o.wrapU && i === nu) c.copy(pts[j * (nu + 1)]);
      const ao = typeof o.ao === 'function' ? o.ao(c.y, c.x, c.z) : o.ao ?? 1; c.applyMatrix4(this.m);
      q.p.push(c.x, c.y, c.z); q.n.push(n.x, n.y, n.z); q.u.push(uv[0] + (uv[2] - uv[0]) * i / nu, uv[1] + (uv[3] - uv[1]) * j / nv); q.t.push(...t);
      q.d.push(o.rough ?? ao, o.rough !== undefined ? (o.metal ?? 0) : (o.glow ?? 0), o.rough !== undefined ? (o.glow ?? 0) : (o.seed ?? 0), o.kind ?? 0);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = base + j * (nu + 1) + i, e = k + nu + 1; o.flip ? q.i.push(k, e + 1, k + 1, k, e, e + 1) : q.i.push(k, k + 1, e + 1, k, e + 1, e); }
  }
  lathe(mat, x, y, z, prof, seg = 10, o = {}) {
    this.grid(mat, seg, prof.length - 1, (u, v) => { const p = prof[Math.round(v * (prof.length - 1))], t = u * Math.PI * 2; return [x + Math.cos(t) * p[0], y + p[1], z - Math.sin(t) * p[0]]; }, { wrapU: true, ...o });
  }
  cyl(mat, x, y, z, r0, r1, h, seg = 8, o = {}) { this.lathe(mat, x, y, z, o.cap === false ? [[r0, 0], [r1, h]] : [[r0, 0], [r1, h], [r1 * .999, h], [0, h]], seg, o); }
  tube(mat, pts, r, seg = 6, o = {}) {
    const ps = pts.map(p => new Vector3(...p)), N = ps.length - 1, fr = [];
    let up = new Vector3(0, 0, 1);
    for (let i = 0; i <= N; i++) {
      const t = new Vector3().subVectors(ps[Math.min(N, i + 1)], ps[Math.max(0, i - 1)]).normalize();
      if (i === 0 && Math.abs(t.z) > .9) up.set(1, 0, 0);
      const s = new Vector3().crossVectors(up, t).normalize(); up = new Vector3().crossVectors(t, s).normalize(); fr.push([s, up.clone()]);
    }
    this.grid(mat, seg, N, (u, v) => { const i = Math.round(v * N), t = u * Math.PI * 2, R = typeof r === 'function' ? r(i / N) : r, [s, w] = fr[i], p = ps[i]; const C = Math.cos(t) * R, S = Math.sin(t) * R; return [p.x + s.x * C + w.x * S, p.y + s.y * C + w.y * S, p.z + s.z * C + w.z * S]; }, { wrapU: true, ...o });
  }
  /** kind 'sod' street lamp, 'shop' tube or bulb. */
  light(x, y, z, col, i = 1, r = 14, kind = 'shop', dir) {
    const l = { p: this.world(x, y, z), c: hex(col), i, r, kind, dir: dir && new Vector3(...dir).transformDirection(this.m) }; this.lamps.push(l); return l;
  }
  halo(x, y, z, size, col, k = 1, kind = 0) { this.halos.push({ p: this.world(x, y, z), size, c: hex(col), k, kind }); }
  wire(pts, r = .012, extra = 0) { this.wires.push({ p: pts.map(p => this.world(...p)), r, extra }); }
  sag(p0, p1, sag, r, n = 9) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t - sag * 4 * t * (1 - t), p0[2] + (p1[2] - p0[2]) * t]); } this.wire(o, r); }

  bakeAt(px, py, pz, nx, ny, nz, wrap, out) {
    out[0] = out[1] = out[2] = out[3] = 0;
    for (const l of this.near(px, pz)) {
      const dx = l.p.x - px, dy = l.p.y - py, dz = l.p.z - pz, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > l.r * l.r) continue;
      const d = Math.sqrt(d2) + 1e-4, nl = (nx * dx + ny * dy + nz * dz) / d;
      let k = Math.max(0, (nl + wrap) / (1 + wrap)); if (!k) continue;
      const w = 1 - d2 / (l.r * l.r); k *= l.i * w * w / (1.1 + d2 * .22);
      if (l.dir) { const q = -(l.dir.x * dx + l.dir.y * dy + l.dir.z * dz) / d; k *= Math.max(0, Math.min(1, (q - .1) / .6)); }
      if (l.kind === 'sod') out[3] += k; else { out[0] += k * l.c[0]; out[1] += k * l.c[1]; out[2] += k * l.c[2]; }
    }
  }
  near(x, z) {
    if (!this.cells) { this.cells = new Map(); for (const l of this.lamps) { const r = l.r, i0 = Math.floor((l.p.x - r) / 12), i1 = Math.floor((l.p.x + r) / 12), j0 = Math.floor((l.p.z - r) / 12), j1 = Math.floor((l.p.z + r) / 12); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 4096 + j; let v = this.cells.get(k); if (!v) this.cells.set(k, v = []); v.push(l); } } }
    return this.cells.get(Math.floor(x / 12) * 4096 + Math.floor(z / 12)) || [];
  }
  meshes(mats, wraps = {}) {
    const out = [], L = [0, 0, 0, 0];
    for (const [key, q] of this.bufs) {
      const [mat, ch, tag] = key.split('|'), g = new BufferGeometry(), nv = q.p.length / 3, wrap = wraps[mat] ?? .12;
      const p = new Float32Array(q.p), nn = new Float32Array(q.n), lit = new Float32Array(nv * 4);
      if (!mats[mat].userData.dynamic) for (let i = 0; i < nv; i++) { this.bakeAt(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2], wrap, L); lit.set(L, i * 4); }
      g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('normal', new BufferAttribute(nn, 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(q.u), 2)); g.setAttribute('tint', new BufferAttribute(new Float32Array(q.t), 3));
      g.setAttribute('dat', new BufferAttribute(new Float32Array(q.d), 4)); g.setAttribute('lit', new BufferAttribute(lit, 4));
      g.setIndex(nv > 65535 ? new BufferAttribute(new Uint32Array(q.i), 1) : new BufferAttribute(new Uint16Array(q.i), 1));
      g.computeBoundingSphere(); const mesh = new Mesh(g, mats[mat]); mesh.name = mat; mesh.userData = { chunk: +ch, tag }; mesh.matrixAutoUpdate = false; out.push(mesh);
    }
    this.bufs.clear(); return out;
  }
}
