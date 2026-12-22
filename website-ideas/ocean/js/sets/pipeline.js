import * as THREE from "three";
import { glowMat } from "../water.js";
import { rng, damp } from "../util.js";
import { halo } from "../env.js";

const N = 62, TURNS = 2.12;
/** The colony hangs in the water as one long descending coil. */
const coil = (s) => {
  const a = s * TURNS * Math.PI * 2 - 0.9, w = 3.35 + 0.35 * Math.sin(s * 9);
  return new THREE.Vector3(Math.sin(a) * w + 0.1, 2.55 - s * 5.5 + Math.sin(s * 14) * 0.18, -12.4 + Math.cos(a) * 2.5);
};

const FRAME = `
uniform float uSend;varying float vS,vR;
vec3 hue(float r){return r<.25?vec3(1.,.42,.16):r<.5?vec3(.16,.62,.72):r<.75?vec3(.95,.72,.25):vec3(.86,.22,.30);}
float rbox(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec3 film(vec2 u,float s,float r,float t){
  vec2 p=(u-.5)*vec2(.9,1.6);float d=rbox(p,vec2(.43,.77),.09);
  if(d>0.)return vec3(0.);
  float edge=smoothstep(-.045,-.012,d);
  float script=smoothstep(.27,.23,s);float voice=smoothstep(.22,.27,s);float caps=smoothstep(.47,.52,s);float rend=smoothstep(.72,.80,s);
  vec3 cool=vec3(.20,.66,.80);vec3 c=cool*(.05+edge*.75);
  // script: lines of writing
  float row=floor((1.-u.y)*11.);float fy=fract((1.-u.y)*11.);
  float len=.35+.5*h1(row+r*91.);
  float ink=step(.28,fy)*step(fy,.62)*step(.14,u.x)*step(u.x,.14+len*.78)*step(1.,row)*step(row,9.);
  c+=cool*ink*.62*max(script,.0);
  // voiceover: a waveform
  float k=floor(u.x*13.);float amp=(.10+.55*h1(k*3.1+r*40.))*(.6+.4*sin(t*5.+k*1.7+r*20.));
  float mid=mix(.5,.34,caps);float bar=step(abs(fract(u.x*13.)-.5),.27)*step(abs(u.y-mid),amp*.24)*step(.08,u.x)*step(u.x,.92);
  c+=mix(cool,vec3(.9,.95,.9),.3)*bar*.85*voice*(1.-rend*.85);
  // captions: two short words, big, near the lower third
  float cy=step(.155,u.y)*step(u.y,.215)+step(.075,u.y)*step(u.y,.135);
  float wd=u.y>.145?.62+.2*h1(r*7.):.36+.24*h1(r*13.);
  float cap=cy*step(abs(u.x-.5),wd*.5)*step(.12,fract(u.x*4.+r*5.));
  // render: a picture at last
  vec3 a=hue(r),b=hue(fract(r+.41))*.35;
  float hor=.42+.16*r;vec3 pic=mix(b,a*.8,smoothstep(hor-.3,hor+.45,u.y));
  float sun=smoothstep(.17,.15,length((u-vec2(.3+.4*r,hor+.16))*vec2(.9,1.6)));
  float hill=smoothstep(.012,-.012,u.y-hor-.09*sin(u.x*(5.+r*6.)+r*20.+t*.25)-.05*sin(u.x*13.+r*9.));
  pic=mix(mix(pic,vec3(1.,.93,.8),sun*.9),b*.5+a*.05,hill);
  c=mix(c,pic*.95+a*edge*.35,rend);
  c+=vec3(1.,.96,.86)*cap*caps*(1.-.15*rend)*.95;
  return c;
}`;

