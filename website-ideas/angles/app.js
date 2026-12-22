import { PLACES, JOBS, SHORT, PICK } from './places.js';

const STEP = Math.PI / 7, HH = 1.125, FLOOR = 1.32, EYE = 9, WALL = 7;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mod = (a, n) => ((a % n) + n) % n;
const smooth = t => t * t * (3 - 2 * t), calm = matchMedia('(prefers-reduced-motion: reduce)');

// A place is a position p on the circle, in steps of 180/7 degrees. Whole numbers are pictures, halves are machines.
const stops = PLACES.map(([id, p]) => ({ id, p }));
const ABOVE_P = 5.5;                                   // the words seen from above are upright from here
const cam = { p: -0.5, tilt: 0, vp: 0, vt: 0, tween: null };
const view = { w: 0, h: 0, dpr: 1, R: 200, cx: 0, cy: 0, wide: true };

/* ---------------------------------------------------------------- content that is live */
const ist = o => new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', ...o });
function tick() {
  const now = new Date(), hour = +ist({ hour: 'numeric', hourCycle: 'h23' }).format(now);
  const text = ist({ hour: 'numeric', minute: '2-digit', hour12: true }).format(now).toLowerCase();
  const aside = hour >= 23 || hour < 6 ? 'so I’m either asleep or shouldn’t be awake.' : hour < 10 ? 'probably starting the day with coffee.' : hour < 19 ? 'probably at my desk shipping something.' : 'winding down or still at the keyboard.';
  const line = `It’s ${text} here right now, ${aside}`;
  for (const n of $$('.now')) if (n.textContent !== line) n.textContent = line;
  let s = Math.max(0, Math.floor((Date.parse('2027-06-01T00:00:00+05:30') - now) / 1000));
  const d = Math.floor(s / 86400), two = v => String(v).padStart(2, '0'); s %= 86400;
  const left = `${d} days, ${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  $('#count').textContent = left; $('.count2').textContent = left;
}
tick(); setInterval(tick, 1000);
for (const b of $$('.hear')) b.onclick = () => { const a = $('#say'); a.currentTime = 0; a.play().catch(() => {}); };
for (const [btn, dlg] of [['#howBtn', '#how'], ['#textBtn', '#text']]) $(btn).onclick = () => $(dlg).showModal();
for (const d of $$('dialog')) { $('.close', d).onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; }

/* ---------------------------------------------------------------- colour: a round room, painted all the way round */
const PAINT = [[-0.5, '#dcdeda'], [0, '#c5d2ce'], [1, '#f3cd52'], [2, '#86b695'], [3, '#8fbbdf'], [4, '#f08630'], [5, '#cbb487'], [6, '#f27d6d'], [6.5, '#dcdeda'], [7.5, '#d3d6d3'], [12.5, '#d3d6d3']];
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = v => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055;
const toLab = hex => { const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16) / 255)); const l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b); return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s]; };
const fromLab = ([L, a, b]) => { const l = (L + .3963 * a + .2158 * b) ** 3, m = (L - .1056 * a - .0639 * b) ** 3, s = (L - .0895 * a - 1.2915 * b) ** 3; return [4.0767 * l - 3.3077 * m + .231 * s, -1.2684 * l + 2.6098 * m - .3413 * s, -.0042 * l - .7034 * m + 1.7076 * s].map(v => gam(clamp(v, 0, 1))); };
const labs = PAINT.map(([p, c]) => [p, toLab(c)]); labs.push([13.5, labs[0][1]]);
function paint(p) {
  p = mod(p + .5, 14) - .5; let i = 0; while (i < labs.length - 2 && labs[i + 1][0] <= p) i++;
  const [a, A] = labs[i], [b, B] = labs[i + 1], t = smooth(clamp((p - a) / (b - a), 0, 1)); return fromLab(A.map((v, k) => v + (B[k] - v) * t));
}

/* ---------------------------------------------------------------- stage */
const canvas = $('#c'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { document.body.classList.add('no-gl'); $('#text').setAttribute('open', ''); }

const ROOM = `#version 300 es
precision highp float; uniform vec2 uC; uniform float uR,uP,uT,uH,uShade; uniform sampler2D uPaint,uShadow; out vec4 o;
const float S=${STEP}, F=${FLOOR}, E=${EYE}.0, W=${WALL}.0;
float h(vec2 p){p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 pig(float p){return texture(uPaint,vec2((p+.5)/14.,.5)).rgb;}
void main(){
  vec2 s=vec2(gl_FragCoord.x-uC.x,gl_FragCoord.y-(uH-uC.y))/uR;
  float a=uP*S, ct=cos(uT), st=sin(uT); vec3 r=vec3(cos(a),0.,-sin(a)), t=vec3(sin(a),0.,cos(a));      // right, toward the viewer
  vec3 up=vec3(-t.x*st,ct,-t.z*st), back=vec3(t.x*ct,st,t.z*ct), eye=back*E, d=r*s.x+up*s.y-back*E;
  float q=dot(d.xz,d.xz), b=dot(eye.xz,d.xz), c=dot(eye.xz,eye.xz)-W*W; float disc=b*b-q*c;
  float tw=disc>0.&&q>1e-6?(-b+sqrt(disc))/q:1e5, tf=d.y<-1e-5?(-F-eye.y)/d.y:1e5;
  vec3 f=eye+d*min(tf,1e4), w=eye+d*min(tw,1e4); float rho=length(f.xz); bool onF=tf<tw;
  vec3 here=pig(uP), col;
  float pw=atan(w.x,w.z)/S-7., off=mod(pw-uP+7.,14.)-7.; vec3 wall=pig(uP+off*.4);
  float up01=clamp((w.y+F)/6.,0.,1.); float plaster=n(vec2(pw*7.,w.y*3.2))*.5+n(vec2(pw*24.,w.y*12.))*.3+n(vec2(pw*70.,w.y*34.))*.2;
  wall*=.985+.05*up01+(plaster-.5)*.035;
  if(onF){
    float pf=mod(atan(f.x,f.z)/S-7.-uP+7.,14.)-7.; vec3 fl=mix(here,pig(uP+pf*.4),smoothstep(2.5,W,rho)*smoothstep(4.6,2.4,abs(pf)));
    fl*=.955+.085*exp(-rho*rho/5.)+(n(f.xz*5.)*.5+n(f.xz*19.)*.3+n(f.xz*60.)*.2-.5)*.03;
    float dust=texture(uShadow,f.xz*.4+.5).r; fl*=exp(-dust*1.05*uShade);
    float k=atan(f.x,f.z)/S, kn=clamp(floor(k+.5),0.,6.); vec2 m=vec2(sin(kn*S),cos(kn*S))*1.5; float md=length(f.xz-m), aa=length(fwidth(f.xz))*.75+.002;
    float near=smoothstep(.25,0.,abs(uP-floor((uP-kn)/14.+.5)*14.-kn));
    fl*=1.-(1.-smoothstep(.036-aa,.036+aa,md))*(.45+.5*near); fl*=1.-(1.-smoothstep(aa*.6,aa*1.6,abs(md-.075)))*.75*near;
    col=mix(fl,wall,smoothstep(W-3.2,W,rho));
  } else col=wall;
  float v=length((gl_FragCoord.xy-vec2(uC.x,uH-uC.y))/uH); col*=1.03-.17*v*v;
  o=vec4(col+(h(gl_FragCoord.xy)-.5)/200.,1.);
}`;
const GRAIN_V = `#version 300 es
precision highp float; layout(location=0) in vec4 a; uniform vec2 uC,uV; uniform float uR,uP,uT,uInk; out float s; out float k; flat out float r;
const float S=${STEP},H=${HH};
void main(){
  // The whole trick is these four lines. Nothing about a grain depends on the angle except where it lands.
  vec3 g=vec3(a.x*2.-1.,-(a.y*2.-1.)*H,1.-a.z*2.); float t=uP*S, c=cos(t), n=sin(t);
  float across=g.x*c-g.z*n, toward=g.x*n+g.z*c;
  vec2 q=vec2(uC.x+across*uR, uC.y-(g.y*cos(uT)-toward*sin(uT))*uR);
  gl_Position=vec4(q/uV*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  float dust=a.w*uInk; s=max(.52,sqrt(dust/(6.2832*1.35))); k=dust/(6.2832*s*s); r=ceil(s*2.6)+1.; gl_PointSize=r*2.; if(dust<=0.) gl_Position=vec4(2.);
}`;
const GRAIN_F = `#version 300 es
precision highp float; in float s; in float k; flat in float r; out vec4 o;
void main(){vec2 d=(gl_PointCoord-.5)*2.*r; float t=k*exp(-dot(d,d)/(2.*s*s)); if(t<.004) discard; o=vec4(exp(-t*vec3(1.,.975,.94)),1.);}`;

let room, dustP, vao, buf, U = {}, count = 0, loaded = 0, first = 0, total = 0, grains = null, massAll = 0, mass = 0, quality = { grains: 1, dpr: 1, pinned: false }, ready = false, dirty = true;
const meta = { mass: 0 };
function program(vs, fs, names) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); const u = {}; for (const n of names) u[n] = gl.getUniformLocation(p, n); return [p, u];
}
let paintTex, shadowTex;
function setup() {
  let u; [room, u] = program('#version 300 es\nin vec2 z; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.);}', ROOM, ['uC', 'uR', 'uP', 'uT', 'uH', 'uShade', 'uPaint', 'uShadow']); U.room = u;
  [dustP, u] = program(GRAIN_V, GRAIN_F, ['uC', 'uV', 'uR', 'uP', 'uT', 'uInk']); U.dust = u;
  const n = 448, px = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const c = paint((i + .5) / n * 14 - .5); px.set([c[0] * 255 + .5, c[1] * 255 + .5, c[2] * 255 + .5, 255], i * 4); }
  paintTex = tex(n, 1, gl.RGBA8, gl.RGBA, px, gl.REPEAT); shadowTex = tex(1, 1, gl.R8, gl.RED, new Uint8Array([0]), gl.CLAMP_TO_EDGE);
  vao = gl.createVertexArray(); empty = gl.createVertexArray();
}
let empty;
function tex(w, h, inner, fmt, data, wrap) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
}
function resize() {
  const w = innerWidth, h = innerHeight, wide = w >= 820; Object.assign(view, { w, h, wide });
  view.dpr = Math.min(devicePixelRatio || 1, wide ? 2 : 1.5) * quality.dpr;
  if (wide) { view.R = Math.min((h - 148) / 2.86, w * .215, 390); view.cx = w * .585; view.cy = 62 + 1.125 * view.R + Math.max(0, h - 148 - 2.86 * view.R) * .45; }
  else { view.R = Math.min(w / 2.14, h * (h < 780 ? .53 : .585) / 2.78); view.cx = w / 2; view.cy = 52 + 1.125 * view.R; document.documentElement.style.setProperty('--capTop', `${Math.round(view.cy + 1.68 * view.R)}px`); }
  document.documentElement.style.setProperty('--cx', `${Math.round(view.cx)}px`); document.documentElement.style.setProperty('--tipTop', `${Math.round(view.cy + 1.68 * view.R)}px`);
  canvas.width = Math.round(w * view.dpr); canvas.height = Math.round(h * view.dpr); dirty = true;
}
function draw() {
  const d = view.dpr, n = Math.min(loaded, quality.grains < 1 ? first : count); let m = n === count ? mass : meta.first;
  gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); gl.useProgram(room); gl.bindVertexArray(empty);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paintTex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  let u = U.room; gl.uniform1i(u.uPaint, 0); gl.uniform1i(u.uShadow, 1); gl.uniform2f(u.uC, view.cx * d, view.cy * d); gl.uniform1f(u.uR, view.R * d); gl.uniform1f(u.uP, mod(cam.p, 14)); gl.uniform1f(u.uT, cam.tilt); gl.uniform1f(u.uH, canvas.height);
  gl.uniform1f(u.uShade, (1 - smooth(clamp((cam.tilt - .7) / .8, 0, 1)) * .85) * fade); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (!n || !m) return;
  gl.useProgram(dustP); gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); u = U.dust;
  gl.uniform2f(u.uC, view.cx * d, view.cy * d); gl.uniform2f(u.uV, canvas.width, canvas.height); gl.uniform1f(u.uR, view.R * d); gl.uniform1f(u.uP, mod(cam.p, 14)); gl.uniform1f(u.uT, cam.tilt);
  gl.uniform1f(u.uInk, meta.depth * INK * 4 * HH * (view.R * d) ** 2 / m * fade); gl.drawArrays(gl.POINTS, 0, n);
}
const INK = 1.22; let fade = 1;

/* ---------------------------------------------------------------- the dust */
async function bytes(url) { const r = await fetch(url); if (!r.ok) throw new Error(url); return r.arrayBuffer(); }
async function load() {
  Object.assign(meta, await (await fetch('assets/meta.json')).json()); first = meta.firstCount; total = meta.count;
  const a = new Uint16Array(await bytes('assets/grains-a.bin')); await feed(a);
  if (view.wide) bytes('assets/grains-b.bin').then(b => { const all = new Uint16Array(a.length + b.byteLength / 2); all.set(a); all.set(new Uint16Array(b), a.length); feed(all); }).catch(() => {});
}
function feed(data) {
  grains = data; count = data.length / 4; let m = 0, f = 0; for (let i = 0; i < count; i++) { m += data[i * 4 + 3]; if (i === first - 1) f = m; } mass = m / 65535; meta.first = f / 65535;
  for (const n of $$('.total')) n.textContent = count.toLocaleString('en-US');
  if (!gl) return;
  buf ??= gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 0, 0); gl.bindVertexArray(null); loaded = count;
  // the shadow on the floor is the same dust added up from above, softened
  const N = 256, acc = new Float32Array(N * N), k = N * .4; for (let i = 0; i < count; i++) { const x = (data[i * 4] / 32767.5 - 1) * k + N / 2, z = (1 - data[i * 4 + 2] / 32767.5) * k + N / 2; acc[(z | 0) * N + (x | 0)] += data[i * 4 + 3]; }
  const px = new Uint8Array(N * N), sc = N * N * .64 * .785 / (m / 1) * 105; for (let i = 0; i < 3; i++) box(acc, N, 3); for (let i = 0; i < px.length; i++) px[i] = Math.min(255, acc[i] * sc);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, px); dirty = true;
}
function box(a, N, r) { const t = new Float32Array(a.length); for (const [dx, dy] of [[1, N], [N, 1]]) { t.fill(0); for (let i = 0; i < N; i++) for (let j = r; j < N - r; j++) { let s = 0; for (let k = -r; k <= r; k++) s += a[i * dy + (j + k) * dx]; t[i * dy + j * dx] = s / (2 * r + 1); } a.set(t); } }
function place(i, p = cam.p, tilt = cam.tilt) {
  const x = grains[i * 4] / 32767.5 - 1, y = -(grains[i * 4 + 1] / 32767.5 - 1) * HH, z = 1 - grains[i * 4 + 2] / 32767.5, c = Math.cos(p * STEP), n = Math.sin(p * STEP);
  return [x * c - z * n, y * Math.cos(tilt) - (x * n + z * c) * Math.sin(tilt)];
}

/* ---------------------------------------------------------------- where you are */
const isAbove = () => cam.tilt > 1.15, half = () => { const p = mod(cam.p + .5, 14) - .5; return { p, back: p > 6.75 && p < 13.25 }; };
function nearest() {
  const { p, back } = half(), q = back ? p - 7 : p > 13.25 ? p - 14 : p; let best = null;
  for (const s of stops) { const d = Math.abs(s.p - q); if (!best || d < best.d) best = { s, d, back }; } return best;
}
let shown = null, lastK = -1, used = false, tipOn = false;
function caption() {
  let { s, d, back } = nearest(); if (intro) { s = stops[0]; d = 0; } const up = cam.tilt > .5, id = up ? (isAbove() ? 'above' : null) : s.id, whole = Number.isInteger(s.p);
  let k = up ? clamp((cam.tilt - 1.15) / .35, 0, 1) : whole ? 1 - smooth(clamp((d - .05) / .21, 0, 1)) : 1 - smooth(clamp((d - .12) / .12, 0, 1));
  if (id !== shown) { for (const c of $$('.cap')) c.classList.toggle('on', c.dataset.stop === id); shown = id; const at = s.id; for (const b of $$('#row button')) b.setAttribute('aria-current', b.dataset.go === at && !up); }
  k = Math.round(k * 100) / 100; if (k !== lastK) { document.documentElement.style.setProperty('--k', k); lastK = k; }
  const pic = whole && !up && d < .1 && !intro && !used && ready; if (pic !== tipOn) { tipOn = pic; $('#tip').classList.toggle('on', pic); }
  $('#behind').classList.toggle('on', back && !up && !intro);
}
function goto(name, quick) {
  endIntro(); const up = name === 'above', s = stops.find(v => v.id === name); if (!s && !up) return; const want = up ? ABOVE_P : s.p, p = want + 14 * Math.round((cam.p - want) / 14);
  move(p, up ? Math.PI / 2 : 0, quick);
}
function move(p, tilt, quick) {
  cam.vp = cam.vt = 0; touched = true;
  if (quick || calm.matches) { cam.tween = null; if (calm.matches && !quick) { canvas.animate([{ opacity: 0 }, { opacity: 1 }], 350); } cam.p = p; cam.tilt = tilt; dirty = true; return; }
  const dist = Math.abs(p - cam.p) + Math.abs(tilt - cam.tilt) * 1.6; cam.tween = { p0: cam.p, t0: cam.tilt, p1: p, t1: tilt, at: 0, ms: clamp(650 + dist * 420, 700, 3200) };
}
function step(dir) {
  if (isAbove()) { goto('write'); return; }
  const p = cam.tween ? cam.tween.p1 : cam.p, next = dir > 0 ? Math.floor(p * 2 + 1.02) / 2 : Math.ceil(p * 2 - 1.02) / 2; endIntro(); move(next, 0);
}

/* ---------------------------------------------------------------- input */
let touched = false, intro = null, held = null, wheelAt = 0;
function endIntro() { if (intro) { intro = null; fade = 1; dirty = true; } }
canvas.addEventListener('pointerdown', e => { if (e.button) return; endIntro(); wheelAt = 0; canvas.setPointerCapture(e.pointerId); held = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), axis: null }; cam.tween = null; cam.vp = cam.vt = 0; canvas.classList.add('held'); });
canvas.addEventListener('pointermove', e => {
  if (!held || e.pointerId !== held.id) return; const now = performance.now(), dt = Math.max(1, now - held.t);
  if (!held.axis) { const ax = Math.abs(e.clientX - held.x0), ay = Math.abs(e.clientY - held.y0); if (Math.max(ax, ay) < 7) return; held.axis = ay > ax * 1.25 ? 'y' : 'x'; held.x = e.clientX; held.y = e.clientY; touched = true; }
  if (held.axis === 'x') { const v = -(e.clientX - held.x) / view.R / STEP * .8; cam.p += v; cam.vp = cam.vp * .6 + v / dt * .4; }
  else { const v = (e.clientY - held.y) / view.R * .9; cam.tilt = clamp(cam.tilt + v, 0, Math.PI / 2); cam.vt = v / dt; }
  held.x = e.clientX; held.y = e.clientY; held.t = now; dirty = true;
});
function release(e) {
  if (!held || e.pointerId !== held.id) return; canvas.classList.remove('held'); const h = held; held = null; if (performance.now() - h.t > 90) cam.vp = cam.vt = 0;
  if (!h.axis && e.type === 'pointerup') { cam.vp = 0; pick(e.clientX, e.clientY); return; }
  if (h.axis === 'y') { const up = cam.vt > .0006 || (cam.vt > -.0006 && cam.tilt > .62); if (up) goto('above'); else move(cam.p, 0); }
}
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
addEventListener('wheel', e => { if (e.target.closest('dialog') || e.ctrlKey) return; endIntro(); touched = true; const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (isAbove()) { goto('write'); return; } if (cam.tween && cam.tween.t1 !== cam.tween.t0) return; cam.tween = null; cam.vp = 0; cam.p += clamp(d * (e.deltaMode ? 16 : 1), -160, 160) * .0021; wheelAt = performance.now(); dirty = true; }, { passive: true });
addEventListener('keydown', e => {
  if ($('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
  if (k === 'ArrowRight' || k === 'ArrowLeft') { const d = k === 'ArrowRight' ? 1 : -1; if (e.shiftKey) { endIntro(); touched = true; cam.tween = null; cam.p += d * 7 / 180; wheelAt = Infinity; dirty = true; } else { wheelAt = 0; step(d); } }
  else if (k === 'ArrowUp') goto('above'); else if (k === 'ArrowDown' || k === 'Escape') { if (cam.tilt > 0) move(Math.round(cam.p * 2) / 2, 0); } else if (k === 'Home') goto('hello'); else if (k === 'End') goto('write'); else return; e.preventDefault();
});
const names = { hello: 'Hello', june: 'June 2027', slidesgpt: 'SlidesGPT', government: 'Sovereign AI', 112: 'Police 112', mirzapur: 'Mirzapur', copverse: 'Copverse', video: 'Video pipeline', write: 'Write to me' };
for (const s of stops) if (names[s.id]) { const b = document.createElement('button'); b.dataset.go = s.id; b.textContent = names[s.id]; b.setAttribute('aria-label', names[s.id]); $('#row').append(b); }
for (const b of $$('[data-go]')) b.onclick = () => goto(b.dataset.go);
$('#down').onclick = () => goto('write');

/* ---------------------------------------------------------------- one grain */
let labels = null, chosen = -1, seen = new Set();
const LW = 80, LH = 90;
function job(i, k) { const [x, y] = place(i, k < 7 ? k : 0, k < 7 ? 0 : Math.PI / 2), u = clamp(Math.floor((x + 1) / 2 * LW), 0, LW - 1), v = clamp(Math.floor((1 - y / (k < 7 ? HH : 1)) / 2 * (k < 7 ? LH : LW)), 0, (k < 7 ? LH : LW) - 1); const n = labels[k * LW * LH + v * LW + u]; return n ? JOBS[k][n - 1] : k < 7 ? 'haze at the edge' : 'dust between the letters'; }
async function follow(i) {
  labels ??= new Uint8Array(await bytes('assets/labels.bin')); chosen = i; used = true; dirty = true; seen = new Set(); $('#trace').classList.add('on'); $('#mark').classList.add('on');
  $('#traceList').replaceChildren(...SHORT.map((s, k) => { const li = document.createElement('li'); li.innerHTML = `<b></b><span></span>`; li.firstChild.textContent = s; li.lastChild.textContent = k < 7 ? 'turn to find out' : ''; if (k === 7) li.hidden = true; return li; })); dirty = true;
}
function pick(px, py) {
  if (!grains) return; const x = (px - view.cx) / view.R, y = (view.cy - py) / view.R; let best = -1, bd = .0025; const n = Math.min(count, quality.grains < 1 ? first : count), c = Math.cos(cam.p * STEP), s = Math.sin(cam.p * STEP), ct = Math.cos(cam.tilt), st = Math.sin(cam.tilt);
  for (let i = 0; i < n; i++) { const gx = grains[i * 4] / 32767.5 - 1, gz = 1 - grains[i * 4 + 2] / 32767.5, dx = gx * c - gz * s - x; if (dx > .05 || dx < -.05) continue; const dy = -(grains[i * 4 + 1] / 32767.5 - 1) * HH * ct - (gx * s + gz * c) * st - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
  if (best >= 0) follow(best); else if (chosen >= 0) $('#drop').click();
}
$('#tip').onclick = () => follow(PICK);
$('#drop').onclick = () => { chosen = -1; $('#trace').classList.remove('on'); $('#mark').classList.remove('on'); };
$('#follow').onclick = () => { $('#how').close(); follow(PICK); if (!Number.isInteger(nearest().s.p)) goto('june'); };
function mark() {
  if (chosen < 0 || !labels) return; const [x, y] = place(chosen), m = $('#mark'), { s, d } = nearest(), k = isAbove() ? 7 : cam.tilt < .02 && Number.isInteger(s.p) && d < .045 ? s.p : -1;
  const gx = view.cx + x * view.R, gy = view.cy - y * view.R; m.style.transform = `translate(${gx.toFixed(1)}px,${gy.toFixed(1)}px)`;
  if (k >= 0) { if (!seen.has(k)) { seen.add(k); const li = $('#traceList').children[k]; li.hidden = false; li.classList.add('seen'); li.lastChild.textContent = job(chosen, k); const n = [...seen].filter(v => v < 7).length; $('#traceHead').textContent = n === 7 ? 'One grain, seven jobs. That’s all of them.' : 'One grain, seven jobs'; } $('#markText').textContent = `Here it’s ${job(chosen, k)}.`; }
  const tag = $('#markText'); tag.style.opacity = k >= 0 && (k < 7 || view.wide) ? 1 : 0; if (k < 0) return;
  // beside the grain if there is room, otherwise above it
  const w = tag.offsetWidth, edge = view.wide ? $('#trace').offsetLeft : view.w, beside = gx + 20 + w < edge - 10, left = clamp(beside ? gx + 20 : gx - w / 2, 10, edge - w - 10);
  tag.style.left = `${left - gx}px`; tag.style.top = beside ? '-17px' : `${-20 - tag.offsetHeight}px`;
}

/* ---------------------------------------------------------------- sound: hiss that narrows into a note */
let au = null; const NOTE = [146.83, 196, 110, 220, 174.61, 261.63, 293.66];
function sound() {
  const b = $('#sound'); if (au) { au.on = !au.on; au.out.gain.setTargetAtTime(au.on ? .5 : 0, au.c.currentTime, .15); } else {
    const c = new AudioContext(), out = c.createGain(); out.gain.value = 0; out.connect(c.destination); out.gain.setTargetAtTime(.5, c.currentTime, .3);
    const nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), ch = nb.getChannelData(0); let l = 0; for (let i = 0; i < ch.length; i++) { const w = Math.random() * 2 - 1; l = l * .6 + w * .4; ch[i] = Math.random() < .02 ? w : l * .35; }
    const src = c.createBufferSource(); src.buffer = nb; src.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; const g = c.createGain(); g.gain.value = 0; src.connect(f).connect(g).connect(out); src.start();
    const tones = NOTE.map(n => { const g = c.createGain(); g.gain.value = 0; g.connect(out); for (const [m, v] of [[1, .5], [2, .16], [3.01, .06], [.5, .22]]) { const o = c.createOscillator(), h = c.createGain(); o.frequency.value = n * m; h.gain.value = v; o.connect(h).connect(g); o.start(); } return g; });
    au = { c, out, f, g, tones, on: true };
  }
  b.setAttribute('aria-pressed', au.on); b.textContent = au.on ? 'Sound on' : 'Sound off';
}
$('#sound').onclick = sound; let lastP = cam.p, speed = 0;
function hum(dt) {
  speed = speed * .85 + Math.abs(cam.p - lastP) / dt * 1000 * .15; lastP = cam.p; if (!au?.on) return; const t = au.c.currentTime, up = cam.tilt / (Math.PI / 2), { p } = half();
  const q = p % 7, k = Math.round(q) % 7, d = Math.abs(q - Math.round(q)), a = Math.exp(-((d / .07) ** 2)) * (1 - up);
  au.tones.forEach((g, i) => g.gain.setTargetAtTime(i === k && up < .5 ? a * .34 : up > .9 ? .09 : 0, t, .06)); au.f.frequency.setTargetAtTime(700 + 2600 * d + speed * 300, t, .08); au.f.Q.setTargetAtTime(.5 + a * 14, t, .08); au.g.gain.setTargetAtTime(Math.min(.5, speed * .22) * (1 - a * .7) + .01, t, .08);
}

/* ---------------------------------------------------------------- the check, run on the grains in memory */
$('#check').onclick = async e => {
  const b = e.currentTarget; b.disabled = true; b.textContent = 'Adding up dust'; const img = new Image(); img.src = 'assets/drawn.png'; await img.decode(); await new Promise(r => setTimeout(r, 30));
  const w = 160, h = 180, cv = Object.assign(document.createElement('canvas'), { width: w * 8, height: h }), cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0); const src = cx.getImageData(0, 0, w * 8, h).data; const out = $('#pairs'); out.replaceChildren();
  const cast = (p, tilt, H) => { const a = new Float32Array(w * H), ks = [Math.cos(p * STEP), Math.sin(p * STEP)]; let m = 0; for (let i = 0; i < count; i++) { const x = grains[i * 4] / 32767.5 - 1, z = 1 - grains[i * 4 + 2] / 32767.5, v = grains[i * 4 + 3]; const gx = (x * ks[0] - z * ks[1] + 1) / 2 * w - .5, gy = (tilt ? (x * ks[1] + z * ks[0] + 1) / 2 : grains[i * 4 + 1] / 65535) * H - .5; const X = Math.floor(gx), Y = Math.floor(gy), fx = gx - X, fy = gy - Y; m += v; if (X < 0 || Y < 0 || X >= w - 1 || Y >= H - 1) continue; const o = Y * w + X; a[o] += v * (1 - fx) * (1 - fy); a[o + 1] += v * fx * (1 - fy); a[o + w] += v * (1 - fx) * fy; a[o + w + 1] += v * fx * fy; } const s = meta.depth * w * h / m; return a.map(v => Math.exp(-v * s)); };
  const corr = (a, k, H) => { let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0; for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const o = (y * w * 8 + k * w + x) * 4; if (src[o + 1] < 128) continue; const A = a[y * w + x], B = src[o] / 255; n++; sa += A; sb += B; aa += A * A; bb += B * B; ab += A * B; } return (ab - sa * sb / n) / Math.sqrt((aa - sa * sa / n) * (bb - sb * sb / n)); };
  for (let k = 0; k < 8; k++) {
    const H = k < 7 ? h : w, a = cast(k < 7 ? k : 0, k === 7, H), r = corr(a, k, H), off = k < 7 ? corr(cast(k + 7 / 60, 0, H), k, H) : null; const f = document.createElement('figure'), c = Object.assign(document.createElement('canvas'), { width: w, height: h }), im = new ImageData(w, H); a.forEach((v, i) => im.data.set([v * 255, v * 255, v * 255, 255], i * 4)); const g = c.getContext('2d');
    if (k < 7) g.putImageData(im, 0, 0); else { const t = Object.assign(document.createElement('canvas'), { width: w, height: w }); t.getContext('2d').putImageData(im, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.rotate(ABOVE_P * STEP); g.beginPath(); g.arc(0, 0, w / 2 - 1, 0, 7); g.clip(); g.drawImage(t, -w / 2, -w / 2); }
    const t = document.createElement('figcaption'); t.textContent = `${SHORT[k]}: ${(r * 100).toFixed(1)}%` + (off === null ? '' : `, and ${(off * 100).toFixed(0)}% off angle`); f.append(c, t); out.append(f); (window.__match ??= {})[SHORT[k]] = [+r.toFixed(4), off && +off.toFixed(4)]; await new Promise(q => setTimeout(q));
  }
  b.textContent = 'Run it again'; b.disabled = false;
};

/* ---------------------------------------------------------------- run */
let last = 0, slow = 0, frames = 0;
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden) { last = t; return; } const raw = t - last, dt = clamp(raw, 1, 200); last = t; const was = cam.p + cam.tilt * 100;
  if (intro) { intro.t += dt; const L = intro.t; if (L < 700) { cam.p = 6; } else { const u = clamp((L - 700) / 3500, 0, 1), e = u * u * (3 - 2 * u) * .55 + u * .45, q = 6 - 6.5 * e, k = Math.round(q), f = q - k; cam.p = k + Math.sign(f) * 2 * f * f; if (u === 1) { cam.p = -.5; endIntro(); restAt = t; } } }
  else if (cam.tween) { const w = cam.tween; w.at += dt; const u = clamp(w.at / w.ms, 0, 1), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; cam.p = w.p0 + (w.p1 - w.p0) * e; cam.tilt = w.t0 + (w.t1 - w.t0) * e; if (u === 1) cam.tween = null; }
  else if (!held) {
    if (cam.vp) { cam.p += cam.vp * dt; cam.vp *= Math.exp(-dt / 260); if (Math.abs(cam.vp) < 2e-5) cam.vp = 0; }
    // let go anywhere and it settles: into a picture if one is close, otherwise into the gap
    const f = cam.p - Math.round(cam.p), near = Math.abs(f) < .3 ? Math.round(cam.p) : Math.floor(cam.p) + .5, d = near - cam.p;
    if (touched && cam.tilt < .01 && t - wheelAt > 170 && Math.abs(cam.vp) < .0011 && d) { cam.vp *= Math.exp(-dt / 60); cam.p = Math.abs(d) < 4e-4 ? near : cam.p + d * (1 - Math.exp(-dt / 110)); }
    if (!touched && ready && !calm.matches && t > restAt && t < restAt + 16336) cam.p = -.5 + Math.sin((t - restAt) / 2600) * .11;   // two slow sways, then rest
  }
  if (cam.p + cam.tilt * 100 !== was) dirty = true; hum(dt);
  if (!cam.tween && !held && shown && shown !== told && !intro && Math.abs(cam.vp) < 1e-4) { told = shown; const c = $(`.cap[data-stop="${shown}"]`); $('#status').textContent = c.textContent.replace(/\s+/g, ' ').trim(); }
  if (!dirty) { frames = slow = 0; return; } dirty = false; if (gl) draw(); caption(); mark();
  if (!quality.pinned && raw < 400) { frames++; slow += raw; if (frames >= 40) { const avg = slow / frames; frames = slow = 0; if (avg > 24) { if (quality.dpr > .7) quality.dpr *= .8; else if (count > first) { chosen = chosen < first ? chosen : PICK; feed(grains.slice(0, first * 4)); } else quality.pinned = true; resize(); } } }
}
let restAt = 0, told = 'hello';
if (gl) {
  setup(); resize(); addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); loaded = 0; }); canvas.addEventListener('webglcontextrestored', () => { buf = null; setup(); if (grains) feed(grains); resize(); });
  requestAnimationFrame(frame);
  load().then(() => { ready = true; dirty = true; if (!touched && !calm.matches && location.hash.length < 2) { intro = { t: 0 }; } restAt = intro ? Infinity : performance.now(); const h = location.hash.slice(1); if (h) goto(h, true); }).catch(() => { document.body.classList.add('no-gl'); $('#text').setAttribute('open', ''); });
  addEventListener('hashchange', () => goto(location.hash.slice(1)));
}
window.__world = { names: [...stops.map(s => s.id), 'above'], goto: (n, quick = true) => goto(n, quick), turn: p => { endIntro(); touched = true; cam.tween = null; wheelAt = Infinity; cam.p = p; dirty = true; }, quality: (q, d = 1) => { quality.pinned = true; quality.grains = q === 'phone' ? .5 : 1; quality.dpr = d; resize(); }, follow: i => follow(i ?? PICK), state: () => ({ p: cam.p, tilt: cam.tilt, count, first, loaded, dpr: view.dpr, R: view.R, quality: { ...quality }, shown }) };
