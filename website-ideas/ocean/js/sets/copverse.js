import * as THREE from "three";
import { seaMat, glowMat, U } from "../water.js";
import { part, join, slab, tube, canvasTexture, damp, fbm, rng } from "../util.js";
import { rockMat, boulder, ground, school } from "../nature.js";
import { halo } from "../env.js";

/** A patrol jeep, seen from behind. Rear faces +z, about 3.4 long. */
function jeep() {
  const W = 0xc9cdca, K = 0x14171a, S = 0x8d9494, B = 0x123a6b, p = [];
  const prof = new THREE.Shape();
  [[-1.72, 0.42], [-1.72, 1.02], [-1.6, 1.1], [-0.62, 1.16], [-0.36, 1.78], [-0.22, 1.86], [1.52, 1.86], [1.62, 1.78], [1.7, 1.06], [1.7, 0.42], [1.42, 0.42]].forEach(([x, y], i) => (i ? prof.lineTo(x, y) : prof.moveTo(x, y)));
  const arch = (cx) => { for (let a = 0; a <= 10; a++) prof.lineTo(cx + Math.cos((a / 10) * Math.PI) * 0.44, 0.42 + Math.sin((a / 10) * Math.PI) * 0.42); };
  arch(0.98); prof.lineTo(-0.56, 0.42); arch(-1.0); prof.closePath();
  const body = new THREE.ExtrudeGeometry(prof, { depth: 1.36, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 4 });
  body.translate(0, 0, -0.68); body.rotateY(-Math.PI / 2);
  p.push(part(body, W, { rough: 0.38 }));
  for (const s of [-1, 1]) {
    p.push(part(slab(1.0, 0.44, 0.03, 0.05), K, { at: [s * 0.735, 1.5, 0.9], rot: [0, 1.5708, 0], rough: 0.12 }));
    p.push(part(slab(0.7, 0.44, 0.03, 0.05), K, { at: [s * 0.735, 1.5, 0.02], rot: [0, 1.5708, 0], rough: 0.12 }));
    p.push(part(slab(2.9, 0.15, 0.02, 0.01), B, { at: [s * 0.738, 0.98, 0.1], rot: [0, 1.5708, 0] }));
    p.push(part(slab(1.1, 0.05, 0.16, 0.02), K, { at: [s * 0.82, 0.38, 0.0], rot: [0, 1.5708, 0] }));
    for (const z of [0.98, -1.0]) {
      p.push(part(new THREE.TorusGeometry(0.27, 0.125, 10, 22), K, { at: [s * 0.68, 0.38, z], rot: [0, 1.5708, 0], rough: 0.95 }));
      p.push(part(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 16), S, { at: [s * 0.68, 0.38, z], rot: [0, 0, 1.5708], metal: 0.6, rough: 0.4 }));
    }
    p.push(part(slab(0.13, 0.34, 0.05, 0.02), 0xb01410, { at: [s * 0.6, 0.84, 1.75], emit: 0.5, rough: 0.2 }));
    p.push(part(tube([[s * 0.74, 1.2, -0.52], [s * 0.95, 1.24, -0.55]], 0.02, 4, 5), K));
    p.push(part(slab(0.16, 0.2, 0.05, 0.02), K, { at: [s * 1.0, 1.28, -0.55] }));
  }
  p.push(part(slab(1.16, 0.46, 0.03, 0.06), K, { at: [0, 1.5, 1.72], rot: [-0.12, 0, 0], rough: 0.12 }));
  p.push(part(slab(1.6, 0.17, 0.16, 0.04), K, { at: [0, 0.42, 1.8] }), part(slab(1.6, 0.17, 0.16, 0.04), K, { at: [0, 0.42, -1.8] }));
  p.push(part(new THREE.TorusGeometry(0.255, 0.115, 10, 24), K, { at: [0.2, 0.98, 1.88], rough: 0.95 }));
  p.push(part(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 18), S, { at: [0.2, 0.98, 1.88], rot: [1.5708, 0, 0], metal: 0.6, rough: 0.4 }));
  // roof rack and light bar
  p.push(part(slab(1.16, 0.05, 0.2, 0.02), K, { at: [0, 1.95, 0.1] }));
  p.push(part(slab(0.5, 0.15, 0.2, 0.05), 0xa3120d, { at: [-0.3, 2.04, 0.1], rough: 0.2 }), part(slab(0.5, 0.15, 0.2, 0.05), 0x0c3aa0, { at: [0.3, 2.04, 0.1], rough: 0.2 }));
  p.push(part(slab(0.1, 0.16, 0.21, 0.03), S, { at: [0, 2.04, 0.1], metal: 0.7 }));
  p.push(part(new THREE.CylinderGeometry(0.009, 0.006, 1.3, 5), K, { at: [-0.62, 2.5, 1.2], rot: [0.12, 0, 0.05] }));
  return join(p);
}

