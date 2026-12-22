import * as THREE from 'three';
import { TAU, clamp, damp, lerp, smooth, shift } from '../lib.js';
import { starField } from '../stars.js';

export default function gov({ tex }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80), sky = new THREE.Group(); scene.add(sky);
  // the real sky towards the centre of the galaxy: 120 by 72 degrees of it
  const geo = new THREE.PlaneGeometry(1, 1, 48, 30), p = geo.attributes.position, uv = geo.attributes.uv, R = 40, D = Math.PI / 180;
  for (let i = 0; i < p.count; i++) { const l = (0.5 - uv.getX(i)) * 120 * D, b = (uv.getY(i) - 0.5) * 72 * D; p.setXYZ(i, -Math.sin(l) * Math.cos(b) * R, Math.sin(b) * R, -Math.cos(l) * Math.cos(b) * R); }
  const milk = new THREE.ShaderMaterial({ uniforms: { t: { value: tex.milky } }, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vUv; uniform sampler2D t; void main(){ vec3 c=pow(texture2D(t,vUv).rgb,vec3(2.2)); c=pow(c,vec3(1.5))*0.95; c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.72); vec2 e=smoothstep(vec2(0.),vec2(.1),vUv)*smoothstep(vec2(1.),vec2(.9),vUv); gl_FragColor=vec4(c*e.x*e.y,1.);
#include <colorspace_fragment>
}` });
  const m = new THREE.Mesh(geo, milk); m.renderOrder = -2; sky.add(m); const stars = starField(tex.stars, { size: 1.35, gain: 0.95, radius: 38 }); stars.renderOrder = -1; sky.add(stars);
  // and the thing in the way. It has no light on it, so there is nothing to draw but the hole.
  const body = new THREE.Mesh(new THREE.CircleGeometry(1, 160), new THREE.MeshBasicMaterial({ color: 0x000000, depthTest: false, transparent: true })); body.renderOrder = 5; scene.add(body);
  const pos = new THREE.Vector2(0.42, 0.08), vel = new THREE.Vector2(), ray = new THREE.Vector3();
  return {
    scene, camera,
    update({ x, t, dt, aspect, ptr, portrait, calm }) {
      const rest = portrait ? [0.0, 0.34] : [0.40, 0.10], use = ptr.inside && !calm && Math.abs(x) < 0.4; const gx = use ? ptr.tx : rest[0] + (calm ? 0 : Math.sin(t * 0.11) * 0.10), gy = use ? ptr.ty : rest[1] + (calm ? 0 : Math.sin(t * 0.17) * 0.06);
      const h = Math.min(dt, 0.04); vel.x += ((gx - pos.x) * 7 - vel.x * 4.4) * h; vel.y += ((gy - pos.y) * 7 - vel.y * 4.4) * h; pos.addScaledVector(vel, h);
      sky.rotation.set(0.05, x * 0.55 + 0.10 + (calm ? 0 : t * 0.0012), 0); sky.rotation.order = 'ZXY'; sky.rotation.z = portrait ? 0.95 : 0.52;
      camera.fov = portrait ? 50 : 40; camera.aspect = aspect; camera.position.set(0, 0, 0); camera.lookAt(0, 0, -1); shift(camera, portrait ? 0 : 0.18, portrait ? 0.2 : 0.02); camera.updateMatrixWorld();
      ray.set(pos.x + x * 0.8, pos.y, 0.5).unproject(camera).normalize().multiplyScalar(10); body.position.copy(ray); body.lookAt(0, 0, 0); body.scale.setScalar(portrait ? 1.75 : 1.95);
    },
  };
}
