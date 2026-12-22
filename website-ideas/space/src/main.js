import * as THREE from 'three';
import { TAU, clamp, damp, lerp, smooth, box, Kit, cyl, canvas } from './lib.js';
import { goldMaterial, discGeometry, etchTexture, labelCanvas, bandRadius, BANDS } from './record.js';
import { Sound } from './audio.js';
import { now, daysLeft, clock, setNow } from './clock.js';
import { NAME_FROM, NAME_TO } from './name.js';
import { BENGALURU } from './earth.js';
import hello from './scenes/hello.js';
import slides from './scenes/slides.js';
import namma from './scenes/namma.js';
import mirzapur from './scenes/mirzapur.js';
import copverse from './scenes/copverse.js';
import pipeline from './scenes/pipeline.js';
import gov from './scenes/gov.js';
import june from './scenes/june.js';
import machines from './scenes/machines.js';
import write from './scenes/write.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, sections = $$('.stop'), NAMES = sections.map((s) => s.id), HELLO = 1, LAST = NAMES.length - 1;
const STEP = TAU / 3; // a third of a turn is one track
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- start, or stay a plain page ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' }); } catch { renderer = null; }
if (renderer) start().catch((e) => { console.error(e); root.classList.remove('live', 'hero', 'away', 'last'); sections.forEach((s) => s.removeAttribute('style')); });

