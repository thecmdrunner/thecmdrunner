import * as THREE from "three";
import { seaMat, glowMat, waveHeight } from "./water.js";
import { part, join, slab, tube, canvasTexture, lerp } from "./util.js";
import { halo } from "./env.js";

const cyl = (a, b, h, s = 14) => new THREE.CylinderGeometry(a, b, h, s);
const ball = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ring = (r, t, s = 24) => new THREE.TorusGeometry(r, t, 8, s);

function hullGeometry(inner) {
  const N = 40, K = 14, L = 2.15;
  const pos = [], uv = [], idx = [];
  const s = inner ? 0.95 : 1;
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * 2 - 1;
    const beamW = 0.66 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.5)), 0.72) * s + 0.012;
    const top = 0.36 + 0.42 * Math.pow(Math.abs(u), 3.2) + (u > 0 ? 0.1 * u * u : 0);
    const keel = -0.24 + 0.52 * Math.pow(Math.abs(u), 5) + (inner ? 0.06 : 0);
    for (let j = 0; j <= K; j++) {
      const v = (j / K) * 2 - 1;
      const a = Math.abs(v);
      const w = Math.sign(v) * beamW * Math.pow(a, 0.55);
      pos.push(u * L * s, lerp(keel, top, Math.pow(a, 1.75)), w);
      uv.push(i / N, a);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) {
    const a = i * (K + 1) + j, b = a + 1, c = a + K + 1, d = c + 1;
    inner ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The little wooden boat where everything starts: laptop, phone, iPad, and a cable over the side. */
export function boat() {
  const g = new THREE.Group();
  const wood = (outer) => seaMat({
    surf: `
    float plank=vUv.y*9.;float id=floor(plank);float gap=smoothstep(.0,.09,fract(plank))*smoothstep(1.,.93,fract(plank));
    float grain=n2(vec2(vL.x*5.+id*17.,vL.y*60.))*.5+n2(vec2(vL.x*22.,vL.y*140.+id*3.))*.5;
    vec3 bare=mix(vec3(.13,.065,.03),vec3(.34,.19,.10),grain);
    ${outer ? `vec3 paint=vL.y>(.235+.42*pow(abs(vL.x/2.15),3.2))?vec3(.62,.13,.045):(vL.y>.02+.3*pow(abs(vL.x/2.15),4.)?vec3(.035,.20,.24):vec3(.16,.045,.03));
    float worn=smoothstep(.52,.72,n2(vec2(vL.x*3.,vL.y*11.))*.55+grain*.45);
    s.alb=mix(paint*(.8+.4*grain),bare,worn);` : `s.alb=bare*1.15;`}
    s.alb*=mix(.35,1.,gap);s.rough=.62;`,
  });
  g.add(new THREE.Mesh(hullGeometry(false), wood(true)));
  g.add(new THREE.Mesh(hullGeometry(true), wood(false)));

  const W = 0x6b4326, D = 0x3a2414;
  const parts = [];
  const rail = (side) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const u = (i / 24) * 2 - 1;
      const w = 0.66 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.5)), 0.72);
      pts.push([u * 2.15, 0.375 + 0.42 * Math.pow(Math.abs(u), 3.2) + (u > 0 ? 0.1 * u * u : 0), side * (w + 0.01)]);
    }
    return tube(pts, 0.032, 48, 6);
  };
  parts.push(part(rail(1), W), part(rail(-1), W));
  for (const [x, w, y] of [[-1.15, 0.92, 0.27], [0.02, 1.2, 0.29], [1.2, 0.88, 0.28]]) parts.push(part(box(0.3, 0.035, w), W, { at: [x, y, 0] }));
  parts.push(part(slab(0.62, 0.17, 0.42, 0.02), 0x7a5633, { at: [0.06, 0.39, 0.02] }));
  for (const y of [0.345, 0.395, 0.44]) parts.push(part(box(0.635, 0.006, 0.434), D, { at: [0.06, y, 0.02] }));
  parts.push(part(ring(0.13, 0.03), 0xb99a63, { at: [-0.72, 0.12, 0.1], rot: [1.5, 0, 0], scale: [1, 1, 1.6] }));
  parts.push(part(ring(0.1, 0.028), 0xb99a63, { at: [-0.72, 0.17, 0.1], rot: [1.5, 0.1, 0] }));
  const oar = new THREE.Group();
  parts.push(part(cyl(0.018, 0.02, 2.5, 8), 0x9b7a4e, { at: [-0.55, 0.47, -0.36], rot: [0.05, 0.08, 1.52] }));
  parts.push(part(slab(0.42, 0.15, 0.02, 0.05), 0x9b7a4e, { at: [-1.86, 0.54, -0.47], rot: [0.5, 0.08, -0.05] }));
  // iPad leaning on the crate, iPhone on the bow thwart
  parts.push(part(slab(0.24, 0.18, 0.012, 0.016), 0x23262a, { at: [0.52, 0.36, 0.13], rot: [-0.42, 0.18, 0], metal: 0.8, rough: 0.3 }));
  parts.push(part(slab(0.215, 0.155, 0.004, 0.01), 0xbfd6dd, { at: [0.5215, 0.3625, 0.1385], rot: [-0.42, 0.18, 0], emit: 0.55, rough: 0.2 }));
  parts.push(part(slab(0.075, 0.15, 0.01, 0.014), 0x1d1f22, { at: [1.18, 0.35, 0.12], rot: [-0.55, -0.2, 0.05], metal: 0.6, rough: 0.3 }));
  parts.push(part(slab(0.066, 0.138, 0.004, 0.01), 0xdfe9ea, { at: [1.179, 0.3525, 0.1265], rot: [-0.55, -0.2, 0.05], emit: 0.5, rough: 0.2 }));
  // cable drum and fairlead
  parts.push(part(cyl(0.16, 0.16, 0.3, 20), 0x14181a, { at: [-1.12, 0.45, 0], rot: [1.57, 0, 0], rough: 0.4 }));
  for (const z of [-0.17, 0.17]) parts.push(part(cyl(0.23, 0.23, 0.02, 24), 0xc78b1d, { at: [-1.12, 0.45, z], rot: [1.57, 0, 0], metal: 0.5, rough: 0.35 }));
  const paint = seaMat({ paint: true });
  g.add(new THREE.Mesh(join(parts), paint));

  // laptop
  const lap = new THREE.Group();
  lap.position.set(0.06, 0.478, 0.02);
  lap.rotation.y = 0.16;
  const AL = 0x9fa4a6;
  lap.add(new THREE.Mesh(join([
    part(slab(0.52, 0.36, 0.018, 0.025), AL, { rot: [-1.5708, 0, 0], metal: 0.85, rough: 0.32 }),
    part(box(0.44, 0.003, 0.15), 0x101214, { at: [0, 0.01, -0.055] }),
    part(box(0.17, 0.002, 0.1), 0x84898b, { at: [0, 0.01, 0.105], metal: 0.6 }),
  ]), paint));
  const screen = canvasTexture(512, 320, (c, w, h) => {
    c.fillStyle = "#10181b"; c.fillRect(0, 0, w, h);
    c.font = "600 20px ui-monospace, Menlo, monospace";
    const rows = [["~ $", "#8fd3c4", 40], ["", "", 0]];
    c.fillStyle = "#93d7c8"; c.fillText("~ $", 26, 44);
    let y = 78;
    const seed = [180, 260, 120, 300, 210, 90, 240, 160];
    seed.forEach((n, i) => {
      c.fillStyle = ["#d8c08a", "#7fb7c9", "#cfd8d6", "#6f8f8c"][i % 4];
      c.fillRect(26 + (i % 3) * 18, y, n, 9);
      c.fillStyle = "#3f5553"; c.fillRect(36 + (i % 3) * 18 + n, y, 60 + ((i * 37) % 90), 9);
      y += 27;
    });
  });
  const lid = new THREE.Group();
  lid.position.set(0, 0.01, -0.175);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.49, 0.315), seaMat({
    uniforms: { uMap: { value: screen } }, head: "uniform sampler2D uMap;",
    surf: "vec3 m=texture2D(uMap,vUv).rgb;s.alb=vec3(.01);s.emit=m*m*1.5+vec3(.02,.035,.04);s.rough=.15;",
  }));
  face.position.set(0, 0.17, 0.0065);
  lid.add(new THREE.Mesh(join([part(slab(0.52, 0.345, 0.012, 0.025), AL, { at: [0, 0.17, 0], metal: 0.85, rough: 0.32 })]), paint), face);
  lap.add(lid);
  g.add(lap);
  const glow = halo([0.5, 0.75, 0.8], 0.0001);

  const state = { open: 1, target: 1 };
  return {
    group: g, lid, laptop: lap,
    toggle: () => (state.target = state.target ? 0 : 1),
    get closed() { return state.target === 0; },
    update(dt, t, still) {
      state.open += (state.target - state.open) * (1 - Math.exp(-dt * 7));
      lid.rotation.x = lerp(Math.PI / 2 - 0.02, -0.28, state.open);
      const x = g.position.x, z = g.position.z, k = still ? 0 : 1;
      const h = waveHeight(x, z, t), a = waveHeight(x + 1.5, z, t), b = waveHeight(x - 1.5, z, t), c = waveHeight(x, z + 0.8, t);
      g.position.y = h * 0.8 - 0.02;
      g.rotation.z = Math.atan2(a - b, 3) * 0.9 * k + 0.012;
      g.rotation.x = -Math.atan2(c - h, 0.8) * 0.6 * k + 0.05;
    },
  };
}

