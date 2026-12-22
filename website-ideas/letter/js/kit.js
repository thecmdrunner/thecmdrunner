import * as THREE from "three";
import { sheet, solid, art, C } from "./cut.js";
import { Frame, boxR, boxL, vR, vL, wallR, wallL, pageR, pageL, within, seat, at } from "./fold.js";

// A number with weight: follows a finger closely, settles into detents when let go.
export class Param {
  constructor(v = 0, o = {}) { Object.assign(this, { v, to: v, vel: 0, k: 90, c: 15, min: 0, max: 1, held: false, step: 0 }, o); }
  set(t) { this.to = Math.min(this.max, Math.max(this.min, t)); }
  tick(dt) {
    const k = this.held ? 420 : this.k, c = this.held ? 38 : this.c, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) { this.vel += ((this.to - this.v) * k - this.vel * c) * h; this.v += this.vel * h; }
    if (Math.abs(this.vel) < 6e-4 && Math.abs(this.to - this.v) < 2e-4) { this.v = this.to; this.vel = 0; return false; }
    return true;
  }
}

export class Spread {
  constructor(app, def) { this.app = app; this.def = def; this.g = new THREE.Group(); this.g.visible = false; this.f = new Frame(); this.items = []; this.hits = []; this.p = {}; this.cut = { cutR: { value: new THREE.Vector4(0, 0, 0, -1) }, cutL: { value: new THREE.Vector4(0, 0, 0, -1) } }; }
  // offs: [u, v, rot, lay] or a function returning them
  add(mesh, place, offs) { this.g.add(mesh); const it = { mesh, place, offs }; this.items.push(it); mesh.userData.it = it; return mesh; }
  flat(side, a, x, z, o = {}) { const m = sheet(a, { ox: a.w / 2, oy: a.h / 2, ...o }); return this.add(m, (side > 0 ? pageR : pageL)(x, z), o.at ?? [0, 0, o.rot ?? 0, 0.004 + (o.lay ?? 0) * 0.008]); }
  pair(a, fr, fl, o = {}) {
    const ox = o.ox ?? a.w / 2, slip = [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5], out = [];
    for (const s of [1, -1]) {
      if (o.only && o.only !== s) continue;
      const m = sheet(a, { oy: a.h, ...o, ox, x0: s > 0 ? ox : 0, x1: s > 0 ? a.w : ox }); m.material.uniforms.shift.value.set(slip[0] / a.w, slip[1] / a.h); if (o.sc) m.geometry = m.geometry.clone().scale(o.sc, o.sc, 1);
      this.slit(m); const f0 = o.offs; this.add(m, s > 0 ? fr : fl, f0 ? (typeof f0 === "function" ? () => f0(s) : f0) : [0, o.v ?? 0, 0, (o.lay ?? 0) * 0.011]); out.push(m);
    }
    return out;
  }
  box(a, z, d, o = {}) {
    const r = this.pair(a, boxR(z, d, o.dir ?? 1), boxL(z, d, o.dir ?? 1), o);
    if (o.wall) { const [dep, h, col] = o.wall, w = wallArt(dep * 100, h, col); for (const [s, f] of [[1, wallR], [-1, wallL]]) this.add(sheet(w, { ox: s > 0 ? 0 : w.w, margin: 0, mat: col ? { stock: col, core: col } : {} }), f(d, z)); }
    return r;
  }
  vee(a, z, al, o = {}) { return this.pair(a, vR(z, al, o.dir ?? 1), vL(z, al, o.dir ?? 1), o); }
  // pieces wider than their glue line pass through a slit in the page: cut them at the paper
  slit(m) { m.userData.cut = this.cut; Object.assign(m.material.uniforms, this.cut); return m; }
  // make a mesh draggable. axis() returns two world points spanning 0..1 of the parameter
  grab(meshes, h) { for (const m of [meshes].flat()) { m.userData.grab = h; this.hits.push(m); } return h; }
  frame(place, offs) { const b = place(this.f); return offs ? within(b, ...offs) : b; }
  update(thR, thL, gy, bR, bL) {
    const f = this.f; f.set(thR, thL, gy); f.bR = bR; f.bL = bL; const memo = new Map();
    this.g.visible = f.phi > 0.03; if (!this.g.visible) return;
    for (const [c, n] of [[this.cut.cutR, f.nR], [this.cut.cutL, f.nL]]) c.value.set(n.x, n.y, n.z, n.dot(f.O) - 0.008);
    this.before?.(f);
    for (const it of this.items) {
      let b = memo.get(it.place); if (!b) memo.set(it.place, (b = it.place(f)));
      const o = typeof it.offs === "function" ? it.offs(f) : it.offs;
      if (o === null) { it.mesh.visible = false; continue; } it.mesh.visible = true;
      seat(it.mesh, o ? within(b, o[0], o[1], o[2] ?? 0, (o[3] ?? 0) * (0.15 + 0.85 * f.pack)) : b);
    }
    this.after?.(f);
  }
  tick(dt) { let m = false; for (const k in this.p) if (this.p[k].tick(dt)) m = true; return (this.anim?.(dt) ?? false) || m; }
}
const walls = new Map();
function wallArt(dep, h, col = C.paper) { const k = dep + "|" + h + col; if (!walls.has(k)) walls.set(k, art(dep, h, (x) => { x.fillStyle = col; x.fillRect(0, 0, dep, h); x.fillStyle = "rgba(20,40,63,.10)"; x.fillRect(0, 0, dep, h); }, { q: 0.4 })); return walls.get(k); }

