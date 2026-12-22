import * as THREE from "three";
import { seaMat, glowMat } from "../water.js";
import { part, join, slab, tube, fbm, rng, smooth, damp, clamp, lerp } from "../util.js";
import { rockMat, boulder, ground } from "../nature.js";
import { halo } from "../env.js";

const cyl = (a, b, h, s = 16) => new THREE.CylinderGeometry(a, b, h, s);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const PADS = [[1.6, -11.5, 3], [24, -9.2, 3], [48, -7.4, 3], [74, -11, 3.4]];

export function groundY(x, z) {
  let n = fbm(x * 0.09 + 3, z * 0.11, 4, 4) * 3.4 + fbm(x * 0.5, z * 0.5, 9, 3) * 0.5 - 2.0;
  for (const [px, pz, r] of PADS) n *= smooth(r * 0.75, r * 2.2, Math.hypot(x - px, z - pz));
  n += smooth(-16, -38, z) * (2 + 4 * fbm(x * 0.07, z * 0.05, 1, 3));
  const lip = 97 + fbm(z * 0.16, 2, 8, 3) * 7 - 3.5;
  const off = Math.max(0, x - lip);
  return -302.7 + n - Math.min(60, off * off * 0.55 + off * 0.8);
}

export function seabedCable() {
  const P = [[-1.2, -11.2, 0.9], [0.4, -11.4, 0.55], [3.0, -11.3, 0.45], [6, -10.6], [11, -8.9], [16, -9.3], [20, -8.2], [22.1, -8.8, 0.5], [24, -10.6, 0.3], [27, -10.2], [33, -8.4], [39, -8.8], [44, -6.6], [46.1, -7.0, 0.5], [48, -8.6, 0.3], [51, -8.6], [57, -9.6], [63, -9.2], [69, -10.4], [71.6, -10.4, 0.4], [72.7, -10.8, 0.9]];
  return P.map(([x, z, up]) => new THREE.Vector3(x, groundY(x, z) + (up ?? 0.05), z));
}

const metalSurf = "float g=n3(vL*15.),m=fbm(vL*2.1+1.);float up=smoothstep(.55,.95,s.n.y);s.alb*=.86+.2*g;s.alb=mix(s.alb,vec3(.23,.22,.195),up*(.25+.55*m));s.rough=mix(s.rough,.95,up*.8);";
const S = 0x9aa3a4, K = 0x15181a, Y = 0xe39a10;
const connector = (at, rot = [0, 0, 1.5708]) => [
  part(cyl(0.13, 0.13, 0.42, 16), 0xc7541a, { at, rot, rough: 0.4 }),
  part(cyl(0.165, 0.165, 0.09, 16), S, { at: [at[0] + 0.13, at[1], at[2]], rot, metal: 0.85, rough: 0.3 }),
];
const skid = (w, d) => {
  const p = [];
  for (const s of [-1, 1]) {
    p.push(part(tube([[-w / 2 - 0.35, 0.22, s * d / 2], [-w / 2, 0.02, s * d / 2], [w / 2, 0.02, s * d / 2], [w / 2 + 0.35, 0.22, s * d / 2]], 0.07, 24, 8), Y, { rough: 0.4 }));
    for (const x of [-0.42, 0.42]) p.push(part(cyl(0.045, 0.045, 0.3, 8), S, { at: [x * w, 0.18, s * d / 2], metal: 0.8 }));
  }
  p.push(part(slab(w + 0.2, 0.09, d + 0.15, 0.03), S, { at: [0, 0.34, 0], metal: 0.7, rough: 0.4 }));
  return p;
};

