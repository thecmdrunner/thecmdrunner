import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { seaMat, glowMat } from "../water.js";
import { part, join, slab, tube, canvasTexture, rng, damp } from "../util.js";
import { rockMat, boulder } from "../nature.js";
import { halo } from "../env.js";

export const LANGS = [
  ["বাংলা", "Bengali", "bn"], ["ગુજરાતી", "Gujarati", "gu"], ["ଓଡ଼ିଆ", "Odia", "or"], ["মণিপুরী", "Manipuri", "mni"], ["कश्मीरी", "Kashmiri", "ks"],
  ["नेपाली", "Nepali", "ne"], ["অসমীয়া", "Assamese", "as"], ["Español", "Spanish", "es"], ["Français", "French", "fr"], ["العربية", "Arabic", "ar"],
];
const SPOTS = [
  [-2.65, 4.3, -14.6], [0.1, 4.8, -15.4], [2.85, 4.25, -14.4],
  [-3.35, 1.95, -13.6], [-1.25, 2.55, -15.4], [1.3, 2.4, -14.2], [3.45, 1.75, -15],
  [-2.85, -0.75, -14.2], [0.05, 0.75, -16.2], [2.9, -0.8, -13.9],
];
const HUB = [0.1, -2.75, -14.4];

const strip = (pts, w, type, out) => {
  const b = out.pos.length / 3;
  pts.forEach((p, i) => {
    const k = i / (pts.length - 1), ww = w * (1 - k * 0.75);
    out.pos.push(p[0] - ww, p[1], p[2], p[0] + ww, p[1], p[2]);
    out.nor.push(0, 0, 1, 0, 0, 1);
    out.uv.push(type, k, type + 0.5, k);
    if (i) out.idx.push(b + i * 2 - 2, b + i * 2 - 1, b + i * 2, b + i * 2 - 1, b + i * 2 + 1, b + i * 2);
  });
};

function jellyGeometry() {
  const bell = new THREE.LatheGeometry(
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * 1.75;
      return new THREE.Vector2(Math.sin(a) * 0.56 + (i > 13 ? (i - 13) * 0.012 : 0), Math.cos(a) * 0.5 - (i > 13 ? (i - 13) * 0.02 : 0));
    }), 28);
  const o = { pos: [], nor: [], uv: [], idx: [] };
  const r = rng(8);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.283, L = 1.1 + r() * 1.3;
    strip(Array.from({ length: 12 }, (_, k) => [Math.cos(a) * 0.5 * (1 - k * 0.02), -0.1 - (k / 11) * L, Math.sin(a) * 0.5]), 0.011, 2, o);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283 + 0.4;
    strip(Array.from({ length: 12 }, (_, k) => [Math.cos(a) * 0.12 + Math.sin(k * 0.9 + i) * 0.05, 0.12 - (k / 11) * 1.15, Math.sin(a) * 0.12]), 0.075, 3, o);
  }
  const s = new THREE.BufferGeometry();
  s.setAttribute("position", new THREE.Float32BufferAttribute(o.pos, 3));
  s.setAttribute("normal", new THREE.Float32BufferAttribute(o.nor, 3));
  s.setAttribute("uv", new THREE.Float32BufferAttribute(o.uv, 2));
  s.setIndex(o.idx);
  const uv = bell.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.999);
  return [bell.toNonIndexed(), s.toNonIndexed()];
}

