// Rigid paper mechanics. Every frame here is a function of one number, the angle between
// the two pages, so nothing is keyframed: a page half open is a pop-up half risen.
import * as THREE from "three";
const V3 = THREE.Vector3;
export const W = 1.4, H = 1.9;

export class Frame {
  constructor() { this.O = new V3(); this.r = new V3(1, 0, 0); this.l = new V3(-1, 0, 0); this.g = new V3(0, 0, 1); this.b = new V3(0, 1, 0); this.nR = new V3(0, 1, 0); this.nL = new V3(0, 1, 0); this.open = 1; this.bR = this.bL = 0; }
  set(thR, thL, gy) {
    const phi = Math.max(0, thL - thR), mid = (thL + thR) / 2; this.phi = phi; this.ch = Math.cos(phi / 2);
    this.r.set(Math.cos(thR), Math.sin(thR), 0); this.l.set(Math.cos(thL), Math.sin(thL), 0); this.b.set(Math.cos(mid), Math.sin(mid), 0);
    this.nR.set(-Math.sin(thR), Math.cos(thR), 0); this.nL.set(Math.sin(thL), -Math.cos(thL), 0);
    this.O.set(0, gy, 0).addScaledVector(this.b, 0.008); this.open = Math.min(1, phi / Math.PI);
    this.pack = THREE.MathUtils.smoothstep(phi, 0.05, 0.9); // layers squeeze as the book shuts
    return this;
  }
}
const F = (O, U, V) => ({ O, U, V, N: new V3().crossVectors(U, V) });
// flat on a page: x from the gutter, z toward the reader
export const pageR = (x = 0, z = 0) => (f) => F(f.O.clone().addScaledVector(f.r, x).addScaledVector(f.g, z).addScaledVector(f.nR, 0.001 + f.bR * (x / W) ** 2), f.r.clone(), f.g.clone().negate());
export const pageL = (x = 0, z = 0) => (f) => F(f.O.clone().addScaledVector(f.l, x).addScaledVector(f.g, z).addScaledVector(f.nL, 0.001 + f.bL * (x / W) ** 2), f.l.clone().negate(), f.g.clone().negate());
// V-fold: glue lines leave the gutter at angle alpha; dir +1 opens toward the reader
const crease = (f, al, dir) => { const s = Math.PI / 2 + Math.atan2(Math.sin(al) * f.ch, Math.cos(al)); return f.g.clone().multiplyScalar(Math.cos(s) * dir).addScaledVector(f.b, Math.sin(s)); };
export const vR = (z, al, dir = 1) => (f) => F(f.O.clone().addScaledVector(f.g, z), f.g.clone().multiplyScalar(Math.cos(al) * dir).addScaledVector(f.r, Math.sin(al)), crease(f, al, dir));
export const vL = (z, al, dir = 1) => (f) => F(f.O.clone().addScaledVector(f.g, z), f.g.clone().multiplyScalar(Math.cos(al) * dir).addScaledVector(f.l, Math.sin(al)).negate(), crease(f, al, dir));
// Box fold: walls stand at +-d, the face creases in the middle and swings along the gutter
const boxC = (f, z, d, dir) => f.O.clone().addScaledVector(f.b, d * f.ch).addScaledVector(f.g, z + dir * d * f.ch);
export const boxR = (z, d, dir = 1) => (f) => { const c = boxC(f, z, d, dir), R = f.O.clone().addScaledVector(f.r, d).addScaledVector(f.g, z); return F(c, R.sub(c).divideScalar(d), f.b.clone()); };
export const boxL = (z, d, dir = 1) => (f) => { const c = boxC(f, z, d, dir), L = f.O.clone().addScaledVector(f.l, d).addScaledVector(f.g, z); return F(c, c.clone().sub(L).divideScalar(d), f.b.clone()); };
export const wallR = (d, z) => (f) => F(f.O.clone().addScaledVector(f.r, d).addScaledVector(f.g, z), f.g.clone().negate(), f.b.clone());
export const wallL = (d, z) => (f) => F(f.O.clone().addScaledVector(f.l, d).addScaledVector(f.g, z), f.g.clone(), f.b.clone());
// a flap hinged on a page, front edge down, lifted by ang() (radians when the book is flat)
export const flapR = (x, z, ang) => (f) => flap(f, pageR(x, z)(f), ang);
export const flapL = (x, z, ang) => (f) => flap(f, pageL(x, z)(f), ang);
const flap = (f, p, ang) => { const a = ang() * THREE.MathUtils.smoothstep(f.phi, 0.15, 3.0); return F(p.O, p.U, p.V.clone().multiplyScalar(Math.cos(a)).addScaledVector(p.N, Math.sin(a))); };

export function within(fr, u = 0, v = 0, rot = 0, lay = 0) {
  const O = fr.O.clone().addScaledVector(fr.U, u).addScaledVector(fr.V, v).addScaledVector(fr.N, lay);
  if (!rot) return { ...fr, O };
  const c = Math.cos(rot), s = Math.sin(rot);
  return { O, U: fr.U.clone().multiplyScalar(c).addScaledVector(fr.V, s), V: fr.V.clone().multiplyScalar(c).addScaledVector(fr.U, -s), N: fr.N };
}
export function seat(mesh, fr) { mesh.matrix.makeBasis(fr.U, fr.V, fr.N).setPosition(fr.O); mesh.matrixWorldNeedsUpdate = true; }
export const at = (fr, u, v, n = 0) => fr.O.clone().addScaledVector(fr.U, u).addScaledVector(fr.V, v).addScaledVector(fr.N, n);
