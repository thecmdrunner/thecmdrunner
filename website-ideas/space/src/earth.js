import * as THREE from 'three';

const RAD = Math.PI / 180;
export const latLon = (la, lo, r = 1) => new THREE.Vector3(Math.cos(la * RAD) * Math.sin(lo * RAD), Math.sin(la * RAD), Math.cos(la * RAD) * Math.cos(lo * RAD)).multiplyScalar(r);
export const BENGALURU = [12.97, 77.59];

/** Where the sun is overhead right now, good to about a degree. */
export function sunDirection(date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1), day = (date - start) / 864e5, h = (day % 1) * 24;
  const dec = -23.44 * Math.cos(((day + 10) / 365.24) * 2 * Math.PI);
  const B = ((day - 81) / 364) * 2 * Math.PI, eot = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60;
  return latLon(dec, -15 * (h + eot - 12));
}

const frag = /* glsl */ `
precision highp float;
varying vec2 vN; uniform vec3 uRo,uX,uY,uZ,uSun; uniform vec2 uTan,uShift; uniform float uExp; uniform sampler2D uDay,uNight;
const float PI=3.14159265;
void main(){
  vec2 q=(vN-uShift)*uTan; vec3 rd=normalize(uX*q.x+uY*q.y-uZ);
  float b=dot(uRo,rd), rr=dot(uRo,uRo), dmin=sqrt(max(rr-b*b,0.)); vec3 tp=normalize(uRo-rd*b);
  float ts=dot(tp,uSun), day=smoothstep(-.16,.22,ts), dusk=exp(-pow((ts+.02)/.13,2.));
  float px=fwidth(dmin)+1e-5, cover=smoothstep(1.+px,1.-px,dmin)*step(b,0.);
  vec3 sky=mix(vec3(.16,.40,1.),vec3(1.,.42,.14),dusk*.65);
  float hgt=max(dmin-1.,0.);
  vec3 col=sky*(exp(-hgt/.0052)*1.15+exp(-hgt/.017)*.16)*(day*.95+dusk*.12+.012)*step(b,0.);
  // airglow, always faintly there at night
  col+=vec3(.22,.42,.16)*exp(-pow((hgt-.013)/.0022,2.))*.055*(1.-day);
  if(cover>0.){
    float t=-b-sqrt(max(1.-dmin*dmin,0.)); vec3 p=normalize(uRo+rd*t);
    float la=asin(clamp(p.y,-1.,1.))/PI*180., lo=atan(p.x,p.z)/PI*180.;
    vec2 uv=vec2((lo-38.)/80.,(la+22.)/80.);
    vec2 ed=smoothstep(vec2(0.),vec2(.05),uv)*smoothstep(vec2(1.),vec2(.95),uv); float in_=ed.x*ed.y;
    vec3 d=pow(texture2D(uDay,uv).rgb,vec3(2.2)); d=mix(vec3(.004,.010,.022),d,in_);
    float n=texture2D(uNight,uv).r*in_;
    float nl=dot(p,uSun), lit=smoothstep(-.06,.5,nl)*.9+max(nl,0.)*.5, nv=max(dot(p,-rd),0.);
    vec3 c=d*vec3(1.05,1.,.95)*lit*1.75;
    float tw=exp(-pow((nl-.05)/.10,2.)); c=mix(c,c*vec3(1.5,.75,.42),tw*.6);
    float dark=smoothstep(.06,-.10,nl);
    c+=d*vec3(.12,.17,.28)*.34*dark;
    c+=(vec3(1.,.58,.22)*pow(n,1.35)*3.4+vec3(1.,.86,.62)*pow(n,5.)*3.)*dark;
    // air between the lens and the ground, thicker towards the horizon
    float air=pow(1.-nv,3.2); c=mix(c,vec3(.17,.36,.78)*(lit*1.05+.004)+vec3(.8,.3,.1)*tw*.12,air*.74);
    c+=vec3(.05,.10,.22)*lit*.13;
    col=mix(col,c+sky*day*pow(1.-nv,9.)*.5,cover);
  }
  gl_FragColor=vec4(col*uExp,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Earth {
  camera = new THREE.PerspectiveCamera(46, 1, 0.01, 10);
  constructor(day, night) {
    this.u = { uRo: { value: new THREE.Vector3() }, uX: { value: new THREE.Vector3() }, uY: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uTan: { value: new THREE.Vector2() }, uShift: { value: new THREE.Vector2() }, uExp: { value: 1 }, uDay: { value: day }, uNight: { value: night } };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 vN; void main(){vN=position.xy;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: frag, depthTest: false, depthWrite: false }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -100;
  }
  /** Fly over (lat, lon) at an altitude in Earth radii, looking `pitch` degrees below level on a compass heading. */
  aim({ lat, lon, alt, heading, pitch, roll, fov, aspect, sx, sy }) {
    const p = latLon(lat, lon), up = p.clone(), north = new THREE.Vector3(0, 1, 0).addScaledVector(up, -up.y).normalize(), east = new THREE.Vector3().crossVectors(north, up);
    const h = heading * RAD, d = north.multiplyScalar(Math.cos(h)).addScaledVector(east, Math.sin(h)).multiplyScalar(Math.cos(pitch * RAD)).addScaledVector(up, -Math.sin(pitch * RAD));
    const c = this.camera; c.position.copy(p).multiplyScalar(1 + alt); c.up.copy(up); c.lookAt(c.position.clone().add(d)); c.rotateZ(roll * RAD); c.fov = fov; c.aspect = aspect; c.updateProjectionMatrix(); c.updateMatrixWorld();
    const t = Math.tan((fov / 2) * RAD), m = c.matrixWorld;
    this.u.uRo.value.copy(c.position); this.u.uX.value.setFromMatrixColumn(m, 0); this.u.uY.value.setFromMatrixColumn(m, 1); this.u.uZ.value.setFromMatrixColumn(m, 2);
    this.u.uTan.value.set(t * aspect, t); this.u.uShift.value.set(sx, sy);
  }
  /** NDC position of a place, for pinning a label to it. */
  project([la, lo]) { const v = latLon(la, lo).project(this.camera); return { x: v.x + this.u.uShift.value.x, y: v.y + this.u.uShift.value.y }; }
}
