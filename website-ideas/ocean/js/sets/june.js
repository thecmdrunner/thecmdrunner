import * as THREE from "three";
import { seaMat } from "../water.js";
import { ground } from "../nature.js";
import { countdown } from "../bengaluru.js";
import { clamp, fbm, smooth } from "../util.js";

/** Past the last machine the seabed ends, and something below is on its way up. */
export function june(ctx) {
  const group = new THREE.Group();
  const canyon = (x, z) => {
    const mid = 1.6 + 4.2 * Math.sin(z * 0.07 + 1.2), k = Math.abs(x - mid + (fbm(x * 0.16, z * 0.16, 3, 3) - 0.5) * 9);
    const wall = smooth(4.4, 17, k), n = fbm(x * 0.3, z * 0.3, 7, 3);
    const step = Math.floor(wall * 8 + n * 1.8) / 8;
    return -92 + (wall * 0.5 + step * 0.5) * 82 + (fbm(x * 0.55, z * 0.55, 5, 4) - 0.5) * 5;
  };
  const g = ground(76, 74, 190, 170, (x, z) => canyon(x + 6, z - 40));
  const rock = new THREE.Mesh(g, seaMat({ surf: "float a=fbm(vW*.5),b=n3(vW*2.8),st=.5+.5*sin(vW.y*1.7+a*7.);s.alb=mix(vec3(.060,.052,.046),vec3(.24,.20,.17),a)*(.4+.6*b+.4*st);s.rough=.95;s.n=bump(s.n,vW,a*.5+b*.12+st*.10,1.);" }));
  rock.position.set(6, 0, -40);
  rock.frustumCulled = false;
  group.add(rock);
  const at = ctx.at(1.2, -40, -48), low = ctx.at(1.0, -36, -42), mid = ctx.at(1.4, -26, -26);
  return {
    group,
    range: (u) => u > 11.2 && u < 12.9,
    update(dt, t, { near, warm }) {
      const c = countdown(), close = c.arrived ? 1 : clamp(1 - c.days / 365);
      const breath = ctx.calm.matches ? 1 : 0.9 + 0.1 * Math.sin(t * 0.7);
      const k = Math.min(1, near * 1.5) * breath * (0.55 + 0.8 * close);
      ctx.trench.set(at.x, at.y, at.z, k);
      warm.value = near * 0.12 * k;
      ctx.glow(0, low, [70 * k, 9.5 * k, 2.2 * k], 0.016);
      ctx.glow(1, mid, [9 * k, 1.9 * k, 0.45 * k], 0.02);
    },
  };
}
