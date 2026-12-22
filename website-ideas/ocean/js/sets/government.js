import * as THREE from "three";
import { seaMat } from "../water.js";
import { part, join, slab } from "../util.js";

const W = 4.3, H = 5.9, D = 3.0;

/** A closed thing, hung in chains. There is nothing else to find here, on purpose. */
export function government(ctx) {
  const group = new THREE.Group();
  const hang = new THREE.Group();
  hang.position.set(0.7, 0.35, -13.6);
  hang.rotation.y = 0.46;
  group.add(hang);
  const un = { uTug: { value: 0 } };

  const K = 0x1b1e21, p = [part(slab(W, H, D, 0.16, 3), K, { rough: 0.42, metal: 0.75 })];
  for (const s of [-1, 1]) {
    for (const y of [-1, 0, 1]) p.push(part(slab(W * 0.44, H * 0.3, 0.07, 0.05), K, { at: [s * W * 0.236, y * H * 0.318, D / 2 + 0.02], rough: 0.38, metal: 0.8 }));
    for (const y of [-1, 0, 1]) p.push(part(slab(D * 0.84, H * 0.3, 0.07, 0.05), K, { at: [s * (W / 2 + 0.02), y * H * 0.318, 0], rot: [0, 1.5708, 0], rough: 0.38, metal: 0.8 }));
    for (const y of [-1, 1]) for (const z of [-1, 1]) p.push(part(new THREE.TorusGeometry(0.24, 0.07, 8, 20), 0x3a3d3f, { at: [s * (W / 2 - 0.05), y * (H / 2 + 0.12), z * (D / 2 - 0.25)], rot: [0, 0.7, 0], metal: 0.8, rough: 0.4 }));
  }
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) p.push(part(new THREE.SphereGeometry(0.05, 8, 6), K, { at: [s * (W / 2 - 0.11), -H / 2 + 0.25 + i * ((H - 0.5) / 13), D / 2 + 0.01], metal: 0.8, rough: 0.35 }));
  hang.add(new THREE.Mesh(join(p), seaMat({ paint: true, surf: `
    float m=fbm(vL*1.3+3.),g=n3(vL*16.);float run=n2(vec2(vL.x*3.+vL.z*3.+m*2.,vL.y*.8+m*3.));
    float rust=smoothstep(.50,.72,m*.72+run*.34);
    s.alb*=.5+.6*g;s.alb=mix(s.alb,mix(vec3(.055,.024,.012),vec3(.17,.065,.024),g),rust*.75);
    s.metal*=1.-rust*.85;s.rough=mix(s.rough,.9,rust);
    float silt=smoothstep(.6,.95,s.n.y);s.alb=mix(s.alb,vec3(.22,.21,.19),silt);
    s.n=bump(s.n,vW,g*.010+m*.05*rust,1.);` })));

  /* chain, one link at a time */
  const link = new THREE.TorusGeometry(0.155, 0.052, 7, 14);
  link.scale(1.42, 0.92, 1);
  const m4 = [], q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), dir = new THREE.Vector3(), tw = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1);
  const lay = (pts, closed, normalAt, k = 1) => {
    const c = new THREE.CatmullRomCurve3(pts, closed, "catmullrom", 0.12), len = c.getLength(), step = 0.315 * k, n = Math.round(len / step);
    for (let i = 0; i < n; i++) {
      const u = i / n, a = c.getPointAt(u); dir.copy(c.getTangentAt(u));
      const nn = normalAt ? normalAt(a) : new THREE.Vector3(0, 0, 1);
      const side = new THREE.Vector3().crossVectors(nn, dir).normalize(), nrm = new THREE.Vector3().crossVectors(dir, side).normalize();
      q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, side, nrm));
      tw.setFromAxisAngle(X, i % 2 ? Math.PI / 2 - 0.28 : 0.28);
      m4.push(new THREE.Matrix4().compose(a, q.clone().multiply(tw), sc.clone().setScalar(k)));
    }
  };
  const w = W / 2 + 0.13, d = D / 2 + 0.15, h = H / 2 + 0.13;
  const out = (a) => { const x = a.x / w, y = a.y / h, z = a.z / d, mx = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)); return new THREE.Vector3(Math.abs(x) > mx - 0.04 ? Math.sign(x) : 0, Math.abs(y) > mx - 0.04 ? Math.sign(y) : 0, Math.abs(z) > mx - 0.04 ? Math.sign(z) : 0).normalize(); };
  const loop = (y0, y1) => {
    const pts = [], seg = 7;
    const cs = [[-w, d], [w, d], [w, -d], [-w, -d]];
    cs.forEach((c, i) => { const e = cs[(i + 1) % 4]; for (let k = 0; k < seg; k++) { const t = k / seg, x = c[0] + (e[0] - c[0]) * t; pts.push(new THREE.Vector3(x, (y0 + y1) / 2 + ((y1 - y0) / 2) * (x / w) - Math.sin(t * Math.PI) * 0.07, c[1] + (e[1] - c[1]) * t)); } });
    lay(pts, true, out);
  };
  loop(1.7, 1.55); loop(-1.75, -1.6); loop(-2.35, 2.35); loop(2.3, -2.4);
  {
    const pts = [], cs = [[-h, d], [h, d], [h, -d], [-h, -d]];
    cs.forEach((c, i) => { const e = cs[(i + 1) % 4]; for (let k = 0; k < 7; k++) { const t = k / 7; pts.push(new THREE.Vector3(0.06 * Math.sin(k), c[0] + (e[0] - c[0]) * t, c[1] + (e[1] - c[1]) * t)); } });
    lay(pts, true, out);
  }
  // taut lines out into nowhere
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const a = new THREE.Vector3(sx * (W / 2 - 0.05), sy * (H / 2 + 0.3), sz * (D / 2 - 0.25)), b = new THREE.Vector3(sx * 9.5, sy * 9.5 + 1, sz * 5 - 1.5);
    const mid = a.clone().lerp(b, 0.5); mid.y -= 0.35;
    lay([a, mid, b], false, null, 1.25);
  }
  const chain = new THREE.InstancedMesh(link, seaMat({
    uniforms: un, vhead: "uniform float uTug;varying float vR;",
    vert: "vR=fract(float(gl_InstanceID)*.618);", head: "varying float vR;",
    surf: `float g=n3(vL*22.+vR*40.),m=n3(vW*2.2);s.alb=mix(vec3(.30,.30,.29),vec3(.34,.13,.045),smoothstep(.3,.75,m*.7+g*.4))*(.55+.7*g);
      s.metal=.7*(1.-smoothstep(.4,.8,m));s.rough=.42+.3*m;`,
  }), m4.length);
  m4.forEach((m, i) => chain.setMatrixAt(i, m));
  chain.frustumCulled = false;
  hang.add(chain);

  // the padlock, about the size of the sub
  const S = 0x55595b, B = 0x8a6a2c, lockP = [
    part(slab(1.16, 1.02, 0.46, 0.13, 3), B, { rough: 0.36, metal: 0.8 }),
    part(slab(1.0, 0.84, 0.05, 0.1), B, { at: [0, 0, 0.24], rough: 0.3, metal: 0.85 }),
    part(new THREE.TorusGeometry(0.36, 0.095, 10, 24, Math.PI), S, { at: [0, 0.66, 0], metal: 0.9, rough: 0.28 }),
    part(new THREE.CylinderGeometry(0.095, 0.095, 0.3, 12), S, { at: [-0.36, 0.55, 0], metal: 0.9, rough: 0.28 }),
    part(new THREE.CylinderGeometry(0.095, 0.095, 0.3, 12), S, { at: [0.36, 0.55, 0], metal: 0.9, rough: 0.28 }),
    part(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 24), 0x2b2a27, { at: [0, 0.04, 0.275], rot: [1.5708, 0, 0], metal: 0.7 }),
    part(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14), 0x000000, { at: [0, 0.08, 0.296], rot: [1.5708, 0, 0] }),
    part(slab(0.06, 0.18, 0.02, 0.01), 0x000000, { at: [0, -0.03, 0.296] }),
  ];
  const lock = new THREE.Group();
  lock.position.set(0.04, 0.5, D / 2 + 0.24);
  const lockMesh = new THREE.Mesh(join(lockP), seaMat({ paint: true, surf: "float g=n3(vL*20.),m=fbm(vL*3.+2.);s.alb*=.6+.6*g;float v=smoothstep(.52,.7,m);s.alb=mix(s.alb,vec3(.07,.17,.14),v*.7);s.metal*=1.-v;s.rough=mix(s.rough,.9,v);" }));
  lockMesh.position.y = -0.72;
  lock.add(lockMesh);
  hang.add(lock);

  let vx = 0, rx = 0, vz = 0, rz = 0, ls = 0, lv = 0, pull = 0;
  return {
    group,
    act(ndc) {
      const s = ndc ? Math.sign(ndc.x - 0.2) || 1 : Math.random() < 0.5 ? -1 : 1;
      if (!ctx.calm.matches) { vx += 0.55; vz -= s * 0.38; lv += s * 3.4; }
      pull = 1;
      ctx.sound.clank();
      ctx.strike();
    },
    update(dt, t) {
      pull = Math.max(0, pull - dt * 1.4);
      vx += (-rx * 34 - vx * 2.6) * dt; rx += vx * dt;
      vz += (-rz * 30 - vz * 2.4) * dt; rz += vz * dt;
      lv += (-ls * 26 - lv * 1.5) * dt; ls += lv * dt;
      const k = ctx.calm.matches ? 0 : 1;
      hang.rotation.set(rx * 0.35 + Math.sin(t * 0.21) * 0.012 * k, 0.46 + Math.sin(t * 0.13) * 0.035 * k, rz * 0.4 + Math.sin(t * 0.17) * 0.012 * k);
      hang.position.z = -13.6 - pull * 0.12;
      lock.rotation.z = ls * 0.5;
      lock.rotation.x = -Math.abs(ls) * 0.12;
    },
  };
}
