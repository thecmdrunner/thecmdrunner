import * as THREE from "three";
import { U, COMMON } from "../water.js";
import { damp } from "../util.js";

/** Turn the lamp off out here and you find out what you have been floating beside. */
export function dark(ctx) {
  const group = new THREE.Group();
  const un = { ...U, uSee: { value: 0 }, uLid: { value: 0 }, uLook: { value: new THREE.Vector2() } };
  const g = new THREE.PlaneGeometry(30, 20, 40, 26);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow(p.getX(i) * 0.13, 2) - Math.pow(p.getY(i) * 0.17, 2));
  const eye = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: un, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `${COMMON}
uniform float uSee,uLid;uniform vec2 uLook;varying vec2 vP;
float creases(vec2 q){
  float r=length(q*vec2(.82,1.25)),a=atan(q.y,q.x);
  float w=fbm(vec3(q*.55,2.))*1.5;
  float rings=pow(.5+.5*sin(r*7.2-w*5.+sin(a*3.+1.)*.7),3.)*smoothstep(1.2,1.9,r)*smoothstep(6.4,2.2,r);
  float folds=pow(.5+.5*sin(q.y*3.1+q.x*.9+w*6.),5.)*smoothstep(2.,5.5,r)*.7;
  return rings+folds;
}
void main(){
  vec2 q=vP;
  float h=creases(q),hx=creases(q+vec2(.03,0.)),hy=creases(q+vec2(0.,.03));
  vec3 n=normalize(vec3((h-hx)*2.4,(h-hy)*2.4,1.));
  vec3 l=normalize(vec3(-.45,.7,.5));
  float bulge=exp(-dot(q*vec2(.5,.72),q*vec2(.5,.72)));
  float skin=.10+.62*max(dot(n,l),0.)*(.5+.5*bulge)+.10*fbm(vec3(q*3.,1.));
  skin*=1.-.55*h*.5;
  vec3 c=vec3(.040,.100,.118)*skin*(.10+.90*smoothstep(9.5,1.2,length(q*vec2(.85,1.))))*.72;
  // pale scars and a scatter of living light along the skin
  float sc=smoothstep(.016,.0,abs(q.y+1.9-.35*q.x+.28*sin(q.x*1.1)))*smoothstep(1.4,2.,q.x)*smoothstep(6.2,4.,q.x);
  c+=vec3(.05,.09,.10)*sc;
  vec2 gd=q*1.25;vec2 id=floor(gd);vec2 f=fract(gd)-.5-.32*(vec2(h2(id),h2(id+9.))-.5);
  float dotl=step(.86,h2(id+3.))*exp(-dot(f,f)*mix(120.,900.,h2(id+5.)))*smoothstep(2.5,4.,length(q*vec2(.8,1.2)));
  c+=vec3(.12,.62,.80)*dotl*(.35+.65*pow(.5+.5*sin(uT*.8+h2(id)*30.),3.))*.9;
  // the eye
  vec2 e=q-vec2(0.,.02);
  float top=.98*uLid*(1.-pow(abs(e.x)/1.72,2.2)),bot=-.80*uLid*(1.-pow(abs(e.x)/1.72,2.));
  float open=smoothstep(-.02,.03,min(top-e.y,e.y-bot))*step(abs(e.x),1.72);
  vec2 k=e-uLook*vec2(.42,.22);float r=length(k),a=atan(k.y,k.x);
  float fib=n1(a*16.+n1(r*7.)*2.)*.6+n1(a*47.)*.4;
  vec3 iris=mix(vec3(.040,.085,.095),vec3(.34,.20,.07),smoothstep(.95,.45,r)*fib);
  iris*=smoothstep(1.02,.86,r)*(.5+.8*smoothstep(-.8,.9,k.y));
  float pup=smoothstep(.035,-.035,length(k*vec2(.74,1.30))-.42);
  vec3 ball=mix(vec3(.012,.017,.019),iris,smoothstep(1.05,.98,r));ball=mix(ball,vec3(.0015),pup);
  float shade=smoothstep(.0,.55,top-e.y)*.8+.2;ball*=shade;
  vec2 g1=k-vec2(-.26,.34);ball+=vec3(.75,.9,.92)*(exp(-dot(g1*vec2(1.,1.7),g1*vec2(1.,1.7))*150.)+.10*exp(-dot(g1,g1)*14.));
  vec2 g2=k-vec2(.30,-.28);ball+=vec3(1.,.75,.35)*.55*exp(-dot(g2,g2)*420.);
  c=mix(c,ball*1.5,open);
  float lid=exp(-pow(min(abs(top-e.y),abs(e.y-bot))*13.,2.))*smoothstep(1.7,1.35,abs(e.x));
  c+=vec3(.055,.10,.115)*lid*.75;
  float sil=smoothstep(10.5,6.,length(q*vec2(.72,1.05)+vec2(.2,0.)));
  gl_FragColor=vec4(finish(c*sil*1.5*uSee,gl_FragCoord.xy),uSee*sil);
}`,
  }));
  eye.position.set(1.3, 0.75, -15.5);
  eye.renderOrder = 2;
  group.add(eye);
  const hint = document.querySelector("#dark .hint"), first = hint.textContent;
  let quiet = 0, found = false;
  return {
    group,
    act() { document.getElementById("lamp").click(); },
    update(dt, t, { near, lamp }) {
      quiet = !ctx.lampOn() && near > 0.6 ? quiet + dt : 0;
      const see = quiet > 0.9 ? 1 : 0;
      un.uSee.value = damp(un.uSee.value, see * near, see ? 0.9 : 9, dt);
      const blink = Math.sin(t * 0.47) > 0.992 ? 0 : 1;
      un.uLid.value = damp(un.uLid.value, quiet > 2.4 ? blink : 0, quiet > 2.4 ? 3.2 : 12, dt);
      const px = ctx.pointer?.sx ?? Math.sin(t * 0.3) * 0.4, py = ctx.pointer?.sy ?? -0.2;
      un.uLook.value.x = damp(un.uLook.value.x, px, 3, dt); un.uLook.value.y = damp(un.uLook.value.y, py, 3, dt);
      if (quiet > 2.4 && !found) { found = true; ctx.sound.whale(); hint.textContent = "She was there the whole time."; }
      if (quiet === 0 && found && un.uSee.value < 0.05) { found = false; hint.textContent = first; }
      eye.visible = un.uSee.value > 0.004;
    },
  };
}