export function machines(ctx) {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(ground(150, 52, 300, 104, (x, z) => groundY(x + 45, z - 20)), rockMat({
    life: 0, silt: 1,
    surf: "float rip=sin(vW.x*3.+vW.z*1.2+n2(vW.xz*.8)*5.)*.5+.5;s.n=bump(s.n,vW,rip*.022*smoothstep(.75,.95,s.n.y)+n3(vW*9.)*.018,1.);s.alb*=.80+.25*n3(vW*3.);",
  }));
  floor.position.set(45, 0, -20);
  floor.frustumCulled = false;
  group.add(floor);

  // manganese nodules, the seabed's own metal
  const r = rng(31), nod = new THREE.InstancedMesh(boulder(2.4, [1, 0.72, 0.9], { detail: 1, amp: 0.3 }), seaMat({ surf: "float g=n3(vW*14.);s.alb=vec3(.050,.042,.036)*(.6+g);s.rough=.5;s.alb=mix(s.alb,vec3(.25,.24,.21),smoothstep(.5,.95,s.n.y)*.6);" }), 520);
  const o = new THREE.Object3D();
  for (let i = 0; i < 520; i++) {
    const x = -22 + r() * 118, z = -5 - Math.pow(r(), 1.3) * 24, k = 0.05 + Math.pow(r(), 4) * 0.34;
    o.position.set(x, groundY(x, z) + k * 0.2, z); o.scale.setScalar(k); o.rotation.set(0, r() * 6, r() * 0.4); o.updateMatrix(); nod.setMatrixAt(i, o.matrix);
  }
  nod.frustumCulled = false;
  group.add(nod);
  const stone = rockMat({ life: 0, silt: 1 });
  for (const [x, z, a, b, c, s] of [[-7, -15, 2.4, 1.5, 1.8, 3], [12, -18, 3.4, 2.4, 2.4, 5], [35, -15, 2.2, 1.7, 2, 9], [59, -17, 3.8, 3, 2.6, 2], [85, -16, 2.6, 2.2, 2.2, 6], [97, -10, 2.6, 1.6, 2.4, 11]]) {
    const m = new THREE.Mesh(boulder(s, [a, b, c], { detail: 4 }), stone);
    m.position.set(x, groundY(x, z) + b * 0.2, z); group.add(m);
  }
  // the node where one cable becomes three
  const p = [...skid(2.3, 1.5)];
  const shell = new THREE.Shape(); [[-1.15, 0.4], [1.15, 0.4], [0.72, 1.36], [-0.72, 1.36]].forEach((q, i) => (i ? shell.lineTo(...q) : shell.moveTo(...q)));
  const sg = new THREE.ExtrudeGeometry(shell, { depth: 1.2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 }); sg.translate(0, 0, -0.6);
  p.push(part(sg, 0xa8aca6, { rough: 0.42 }));
  for (let i = 0; i < 3; i++) { p.push(part(cyl(0.12, 0.12, 0.2, 18), K, { at: [-0.45 + i * 0.45, 0.78, 0.68], rot: [1.5708, 0, 0] })); p.push(part(cyl(0.085, 0.085, 0.22, 16), 0xc7541a, { at: [-0.45 + i * 0.45, 0.78, 0.72], rot: [1.5708, 0, 0] })); }
  p.push(part(cyl(0.05, 0.05, 1.1, 8), S, { at: [0.4, 1.9, -0.2], metal: 0.8 }), part(cyl(0.1, 0.1, 0.14, 14), 0xfff0d4, { at: [0.4, 2.5, -0.2], emit: 2.2 }));
  p.push(...connector([-1.35, 0.62, 0.1]));
  for (const x of [-0.95, 0.95]) p.push(part(slab(0.06, 0.62, 0.9, 0.02), Y, { at: [x * 1.02, 0.86, 0], rot: [0, 0, x > 0 ? 0.42 : -0.42], rough: 0.4 }));
  const node = new THREE.Mesh(join(p), seaMat({ paint: true, surf: metalSurf }));
  node.position.set(1.6, groundY(1.6, -11.5), -11.5); node.rotation.y = -0.22;
  group.add(node);
  const gl = halo([1, 0.9, 0.72], 0.9, 3); gl.position.set(2.0, node.position.y + 2.5, -11.7); group.add(gl);
  const beacon = new THREE.Vector3(2.0, node.position.y + 2.5, -11.0);
  return {
    group, world: true, range: (u) => u > 7.35 && u < 12.75,
    update(dt, t, { u }) { if (u < 8.6) { ctx.glow(0, beacon, [0.8, 0.7, 0.55], 0.10); } },
  };
}

