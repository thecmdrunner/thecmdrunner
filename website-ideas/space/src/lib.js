import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export function rng(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Slides the picture around the frame without changing the perspective, like a shift lens. x and y are in NDC. */
export function shift(camera, x, y) {
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8] = -x;
  camera.projectionMatrix.elements[9] = -y;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

export const box = (x, y, z, r = 0.02) => new RoundedBoxGeometry(x, y, z, 2, Math.min(r, x / 2.01, y / 2.01, z / 2.01));
export const cyl = (a, b, h, n = 24, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);

const UP = new THREE.Vector3(0, 1, 0);
/** Collects parts by material, then merges each material into one draw call. */
export class Kit {
  parts = new Map();
  add(mat, geo, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const s = typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), s));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return this;
  }
  rod(mat, a, b, r, n = 8) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = cyl(r, r, len, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    return this.add(mat, g, { at: A.add(B).multiplyScalar(0.5).toArray() });
  }
  /** Triangular lattice boom from a to b. */
  truss(mat, a, b, w, bays, r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize();
    const u = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize(), v = new THREE.Vector3().crossVectors(d, u);
    const p = (i, k) => { const t = (k / 3) * TAU; return A.clone().lerp(B, i / bays).addScaledVector(u, Math.cos(t) * w).addScaledVector(v, Math.sin(t) * w).toArray(); };
    for (let k = 0; k < 3; k++) {
      this.rod(mat, p(0, k), p(bays, k), r * 1.5, 6);
      for (let i = 0; i <= bays; i++) { this.rod(mat, p(i, k), p(i, (k + 1) % 3), r, 5); if (i < bays) this.rod(mat, p(i, k), p(i + 1, (k + 1) % 3), r, 5); }
    }
    return this;
  }
  build({ cast = true, receive = true } = {}) {
    const g = new THREE.Group();
    for (const [mat, geos] of this.parts) { const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = cast; m.receiveShadow = receive; g.add(m); }
    this.parts.clear();
    return g;
  }
}

export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function canvasTex(w, h, draw, srgb = true) {
  const t = new THREE.CanvasTexture(canvas(w, h, draw));
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const GLOW = /* glsl */ `
varying vec2 vUv; uniform vec3 uC; uniform float uI;
void main(){ vec2 p=vUv*2.-1.; float r=length(p); float a=exp(-r*r*18.)*1.2+exp(-r*5.)*.35; a*=smoothstep(1.,.55,r); gl_FragColor=vec4(uC*a*uI,1.);
#include <colorspace_fragment>
}`;
/** Additive lens glow used for the sun and small lamps. Always faces the camera. */
export function glow(color, size, intensity = 1) {
  const m = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(color) }, uI: { value: intensity } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); c.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz)); gl_Position=projectionMatrix*c; }`, fragmentShader: GLOW });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  s.scale.setScalar(size); s.frustumCulled = false;
  return s;
}
