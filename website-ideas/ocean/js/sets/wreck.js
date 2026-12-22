import * as THREE from "three";
import { seaMat } from "../water.js";
import { part, join, slab, tube, rng, fbm } from "../util.js";
import { rockMat, boulder, seaFan, fanMat, school, smoothNormals } from "../nature.js";

/** The seat everyone in Mirzapur wants, carved high-backed throne. */
function throne() {
  const G = 0xb98427, D = 0x5b3413, R = 0x8e0f14, p = [];
  const gold = { rough: 0.34, metal: 0.55 }, wood = { rough: 0.6 };
  const outline = (k, inset) => {
    const s = new THREE.Shape();
    const w = 0.92 * k, b = 0 + inset, t = 2.35 - inset * 1.4;
    s.moveTo(-w, b);
    s.lineTo(w, b);
    s.lineTo(w * 1.06, t * 0.66);
    s.bezierCurveTo(w * 1.32, t * 0.76, w * 1.12, t * 0.92, w * 0.78, t * 0.86);
    s.bezierCurveTo(w * 0.66, t * 1.02, w * 0.36, t * 0.98, w * 0.3, t * 1.02);
    s.bezierCurveTo(w * 0.24, t * 1.12, w * 0.1, t * 1.12, 0, t * 1.24);
    s.bezierCurveTo(-w * 0.1, t * 1.12, -w * 0.24, t * 1.12, -w * 0.3, t * 1.02);
    s.bezierCurveTo(-w * 0.36, t * 0.98, -w * 0.66, t * 1.02, -w * 0.78, t * 0.86);
    s.bezierCurveTo(-w * 1.12, t * 0.92, -w * 1.32, t * 0.76, -w * 1.06, t * 0.66);
    s.closePath();
    return s;
  };
  const ex = (s, d, bev) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 8 });
  p.push(part(ex(outline(1, 0), 0.16, 0.035), D, { at: [0, 0.95, -0.62], ...wood }));
  p.push(part(ex(outline(0.9, 0.08), 0.05, 0.03), G, { at: [0, 0.97, -0.44], ...gold }));
  p.push(part(ex(outline(0.74, 0.2), 0.06, 0.05), R, { at: [0, 1.02, -0.38], rough: 0.75 }));
  const r = rng(3);
  // buttons in the velvet and carved bosses round the frame
  for (let y = 0; y < 5; y++) for (let x = -2; x <= 2; x++) p.push(part(new THREE.SphereGeometry(0.028, 8, 6), G, { at: [(x + (y % 2) * 0.5 - 0.25) * 0.26, 1.42 + y * 0.31, -0.26], ...gold }));
  for (let i = 0; i <= 22; i++) {
    const s = i < 11 ? -1 : 1, k = (i % 11) / 10;
    p.push(part(new THREE.SphereGeometry(0.05 + 0.02 * r(), 8, 6), G, { at: [s * (0.88 + 0.12 * Math.sin(k * 3)), 1.05 + k * 1.75, -0.4], ...gold }));
  }
  p.push(part(new THREE.OctahedronGeometry(0.15, 1), 0xc21d1d, { at: [0, 3.42, -0.42], rough: 0.12 }));
  p.push(part(new THREE.TorusGeometry(0.21, 0.045, 8, 20), G, { at: [0, 3.42, -0.45], ...gold }));
  for (const s of [-1, 1]) {
    p.push(part(new THREE.LatheGeometry([[0.001, 0], [0.09, 0], [0.12, 0.08], [0.07, 0.16], [0.09, 0.5], [0.06, 0.6], [0.11, 0.72], [0.05, 0.84], [0.001, 0.95]].map((q) => new THREE.Vector2(...q)), 14), G, { at: [s * 1.0, 2.62, -0.52], ...gold }));
    // arms ending in scrolls
    p.push(part(tube([[s * 0.92, 1.72, -0.42], [s * 1.0, 1.78, 0.1], [s * 1.02, 1.66, 0.55], [s * 1.0, 1.5, 0.72]], 0.085, 20, 8), G, gold));
    p.push(part(new THREE.TorusGeometry(0.12, 0.06, 8, 16), G, { at: [s * 1.0, 1.5, 0.68], rot: [0, 1.57, 0], ...gold }));
    p.push(part(tube([[s * 0.98, 1.6, 0.62], [s * 0.9, 1.25, 0.5], [s * 0.98, 0.98, 0.6]], 0.06, 14, 7), D, wood));
    for (const z of [-0.5, 0.56]) p.push(part(tube([[s * 0.84, 0.95, z], [s * 0.98, 0.62, z * 1.05], [s * 0.82, 0.3, z], [s * 0.98, 0.0, z * 1.14]], 0.085, 16, 8), G, gold));
  }
  p.push(part(slab(2.0, 0.24, 1.36, 0.05), D, { at: [0, 0.96, 0.02], ...wood }));
  p.push(part(slab(2.06, 0.06, 1.42, 0.02), G, { at: [0, 0.86, 0.02], ...gold }));
  p.push(part(new THREE.SphereGeometry(1, 24, 10), R, { at: [0, 1.1, 0.05], scale: [0.86, 0.17, 0.62], rough: 0.8 }));
  return join(p);
}

