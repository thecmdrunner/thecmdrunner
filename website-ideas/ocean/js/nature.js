import * as THREE from "three";
import { seaMat } from "./water.js";
import { rng, roughen, join, part, fbm, fishGeometry, clamp } from "./util.js";

export const ROCK = `
  vec3 q=vW*1.1;float a1=fbm(q),b1=fbm(q*3.7+9.);float big=n3(vW*.32);
  vec3 base=mix(vec3(.055,.052,.048),vec3(.23,.20,.165),a1*.65+b1*.45);
  float up=smoothstep(.15,.85,s.n.y);
  float crust=smoothstep(.55,.72,n3(vW*1.7+4.)*.6+b1*.45);
  base=mix(base,mix(vec3(.42,.055,.08),vec3(.46,.16,.05),smoothstep(.3,.7,big)),crust*uLife*(1.-up*.6));
  float silt=up*smoothstep(.25,.7,a1+up*.3);
  base=mix(base,vec3(.30,.285,.25),silt*uSilt);
  float cav=smoothstep(.15,.6,b1*.6+a1*.5);
  s.alb=base*mix(.38,1.1,cav);s.rough=.88;
  s.n=bump(s.n,vW,(a1*.32+b1*.13)*(1.-silt*.7),1.);`;

export const rockMat = ({ life = 0.8, silt = 0.8, head = "", surf = "", uniforms = {} } = {}) =>
  seaMat({ uniforms: { uLife: { value: life }, uSilt: { value: silt }, ...uniforms }, head: `uniform float uLife,uSilt;${head}`, surf: ROCK + surf });

export function boulder(seed, scale, { amp = 0.5, freq = 1.7, detail = 5 } = {}) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const ng = roughen(g, amp, freq, seed, 5);
  ng.scale(...scale);
  // Icosahedron faces are split; rebuild shared normals from position so it reads as one stone
  smoothNormals(ng);
  return ng;
}

export function smoothNormals(g) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, map = new Map();
  const key = (i) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  for (let i = 0; i < p.count; i++) {
    const k = key(i), e = map.get(k) ?? [0, 0, 0];
    e[0] += n.getX(i); e[1] += n.getY(i); e[2] += n.getZ(i);
    map.set(k, e);
  }
  for (let i = 0; i < p.count; i++) {
    const e = map.get(key(i)), l = Math.hypot(...e) || 1;
    n.setXYZ(i, e[0] / l, e[1] / l, e[2] / l);
  }
  return g;
}

/** Heightfield patch: `h(x,z)` gives the ground. */
export function ground(w, d, nx, nz, h) {
  const g = new THREE.PlaneGeometry(w, d, nx, nz);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
}

/** A gorgonian sea fan: flat, branching, and red only when something lights it. */
export function seaFan(seed, size) {
  const r = rng(seed), pos = [], nor = [], uv = [], idx = [];
  const strip = (x0, y0, x1, y1, w0, w1, h0, h1) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const b = pos.length / 3;
    const z = (r() - 0.5) * 0.03;
    pos.push(x0 + nx * w0, y0 + ny * w0, 0, x0 - nx * w0, y0 - ny * w0, 0, x1 + nx * w1, y1 + ny * w1, z, x1 - nx * w1, y1 - ny * w1, z);
    for (const s of [1, -1, 1, -1]) nor.push(nx * s * 0.7, ny * s * 0.7, 0.72);
    uv.push(0, h0, 1, h0, 0, h1, 1, h1);
    idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  };
  const grow = (x, y, a, len, w, depth) => {
    if (depth === 0 || len < 0.02) return;
    const n = 3;
    for (let i = 0; i < n; i++) {
      const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
      strip(x, y, x1, y1, w, w * 0.88, y, y1);
      x = x1; y = y1; w *= 0.88; a += (r() - 0.5) * 0.35;
      if (i < n - 1 || depth > 1) grow(x, y, a + (r() < 0.5 ? 1 : -1) * (0.45 + r() * 0.4), len * 0.86, w * 0.72, depth - 1);
    }
    grow(x, y, a + (r() - 0.5) * 0.5, len * 0.84, w * 0.8, depth - 1);
  };
  for (let i = 0; i < 4; i++) grow(0, 0, Math.PI / 2 + (i - 1.5) * 0.42, 0.14, 0.018, 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingBox();
  const b = g.boundingBox, k = size / (b.max.y - Math.min(0, b.min.y));
  g.scale(k, k, k);
  return g;
}
export const fanMat = (color = "vec3(.62,.03,.035)") =>
  seaMat({
    side: THREE.DoubleSide,
    vert: "float hh=uv.y;p.z+=sin(uT*.8+hh*2.+position.x*2.)*.05*hh*hh;p.x+=sin(uT*.6+hh)*.03*hh;",
    surf: `s.alb=${color}*(.6+.7*n3(vW*7.));s.rough=.8;s.thin=.8;`,
  });