export function pipeline(ctx) {
  const group = new THREE.Group();
  const un = { uSend: { value: 9 } };
  const plane = new THREE.PlaneGeometry(0.50, 0.89, 1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = plane.index;
  for (const k of ["position", "normal", "uv"]) g.setAttribute(k, plane.attributes[k]);
  g.instanceCount = N;
  const at = [], tan = [], id = [], r = rng(21);
  for (let i = 0; i < N; i++) {
    const s = (i + 0.5) / N, a = coil(s), b = coil(s + 0.004).sub(coil(s - 0.004)).normalize();
    at.push(a.x, a.y, a.z); tan.push(b.x, b.y, b.z); id.push(s, r());
  }
  g.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(at), 3));
  g.setAttribute("aTan", new THREE.InstancedBufferAttribute(new Float32Array(tan), 3));
  g.setAttribute("aS", new THREE.InstancedBufferAttribute(new Float32Array(id), 2));
  const wob = "vec3 wob(float s){return vec3(sin(uT*.42+s*11.)*.16,sin(uT*.55+s*15.)*.13,cos(uT*.36+s*9.)*.16);}";
  const frames = new THREE.Mesh(g, glowMat({
    uniforms: un, side: THREE.DoubleSide,
    vhead: `attribute vec3 aAt,aTan;attribute vec2 aS;uniform float uSend;varying float vS,vR,vG;${wob}`,
    vert: `vS=aS.x;vR=aS.y;float d=(uSend-aS.x)*16.;vG=exp(-d*d)+.35*exp(-max(d,0.)*.5)*step(0.,d);
      vec3 x=normalize(vec3(aTan.x,0.,aTan.z)*sign(aTan.x+1e-4)+vec3(.55,0.,0.));vec3 z=normalize(cross(x,vec3(0.,1.,0.)));
      float sw=sin(uT*.8+aS.x*20.)*.16;x=normalize(x+z*sw);
      p=aAt+wob(aS.x)+(x*p.x+vec3(0.,1.,0.)*(p.y-.60)+z*sin(p.y*2.+uT)*.03)*(1.+.22*vG);n=z;`,
    head: `${FRAME}varying float vG;`,
    body: "c=film(vUv,vS,vR,uT)*(.55+1.9*vG);",
  }));
  frames.frustumCulled = false; frames.renderOrder = 8;
  group.add(frames);

  // the stem every one of them hangs from
  const pts = Array.from({ length: 90 }, (_, i) => coil(i / 89));
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.034, 6), glowMat({
    uniforms: un, vhead: `uniform float uSend;varying float vG;${wob}`,
    vert: "p+=wob(uv.x);float d=(uSend-uv.x)*30.;vG=exp(-d*d);p+=n*(.05*vG+.018*sin(uv.x*390.));",
    head: "varying float vG;", body: "float f=pow(1.-abs(dot(N,V)),1.3);c=mix(vec3(.95,.34,.20),vec3(.26,.66,.78),smoothstep(.0,.16,vUv.x))*(.22+f*.5)+vec3(1.,.8,.45)*vG*3.;",
  }));
  cord.frustumCulled = false; cord.renderOrder = 7;
  group.add(cord);

  // fine tentacles trailing off the stem
  const tp = [], tu = [], ti = [];
  for (let i = 0; i < 150; i++) {
    const s = r(), a = coil(s), L = 0.9 + r() * 1.7, b = tp.length / 3, dx = (r() - 0.5) * 0.4;
    for (let k = 0; k <= 10; k++) for (const e of [-1, 1]) { tp.push(a.x + e * 0.0065 + dx * (k / 10) * 0.6, a.y - (k / 10) * L, a.z + (r() - 0.5) * 0.01); tu.push(s, k / 10); }
    for (let k = 0; k < 10; k++) ti.push(b + k * 2, b + k * 2 + 1, b + k * 2 + 2, b + k * 2 + 1, b + k * 2 + 3, b + k * 2 + 2);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute("position", new THREE.Float32BufferAttribute(tp, 3));
  tg.setAttribute("normal", new THREE.Float32BufferAttribute(tp.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  tg.setAttribute("uv", new THREE.Float32BufferAttribute(tu, 2));
  tg.setIndex(ti);
  const hair = new THREE.Mesh(tg, glowMat({
    side: THREE.DoubleSide, vhead: wob, vert: "p+=wob(uv.x);p.x+=sin(uT*.7+uv.x*60.+uv.y*3.)*.18*uv.y;p.z+=cos(uT*.6+uv.x*40.+uv.y*2.)*.14*uv.y;",
    body: "c=vec3(.95,.42,.30)*(.20*(1.-vUv.y)+.5*pow(.5+.5*sin(vUv.y*34.),18.)*(1.-vUv.y*.6));",
  }));
  hair.frustumCulled = false; hair.renderOrder = 6;
  group.add(hair);

  // float and swimming bells at the head
  const bell = new THREE.SphereGeometry(0.34, 20, 14);
  const head = new THREE.InstancedMesh(bell, glowMat({
    vhead: "varying float vH;", vert: "vH=float(gl_InstanceID);float q=pow(.5+.5*sin(uT*2.4-vH*.9),3.);p.xz*=1.-.16*q;p.y*=1.+.12*q;",
    head: "varying float vH;", body: "float f=pow(1.-abs(dot(N,V)),2.);vec3 k=vH<.5?vec3(1.,.30,.16):vec3(.25,.66,.80);c=k*(f*.95+.05)+vec3(1.,.5,.3)*.22*exp(-dot(vL,vL)*50.);",
  }), 11);
  const o = new THREE.Object3D(), h0 = coil(0);
  for (let i = 0; i < 11; i++) {
    const s = i % 2 ? 1 : -1;
    if (i === 0) { o.position.copy(h0).add(new THREE.Vector3(-0.35, 2.15, 0)); o.scale.set(0.62, 0.9, 0.62); o.rotation.z = 0.2; }
    else { o.position.copy(h0).add(new THREE.Vector3(s * 0.33 - 0.3 + i * 0.03, 1.75 - i * 0.165, (i % 3) * 0.12)); o.scale.set(1, 0.72, 0.8); o.rotation.z = s * -0.7; }
    o.updateMatrix(); head.setMatrixAt(i, o.matrix);
  }
  head.frustumCulled = false; head.renderOrder = 8;
  group.add(head);

  // finished videos let go and head for the surface
  const out = Array.from({ length: 4 }, (_, i) => {
    const u = { uA: { value: 0 }, uR: { value: 0.1 + i * 0.25 }, uSend: { value: 0 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.69), glowMat({ uniforms: u, side: THREE.DoubleSide, vhead: "varying float vS,vR;", vert: "p.x+=sin(p.y*2.+uT*3.)*.06;", head: `${FRAME}uniform float uA,uR;`, body: "c=film(vUv,.99,uR,uT)*1.35*uA;" }));
    m.visible = false; m.renderOrder = 9; m.frustumCulled = false;
    group.add(m);
    return { m, u, age: 9 };
  });
  let slot = 0, idle = 2.4, flying = false;
  const send = () => { un.uSend.value = -0.05; flying = true; idle = 0; ctx.sound.run(); };

  // four words, one per job
  const tags = ["Script", "Voiceover", "Captions", "Render"].map((t) => {
    const e = document.createElement("span");
    e.className = "tag"; e.textContent = t; e.setAttribute("aria-hidden", "true");
    document.getElementById("pipeline").append(e);
    return e;
  });
  const tagAt = [0.055, 0.345, 0.625, 0.93], v = new THREE.Vector3();
  return {
    group, act: send,
    away() { tags.forEach((e) => (e.style.visibility = "hidden")); },
    update(dt, t, { near, here }) {
      idle += dt;
      if (here && near > 0.85 && !flying && idle > 7) send();
      if (flying) {
        un.uSend.value += dt * (ctx.calm.matches ? 1.4 : 0.36);
        if (un.uSend.value >= 1.01) {
          flying = false; idle = 0; un.uSend.value = 9;
          const f = out[slot++ % 4], e = coil(0.99);
          f.age = 0; f.u.uR.value = Math.random(); f.m.position.set(e.x, e.y - 0.8, e.z + 0.3); f.m.visible = true; f.x = e.x;
          ctx.sound.pop();
        }
      }
      for (const f of out) {
        if (!f.m.visible) continue;
        f.age += dt;
        const a = f.age;
        f.m.position.y += dt * (0.25 + Math.min(a, 3) * 1.15);
        f.m.position.x = f.x + Math.sin(a * 1.7) * 0.4 + a * 0.3;
        f.m.position.z += dt * 0.5;
        f.m.rotation.set(0, Math.sin(a * 1.3) * 0.5, Math.sin(a * 1.7 + 0.6) * 0.16);
        f.m.scale.setScalar(0.55 + 0.45 * Math.min(1, a * 1.4));
        f.u.uA.value = Math.min(1, a * 3) * Math.max(0, 1 - Math.max(0, a - 3.4) * 0.8);
        if (a > 4.8) f.m.visible = false;
      }
      if (here) ctx.glow(0, ctx.at(0, 0.5, -11), [0.35, 0.4, 0.42], 0.05);
      const show = near > 0.6;
      tags.forEach((e, i) => {
        e.style.visibility = show ? "visible" : "hidden";
        if (!show) return;
        const c = coil(tagAt[i]), q = ctx.project(ctx.at(c.x, c.y + 0.12, c.z), v);
        e.style.transform = `translate(${Math.min(Math.max(q.x, 44), innerWidth - 48).toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)`;
        e.style.opacity = Math.min(1, (near - 0.6) * 4);
      });
    },
  };
}