export function copverse(ctx) {
  const group = new THREE.Group();
  const tex = new THREE.TextureLoader().load("assets/copverse.jpg");
  tex.anisotropy = 4;
  const film = { value: 0 };

  // the cliff doubles as the screen
  const wall = new THREE.PlaneGeometry(40, 26, 150, 100);
  const wp = wall.attributes.position;
  for (let i = 0; i < wp.count; i++) {
    const x = wp.getX(i), y = wp.getY(i);
    const flat = Math.exp(-Math.pow(Math.hypot((x - 0.5) / 6.5, (y - 1.4) / 4.2), 4));
    const n = fbm(x * 0.16 + 5, y * 0.2 + 2, 1.5, 3) * 9 + fbm(x * 0.6, y * 0.9, 3.3, 4) * 2.4;
    wp.setZ(i, (n - 5.4) * (1 - flat * 0.86) + Math.max(0, -y - 3) * 0.9 + Math.pow(Math.max(0, Math.abs(x) - 9) * 0.22, 2));
  }
  wall.computeVertexNormals();
  const cliff = new THREE.Mesh(wall, rockMat({
    life: 0.55, silt: 0.6,
    uniforms: { uMap: { value: tex }, uFilm: film },
    head: "uniform sampler2D uMap;uniform float uFilm;",
    surf: `
    vec2 fq=vec2((vL.x-.45)/9.6+.5,(vL.y-1.55)/4.8+.5);
    fq+=.010*vec2(sin(vL.y*2.+uT*.5),cos(vL.x*1.6-uT*.4))+(a1-.5)*.012;
    vec2 fe=smoothstep(vec2(0.),vec2(.10,.13),fq)*smoothstep(vec2(1.),vec2(.90,.87),fq);
    vec3 fm=texture2D(uMap,clamp(fq,0.,1.)).rgb;fm*=fm;
    float beat=.94+.06*n1(uT*11.);
    s.emit+=(fm*1.25+vec3(.006,.010,.014))*vec3(1.12,1.,.95)*fe.x*fe.y*uFilm*beat*(.62+.62*cav)*(.75+.25*max(s.n.z,0.));`,
  }));
  cliff.position.set(0, 0, -19);
  group.add(cliff);

  const floorH = (x, z) => -3.1 + fbm(x * 0.35 + 9, z * 0.35, 2, 4) * 1.1 - Math.pow(Math.max(0, -z - 0) * 0, 2) - Math.pow(Math.max(0, z + 1.6) * 0.42, 2.2);
  const floor = new THREE.Mesh(ground(34, 15, 90, 44, floorH), rockMat({ life: 0.35, silt: 1 }));
  floor.position.set(0, 0, -13.4);
  group.add(floor);
  const stone = rockMat({ life: 0.7, silt: 0.8 });
  for (const [s, sc, at] of [[3.3, [1.3, 0.9, 1.1], [3.6, -2.7, -12.6]], [8.8, [2.4, 1.6, 1.6], [7.4, -2.6, -14]], [6.1, [0.7, 0.45, 0.6], [1.0, -2.75, -11.6]], [4.4, [2.6, 1.8, 1.8], [-8.6, -4.0, -14.6]]]) {
    const b = new THREE.Mesh(boulder(s, sc, { detail: 4 }), stone);
    b.position.set(...at); group.add(b);
  }

  const car = new THREE.Group();
  const decal = canvasTexture(512, 128, (c) => { c.clearRect(0, 0, 512, 128); c.fillStyle = "#fff"; c.font = '700 104px "Anek Latin", sans-serif'; c.textAlign = "center"; c.letterSpacing = "10px"; c.fillText("POLICE", 256, 100); });
  car.add(new THREE.Mesh(jeep(), seaMat({ paint: true, uniforms: { uFilm: film }, head: "uniform float uFilm;", surf: `
    float m=fbm(vL*2.4+3.);float g=n3(vL*17.);float up=smoothstep(.3,.95,s.n.y);
    s.alb*=.78+.3*g;
    float rust=smoothstep(.54,.68,m*.8+g*.2);s.alb=mix(s.alb,vec3(.20,.075,.028)*(.6+g),rust*.85);s.rough=mix(s.rough,.95,rust);
    s.alb=mix(s.alb,vec3(.26,.25,.215),up*(.55+.4*m));s.rough=mix(s.rough,.95,up);s.emit*=uFilm*2.;
    s.n=bump(s.n,vW,g*.008+m*.03*rust,1.);` })));
  const word = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.18), seaMat({ transparent: true, uniforms: { uMap: { value: decal } }, head: "uniform sampler2D uMap;", surf: "s.alb=vec3(.05,.13,.28);if(texture2D(uMap,vUv).a<.4+.3*n2(vUv*30.))discard;s.rough=.6;" }));
  word.position.set(-0.34, 1.17, 1.765); word.rotation.x = -0.11;
  car.add(word);
  car.position.set(-1.9, -2.62, -12.4);
  car.rotation.set(0.035, -0.42, 0.075);
  car.scale.setScalar(1.12);
  group.add(car);

  // headlights reach forward to the rock
  const shaft = new THREE.CylinderGeometry(1, 0.05, 1, 24, 1, true);
  shaft.translate(0, 0.5, 0); shaft.rotateX(-Math.PI / 2);
  const beamMat = glowMat({ uniforms: { uFilm: film }, head: "uniform float uFilm;", side: THREE.DoubleSide, body: "float f=1.-vUv.y*0.;float l=length(vL.xy);float d=-vL.z;float e=pow(abs(dot(N,V)),1.6);c=vec3(1.,.86,.62)*uFilm*e*e*.09*(1.-d)*(1.-d)*(.6+.7*n3(vW*1.3+uT*.2))/(.25+d*1.6);" });
  const beams = [-0.5, 0.5].map((x) => {
    const m = new THREE.Mesh(shaft, beamMat);
    m.position.set(x, 0.82, -1.75); m.scale.set(1.9, 1.5, 5.6);
    m.rotation.set(0.22, -0.02 - x * 0.05, 0);
    car.add(m); return m;
  });
  const red = halo([1, 0.09, 0.04], 1.5, 2.6), blue = halo([0.10, 0.34, 1], 1.7, 2.6);
  red.position.set(-0.32, 2.1, 0.16); blue.position.set(0.32, 2.1, 0.16);
  car.add(red, blue);

  // twenty fish on patrol
  const squad = school(20, {
    size: 0.92, rings: 9, sides: 7, shape: { deep: 0.105, thick: 0.06, fork: 0.12 }, spread: 0,
    body: `float v=vUv.y,x=vUv.x;
      s.alb=mix(vec3(.80,.86,.88),vec3(.07,.13,.18),smoothstep(.55,.82,v));
      s.alb*=1.-.55*smoothstep(.45,.5,abs(fract(x*7.+.2)-.5)*2.)*smoothstep(.45,.75,v);
      s.alb*=1.-.95*smoothstep(.030,.018,length(vec2((x-.09)*.8,(v-.62)*.22)));
      s.rough=.26;s.metal=.45;s.thin=.1;s.emit=vec3(.02,.05,.065);`,
  });
  group.add(squad.mesh);
  // each one keeps its own place in line and steers for it
  const P = [], r = rng(4);
  for (let i = 0; i < 20; i++) P.push({ p: new THREE.Vector3(-4 + r(), 2 + r(), -12), v: new THREE.Vector3(1, 0, 0) });
  const from = squad.mesh.geometry.attributes.aFrom, to = squad.mesh.geometry.attributes.aTo;
  squad.un.uSwF.value = squad.un.uSwT.value = 0; squad.un.uMix.value = 0;
  const lead = new THREE.Vector3(0, 1, -11), goal = new THREE.Vector3(), slot = new THREE.Vector3(), dir = new THREE.Vector3(1, 0, 0), side = new THREE.Vector3(), inv = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  let on = false, auto = 0, T = 0;
  return {
    group,
    act() { on = !on; auto = 9; ctx.sound.clunk(on); return on; },
    away() { on = false; auto = 0; },
    update(dt, t, { near, here, fresh }) {
      T += dt;
      if (here && near > 0.9 && auto < 1) { auto += dt; if (auto >= 1) { on = true; auto = 9; const b = document.querySelector('[data-act="copverse"]'); b.dataset.first ??= b.textContent; b.textContent = b.dataset.alt; } }
      if (ctx.calm.matches && here) on = auto === 9 && !on && film.value === 0 ? on : on;
      film.value = damp(film.value, on ? 1 : 0, on ? 5 : 9, dt);
      const f = ctx.calm.matches ? 0.5 : 0;
      const a = Math.max(0, Math.sin(t * 5.2)), b = Math.max(0, -Math.sin(t * 5.2));
      const kr = f || Math.pow(a, 3), kb = f || Math.pow(b, 3);
      red.k.value = kr * 0.9; blue.k.value = kb * 1.1;
      if (here || near > 0.3) {
        ctx.glow(0, ctx.at(-2.3, -0.1, -12.4), [kr * 5, kr * 0.35, kr * 0.15], 0.35);
        ctx.glow(1, ctx.at(-1.6, -0.1, -12.4), [kb * 0.4, kb * 1.5, kb * 5], 0.35);
        ctx.glow(2, ctx.at(0.2, 0.6, -16), [film.value * 0.42, film.value * 0.38, film.value * 0.34], 0.10);
      }
      // patrol
      inv.copy(group.matrixWorld).invert();
      goal.copy(ctx.aim).applyMatrix4(inv);
      if (!ctx.pointer) goal.set(Math.sin(T * 0.34) * 2.7 - 0.2, 1.3 + Math.sin(T * 0.68) * 1.1, -10.6 + Math.cos(T * 0.34) * 1.4);
      goal.z = Math.max(goal.z, -12.5); goal.z = Math.min(goal.z, -9.5);
      const d = goal.distanceTo(lead);
      side.subVectors(goal, lead);
      const sp = Math.min(3.8, 0.5 + d * 1.1);
      if (d > 0.4) dir.lerp(side.normalize(), 1 - Math.exp(-dt * 2.4)).normalize();
      lead.addScaledVector(dir, sp * dt * (d > 0.4 ? 1 : 0.15));
      side.crossVectors(dir, up).normalize();
      for (let i = 0; i < 20; i++) {
        const row = Math.floor(i / 2) + (i ? 0 : 0), col = (i % 2) - 0.5;
        slot.copy(lead).addScaledVector(dir, -0.35 - row * 0.62).addScaledVector(up, col * 0.62 + Math.sin(T * 1.3 + row * 0.7) * 0.05).addScaledVector(side, col * 0.5);
        const o = P[i];
        if (fresh && d > 0) o.p.copy(slot);
        const k = 1 - Math.exp(-dt * (4.2 - row * 0.24));
        const px = o.p.x, py = o.p.y, pz = o.p.z;
        o.p.lerp(slot, k);
        slot.set(o.p.x - px, o.p.y - py, o.p.z - pz).divideScalar(Math.max(dt, 1e-3));
        slot.addScaledVector(dir, 0.6);
        o.v.lerp(slot.normalize(), 1 - Math.exp(-dt * 5));
        from.setXYZ(i, o.p.x, o.p.y, o.p.z);
        to.setXYZ(i, o.p.x + o.v.x, o.p.y + o.v.y, o.p.z + o.v.z);
      }
      from.needsUpdate = to.needsUpdate = true;
    },
  };
}