/* ---------- workstation ---------- */
export function workstation(ctx) {
  const group = new THREE.Group();
  const g0 = groundY(24, -9.2) + 300.4;
  const rig = new THREE.Group();
  rig.position.set(0, g0, -9.2); rig.rotation.y = -0.2; rig.scale.setScalar(1.08);
  group.add(rig);
  const w = 3.0, h = 3.1, d = 1.35, y0 = 0.4, C = 0x1b1d1f, L = 0xb9b3a8, p = [...skid(3.0, 1.5)];
  const at = (x, y, z) => [x, y0 + y, z];
  // open-sided case
  p.push(part(slab(w, 0.09, d, 0.03), C, { at: at(0, 0.05, 0), rough: 0.35, metal: 0.4 }), part(slab(w, 0.09, d, 0.03), C, { at: at(0, h, 0), rough: 0.35, metal: 0.4 }));
  p.push(part(slab(0.09, h, d, 0.03), C, { at: at(-w / 2, h / 2, 0), rough: 0.35, metal: 0.4 }), part(slab(0.09, h, d, 0.03), C, { at: at(w / 2, h / 2, 0), rough: 0.35, metal: 0.4 }));
  p.push(part(box(w, h, 0.05), 0x23262a, { at: at(0, h / 2, -d / 2 + 0.03), rough: 0.5 }));
  for (let i = 0; i < 17; i++) p.push(part(box(0.02, h * 0.86, 0.03), 0x33373a, { at: [w / 2 + 0.05, y0 + h / 2, -d / 2 + 0.12 + i * 0.07], metal: 0.5 }));
  // board, memory, cooler, two GPUs
  const z = -d / 2 + 0.08;
  p.push(part(box(2.15, 2.35, 0.05), 0x1f3f86, { at: at(-0.2, 1.72, z), rough: 0.5 }));
  p.push(part(box(0.2, 0.75, 0.24), 0x8a8478, { at: at(-1.12, 2.35, z + 0.12), metal: 0.6 }), part(box(0.95, 0.16, 0.2), 0x8a8478, { at: at(-0.35, 2.78, z + 0.1), metal: 0.6 }));
  for (let i = 0; i < 4; i++) p.push(part(box(0.045, 1.05, 0.26), i % 2 ? 0x101213 : 0xe8e6de, { at: at(0.62 + i * 0.1, 2.12, z + 0.15), rough: 0.35 }));
  for (let i = 0; i < 24; i++) p.push(part(box(0.016, 1.12, 0.5), 0xcfccc2, { at: at(-0.86 + i * 0.047, 2.1, z + 0.3), metal: 0.8, rough: 0.35 }));
  for (const x of [-0.62, -0.42, -0.2, 0.0]) p.push(part(cyl(0.028, 0.028, 0.16, 8), 0xb56a38, { at: at(x, 1.49, z + 0.3), metal: 0.8 }));
  const gpu = (y, len, hh, dd, x) => {
    p.push(part(slab(len, hh, dd, 0.04), L, { at: at(x, y, z + 0.1 + dd / 2), metal: 0.75, rough: 0.35 }));
    p.push(part(slab(len * 0.97, hh * 0.84, 0.04, 0.02), 0x17191a, { at: at(x, y, z + 0.1 + dd), rough: 0.5 }));
    const n = Math.floor(len / 0.055);
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; if (Math.abs(u - 0.45) < 0.14) continue; p.push(part(box(0.012, hh * 0.74, 0.03), 0x4a4742, { at: at(x - len / 2 + u * len, y, z + 0.125 + dd), metal: 0.6 })); }
    const X = new THREE.Shape(), a = len * 0.16, b = len * 0.11, q = hh * 0.42;
    X.moveTo(-a, q); X.lineTo(a, q); X.lineTo(b, -q); X.lineTo(-b, -q); X.closePath();
    p.push(part(new THREE.ExtrudeGeometry(X, { depth: 0.03, bevelEnabled: false }), L, { at: at(x - len * 0.05, y, z + 0.13 + dd), metal: 0.85, rough: 0.3 }));
    p.push(part(box(len * 0.16, 0.014, 0.012), 0xffffff, { at: at(x - len * 0.05, y + hh * 0.27, z + 0.17 + dd), emit: 1.6 }));
  };
  gpu(1.18, 2.55, 0.36, 0.62, 0.0); gpu(0.68, 1.75, 0.27, 0.5, -0.4);
  p.push(part(slab(1.2, 0.3, 0.7, 0.03), 0x101112, { at: at(-0.75, 0.27, -0.15) }));
  p.push(...connector([-w / 2 - 0.2, 0.75, 0.45]));
  rig.add(new THREE.Mesh(join(p), seaMat({ paint: true, surf: metalSurf })));
  // the cooler fan
  const fan = new THREE.Group();
  fan.position.set(-0.32, y0 + 2.1, z + 0.62);
  const ring = new THREE.Mesh(join([part(new THREE.TorusGeometry(0.565, 0.045, 10, 44), 0x15181a, { rough: 0.35 }), ...[0, 1, 2, 3].map((i) => part(box(0.5, 0.03, 0.03), 0x15181a, { at: [Math.cos(i * 1.571 + 0.78) * 0.3, Math.sin(i * 1.571 + 0.78) * 0.3, -0.07], rot: [0, 0, i * 1.571 + 0.78] }))]), seaMat({ paint: true }));
  const blade = new THREE.Shape(); blade.moveTo(-0.05, 0.13); blade.quadraticCurveTo(-0.16, 0.34, -0.2, 0.5); blade.quadraticCurveTo(0.0, 0.55, 0.13, 0.51); blade.quadraticCurveTo(0.13, 0.3, 0.075, 0.12);
  const bg = new THREE.ShapeGeometry(blade, 6);
  const bp = Array.from({ length: 7 }, (_, i) => { const q = bg.clone(); q.rotateY(0.42); return part(q, 0xf3efe4, { rot: [0, 0, (i / 7) * 6.2832], rough: 0.4 }); });
  bp.push(part(cyl(0.15, 0.15, 0.09, 26), 0x9b2f1f, { rot: [1.5708, 0, 0] }), part(cyl(0.11, 0.11, 0.1, 24), 0xb63a27, { rot: [1.5708, 0, 0], rough: 0.3 }));
  const blades = new THREE.Mesh(join(bp), seaMat({ paint: true, side: THREE.DoubleSide }));
  fan.add(ring, blades);
  rig.add(fan);
  const glass = new THREE.Mesh(box(w - 0.1, h - 0.1, 0.02), seaMat({ transparent: true, depthWrite: false, surf: "s.alb=vec3(.01);s.rough=.06;", alpha: "clamp(.05+c.g*.6+.5*pow(1.-abs(dot(s.n,normalize(uCam-vW))),3.),0.,.6)" }));
  glass.position.set(0, y0 + h / 2, d / 2 - 0.02); glass.renderOrder = 4;
  rig.add(glass);
  const lamp = ctx.at(0.3, g0 + 2.9, -8.75), lamp2 = ctx.at(-0.4, g0 + 1.4, -8.2);
  const rpm = document.getElementById("rpm");
  // silt the fan throws
  const puff = halo([0.5, 0.45, 0.36], 1.9, 3); puff.position.set(-0.3, y0 + 2.1, 1.0); rig.add(puff);
  let speed = 2.4, ang = 0, flicked = false, shown = -1;
  return {
    group,
    act() { speed = Math.min(150, speed + 48); flicked = true; ctx.sound.fan(speed / 150); },
    update(dt, t, { here }) {
      const rest = ctx.calm.matches ? 0 : 2.4;
      speed += (rest - speed) * (1 - Math.exp(-dt / 2.4));
      ang -= speed * dt; blades.rotation.z = ang;
      const v = Math.round((speed * 60) / 6.2832 / 10) * 10;
      if (flicked && v !== shown) { shown = v; rpm.textContent = `${v} rpm`; }
      puff.k.value = clamp((speed - 12) / 160) * 0.3;
      if (here) { ctx.glow(0, lamp, [0.7, 0.74, 0.78], 0.32); ctx.glow(1, lamp2, [0.45, 0.36, 0.25], 0.3); }
    },
  };
}