// Red thread: a tube through moving points
export class Thread {
  constructor(n = 60, r = 0.0085, o = {}) {
    this.n = n; this.rad = r; const S = 6, v = (n + 1) * (S + 1), idx = [];
    this.S = S; const g = (this.geo = new THREE.BufferGeometry());
    this.pos = new Float32Array(v * 3); this.nor = new Float32Array(v * 3); const uv = new Float32Array(v * 2);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= S; j++) { const k = i * (S + 1) + j; uv[k * 2] = i / n; uv[k * 2 + 1] = j / S; if (i < n && j < S) idx.push(k, k + S + 1, k + 1, k + 1, k + S + 1, k + S + 2); }
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("side", new THREE.BufferAttribute(new Float32Array(v), 1)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, solid(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([], 3)), { kind: 3, stock: o.color ?? "#b3271a", twist: o.twist ?? 420, double: true }).material); this.mesh.frustumCulled = false;
  }
  set(points) {
    const c = new THREE.CatmullRomCurve3(points, false, "centripetal"), { n, S, pos, nor, rad } = this, q = c.getSpacedPoints(n), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0.13, 1, 0.21).normalize();
    for (let i = 0; i <= n; i++) {
      t.subVectors(q[Math.min(n, i + 1)], q[Math.max(0, i - 1)]).normalize(); a.crossVectors(t, up); if (a.lengthSq() < 1e-3) a.set(1, 0, 0); a.normalize(); b.crossVectors(a, t);
      for (let j = 0; j <= S; j++) { const an = (j / S) * 6.28319, k = (i * (S + 1) + j) * 3, cx = Math.cos(an), sx = Math.sin(an);
        for (const [m, ax] of [[0, "x"], [1, "y"], [2, "z"]]) { const nn = a[ax] * cx + b[ax] * sx; nor[k + m] = nn; pos[k + m] = q[i][ax] + nn * rad; } }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true; this.pts = q;
  }
}

