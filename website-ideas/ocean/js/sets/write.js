import * as THREE from "three";
import { glowMat, waveHeight } from "../water.js";
import { rng } from "../util.js";

/** Back at the boat. Something down there is bubbling, which is surely nothing. */
export function write(ctx) {
  const group = new THREE.Group();
  const N = 54, r = rng(6), b = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), glowMat({
    side: THREE.FrontSide, body: "float f=pow(1.-abs(dot(N,V)),2.2);float g=pow(max(dot(N,normalize(vec3(-.4,.8,.45))),0.),40.);c=vec3(.62,.95,1.)*(f*.55+.05)+g*1.6;",
  }), N);
  b.frustumCulled = false; b.renderOrder = 9;
  group.add(b);
  const P = Array.from({ length: N }, () => ({ s: r(), x: r() - 0.5, z: r() - 0.5, k: 0.018 + Math.pow(r(), 3) * 0.085, v: 0.7 + r() * 0.5 }));
  const o = new THREE.Object3D(), note = document.getElementById("agents");
  let T = 0;
  return {
    group,
    act() {
      ctx.boat.toggle(); ctx.sound.clunk(!ctx.boat.closed);
      note.textContent = ctx.boat.closed ? "My agents still keep running." : "";
      return ctx.boat.closed;
    },
    update(dt) {
      if (!ctx.calm.matches) T += dt;
      const cx = ctx.phone() ? 1.25 : -1.35;
      P.forEach((p, i) => {
        // they come in bursts, the way a slow leak does
        const u = (p.s + T * 0.16 * p.v) % 1, burst = Math.sin(Math.floor(p.s * 3) * 2.1 + T * 0.4) > -0.55 ? 1 : 0.35;
        const y = -5.2 + u * 5.25, sp = 0.14 + u * 0.42;
        const x = cx + p.x * sp + Math.sin(T * 2.2 * p.v + i) * 0.045, z = -6.1 + p.z * sp;
        const top = waveHeight(x, z, T) - 0.02;
        o.position.set(x, Math.min(y, top), z);
        const k = p.k * (0.5 + u * 0.8) * burst * (y > top - 0.1 ? 0.6 : 1);
        o.scale.set(k * 1.12, k * 0.86, k); o.updateMatrix(); b.setMatrixAt(i, o.matrix);
      });
      b.instanceMatrix.needsUpdate = true;
    },
  };
}