/** Our submersible. Nose points down +z. */
export function submersible() {
  const g = new THREE.Group();
  const Y = 0xf0a50c, K = 0x15191b, S = 0xb9bfc0;
  const hull = new THREE.LatheGeometry([[0.001, -1.12], [0.1, -1.1], [0.2, -0.98], [0.33, -0.72], [0.42, -0.4], [0.455, -0.05], [0.45, 0.12], [0.42, 0.16]].map((p) => new THREE.Vector2(...p)), 28);
  hull.rotateX(Math.PI / 2);
  const p = [
    part(hull, Y, { rough: 0.32 }),
    part(ring(0.43, 0.035, 32), S, { at: [0, 0, 0.17], metal: 0.9, rough: 0.25 }),
    part(slab(0.3, 0.26, 0.62, 0.07), Y, { at: [0, 0.48, -0.32], rough: 0.32 }),
    part(cyl(0.13, 0.13, 0.05, 18), K, { at: [0, 0.63, -0.25] }),
    part(slab(0.02, 0.36, 0.3, 0.01), Y, { at: [0, 0.5, -0.86], rot: [-0.25, 0, 0], rough: 0.35 }),
    part(cyl(0.008, 0.006, 0.5, 5), K, { at: [0.08, 0.86, -0.42] }),
    // seat and cabin
    part(slab(0.24, 0.3, 0.05, 0.03), 0x8a2f1b, { at: [0, -0.04, 0.12], rot: [-0.18, 0, 0] }),
    part(slab(0.24, 0.06, 0.2, 0.03), 0x8a2f1b, { at: [0, -0.2, 0.24] }),
    part(slab(0.3, 0.1, 0.06, 0.02), K, { at: [0, -0.16, 0.47], rot: [0.5, 0, 0] }),
    // lamp bar
    part(cyl(0.018, 0.018, 0.74, 8), S, { at: [0, 0.5, 0.18], rot: [0, 0, 1.5708], metal: 0.8 }),
  ];
  for (const s of [-1, 1]) {
    p.push(
      part(new THREE.CapsuleGeometry(0.115, 1.15, 5, 14), Y, { at: [s * 0.44, -0.36, -0.36], rot: [1.5708, 0, 0], rough: 0.32 }),
      part(new THREE.CapsuleGeometry(0.119, 0.12, 5, 14), K, { at: [s * 0.44, -0.36, 0.14], rot: [1.5708, 0, 0] }),
      part(cyl(0.022, 0.022, 1.3, 7), S, { at: [s * 0.44, -0.58, -0.3], rot: [1.5708, 0, 0], metal: 0.8, rough: 0.3 }),
      part(cyl(0.016, 0.016, 0.24, 6), S, { at: [s * 0.44, -0.47, 0.1], metal: 0.8 }),
      part(cyl(0.016, 0.016, 0.24, 6), S, { at: [s * 0.44, -0.47, -0.7], metal: 0.8 }),
      part(ring(0.15, 0.028, 22), K, { at: [s * 0.52, 0.06, -0.78] }),
      part(ring(0.15, 0.012, 22), S, { at: [s * 0.52, 0.06, -0.74], metal: 0.9 }),
      part(cyl(0.045, 0.03, 0.26, 10), K, { at: [s * 0.52, 0.06, -0.72], rot: [1.5708, 0, 0] }),
      part(cyl(0.02, 0.02, 0.24, 6), S, { at: [s * 0.41, 0.06, -0.72], rot: [0, 0, 1.5708], metal: 0.8 }),
      part(cyl(0.075, 0.055, 0.13, 16), K, { at: [s * 0.3, 0.5, 0.23], rot: [1.5708, 0, 0], rough: 0.3 }),
      part(cyl(0.06, 0.06, 0.012, 16), 0xfff2d6, { at: [s * 0.3, 0.5, 0.3], rot: [1.5708, 0, 0], emit: 1.4 }),
    );
  }
  const body = new THREE.Mesh(join(p), seaMat({ paint: true, uniforms: { uCabin: { value: 0 } }, head: "uniform float uCabin;",
    surf: "s.alb*=.86+.14*n3(vL*9.);s.alb.g*=1.-.42*smoothstep(8.,30.,uD);s.emit*=uCabin*3.+.15;s.emit+=s.alb*vec3(1.,.72,.42)*uCabin*.55*smoothstep(.05,.2,vL.z)*smoothstep(.45,.2,length(vL-vec3(0.,0.,.25)));" }));
  g.add(body);
  const props = [];
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(join([0, 1, 2, 3].map((i) => part(slab(0.05, 0.13, 0.01, 0.01), 0xc78b1d, { at: [Math.sin((i * Math.PI) / 2) * 0.07, Math.cos((i * Math.PI) / 2) * 0.07, 0], rot: [0, 0.5, (-i * Math.PI) / 2], metal: 0.6 }))), body.material);
    b.position.set(s * 0.52, 0.06, -0.78);
    props.push(b); g.add(b);
  }
  const dome = new THREE.Mesh(ball(0.43, 32, 20), seaMat({
    transparent: true, depthWrite: false,
    surf: "s.alb=vec3(.02,.05,.055);s.rough=.05;", alpha: "clamp(.10+.75*pow(1.-abs(dot(s.n,normalize(uCam-vW))),2.6)+c.g*.3,0.,.9)",
  }));
  dome.position.z = 0.2;
  dome.renderOrder = 5;
  g.add(dome);
  const flare = halo([1, 0.9, 0.72], 0.42, 2.6);
  flare.position.set(0, 0.5, 0.36);
  g.add(flare);
  g.scale.setScalar(0.62);
  return { group: g, props, flare, cabin: body.material.uniforms.uCabin };
}