/** One species, drawn many times. Every fish knows where it was and where it is going. */
export function school(count, { size = 0.3, shape, rings = 5, sides = 4, body, spread = 0.35, steered = spread === 0 } = {}) {
  const base = fishGeometry(rings, sides, shape);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  for (const k of ["position", "normal", "uv"]) g.setAttribute(k, base.attributes[k]);
  g.instanceCount = count;
  const r = rng(count + 3);
  const from = new Float32Array(count * 3), to = new Float32Array(count * 3), rnd = new Float32Array(count * 4);
  for (let i = 0; i < count * 4; i++) rnd[i] = r();
  const aFrom = new THREE.InstancedBufferAttribute(from, 3), aTo = new THREE.InstancedBufferAttribute(to, 3);
  aFrom.setUsage(THREE.DynamicDrawUsage); aTo.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("aFrom", aFrom); g.setAttribute("aTo", aTo);
  g.setAttribute("aR", new THREE.InstancedBufferAttribute(rnd, 4));
  const un = {
    uMix: { value: 1 }, uSwF: { value: 0 }, uSwT: { value: 0 }, uHit: { value: new THREE.Vector3(0, 0, 0) }, uBurst: { value: 0 },
    uPtr: { value: new THREE.Vector3(0, 0, 99) }, uPtrK: { value: 0 }, uSpin: { value: 0 }, uSize: { value: size },
  };
  const mat = seaMat({
    uniforms: un,
    side: THREE.DoubleSide,
    vhead: `attribute vec3 aFrom,aTo;attribute vec4 aR;uniform float uMix,uSwF,uSwT,uBurst,uPtrK,uSpin,uSize;uniform vec3 uHit,uPtr;varying float vId;
      vec3 swirl(vec3 c,float w,out vec3 tang){float r=length(c.xz);float a=uSpin*w/(.55+.16*r);float cs=cos(a),sn=sin(a);
        c.xz=mat2(cs,sn,-sn,cs)*c.xz;tang=normalize(vec3(-c.z,0.,c.x)+vec3(1e-3,0.,0.));return c;}`,
    vert: `vId=aR.w;
      float tt=clamp(uMix*(1.+${spread.toFixed(2)})-aR.x*${spread.toFixed(2)},0.,1.);float e=tt*tt*(3.-2.*tt);
      vec3 ta,tb;vec3 A=swirl(aFrom,uSwF,ta),B=swirl(aTo,uSwT,tb);
      vec3 c=mix(A,B,e);float go=sin(PI*tt);
      vec3 aw=c-uHit;float ad=length(aw)+.001;
      c+=aw/ad*go*uBurst*(.5+aR.z)*exp(-ad*.16);
      c+=go*uBurst*.30*vec3(sin(aR.y*41.),cos(aR.z*37.),1.4*sin(aR.w*53.));
      c+=.045*vec3(sin(uT*.9+aR.y*60.),sin(uT*1.1+aR.z*60.),cos(uT*.8+aR.w*60.));
      vec3 pd=c-uPtr;pd.z*=.4;float pl=length(pd)+.001;c+=pd/pl*exp(-pl*pl*.55)*uPtrK*(.7+.6*aR.y);
      vec3 rest=mix(mix(vec3(1.,0.,0.),ta,uSwF),mix(vec3(1.,0.,0.),tb,uSwT),e);
      rest+=.16*vec3(0.,sin(aR.z*30.+uT*.5),sin(aR.y*50.+uT*.7));
      vec3 d=${steered ? "normalize(aTo-aFrom)" : `normalize(mix(rest,normalize(B-A+aw/ad*uBurst*cos(PI*tt)*1.6+vec3(1e-3)),clamp(go*1.5,0.,.96)))`};
      vec3 sd=normalize(cross(d,vec3(0.,1.,0.)));vec3 up=cross(sd,d);
      p.z+=sin(p.x*5.5+uT*(6.+9.*go+aR.y*3.)+aR.x*40.)*.075*(.5-p.x);
      float k=uSize*(.78+.44*aR.y);
      p=c+(d*p.x+up*p.y+sd*p.z)*k;n=d*n.x+up*n.y+sd*n.z;`,
    head: "varying float vId;",
    surf: body ?? `float v=vUv.y,x=vUv.x;
      vec3 back=vec3(.03,.10,.13),side=vec3(.82,.88,.86);
      s.alb=mix(side,back,smoothstep(.62,.92,v));
      s.alb=mix(s.alb,vec3(.95,.62,.08),smoothstep(.8,1.05,x)*.9);
      s.alb*=1.-.9*smoothstep(.035,.02,length(vec2((x-.10)*.8,(v-.60)*.32)));
      s.rough=.30;s.metal=.3;s.thin=.3;
      s.emit=uSea*(1.+2.6*uNight)*exp(-Kd*uD)*s.alb*vec3(.8,.95,1.)*(.10+.16*pow(.5+.5*sin(vId*90.+uT*1.3+vW.x*1.5),6.));`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  const V = (arr, i, sw, out) => {
    const x = arr[i * 3], z = arr[i * 3 + 2], rr = Math.hypot(x, z), a = (un.uSpin.value * sw) / (0.55 + 0.16 * rr), c = Math.cos(a), s = Math.sin(a);
    out[0] = c * x - s * z; out[1] = arr[i * 3 + 1]; out[2] = s * x + c * z;
  };
  return {
    mesh, un, count,
    /** Send every fish to a new place, starting from wherever it is now. */
    move(points, swirl) {
      const a = [0, 0, 0], b = [0, 0, 0], m = un.uMix.value;
      for (let i = 0; i < count; i++) {
        V(from, i, un.uSwF.value, a); V(to, i, un.uSwT.value, b);
        const tt = clamp(m * (1 + spread) - rnd[i * 4] * spread), e = tt * tt * (3 - 2 * tt);
        for (let k = 0; k < 3; k++) from[i * 3 + k] = a[k] + (b[k] - a[k]) * e;
      }
      if (swirl) un.uSpin.value = 0;
      to.set(points);
      aFrom.needsUpdate = aTo.needsUpdate = true;
      un.uSwF.value = 0; un.uSwT.value = swirl; un.uMix.value = 0;
    },
    settle(points, swirl) {
      from.set(points); to.set(points);
      aFrom.needsUpdate = aTo.needsUpdate = true;
      un.uSwF.value = un.uSwT.value = swirl; un.uMix.value = 1;
    },
  };
}
