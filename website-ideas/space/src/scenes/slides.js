import * as THREE from 'three';
import { TAU, rng, canvasTex, clamp, lerp, smooth, shift, damp } from '../lib.js';

// Eight plain slide layouts. Nothing on them is readable, or meant to be.
const atlas = () => canvasTex(1024, 288, (g) => {
  const W = 256, H = 144, r = rng(7);
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * W, y = (i >> 2) * H, dark = i === 3 || i === 6; g.fillStyle = dark ? '#a9a8a6' : '#f4f3f0'; g.fillRect(x, y, W, H);
    const ink = dark ? '#f1efe9' : '#56565a', soft = dark ? '#8a898c' : '#c3c1bb', bar = (a, b, c, d, f = soft) => { g.fillStyle = f; g.fillRect(x + a, y + b, c, d); };
    if (i === 0) { bar(28, 50, 150, 20, ink); bar(28, 82, 96, 8); }
    if (i === 1) { bar(20, 18, 120, 12, ink); for (let k = 0; k < 7; k++) bar(24 + k * 30, 124 - (22 + k * 10), 20, 22 + k * 10, k === 6 ? ink : soft); }
    if (i === 2) { bar(20, 18, 90, 12, ink); for (let k = 0; k < 4; k++) bar(20, 46 + k * 20, 60 + r() * 50, 6); bar(148, 18, 88, 108); }
    if (i === 3) { bar(28, 56, 190, 14, ink); bar(28, 78, 130, 14, ink); }
    if (i === 4) { bar(20, 18, 110, 12, ink); g.fillStyle = soft; g.beginPath(); g.moveTo(x + 176, y + 80); g.arc(x + 176, y + 80, 44, 0, 4.4); g.fill(); for (let k = 0; k < 3; k++) bar(20, 56 + k * 22, 90, 6); }
    if (i === 5) { for (let k = 0; k < 3; k++) { bar(18 + k * 76, 44, 66, 56); bar(18 + k * 76, 108, 46, 6, ink); } bar(18, 18, 100, 12, ink); }
    if (i === 6) { g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 24, y + 116); g.bezierCurveTo(x + 90, y + 110, x + 130, y + 90, x + 226, y + 30); g.stroke(); bar(24, 20, 80, 10); }
    if (i === 7) { bar(0, 0, 128, 144); bar(146, 44, 84, 12, ink); bar(146, 66, 70, 6); bar(146, 80, 76, 6); }
  }
});

