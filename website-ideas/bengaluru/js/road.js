// The route, as arc length s along a gently bending centre line. Everything on the street is placed by s and x.
import { Matrix4, Vector3 } from 'three';

export const LEN = 640;
export const HALF = 4.3;      // half the carriageway
export const PATH = 1.9;      // footpath width
export const LINE = HALF + PATH;

const BENDS = [[60, 98, .26], [168, 199, -.42], [316, 346, .5], [372, 410, -.42], [450, 486, .34], [536, 566, -.42]];
const DS = .25, S0 = -70, N = Math.round((LEN + 170) / DS);
const X = new Float32Array(N), Z = new Float32Array(N), H = new Float32Array(N), K = new Float32Array(N);
{
  let x = 0, z = 0, h = 0;
  for (let i = 0; i < N; i++) {
    const s = S0 + i * DS; let k = 0;
    for (const [a, b, ang] of BENDS) if (s > a && s < b) k += ang / (b - a) * (1 - Math.cos((s - a) / (b - a) * Math.PI * 2));
    X[i] = x; Z[i] = z; H[i] = h; K[i] = k;
    h += k * DS; x += Math.sin(h) * DS; z -= Math.cos(h) * DS;
  }
}
const at = (A, s) => { const f = Math.min(N - 2, Math.max(0, (s - S0) / DS)), i = f | 0; return A[i] + (A[i + 1] - A[i]) * (f - i); };
export const heading = s => at(H, s);
export const curve = s => at(K, s);
export function pos(s, x = 0, y = 0, out = new Vector3()) {
  const h = at(H, s);
  return out.set(at(X, s) + Math.cos(h) * x, y, at(Z, s) + Math.sin(h) * x);
}
/** Road frame at s: +x right, +y up, -z forward. */
export function frame(s, x = 0, y = 0, turn = 0) {
  const p = pos(s, x, y);
  return new Matrix4().makeRotationY(-heading(s) + turn).setPosition(p);
}
/** Facade frame: x along the wall as the viewer reads it, y up, z out towards the road. side -1 left, 1 right. */
export const facade = (s, side, off = LINE) => frame(s, side * off, 0, side < 0 ? Math.PI / 2 : -Math.PI / 2);