/* ---------- raspberry pi ---------- */
export function pi(ctx) {
  const group = new THREE.Group();
  const g0 = groundY(48, -7.4) + 300.8;
  const rig = new THREE.Group();
  rig.position.set(-0.1, g0, -7.4); rig.rotation.y = 0.2;
  group.add(rig);
  const y0 = 0.42, w = 3.1, h = 2.2, d = 0.85, C = 0x2b2925, at = (x, y, z) => [x, y0 + y, z], p = [...skid(2.7, 1.1)];
  const frame = new THREE.Shape(); const R = 0.16;
  const rr = (s, a, b, r) => { s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); };
  rr(frame, w / 2, h / 2, R); const hole = new THREE.Path(); rr(hole, w / 2 - 0.13, h / 2 - 0.13, 0.08); hole.curves.reverse(); 
  const holeShape = new THREE.Path(); rr(holeShape, w / 2 - 0.13, h / 2 - 0.13, 0.08); frame.holes.push(holeShape);
  const fg = new THREE.ExtrudeGeometry(frame, { depth: d, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 6 }); fg.translate(0, 0, -d / 2);
  p.push(part(fg, C, { at: at(0, h / 2, 0), rough: 0.34, metal: 0.3 }), part(box(w - 0.1, h - 0.1, 0.05), 0x141311, { at: at(0, h / 2, -d / 2 + 0.05) }));
  // the board
  const z = -d / 2 + 0.2, bx = -0.1, by = h / 2;
  p.push(part(slab(2.45, 1.58, 0.06, 0.09), 0x1f7a37, { at: at(bx, by, z), rough: 0.42 }));
  for (const [x, y] of [[-1.12, 0.69], [0.72, 0.69], [-1.12, -0.69], [0.72, -0.69]]) p.push(part(new THREE.TorusGeometry(0.055, 0.022, 8, 18), 0xdcae3c, { at: at(bx + x, by + y, z + 0.035), metal: 0.8 }));
  p.push(part(box(1.5, 0.14, 0.1), K, { at: at(bx - 0.2, by + 0.69, z + 0.07) }));
  for (let i = 0; i < 20; i++) for (const k of [-1, 1]) p.push(part(box(0.022, 0.022, 0.2), 0xf0c14b, { at: at(bx - 0.91 + i * 0.075, by + 0.69 + k * 0.034, z + 0.18), metal: 0.8, rough: 0.3 }));
  p.push(part(slab(0.42, 0.42, 0.08, 0.02), 0xc9ccca, { at: at(bx - 0.28, by + 0.08, z + 0.06), metal: 0.85, rough: 0.28 }));
  p.push(part(slab(0.3, 0.36, 0.06, 0.02), 0x101213, { at: at(bx + 0.18, by + 0.08, z + 0.055) }), part(slab(0.22, 0.22, 0.05, 0.01), 0x101213, { at: at(bx + 0.52, by - 0.18, z + 0.05) }), part(slab(0.16, 0.16, 0.05, 0.01), 0x101213, { at: at(bx - 0.78, by + 0.2, z + 0.05) }));
  for (const y of [0.42, -0.02]) { p.push(part(box(0.42, 0.34, 0.36), 0xc9ccca, { at: at(bx + 1.12, by + y, z + 0.2), metal: 0.8, rough: 0.3 })); p.push(part(box(0.02, 0.25, 0.09), y > 0.2 ? 0x1c5fc0 : 0x222222, { at: at(bx + 1.335, by + y, z + 0.27) }), part(box(0.02, 0.25, 0.09), y > 0.2 ? 0x1c5fc0 : 0x222222, { at: at(bx + 1.335, by + y, z + 0.13) })); }
  p.push(part(box(0.5, 0.36, 0.34), 0xc9ccca, { at: at(bx + 1.09, by - 0.5, z + 0.19), metal: 0.8, rough: 0.3 }));
  for (const x of [-0.75, -0.3, -0.05]) p.push(part(box(0.2, 0.15, 0.1), 0xc9ccca, { at: at(bx + x, by - 0.76, z + 0.07), metal: 0.8, rough: 0.3 }));
  for (const [x, y] of [[-0.55, -0.3], [-0.4, -0.34], [0.3, -0.4], [0.42, 0.4], [-0.95, -0.1], [-0.9, -0.35], [0.05, -0.42]]) p.push(part(box(0.09, 0.05, 0.04), 0x8a7a5a, { at: at(bx + x, by + y, z + 0.05) }));
  p.push(...connector([-w / 2 - 0.2, 0.75, 0]));
  rig.add(new THREE.Mesh(join(p), seaMat({ paint: true, surf: metalSurf })));
  const on = { value: 1 };
  const led = (x, y, zz, rad, col, blink) => { const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 8), glowMat({ uniforms: { uOn: on }, head: "uniform float uOn;", body: `c=${col}*3.*uOn*(${blink});` })); m.position.set(x, y0 + y, zz); rig.add(m); };
  led(bx - 1.1, by - 0.3, z + 0.06, 0.028, "vec3(1.,.12,.05)", "1.");
  led(bx - 1.1, by - 0.2, z + 0.06, 0.028, "vec3(.2,1.,.35)", ".25+.75*step(.45,n1(uT*7.))");
  // the power button
  const btn = new THREE.Group(); btn.position.set(w / 2 - 0.42, y0 + 0.36, d / 2 + 0.08); rig.add(btn);
  btn.add(new THREE.Mesh(join([part(cyl(0.2, 0.22, 0.1, 30), 0x3a3732, { rot: [1.5708, 0, 0], metal: 0.6, rough: 0.3 }), part(cyl(0.145, 0.145, 0.07, 28), 0x141311, { at: [0, 0, 0.045], rot: [1.5708, 0, 0], rough: 0.3 })]), seaMat({ paint: true })));
  const halo1 = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.016, 8, 40), glowMat({ uniforms: { uOn: on }, head: "uniform float uOn;", body: "c=vec3(1.,.62,.22)*(.25+3.4*uOn);" })); halo1.position.z = 0.07; btn.add(halo1);
  const sym = new THREE.Mesh(join([part(new THREE.TorusGeometry(0.06, 0.011, 6, 24, 5.0), 0xffffff, { rot: [0, 0, 2.2], emit: 1 }), part(box(0.018, 0.075, 0.012), 0xffffff, { at: [0, 0.055, 0], emit: 1 })]).deleteAttribute("aCol").deleteAttribute("aMat"), glowMat({ uniforms: { uOn: on }, head: "uniform float uOn;", body: "c=vec3(1.,.8,.55)*(.3+1.8*uOn);" })); sym.position.z = 0.09; btn.add(sym);
  const glow = halo([1, 0.62, 0.24], 0.8, 3); glow.position.copy(btn.position).add(new THREE.Vector3(0, 0, 0.1)); rig.add(glow);
  const note = document.getElementById("pinote");
  let off = 0, press = 0;
  const lampP = ctx.at(1.0, g0 + 1.2, -6.4), inside = ctx.at(-0.4, g0 + 2.0, -6.7);
  return {
    group,
    act() {
      if (off > 0) return;
      off = 1.5; press = 1; note.textContent = "Off."; ctx.sound.clunk(false);
    },
    update(dt, t, { here }) {
      press = damp(press, 0, 7, dt); btn.position.z = d / 2 + 0.08 - press * 0.07;
      if (off > 0) { off -= dt; if (off <= 0) { note.textContent = "And it\u2019s back. Always on means always on."; ctx.sound.clunk(true); } }
      on.value = damp(on.value, off > 0 ? 0 : 1, off > 0 ? 18 : 7, dt);
      ctx.pulses.value = damp(ctx.pulses.value, off > 0 && here ? 0 : 1, 8, dt);
      glow.k.value = on.value * 0.55;
      if (here) { ctx.glow(0, lampP, [0.9 * on.value, 0.52 * on.value, 0.22 * on.value], 0.6); ctx.glow(1, inside, [0.34 * on.value + 0.05, 0.35 * on.value + 0.05, 0.32 * on.value + 0.05], 0.4); }
    },
  };
}