const vert = /* glsl */ `
attribute vec4 aP, aS; uniform float uT,uOrder; uniform vec3 uL; uniform vec2 uPtr; uniform float uPtrOn;
varying vec2 vUv; varying float vG, vS, vFade;
const float A=1.18;
vec3 rot(vec3 v,vec3 k,float a){ return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a)); }
void main(){
  float r=aP.x, big=step(1.5,aS.w);
  float th=aP.y+uT*.012/(.35+r);
  float o=smoothstep(0.,1.,clamp(uOrder*1.7-aS.x*.7,0.,1.))*(1.-big);
  // where it falls in the mark: a cone of light with one hard edge
  float k=fract((-2.22-th)/6.28318+2.);
  float g=mix(.93,.03,smoothstep(.16,.97,k)); g+=(aS.y-.5)*.30*(.25+g);
  vec3 home=vec3(r*cos(th),r*sin(th),aP.z*.03);
  vec3 dir=normalize(vec3(cos(th*1.0+aS.x*2.),sin(th+aS.y*2.),(aS.z-.5)*1.3));
  vec3 wild=home*(1.5+aS.y*1.6)+dir*(.4+aS.x*1.3)+vec3(0.,0.,(aS.z-.5)*2.2);
  vec3 p=mix(wild,home,o); if(big>.5) p=aP.xyz+vec3(sin(uT*.05+aS.x*9.)*.05,cos(uT*.043+aS.y*9.)*.05,0.);
  vec3 l=normalize(vec3(uL.xy,0.));
  float ph=A-acos(clamp(g,.0,1.));
  float d=distance(p.xy,uPtr), wave=exp(-d*d*26.)*uPtrOn*(1.-big); ph=mix(ph,A*.62,wave);
  vec3 n=vec3(l.xy*sin(ph),cos(ph));
  vec3 ax=normalize(aS.xyz-.5+vec3(.001)); float sp=(.12+aS.y*.5)*(big>.5?.16:1.);
  vec3 nw=rot(vec3(0.,0.,1.),ax,uT*sp+aS.z*20.); vec3 uw=rot(vec3(0.,1.,0.),ax,uT*sp+aS.z*20.);
  n=normalize(mix(nw,n,o)); vec3 up=normalize(mix(uw,vec3(sin((aS.x-.5)*.5),cos((aS.x-.5)*.5),0.),o));
  vec3 X=normalize(cross(up,n)), Y=cross(n,X);
  float s=aP.w*(1.+wave*.55);
  vec3 q=p+(X*position.x+Y*position.y)*s+n*wave*.06;
  vG=max(dot(n,uL),0.); vS=wave; vec4 mv=modelViewMatrix*vec4(q,1.); 
  vec3 nv=normalize(normalMatrix*n); if(dot(nv,-mv.xyz)<0.) vG=max(dot(-n,uL),0.)*.8;
  float c=floor(aS.z*7.99); vUv=(vec2(mod(c,4.),floor(c/4.))+uv)/vec2(4.,2.); vFade=smoothstep(.1,.5,-mv.z);
  gl_Position=projectionMatrix*mv;
}`;
const frag = /* glsl */ `
varying vec2 vUv; varying float vG,vS,vFade; uniform sampler2D uA;
void main(){ vec3 a=texture2D(uA,vUv).rgb; if(!gl_FrontFacing) a=vec3(.62); vec3 c=a*(vG*vG*.72+vG*.20+.004)*vec3(1.,.975,.93); c+=vec3(1.,.9,.72)*vS*.45*a; c*=vFade;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export default function slides() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.05, 40), r = rng(10), N = 10000;
  const base = new THREE.PlaneGeometry(1.6, 0.9), geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; geo.attributes.position = base.attributes.position; geo.attributes.uv = base.attributes.uv;
  const P = new Float32Array(N * 4), S = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { P.set([Math.sqrt(r() * 0.985 + 0.0015), r() * TAU, r() - 0.5, 0.0165 + r() * 0.012], i * 4); S.set([r(), r(), r(), 1], i * 4); }
  // a handful close enough to see what they are
  const near = [[0.55, 0.15, 0.62, 0.075], [-0.35, 0.5, 0.75, 0.085], [0.95, 0.75, 0.55, 0.1], [-0.95, 0.35, 0.5, 0.07], [0.12, 1.02, 0.5, 0.09], [-0.1, -0.45, 0.5, 0.055], [0.85, -0.5, 0.6, 0.07], [-0.6, 1.2, 0.3, 0.1], [0.3, 1.45, 0.1, 0.09], [1.35, 0.1, 0.2, 0.07]];
  near.forEach((n, i) => { P.set(n, i * 4); S.set([r(), r(), r(), 2], i * 4); });
  geo.setAttribute('aP', new THREE.InstancedBufferAttribute(P, 4)); geo.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); geo.instanceCount = N;
  const L = new THREE.Vector3(Math.cos(-1.25) * Math.sin(1.18), Math.sin(-1.25) * Math.sin(1.18), Math.cos(1.18));
  const u = { uT: { value: 0 }, uOrder: { value: 0 }, uL: { value: L }, uPtr: { value: new THREE.Vector2(9, 9) }, uPtrOn: { value: 0 }, uA: { value: atlas() } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide })); mesh.frustumCulled = false; scene.add(mesh);
  const ray = new THREE.Raycaster(), hit = new THREE.Vector3(), plane = new THREE.Plane();
  let on = 0;
  return {
    scene, camera,
    update({ x, t, dt, aspect, ptr, portrait, calm }) {
      u.uT.value = t + 40; u.uOrder.value = smooth(-0.5, -0.04, x) * (1 - smooth(0.08, 0.5, x) * 0.55);
      mesh.rotation.set(-0.86 - x * 0.4, 0.13, -0.10, 'YXZ');
      camera.fov = portrait ? 50 : 42; camera.aspect = aspect; const z = portrait ? 4.3 : 2.75; camera.position.set(0, 0, x < 0 ? z - x * 3.2 : z - smooth(0, 0.5, x) * 1.75); camera.lookAt(0, 0, 0); shift(camera, portrait ? 0.06 : 0.3, portrait ? 0.32 : 0.14); camera.updateMatrixWorld(); mesh.updateMatrixWorld();
      const wander = !ptr.inside || calm; const px = wander ? 0.3 + Math.sin(t * 0.31) * 0.4 : ptr.x, py = wander ? 0.12 + Math.sin(t * 0.47) * 0.45 : ptr.y;
      ray.ray.origin.setFromMatrixPosition(camera.matrixWorld); ray.ray.direction.set(px, py, 0.5).unproject(camera).sub(ray.ray.origin).normalize();
      plane.setFromNormalAndCoplanarPoint(hit.set(0, 0, 1).transformDirection(mesh.matrixWorld), new THREE.Vector3()); if (ray.ray.intersectPlane(plane, hit)) { mesh.worldToLocal(hit); u.uPtr.value.set(hit.x, hit.y); }
      on = damp(on, calm ? 0 : clamp(1.25 - Math.abs(x) * 4), 3, dt); u.uPtrOn.value = Math.min(1, on);
    },
  };
}