// Verlet rope, used for the chain and anything that hangs
export class Rope {
  constructor(n, len) { this.p = Array.from({ length: n }, (_, i) => new THREE.Vector3(i * len, 0.5, 0)); this.q = this.p.map((v) => v.clone()); this.len = len; this.fresh = true; }
  step(dt, A, B, floor, onHit) {
    const { p, q, len } = this, n = p.length; if (this.fresh) { p.forEach((v, i) => { v.lerpVectors(A, B, i / (n - 1)); q[i].copy(v); }); this.fresh = false; }
    const h = Math.min(dt, 0.033); let move = 0;
    for (let i = 1; i < n - 1; i++) { const v = p[i], x = v.x, y = v.y, z = v.z; v.x += (v.x - q[i].x) * 0.955; v.y += (v.y - q[i].y) * 0.955 - 7 * h * h; v.z += (v.z - q[i].z) * 0.955; q[i].set(x, y, z); }
    for (let k = 0; k < 26; k++) {
      p[0].copy(A); p[n - 1].copy(B);
      for (let i = 0; i < n - 1; i++) { const a = p[i], b = p[i + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-5, s = ((d - len) / d) * 0.5, wa = i === 0 ? 0 : i === n - 2 ? 2 : 1, wb = i === n - 2 ? 0 : i === 0 ? 2 : 1; a.x += dx * s * wa; a.y += dy * s * wa; a.z += dz * s * wa; b.x -= dx * s * wb; b.y -= dy * s * wb; b.z -= dz * s * wb; }
      for (let i = 1; i < n - 1; i++) { const y = floor(p[i]); if (p[i].y < y) { p[i].y = y; q[i].x += (p[i].x - q[i].x) * 0.4; q[i].z += (p[i].z - q[i].z) * 0.4; } }
    }
    for (let i = 1; i < n - 1; i++) move = Math.max(move, p[i].distanceTo(q[i])); return move;
  }
}
export { THREE, sheet, solid, art, C, at, within, seat };

// A sheet that can curl: grid of points supplied by a callback (a across, b down, both 0..1)
export class Flex {
  constructor(a, nu, nv, o = {}) {
    this.nu = nu; this.nv = nv; const q = [], side = [], uv = [];
    for (const s of [0, 1]) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = [i, j], B = [i + 1, j], D = [i + 1, j + 1], E = [i, j + 1]; for (const c of s ? [A, B, D, A, D, E] : [A, D, B, A, E, D]) { q.push(c[0] + c[1] * (nu + 1)); side.push(s); const u = c[0] / nu; uv.push(s ? 1 - u : u, 1 - c[1] / nv); } }
    this.q = q; this.side = side; const g = (this.geo = new THREE.BufferGeometry()); this.pos = new Float32Array(q.length * 3); this.nor = new Float32Array(q.length * 3);
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("side", new THREE.Float32BufferAttribute(side, 1));
    this.mesh = solid(g, { map: a.tex, ...o }); this.P = Array.from({ length: (nu + 1) * (nv + 1) }, () => new THREE.Vector3()); this.M = this.P.map(() => new THREE.Vector3());
  }
  set(fn) {
    const { nu, nv, P, M, q, side, pos, nor } = this, X = new THREE.Vector3(), Y = new THREE.Vector3(), id = (i, j) => Math.min(nu, Math.max(0, i)) + Math.min(nv, Math.max(0, j)) * (nu + 1);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) fn(i / nu, j / nv, P[id(i, j)]);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { X.subVectors(P[id(i + 1, j)], P[id(i - 1, j)]); Y.subVectors(P[id(i, j - 1)], P[id(i, j + 1)]); M[id(i, j)].crossVectors(X, Y).normalize(); }
    for (let k = 0; k < q.length; k++) { const p = P[q[k]], n = M[q[k]], s = side[k] ? -1 : 1; pos[k * 3] = p.x + n.x * 0.002 * s; pos[k * 3 + 1] = p.y + n.y * 0.002 * s; pos[k * 3 + 2] = p.z + n.z * 0.002 * s; nor[k * 3] = n.x * s; nor[k * 3 + 1] = n.y * s; nor[k * 3 + 2] = n.z * s; }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}
export const swing = (fr, u, a) => { const O = fr.O.clone().addScaledVector(fr.U, u), c = Math.cos(a), s = Math.sin(a), U = fr.U.clone().multiplyScalar(c).addScaledVector(fr.N, s); return { O, U, V: fr.V, N: new THREE.Vector3().crossVectors(U, fr.V) }; };
