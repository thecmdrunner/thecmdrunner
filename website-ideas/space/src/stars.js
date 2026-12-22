import * as THREE from 'three';

/** The 20,000 brightest stars in the HYG catalogue, where they really are (galactic axes), with their real colours. */
export function starField(buf, { size = 2, gain = 1, radius = 30, limit = 20000 } = {}) {
  const d = new Int16Array(buf), n = Math.min(limit, d.length / 4), p = new Float32Array(n * 3), a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const w = d[i * 4 + 3] & 0xffff; p[i * 3] = (-d[i * 4 + 1] / 32767) * radius; p[i * 3 + 1] = (d[i * 4 + 2] / 32767) * radius; p[i * 3 + 2] = (-d[i * 4] / 32767) * radius; a[i * 2] = ((w & 255) / 255) * 10 - 1.5; a[i * 2 + 1] = ((w >> 8) / 255) * 2.4 - 0.4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aM', new THREE.BufferAttribute(a, 2));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uS: { value: size }, uG: { value: gain }, uDpr: { value: 1 } },
    vertexShader: `attribute vec2 aM; uniform float uS,uG,uDpr; varying vec3 vC; void main(){ float f=pow(10.,-.4*(aM.x-4.5)); float b=clamp(f,0.,40.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); float s=clamp(uS*(.85+pow(b,.36)*.95),1.,9.); gl_PointSize=s*uDpr; vec3 cool=vec3(.72,.82,1.),mid=vec3(1.,.97,.92),hot=vec3(1.,.72,.45); float t=clamp(aM.y,-.3,1.8); vC=mix(mix(cool,mid,smoothstep(-.2,.55,t)),hot,smoothstep(.6,1.7,t))*uG*clamp(.16+pow(b,.5)*.75,0.,2.); }`,
    fragmentShader: `varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*exp(-r*r*3.4)*step(r,1.),1.);
#include <colorspace_fragment>
}` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.onBeforeRender = (r) => { m.uniforms.uDpr.value = r.getPixelRatio(); }; return pts;
}
