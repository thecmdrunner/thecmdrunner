import * as THREE from 'three';
import { TAU, clamp, damp, lerp, smooth, shift } from '../lib.js';

const vert = /* glsl */ `
varying vec2 vUv; varying vec3 vP,vN; uniform sampler2D uH; uniform float uAmp;
void main(){ vUv=uv; vec3 n=normalize(position); float h=texture2D(uH,uv).r-.55; vec3 p=n*vec3(1.05,.95,.99)*(1.+h*uAmp); vP=n; vN=n; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const frag = /* glsl */ `
varying vec2 vUv; varying vec3 vP; uniform sampler2D uB; uniform vec3 uSun; uniform mat3 uM; uniform float uFine;
float h21(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0,1); return mix(mix(mix(h21(i),h21(i+e.yxx),f.x),mix(h21(i+e.xyx),h21(i+e.yyx),f.x),f.y),mix(mix(h21(i+e.xxy),h21(i+e.yxy),f.x),mix(h21(i+e.xyy),h21(i+e.yyy),f.x),f.y),f.z); }
void main(){
  vec3 n=normalize(vP); vec3 b=texture2D(uB,vUv).rgb; vec2 g=(b.rg*255.-127.5)/127.5;
  vec3 E=normalize(vec3(-n.z,0.,n.x)+vec3(1e-4,0.,0.)), No=cross(E,n); if(No.y<0.) No=-No;
  vec3 N=normalize(n*sqrt(max(1.-dot(g,g),.05))+E*g.x*1.15+No*g.y*1.15);
  if(uFine>.001){ vec3 q=n*170.; float e=.35; float c=n3(q); N=normalize(N-(vec3(n3(q+vec3(e,0,0)),n3(q+vec3(0,e,0)),n3(q+vec3(0,0,e)))-c)*uFine); }
  vec3 W=normalize(uM*N), Wg=normalize(uM*n);
  float nl=dot(W,uSun), geo=smoothstep(-.12,.16,dot(Wg,uSun)); float l=max(nl,0.)*geo;
  vec3 c=vec3(.50,.455,.40)*(.42+b.b*.85)*pow(l,.82)*1.9;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const MONTHS = [['1 Jan', Date.UTC(2026, 11, 31, 18, 30)], ['1 Feb', Date.UTC(2027, 0, 31, 18, 30)], ['1 Mar', Date.UTC(2027, 1, 28, 18, 30)], ['1 Apr', Date.UTC(2027, 2, 31, 18, 30)], ['1 May', Date.UTC(2027, 3, 30, 18, 30)]], REVEAL = Date.UTC(2027, 4, 31, 18, 30);
/** Distance in body radii. A day is a fixed distance, so the size on screen is honest. */
const distance = (days) => 1.9 + 0.0774 * Math.max(0, days);
const FOV = 30, apparent = (d) => 1 / (Math.sqrt(Math.max(d * d - 1, 0.02)) * Math.tan((FOV / 2) * (Math.PI / 180)));

export default function june({ tex, now, daysLeft }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.02, 60);
  const u = { uB: { value: tex.body }, uH: { value: tex.bodyH }, uAmp: { value: 0.2 }, uSun: { value: new THREE.Vector3(0.80, 0.50, -0.12).normalize() }, uM: { value: new THREE.Matrix3() }, uFine: { value: 0 } };
  const rock = new THREE.Mesh(new THREE.SphereGeometry(1, 256, 160), new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag })); scene.add(rock);
  const rings = MONTHS.map(([label, at]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { r: { value: 1 }, a: { value: 0 }, px: { value: 0.002 } }, vertexShader: 'varying vec2 p; uniform float r; void main(){p=position.xy*(r+.03);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}', fragmentShader: 'varying vec2 p; uniform float r,a,px; void main(){float d=abs(length(p)-r);float k=smoothstep(px*1.1,px*.25,d);gl_FragColor=vec4(vec3(.95,.90,.80),k*a);}' })); m.renderOrder = 3; scene.add(m); return { label, at, m }; });
  let ry = 0, rx = 0, vy = 0, lx = null, ly = null, show = 0, st = null;
  return {
    scene, camera, grabs: true,
    update({ x, t, dt, aspect, ptr, portrait, H, calm }) {
      const days = daysLeft(), go = smooth(0.08, 0.5, x), d = distance(lerp(days, 0, go)); // leaving this track fast-forwards to the day
      if (ptr.down && Math.abs(x) < 0.3) { if (lx !== null) { vy = (ptr.tx - lx) * 3.2 / Math.max(dt, 0.008); rx = clamp(rx - (ptr.ty - ly) * 1.6, -0.9, 0.9); ry += (ptr.tx - lx) * 3.2; } lx = ptr.tx; ly = ptr.ty; } else { lx = ly = null; vy = damp(vy, calm ? 0 : 0.035, 1.4, dt); ry += clamp(vy, -4, 4) * dt; }
      rock.rotation.set(0.32 + rx, ry + 2.6, 0.18); rock.updateMatrixWorld(); u.uM.value.setFromMatrix4(rock.matrixWorld); const near = smooth(5, 1.9, d); u.uSun.value.set(lerp(0.80, 0.86, near), lerp(0.50, 0.40, near), lerp(-0.12, 0.10, near)).normalize(); u.uFine.value = smooth(6, 1.8, d) * 0.9;
      camera.aspect = aspect; camera.fov = FOV; const zoom = portrait ? 0.8 : 1; camera.zoom = zoom; const from = d + (1 - smooth(-0.5, 0, x)) * d * 1.4; camera.position.set(0, 0, from); camera.lookAt(0, 0, 0); const sx = portrait ? 0.0 : 0.34 * (1 - go * 0.7), sy = (portrait ? 0.36 : 0.08) * (1 - go * 0.6); shift(camera, sx, sy);
      const half = Math.tan((FOV / 2) * (Math.PI / 180)) * from / zoom; show = smooth(-0.16, 0, x) * (1 - smooth(0.02, 0.2, x));
      st = { list: [], sx, sy, zoom }; const nowMs = now().getTime();
      for (const q of rings) { const left = (REVEAL - q.at) / 864e5, live = q.at > nowMs, a = apparent(distance(left)); q.m.visible = live && show > 0.01; q.m.material.uniforms.r.value = a * half * zoom; q.m.material.uniforms.px.value = (half * zoom * 2) / H * 1.3; q.m.material.uniforms.a.value = show * 0.42; if (live) st.list.push([q.label, a]); }
    },
    pins({ setPin, aspect, portrait }) { const seen = new Set(); for (const [label, a] of st.list) { const r = a * st.zoom; let x, y, ok = false; for (const th of portrait ? [1.16, 1.3, 1.45] : [2.18, 2.45, 2.7]) { x = st.sx + (Math.cos(th) * r) / aspect; y = st.sy + Math.sin(th) * r; if ((ok = Math.abs(x) < 0.9 && y < 0.84)) break; } seen.add(label); setPin(label, 'month', x, y + 0.028, label, ok ? show : 0); } for (const [l] of MONTHS) if (!seen.has(l)) setPin(l, 'month', 0, 0, l, 0); },
  };
}