/* ---------- hetzner ---------- */
export function hetzner(ctx) {
  const group = new THREE.Group();
  const g0 = groundY(74, -11) + 300.2;
  const rig = new THREE.Group();
  rig.position.set(0, g0, -11.2); rig.rotation.y = 0.3;
  group.add(rig);
  const w = 2.5, h = 6.3, d = 2.2, y0 = 0.4, U = 26, uh = (h - 0.3) / U, mine = 15, p = [...skid(2.4, 2.0)];
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(part(slab(0.12, h, 0.12, 0.02), 0x2a2d2f, { at: [x * w / 2, y0 + h / 2, z * d / 2], metal: 0.6, rough: 0.4 }));
  for (const y of [0.04, h]) p.push(part(slab(w + 0.12, 0.1, d + 0.12, 0.03), 0x2a2d2f, { at: [0, y0 + y, 0], metal: 0.6, rough: 0.4 }));
  for (const x of [-1, 1]) p.push(part(box(0.03, h - 0.1, d - 0.1), 0x191b1c, { at: [x * w / 2, y0 + h / 2, 0], metal: 0.4 }));
  p.push(part(box(w, h - 0.1, 0.04), 0x111213, { at: [0, y0 + h / 2, -d / 2] }));
  for (let i = 0; i < 9; i++) { const x = -w / 2 - 0.05 - 0.045 * (i % 3), z = d / 2 - 0.1 - 0.05 * Math.floor(i / 3); p.push(part(tube([[x, y0 + 0.4, z], [x - 0.03, y0 + 2 + i * 0.3, z], [x + 0.12, y0 + 3 + i * 0.32, z + 0.06]], 0.016, 12, 5), [0x2b6d8a, 0x8a8d8a, 0xb5702a][i % 3])); }
  p.push(part(slab(w * 0.86, 0.16, 0.05, 0.02), 0xd50c2d, { at: [0, y0 + h + 0.13, d / 2 + 0.02], emit: 0.16, rough: 0.35 }));
  p.push(...connector([-w / 2 - 0.22, 0.85, 0.5]));
  rig.add(new THREE.Mesh(join(p), seaMat({ paint: true, surf: metalSurf })));

  const face = (own) => `
    float x=vUv.x,y=vUv.y,r=vI;vec3 base=${own ? "vec3(.52,.50,.46)" : "mix(vec3(.022,.024,.026),vec3(.075,.078,.08),step(.55,r))"};
    s.alb=base;s.rough=.4;s.metal=.55;
    if(s.n.z>-2.&&vL.z>.98){
      float bay=step(.16,x)*step(x,.80);float k=fract((x-.16)*12.5);float slot=smoothstep(.0,.06,k)*smoothstep(1.,.94,k)*step(.16,y)*step(y,.84);
      s.alb=mix(s.alb,s.alb*mix(.35,1.35,slot),bay);
      float vent=step(.5,fract(x*150.))*step(.5,fract(y*7.));s.alb*=mix(1.,.55,vent*bay*slot);
      float id=floor((x-.16)*12.5);float on=step(.34,h2(vec2(id,r*77.)));
      float led=smoothstep(.13,.05,abs(k-.86))*smoothstep(.12,.05,abs(y-.72))*bay;
      float bl=.35+.65*step(.42,n1(uT*(3.+6.*h2(vec2(r*9.,id)))+id*7.+r*50.));
      vec3 lc=mix(vec3(.12,.9,.35),vec3(.95,.55,.12),step(.88,h2(vec2(id+3.,r*31.))));
      s.emit+=${own ? "vec3(1.,.72,.34)*1.6" : "lc*.75"}*led*on*bl;
      float pw=smoothstep(.016,.008,length(vec2((x-.92),(y-.5)*.10)));s.emit+=${own ? "vec3(1.,.62,.22)*3." : "vec3(.10,.5,.8)*.5"}*pw;
      ${own ? "s.emit+=vec3(1.,.70,.36)*.055;" : ""}
    }`;
  const unit = new THREE.BoxGeometry(1, 1, 2); 
  const rack = new THREE.InstancedMesh(unit, seaMat({ vhead: "varying float vI;", vert: "vI=fract(float(gl_InstanceID)*.7548+.13);", head: "varying float vI;", surf: face(false) }), U - 1);
  const o = new THREE.Object3D();
  let k = 0;
  const yy = (i) => y0 + 0.18 + (i + 0.5) * uh;
  for (let i = 0; i < U; i++) { if (i === mine) continue; o.position.set(0, yy(i), -0.02); o.scale.set(w - 0.16, uh * 0.9, d / 2 - 0.03); o.updateMatrix(); rack.setMatrixAt(k++, o.matrix); }
  rack.frustumCulled = false; rig.add(rack);
  const own = new THREE.Mesh(unit, seaMat({ surf: `float vI=.31;${face(true)}` }));
  own.scale.set(w - 0.14, uh * 0.94, d / 2 - 0.02); own.position.set(0, yy(mine), 0); rig.add(own);
  const seep = halo([1, 0.68, 0.3], 1.5, 2.8); rig.add(seep);
  let out = 0, target = 0;
  return {
    group,
    act() { target = target ? 0 : 1; ctx.sound.slide(target); return !!target; },
    update(dt, t, { here }) {
      out = damp(out, target, 5, dt);
      own.position.z = out * 1.05;
      seep.position.set(0, yy(mine), d / 2 + 0.12 + out * 1.05); seep.k.value = 0.30 + 0.35 * out;
      if (here) {
        ctx.glow(0, rig.localToWorld(new THREE.Vector3(0, yy(mine) + 0.5, d / 2 + 0.9 + out)), [2.1 + out * 1.6, 1.4 + out, 0.66 + out * 0.5], 0.42);
      }
    },
  };
}