export function namma(ctx) {
  const group = new THREE.Group();
  const on = new Float32Array(10), pulse = new Float32Array(10).fill(9);
  const un = { uOn: { value: on }, uPulse: { value: pulse } };

  const g = new THREE.InstancedBufferGeometry();
  const merged = mergeGeometries(jellyGeometry().map((q) => { for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(k)) q.deleteAttribute(k); return q; }));
  for (const k of ["position", "normal", "uv"]) g.setAttribute(k, merged.attributes[k]);
  g.instanceCount = 10;
  g.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(SPOTS.flat()), 3));
  g.setAttribute("aI", new THREE.InstancedBufferAttribute(new Float32Array(SPOTS.map((_, i) => i)), 1));
  const drift = `vec3 drift(float i){return vec3(sin(uT*.23+i*2.1)*.12,sin(uT*.41+i*1.3)*.16,sin(uT*.19+i*3.7)*.2);}`;
  const jelly = new THREE.Mesh(g, glowMat({
    uniforms: un, side: THREE.DoubleSide,
    vhead: `attribute vec3 aAt;attribute float aI;uniform float uOn[10];varying float vI,vOn,vK;${drift}`,
    vert: `vI=aI;vOn=uOn[int(aI+.5)];float beat=uT*(1.25+.2*sin(aI*7.))+aI*2.4;
      float sq=pow(.5+.5*sin(beat),2.);
      if(uv.x<1.){float rim=smoothstep(.45,-.12,p.y);p.xz*=1.-.24*sq*rim;p.y+=sq*.07*(1.-rim)+.05*sin(atan(p.z,p.x)*8.)*rim*.4;}
      else{float k=uv.y;float lag=beat-k*2.6;p.xz*=1.-.22*pow(.5+.5*sin(lag),2.)*(1.-k);
        p.x+=sin(uT*.8+k*4.+aI+p.z*5.)*.16*k;p.z+=cos(uT*.7+k*3.4+aI*2.)*.13*k;p.y+=sq*.05;}
      vK=uv.y;p=p*(1.+.12*vOn)+aAt+drift(aI);`,
    head: "varying float vI,vOn,vK;",
    body: `vec3 cool=mix(vec3(.10,.50,.78),vec3(.22,.72,.72),fract(vI*.37));vec3 warm=vec3(1.,.66,.26);
      vec3 k=mix(cool,warm,vOn);float gain=.50+1.5*vOn;
      if(vUv.x<1.){
        float f=pow(1.-abs(dot(N,V)),1.8);
        float rib=pow(abs(cos(vUv.x*PI*8.)),24.)*smoothstep(1.,.25,vUv.y);
        float rim=smoothstep(.90,.985,vUv.y);
        float core=exp(-pow((vUv.y-.36)*7.,2.))*.32*(.6+.4*cos(vUv.x*2.*PI*4.));
        c=k*(f*.62+rib*.16+rim*.75*(.6+.4*sin(vUv.x*180.))+core*.8+.030)*gain;
      }else if(vUv.x<2.6)c=k*(.34*(1.-vK)+.10*pow(.5+.5*sin(vK*46.),6.))*gain;
      else c=mix(k,vec3(.9,.95,1.),.25)*.17*(1.-vK)*gain*(.55+.45*sin(vK*30.+vI));`,
  }));
  jelly.frustumCulled = false; jelly.renderOrder = 8;
  group.add(jelly);

  // each light has its own thread down to the same line
  const threads = [];
  SPOTS.forEach((p, i) => {
    const h = new THREE.Vector3(...HUB), a = new THREE.Vector3(...p).add(new THREE.Vector3(0, -0.4, 0));
    h.y += 0.55;
    const m = a.clone().lerp(h, 0.55); m.y -= 0.7; m.x = a.x + (h.x - a.x) * 0.38;
    const q = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, h]), 36, 0.012, 4).toNonIndexed();
    q.setAttribute("aI", new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(i), 1));
    threads.push(q);
  });
  {
    const m = new THREE.Mesh(mergeGeometries(threads), glowMat({
      uniforms: un, vhead: `attribute float aI;uniform float uOn[10],uPulse[10];varying float vP,vOn;${drift}`,
      vert: "p+=drift(aI)*(1.-uv.x)*(1.-uv.x);vP=uPulse[int(aI+.5)];vOn=uOn[int(aI+.5)];float w=vP<1.?vP:2.-vP;p+=n*.03*exp(-pow((uv.x-w)*14.,2.));",
      head: "varying float vP,vOn;",
      body: "float w=vP<1.?vP:2.-vP;float a=exp(-pow((vUv.x-w)*13.,2.))*step(vP,2.);c=vec3(.10,.40,.60)*(.22+.5*vOn)+mix(vec3(1.,.72,.34),vec3(.95,.97,1.),step(1.,vP))*a*4.;",
    }));
    m.frustumCulled = false; m.renderOrder = 7;
    group.add(m);
  }

  // the one line: a moored beacon, always lit
  const S = 0x9aa3a3, K = 0x15191b, O = 0xd9641a, p = [];
  const cyl = (a, b, h, s = 20) => new THREE.CylinderGeometry(a, b, h, s);
  p.push(part(cyl(0.62, 0.62, 0.95, 32), 0xe9ebe6, { at: [0, 0, 0], rough: 0.5 }));
  for (const y of [-0.5, 0.5]) p.push(part(new THREE.TorusGeometry(0.6, 0.075, 10, 36), O, { at: [0, y, 0], rot: [1.5708, 0, 0], rough: 0.45 }));
  p.push(part(cyl(0.5, 0.62, 0.16, 28), O, { at: [0, 0.6, 0] }), part(cyl(0.2, 0.26, 0.14, 20), K, { at: [0, 0.74, 0] }));
  p.push(part(cyl(0.21, 0.21, 0.04, 20), K, { at: [0, 1.13, 0] }));
  for (let i = 0; i < 4; i++) p.push(part(cyl(0.012, 0.012, 0.34, 5), S, { at: [Math.cos(i * 1.57 + 0.78) * 0.19, 0.96, Math.sin(i * 1.57 + 0.78) * 0.19], metal: 0.8 }));
  p.push(part(cyl(0.62, 0.42, 0.2, 28), K, { at: [0, -0.66, 0] }));
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5, c = Math.cos(a), s = Math.sin(a);
    p.push(part(tube([[c * 0.4, -0.65, s * 0.4], [c * 0.9, -1.5, s * 0.9], [c * 1.35, -2.5, s * 1.35]], 0.045, 10, 8), S, { metal: 0.7, rough: 0.4 }));
    p.push(part(cyl(0.24, 0.28, 0.08, 14), K, { at: [c * 1.35, -2.5, s * 1.35] }));
  }
  p.push(part(new THREE.TorusGeometry(0.92, 0.03, 8, 40), S, { at: [0, -1.5, 0], rot: [1.5708, 0, 0], metal: 0.7 }));
  p.push(part(slab(0.5, 0.42, 0.34, 0.04), K, { at: [0, -1.36, 0] }));
  const hub = new THREE.Group();
  hub.position.set(...HUB);
  hub.add(new THREE.Mesh(join(p), seaMat({ paint: true, surf: "float m=fbm(vL*3.);s.alb*=.75+.4*m;s.alb=mix(s.alb,vec3(.18,.17,.15),smoothstep(.55,.75,m)*.5);" })));
  const num = canvasTexture(1024, 256, (c) => { c.fillStyle = "#fff"; c.font = '700 250px "Anek Latin", sans-serif'; c.textAlign = "center"; for (const x of [256, 768]) c.fillText("112", x, 214); });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.624, 0.624, 0.78, 40, 1, true), seaMat({ transparent: true, uniforms: { uMap: { value: num } }, head: "uniform sampler2D uMap;", surf: "if(texture2D(uMap,vUv).a<.5)discard;s.alb=vec3(.02,.06,.13);s.rough=.6;" }));
  band.rotation.y = -Math.PI / 2 - 0.05;
  hub.add(band);
  const lens = new THREE.Mesh(cyl(0.13, 0.13, 0.3, 18), glowMat({ uniforms: { uB: { value: 1 } }, head: "uniform float uB;", body: "c=vec3(1.,.95,.84)*(1.6+uB*3.);" }));
  lens.position.y = 0.96;
  const flare = halo([1, 0.92, 0.76], 1.25, 3), wide = halo([0.55, 0.72, 0.8], 7, 2.4);
  flare.position.y = wide.position.y = 0.96;
  hub.add(lens, flare, wide);
  group.add(hub);
  const reef = new THREE.Mesh(boulder(4.7, [5.4, 2.6, 3.6]), rockMat({ life: 0.5, silt: 0.9 }));
  reef.position.set(HUB[0], HUB[1] - 4.6, HUB[2]);
  group.add(reef);

  // names, as real buttons that follow the lights
  const list = document.querySelector(".voices");
  const items = LANGS.map(([native, english, lang], i) => {
    const li = document.createElement("li");
    li.innerHTML = `<button type="button"><b lang="${lang}">${native}</b><span>${english}</span></button>`;
    const b = li.firstChild;
    b.addEventListener("click", (e) => { e.stopPropagation(); ring(i); });
    b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && pulse[i] > 1.6) ring(i); });
    list.append(li);
    return { li, b };
  });
  const lit = new Float32Array(10);
  let answer = 0, idle = 0, solo = 0;
  function ring(i, quiet) {
    pulse[i] = 0; lit[i] = 1; idle = 0;
    if (!quiet) ctx.sound.voice(i);
  }
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  return {
    group,
    act(ndc) {
      if (!ndc) return ring(solo++ % 10);
      let best = 0, bd = 1e9;
      SPOTS.forEach((p, i) => {
        const q = ctx.project(ctx.at(...p), v);
        const d = Math.hypot(q.x - (ndc.x * 0.5 + 0.5) * innerWidth, q.y - (0.5 - ndc.y * 0.5) * innerHeight);
        if (d < bd) { bd = d; best = i; }
      });
      ring(best);
    },
    away() { if (list.style.visibility !== "hidden") list.style.visibility = "hidden"; },
    update(dt, t, { near, here }) {
      idle += dt;
      if (here && near > 0.8 && idle > 5) ring(solo++ % 10, true);
      answer = damp(answer, 0, 1.6, dt);
      for (let i = 0; i < 10; i++) {
        const was = pulse[i];
        pulse[i] = Math.min(9, was + dt * (ctx.calm.matches ? 3 : 0.95));
        if (was < 1 && pulse[i] >= 1) { answer = 1; if (idle < 4) ctx.sound.answer(i); }
        const target = pulse[i] < 0.25 || (pulse[i] > 1.75 && pulse[i] < 3.4) ? 1 : pulse[i] < 1.75 ? 0.35 : 0;
        on[i] = damp(on[i], target, 6, dt);
        items[i].b.toggleAttribute("data-on", on[i] > 0.45);
      }
      lens.material.uniforms.uB.value = answer;
      flare.k.value = 0.62 + answer * 0.9; wide.k.value = 0.05 + answer * 0.12;
      ctx.glow(0, ctx.at(HUB[0], HUB[1] + 1.35, HUB[2] + 0.9), [1.3 + answer * 2, 1.2 + answer * 1.8, 1 + answer * 1.4], 0.30);
      const show = near > 0.55;
      list.style.visibility = show ? "visible" : "hidden";
      list.style.opacity = Math.min(1, (near - 0.55) * 4);
      if (show) SPOTS.forEach((p, i) => {
        const q = ctx.project(w.copy(ctx.at(p[0], p[1] - 0.45, p[2])), v);
        items[i].li.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;
      });
    },
  };
}