export function mirzapur(ctx) {
  const group = new THREE.Group();
  const tex = new THREE.TextureLoader().load("assets/mirzapur-s3.jpg");
  tex.anisotropy = 4;

  const stone = rockMat({ life: 0.9, silt: 0.6 });
  const add = (g, m, at, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(...at); o.rotation.y = ry; group.add(o); return o; };
  add(boulder(2.2, [6.8, 2.2, 4.2], { amp: 0.3, freq: 1.5 }), stone, [-0.4, -5.0, -14.6]);
  add(boulder(3.9, [11, 7.5, 6.5], { amp: 0.36, freq: 2.1 }), stone, [0.6, -12.2, -16.4]);
  add(boulder(7.4, [2.6, 1.6, 2.0], { detail: 4 }), stone, [4.3, -4.6, -13.4]);
  add(boulder(5.1, [2.2, 1.4, 1.7], { detail: 4 }), stone, [-5.6, -4.7, -13.6]);

  // ship's ribs rising out of the reef behind
  const ribs = [], r = rng(12);
  for (let i = 0; i < 9; i++) {
    const x = -6.8 + i * 1.72, h = 4.4 + 1.7 * Math.sin((i / 8) * Math.PI) - r() * 1.5;
    for (const s of [-1, 1]) {
      if ((i === 4 && s === 1) || (i === 7 && s === 1)) continue;
      const z = -18.4 + s * 0.4, cut = s > 0 ? h * (0.45 + r() * 0.3) : h;
      const pts = [[x, -4.6, z], [x + 0.05, -2.6, z + s * 1.7], [x + 0.12, -4.4 + cut * 0.66, z + s * 2.3], [x + 0.25, -4.4 + cut, z + s * 1.95]];
      ribs.push(part(tube(pts, 0.17, 22, 6), 0x3b2a1c, { rough: 0.9, scale: [1, 1, 1] }));
    }
  }
  ribs.push(part(tube([[-8, -4.3, -18.4], [0, -4.6, -18.4], [8, -4.0, -18.4]], 0.32, 20, 7), 0x35261a, { rough: 0.9 }));
  // mast and yard that carry the poster
  ribs.push(part(tube([[2.0, -5, -17.6], [2.1, 0, -17.55], [2.35, 6.4, -17.4]], 0.17, 20, 8), 0x3b2a1c, { rough: 0.9 }));
  ribs.push(part(tube([[-0.9, 4.5, -17.2], [2.2, 4.62, -17.15], [5.2, 4.3, -17.2]], 0.10, 16, 7), 0x3b2a1c, { rough: 0.9 }));
  for (const x of [-0.7, 5.0]) ribs.push(part(tube([[x, 4.45, -17.2], [2.3, 6.2, -17.4]], 0.025, 8, 5), 0x6d6047));
  const old = seaMat({ paint: true, surf: "float g=n2(vec2(vW.x*3.+vW.z*3.,vW.y*22.));float m=fbm(vW*2.6);s.alb*=.6+.9*g;s.alb=mix(s.alb,mix(vec3(.06,.10,.06),vec3(.36,.05,.06),n3(vW*1.2)),smoothstep(.5,.7,m)*.75);s.n=bump(s.n,vW,g*.03+m*.10,1.);" });
  group.add(new THREE.Mesh(join(ribs), old));

  // the campaign poster, painted on sailcloth
  const cloth = new THREE.PlaneGeometry(5.35, 6.23, 34, 40);
  const sail = new THREE.Mesh(cloth, seaMat({
    side: THREE.DoubleSide,
    uniforms: { uMap: { value: tex } },
    head: "uniform sampler2D uMap;",
    vert: `float k=1.-uv.y;float w=sin(position.x*1.4+uT*.9+k*2.2)*.16*k+sin(position.x*.7-uT*.55)*.30*k*k+sin(uv.x*22.)*.028*(1.-k*.6);
      p.z+=w;p.x+=sin(uT*.5+k*2.)*.07*k;p.y+=(-.10*sin(uv.x*3.14159*5.))*pow(uv.y,6.);
      n=normalize(vec3(-cos(position.x*1.4+uT*.9+k*2.2)*.22*k-cos(uv.x*22.)*.11,.0,1.));`,
    surf: `vec2 q=vec2(mix(.2867,.7147,vUv.x),vUv.y);vec3 m=texture2D(uMap,q).rgb;m*=m;
      float tear=n2(vec2(vUv.x*9.,vUv.y*3.))*.5+n2(vec2(vUv.x*31.,vUv.y*12.))*.25;
      if(vUv.y<.018+tear*.07*smoothstep(.25,.9,abs(vUv.x-.5)*2.)+.01*tear)discard;
      if(min(vUv.x,1.-vUv.x)<.006+.018*n1(vUv.y*24.+step(.5,vUv.x)*9.))discard;
      float weave=.9+.1*sin(vUv.x*900.)*sin(vUv.y*1000.);
      s.alb=m*1.25*weave+.008;s.alb*=.82+.25*n2(vUv*7.);s.rough=.9;s.thin=.55;`,
  }));
  sail.position.set(2.15, 1.42, -17.0);
  sail.rotation.y = -0.07;
  group.add(sail);

  const seat = add(throne(), seaMat({ paint: true, surf: `
    float m=fbm(vL*3.2);float grit=n3(vL*14.);
    s.alb*=.62+.55*grit;float moss=smoothstep(.56,.74,m)*smoothstep(-.3,.6,s.n.y+.4);
    s.alb=mix(s.alb,vec3(.17,.13,.08),moss*.7);s.metal*=1.-moss;s.rough=mix(s.rough,.95,moss);
    s.n=bump(s.n,vW,grit*.018+m*.03,1.);` }), [-2.05, -3.15, -12.9], 0.3);
  seat.rotation.z = -0.05;
  seat.scale.setScalar(1.06);

  // red life you cannot see until you light it
  const red = fanMat(), amber = fanMat("vec3(.72,.22,.02)");
  [[1, 2.3, [-4.6, -3.2, -12.4], 0.4, red], [2, 1.7, [1.0, -3.25, -11.9], -0.3, red], [3, 2.0, [4.7, -2.9, -12.2], -0.5, amber], [4, 1.3, [-0.2, -3.15, -11.5], 0.2, amber], [5, 1.5, [-6.0, -3.0, -13], 0.3, red], [6, 1.2, [2.9, -3.2, -11.6], 0.1, red]].forEach(([s, h, at, ry, m]) => add(seaFan(s, h), m, at, ry));

  // three hundred fish, one for every thousand people
  const fish = school(300, {
    size: 0.46, rings: 7, sides: 6, shape: { deep: 0.21, thick: 0.08, fork: 0.17 },
    body: `float v=vUv.y,x=vUv.x;
      s.alb=mix(vec3(.93,.20,.03),vec3(.95,.45,.12),smoothstep(.6,.1,v));
      s.alb=mix(s.alb,vec3(.80,.06,.10),smoothstep(.85,1.1,x));
      s.alb*=1.-.95*smoothstep(.035,.02,length(vec2((x-.10)*.8,(v-.60)*.32)));
      s.rough=.38;s.thin=.35;`,
  });
  fish.mesh.position.set(-0.4, 0.2, -14.6);
  const pts = new Float32Array(900);
  const q = rng(77);
  for (let i = 0; i < 300; i++) {
    const a = q() * 6.283, d = 2.6 + 2.7 * Math.sqrt(q());
    pts.set([Math.cos(a) * d * 1.15, (q() + q() - 1) * 2.5 + Math.sin(a * 2) * 0.7, Math.sin(a) * d * 0.62], i * 3);
  }
  fish.settle(pts, 1);
  group.add(fish.mesh);
  let scare = 0;
  return {
    group,
    act() {
      scare = 1;
      fish.un.uHit.value.set((ctx.pointer?.sx ?? 0) * 5, (ctx.pointer?.sy ?? 0) * 4, 1);
      fish.un.uBurst.value = ctx.calm.matches ? 0.5 : 2.4;
      fish.move(pts, 1); ctx.sound.whoosh();
    },
    update(dt) {
      scare = Math.max(0, scare - dt * 0.6);
      fish.un.uSpin.value += dt * (0.42 + scare * 0.9);
      fish.un.uMix.value = Math.min(1, fish.un.uMix.value + dt / 1.9);
    },
  };
}