async function start() {
  root.classList.add('live', 'hero'); if (!location.hash) { sections[HELLO].classList.add('on', 'here'); sections[HELLO].style.opacity = 1; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.autoClear = false; renderer.setClearColor(0x000000, 1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = true;

  const load = (u, srgb, wrap) => new THREE.TextureLoader().loadAsync('assets/' + u).then((t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  const fonts = Promise.all(['300 40px "National Park"', '500 40px "National Park"', '600 40px "National Park"', '40px "Reenie Beanie"', '500 40px "Noto Sans Bengali"', '500 40px "Noto Sans Gujarati"', '500 40px "Noto Sans Oriya"', '500 40px "Noto Sans Devanagari"', '500 40px "Noto Sans Arabic"'].map((f, i) => document.fonts.load(f, ['', '', '', '', 'বাংলা', 'ગુજરાતી', 'ଓଡ଼ିଆ', 'नेपाली', 'العربية'][i] || 'Pranav').catch(() => 0)));
  const names = { earthDay: ['earth-day.webp'], earthNight: ['earth-night.jpg'], foil: ['foil.webp', false, true], mirzapur: ['mirzapur-s3.jpg'], copverse: ['copverse.jpg'], milky: ['milky.webp'], body: ['body.webp', false, true], bodyH: ['body-h.webp', false, true] };
  const tex = {}, get = (keys) => Promise.all(keys.map((k) => load(...names[k]).then((t) => (tex[k] = t))));
  await Promise.all([Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]), get(['earthDay', 'earthNight', 'foil'])]);
  let ready = false; // the first frame does not wait for the other nine
  Promise.all([get(['mirzapur', 'copverse', 'milky', 'body', 'bodyH']), fetch('assets/stars.bin').then((r) => r.arrayBuffer()).then((b) => (tex.stars = b))]).then(() => { ready = true; setTimeout(warm, 600); });

  /* ---------- shared materials ---------- */
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p; void main(){ vec3 d=normalize(p); vec3 c=vec3(.007,.008,.011); c+=vec3(.20,.27,.38)*smoothstep(-.05,-.95,d.y)*.5; c+=vec3(9.,8.6,8.)*smoothstep(.955,.985,dot(d,normalize(vec3(-.6,.55,.55)))); c+=vec3(1.5,1.42,1.3)*smoothstep(.86,.95,dot(d,normalize(vec3(.75,.45,.35)))); c+=vec3(.5)*smoothstep(.93,.97,dot(d,normalize(vec3(-.2,-.1,1.)))); gl_FragColor=vec4(c,1.); }` })));
  const pm = new THREE.PMREMGenerator(renderer), envMap = pm.fromScene(envScene, 0.012).texture;
  tex.foil.repeat.set(3, 1.1);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    foil: std({ color: 0xd99a3c, metalness: 1, roughness: 0.27, normalMap: tex.foil, normalScale: new THREE.Vector2(0.95, 0.95) }),
    gold: std({ color: 0xe8b050, metalness: 1, roughness: 0.3 }), alu: std({ color: 0xc3c4c6, metalness: 1, roughness: 0.42 }), dark: std({ color: 0x2a2b2d, metalness: 0.75, roughness: 0.48 }),
    white: std({ color: 0xdedcd6, metalness: 0, roughness: 0.62, side: THREE.DoubleSide }), black: std({ color: 0x0b0b0c, metalness: 0.2, roughness: 0.38 }),
  };
  const ctx = { M, tex, envMap, now, daysLeft, renderer, STEP, state: { lid: 0 } };

  /* ---------- the ten tracks ---------- */
  const make = [null, hello, slides, namma, mirzapur, copverse, pipeline, gov, june, machines, write], built = [];
  const blank = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), update() {} };
  const stop = (i) => (i <= 1 ? (built[1] ??= make[1](ctx)) : built[i] ?? (ready ? (built[i] = make[i](ctx)) : blank));

  /* ---------- the record in the corner ---------- */
  const jogScene = new THREE.Scene(), jogCam = new THREE.PerspectiveCamera(24, 1, 0.1, 20), jogMat = goldMaterial({ uEtch: etchTexture(labelCanvas('A')), uEtchR: 0.405, uLines: 90, uSunI: 2.6, uExp: 0.42 });
  jogScene.environment = envMap; const jogSun = new THREE.DirectionalLight(0xffffff, 4); jogSun.position.set(-3, 4, 4); jogScene.add(jogSun);
  const jogDisc = new THREE.Mesh(discGeometry(), jogMat); jogScene.add(jogDisc);
  const under = new THREE.Mesh(new THREE.CircleGeometry(1.045, 96), new THREE.MeshBasicMaterial({ color: 0x000000 })); under.position.z = -0.05; jogScene.add(under);
  jogMat.uniforms.uSun.value.set(-0.45, 0.6, 0.66).normalize(); jogMat.uniforms.uBoxDir.value.set(0.4, 0.55, 0.8).normalize(); jogMat.uniforms.uEarthDir.value.set(-0.5, -0.3, 0.8).normalize(); jogMat.uniforms.uEarthC.value.setRGB(0.10, 0.10, 0.11);
  const needle = new Kit().add(M.alu, box(0.026, 1.7, 0.03, 0.008), { at: [0.83, 0.17, 0.06], rot: [0, 0, -1.37] }).add(M.dark, box(0.07, 0.15, 0.06, 0.012), { at: [0.05, 0.01, 0.05], rot: [0, 0, -1.37] }).build(); const needlePivot = new THREE.Group(); needlePivot.add(needle); needlePivot.rotation.z = 0.12; jogScene.add(needlePivot);
  jogCam.position.z = 1.12 / Math.tan((12 * Math.PI) / 180); jogCam.lookAt(0, 0, 0);

  /* ---------- grain ---------- */
  const gr = document.createElement('div'); gr.className = 'grain'; gr.style.backgroundImage = `url(${canvas(160, 160, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }).toDataURL()})`; document.body.append(gr);

  /* ---------- pins ---------- */
  const pins = new Map(), pin = (key, cls) => { if (!pins.has(key)) { const e = document.createElement('div'); e.className = 'pin ' + cls; e.append(document.createElement('span')); $('#pins').append(e); pins.set(key, e); } return pins.get(key); };
  const setPin = (key, cls, x, y, text, o) => { const e = pin(key, cls); e.style.opacity = o.toFixed(3); if (o <= 0.002) return; e.style.transform = `translate(${((x * 0.5 + 0.5) * W).toFixed(1)}px,${((0.5 - y * 0.5) * H).toFixed(1)}px)`; const s = e.firstChild; if (s.textContent !== text) s.textContent = text; };

  /* ---------- size ---------- */
  let W = 0, H = 0, portrait = false, quality = 1, qualityLocked = false, jog = { x: 0, y: 0, r: 0 };
  function resize() {
    W = innerWidth; H = innerHeight; portrait = W < 761 || W / H < 0.8;
    const cap = Math.min(W, H) < 600 ? 1.5 : 2; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap) * quality); renderer.setSize(W, H, false);
    const b = $('#jog').getBoundingClientRect(); jog.r = b.width / 2; jog.x = b.left + jog.r; jog.y = b.top + jog.r;
  }
  addEventListener('resize', resize); resize();

  /* ---------- turning ---------- */
  let p = HELLO, target = HELLO, settled = HELLO, idle = 9, vel = 0, spin = 0, spinV = 0, held = null, travel = null, fade = 1, cut = null, saying = 0, first = true;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, inside: false, down: false, moved: 0 };
  const bound = (v) => clamp(v, 0, LAST);
  const label = (i) => sections[i].dataset.name;
  function halt() { if (travel || cut) settled = clamp(Math.round(p), settled === 0 ? 0 : HELLO, LAST); travel = null; cut = null; }
  function turn(d) {
    if (listOpen()) return; halt(); idle = 0;
    if (target + d < HELLO && settled >= HELLO) d *= 0.62; // it pushes back before it lets you flip it
    target = bound(target + d);
  }
  function settle() {
    const moved = target - settled; let to = Math.round(target);
    if (settled >= HELLO && target < HELLO) to = target < HELLO - 0.5 ? 0 : HELLO;
    else if (Math.abs(moved) > 0.09 && Math.abs(moved) < 1) to = settled + Math.sign(moved);
    return bound(to);
  }
  function go(i, { jump = false } = {}) {
    i = bound(i); listShow(false);
    if (jump || calm.matches || Math.abs(i - p) > 1.6) { if (jump) { p = target = settled = i; cut = null; travel = null; fade = 0; idle = 9; arrived(i); } else { cut = { to: i, t: 0, from: Math.sign(i - p) }; travel = null; } return; }
    cut = null; travel = { from: p, to: i, t: 0, dur: 2.1 };
  }
  function arrived(i) { settled = i; sound.tick(); try { history.replaceState(null, '', i === HELLO ? location.pathname + location.search : '#' + NAMES[i]); } catch { /* sandboxed */ } }

  const sound = new Sound();
  addEventListener('wheel', (e) => { if (listOpen()) return; e.preventDefault(); if (calm.matches) { if (idle > 0.5 && !cut && Math.abs(e.deltaY) > 8) { idle = 0; go(settled + Math.sign(e.deltaY)); } return; } const px = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1; turn(clamp((Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * px, -160, 160) / 1100); }, { passive: false });

  const discAt = (x, y) => { // which disc is under the finger, if any
    if (p < 1.4) { const d = heroDisc(); if (d && Math.hypot(x - d.x, y - d.y) < d.r * 1.04) return d; return null; }
    return Math.hypot(x - jog.x, y - jog.y) < jog.r * 1.06 ? jog : null;
  };
  const v3 = new THREE.Vector3();
  function heroDisc() { const s = built[1]; if (!s?.disc) return null; const c = s.disc.getWorldPosition(v3).clone().project(s.camera), e = new THREE.Vector3(0, 1, 0).applyMatrix4(s.disc.matrixWorld).project(s.camera); const x = (c.x * 0.5 + 0.5) * W, y = (0.5 - c.y * 0.5) * H; return { x, y, r: Math.hypot((e.x * 0.5 + 0.5) * W - x, (0.5 - e.y * 0.5) * H - y), hero: true }; }

  addEventListener('pointerdown', (e) => {
    if (listOpen() || e.button || e.target.closest('a,button')) return;
    const d = discAt(e.clientX, e.clientY); 
    const text = e.target.closest('.stop p,.stop h1,.stop h2,.stop li'); if (text && e.pointerType === 'mouse' && !d) return;
    ptr.down = true; ptr.moved = 0; ptr.sx = (e.clientX / W) * 2 - 1; ptr.sy = 1 - (e.clientY / H) * 2;
    held = { id: e.pointerId, d, x: e.clientX, y: e.clientY, a: d ? Math.atan2(e.clientY - d.y, e.clientX - d.x) : 0 }; vel = 0; if (d) { document.body.style.cursor = 'grabbing'; halt(); target = p; }
    setPtr(e);
  });
  const setPtr = (e) => { ptr.tx = (e.clientX / W) * 2 - 1; ptr.ty = 1 - (e.clientY / H) * 2; ptr.inside = true; };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || held) setPtr(e);
    if (!held || e.pointerId !== held.id) { if (e.pointerType === 'mouse') document.body.style.cursor = !e.target.closest?.('a,button,p,li,h1,h2') && discAt(e.clientX, e.clientY) ? 'grab' : ''; return; }
    const dx = e.clientX - held.x, dy = e.clientY - held.y; held.x = e.clientX; held.y = e.clientY; ptr.moved += Math.hypot(dx, dy); idle = 0;
    if (held.d) { const a = Math.atan2(e.clientY - held.d.y, e.clientX - held.d.x); let da = a - held.a; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; held.a = a; if (Math.hypot(e.clientX - held.d.x, e.clientY - held.d.y) < held.d.r * 0.08) da = 0; if (calm.matches) { held.sum = (held.sum || 0) + da; return; } turn(da / STEP); }
    else if (e.pointerType !== 'mouse') { const near = built[Math.round(p)]?.grabs; if (near && Math.abs(dx) > Math.abs(dy) * 0.8) return; held.sum = (held.sum || 0) - dy / 90; if (!calm.matches) turn(-dy / (H * 0.62)); }
  });
  const release = (e) => {
    if (!held || (e && e.pointerId !== held.id)) return; const h = held; held = null; ptr.down = false; document.body.style.cursor = '';
    if (calm.matches && Math.abs(h.sum || 0) > 0.5) go(settled + Math.sign(h.sum));
    if (ptr.moved < 8 && e?.type === 'pointerup') { setPtr(e); built[clamp(Math.round(p), 1, LAST)]?.tap?.(ptr.tx, ptr.ty, W, H); if (h.d === jog) { const r = Math.hypot(h.x - jog.x, h.y - jog.y) / jog.r; let best = 0; for (let i = 0; i < BANDS; i++) if (Math.abs(bandRadius(i) - r) < Math.abs(bandRadius(best) - r)) best = i; if (r > 0.42) go(best + 1); } }
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  document.addEventListener('pointerleave', () => (ptr.inside = false));

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && listOpen()) { listShow(false); $('#list-open').focus(); return; }
    if (listOpen() || e.metaKey || e.ctrlKey || e.altKey) return; const onControl = e.target.closest?.('a,button');
    const base = travel ? travel.to : cut ? cut.to : settled, d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key] ?? (e.key === ' ' && !onControl ? (e.shiftKey ? -1 : 1) : 0);
    if (d) { e.preventDefault(); go(base + d); } else if (e.key === 'Home') go(HELLO); else if (e.key === 'End') go(LAST);
  });

  /* ---------- controls ---------- */
  const list = $('#list'), listOpen = () => !list.hidden;
  function listShow(on) { if (on === listOpen()) return; list.hidden = !on; const b = $('#list-open'); b.setAttribute('aria-expanded', on); b.textContent = on ? 'Close' : 'Track list'; if (on) { $$('button', list).forEach((x, i) => (i + 1 === settled ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'))); $('button', list).focus({ focusVisible: false }); } }
  sections.slice(1).forEach((s, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = s.dataset.name; b.onclick = () => go(i + 1); li.append(b); $('ol', list).append(li); });
  $('#list-open').onclick = () => listShow(!listOpen()); $('#home').onclick = () => go(HELLO); $('#next').onclick = () => go((travel?.to ?? settled) + 1); $('#ask').onclick = (e) => { e.preventDefault(); go(LAST); };
  $('#sound').onclick = async (e) => { const on = await sound.toggle(); e.currentTarget?.setAttribute?.('aria-pressed', on); $('#sound').setAttribute('aria-pressed', on); $('#sound').textContent = on ? 'Sound is on' : 'Sound is off'; };
  $('#say').onclick = async () => { if (saying) { saying = 0; sound.stopScratch(); return; } await sound.boot(); await sound.ctx.resume(); saying = 0.0001; spinV = 0; };
  $('#lid').onclick = () => { const shut = (ctx.state.lid = ctx.state.lid ? 0 : 1); $('#lid').textContent = shut ? 'Open it again' : 'Shut the lid'; $('#lid').setAttribute('aria-pressed', !!shut); $('#lid-note').textContent = shut ? 'Shut. The other three are still going.' : 'I can close my laptop and my agents still keep running.'; sound.tick(1.4); };
  ctx.toggleLid = () => $('#lid').click(); const piText = $('#m-pi').innerHTML; ctx.onPi = (on) => { $('#m-pi').innerHTML = on === null ? piText : `<b>Raspberry Pi 5</b> ${on ? 'And it\u2019s back. Always on means always on.' : 'Off.'}`; sound.tick(); }; ctx.onBand = (i) => $$('.langs li').forEach((l, k) => l.classList.toggle('lit', k === i));

  const fromHash = () => { const i = NAMES.indexOf(location.hash.slice(1)); if (i >= 0 && i !== settled) go(i, { jump: first }); }; addEventListener('hashchange', fromHash); fromHash(); first = false;

  /* ---------- frame ---------- */
  let last = performance.now(), T = 0, slow = 0, ui = '', prevSpin = 0, lastBig = -1;
  const frameState = { x: 0, t: 0, dt: 0, spin: 0, aspect: 1, ptr, portrait: false, calm: false, setPin, days: 0, sound };
  function frame(ms) {
    requestAnimationFrame(frame); if (document.hidden) { last = ms; return; }
    const raw = (ms - last) / 1000, dt = clamp(raw, 0.001, 0.12); last = ms; T += calm.matches ? 0 : dt; idle += dt;
    // drop resolution, never frames
    if (!qualityLocked && raw < 0.2) { slow = raw > 0.024 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45 && quality > 0.55) { quality *= 0.85; slow = 0; resize(); } }
    if (cut) { cut.t += dt; fade = cut.t < 0.35 ? cut.t / 0.35 : clamp(1 - (cut.t - 0.35) / 0.5); if (cut.t >= 0.35 && !cut.done) { cut.done = true; p = target = calm.matches ? cut.to : cut.to - cut.from * 0.42; arrived(cut.to); if (!calm.matches) travel = { from: p, to: cut.to, t: 0, dur: 1.5, out: true }; } if (cut.t > 0.85) cut = null; }
    else fade = damp(fade, 0, 3.2, dt);
    if (travel && (!cut || cut.done)) { travel.t += dt / travel.dur; const k = clamp(travel.t), e = travel.out ? 1 - Math.pow(1 - k, 3) : k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; p = target = lerp(travel.from, travel.to, e); if (k >= 1) { const to = travel.to; travel = null; if (settled !== to) arrived(to); idle = 9; } }
    else if (!cut) {
      if (!held && idle > 0.16) { const to = settle(); target = damp(target, to, 4.2, dt); if (Math.abs(target - to) < 0.002) { target = to; if (settled !== to) arrived(to); } }
      p = damp(p, target, held?.d ? 26 : 9, dt); if (Math.abs(p - target) < 1e-4) p = target;
    }
    // the record: one revolution per name when it is speaking
    if (saying) { saying += dt; const dur = NAME_TO - NAME_FROM; spinV = TAU / dur; if (saying > dur) { saying = 0; sound.stopScratch(); } } else spinV = damp(spinV, 0, 3, dt);
    spin += spinV * dt; const angle = (p - HELLO) * STEP + spin, speed = (angle - prevSpin) / Math.max(dt, 1e-3); prevSpin = angle;
    if (sound.ctx && p < 1.45) { const at = ((angle / TAU) % 1 + 1) % 1; if (saying || (sound.on && held?.d?.hero)) sound.scratch(at, speed / TAU); else sound.stopScratch(0.06); } else sound.grain && sound.stopScratch();
    const lidUp = 1 - ctx.state.lid, inMach = smooth(0.5, 0.2, Math.abs(p - 9)); sound.set([lerp(0.03, 0.055, inMach) * lerp(1, lidUp, inMach), 0.045, 0.05, 0.075], speed);
    ptr.x = damp(ptr.x, ptr.tx, 5, dt); ptr.y = damp(ptr.y, ptr.ty, 5, dt);

    const i = clamp(Math.round(p), 0, LAST), x = p - Math.max(i, 1), s = stop(i), edge = i <= 1 ? (p < 1 ? 0 : x) : x;
    const dip = i <= 1 && p <= 1 ? 0 : p > LAST - 0.001 ? 0 : smooth(0.36, 0.495, Math.abs(edge));
    Object.assign(frameState, { x, t: T, dt, spin: angle, aspect: W / H, portrait, calm: calm.matches, days: daysLeft(), W, H, clock: clock.text });
    s.update(frameState); if (i !== lastBig) { for (const e of pins.values()) e.style.opacity = 0; lastBig = i; } s.pins?.(frameState);
    if (i <= 1 && s.pin) setPin('blr', 'dot', s.pin.x, s.pin.y, 'Bengaluru', smooth(0.25, 0.05, Math.abs(p - 1)));
    $('#shade').style.opacity = Math.max(dip, fade).toFixed(3);
    renderer.setViewport(0, 0, W, H); renderer.clear(); if (s.bg) { renderer.render(s.bg, s.bgCamera || s.camera); renderer.clearDepth(); } renderer.render(s.scene, s.camera);
    // corner record slides up once you leave the big one
    const up = smooth(1.18, 1.62, p); if (up > 0.001) { const r = jog.r * 1.12, off = (1 - up) * jog.r * 1.5; jogDisc.rotation.z = -angle; const track = clamp(p - 1, 0, 9), cr = bandRadius(track); needle.position.y = cr; jogMat.uniforms.uCur.value = Math.round(track); renderer.clearDepth(); renderer.setViewport(jog.x - r, H - jog.y - r - off, r * 2, r * 2); renderer.render(jogScene, jogCam); }
    for (let k = 0; k <= LAST; k++) { const d = Math.abs(p - k), o = 1 - smooth(0.1, 0.27, d), e = sections[k]; const on = o > 0.002; if (e._o !== o) { e._o = o; e.style.opacity = o.toFixed(3); e.classList.toggle('on', on); e.classList.toggle('here', o > 0.6); } }
    const key = `${i}|${p > 1.3}`; if (key !== ui) { ui = key; root.classList.toggle('hero', p <= 1.3); root.classList.toggle('away', i > 1 || i === 0); root.classList.toggle('last', i === LAST); if (i < LAST) $('#next b').textContent = i === 0 ? 'Side A' : label(i + 1); const j = $('#jog'); j.setAttribute('aria-valuenow', Math.max(1, i)); j.setAttribute('aria-valuetext', label(i)); }
  }
  requestAnimationFrame(frame);
  // build the rest while nobody is looking, one per idle slot
  let b = 2; function warm() { if (b > LAST) return; const i = b++, s = stop(i); try { renderer.compile(s.scene, s.camera); } catch { /* compiled on first use instead */ } (window.requestIdleCallback || setTimeout)(warm, { timeout: 900 }); }
  window.__world = { names: NAMES, goto: (n) => { const i = NAMES.indexOf(n); if (i >= 0) go(i, { jump: true }); }, get at() { return p; }, scrub: (v) => { p = target = bound(v); idle = -1e9; }, lock: (q = 1) => { qualityLocked = true; quality = q; resize(); }, setNow, info: () => ({ ...renderer.info.render, textures: renderer.info.memory.textures }) };
}
