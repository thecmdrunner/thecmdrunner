import { World, lightAt, clamp, mix, smooth } from './world.js';
import { makeStops, LANGS, msLeft, daysLeft, pileSize } from './stops.js';
import { Sound } from './sound.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600;
const body = document.body, sound = new Sound();

// ---------------------------------------------------------------- clock
const ist = () => { const d = new Date(Date.now() + 5.5 * 36e5); return { h: d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600, day: Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5) }; };
const aside = h => h >= 23 || h < 6 ? 'so I’m either asleep or shouldn’t be awake.' : h < 10 ? 'probably starting the day with coffee.' : h < 19 ? 'probably at my desk shipping something.' : 'winding down or still at the keyboard.';
const fmt = h => { const m = Math.floor(((h % 24) + 24) % 24 * 60 + 1e-6), H = Math.floor(m / 60); return `${H % 12 || 12}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; };
const clock = { shift: 0, held: false }; const hourNow = () => ((ist().h + clock.shift) % 24 + 24) % 24;
let clockText = '';
function paintClock() {
  const h = hourNow(), t = fmt(h); if (t !== clockText) { clockText = t; $$('[data-time]').forEach(e => { e.textContent = t; e.setAttribute('aria-valuetext', t + ' in Bengaluru'); e.setAttribute('aria-valuenow', Math.floor(h * 60)); }); $$('[data-aside]').forEach(e => { e.textContent = Math.abs(clock.shift) > .02 ? 'if you ask the sun.' : aside(Math.floor(h)); }); }
  const s = Math.floor(msLeft() / 1000), v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; $$('[data-left]').forEach((e, i) => { const x = i ? String(v[i % 4]).padStart(2, '0') : String(v[0]); if (e.textContent !== x) e.textContent = x; });
}
paintClock(); setInterval(paintClock, 250);
for (const el of $$('[data-time]')) { // drag the time and the sun follows
  let x0 = 0, s0 = 0; el.addEventListener('pointerdown', e => { clock.held = true; x0 = e.clientX; s0 = clock.shift; el.setPointerCapture(e.pointerId); body.classList.add('scrub'); e.preventDefault(); });
  el.addEventListener('pointermove', e => { if (clock.held && el.hasPointerCapture(e.pointerId)) { clock.shift = s0 + (e.clientX - x0) / (small ? 22 : 38); paintClock(); } });
  const up = () => { clock.held = false; body.classList.remove('scrub'); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('keydown', e => { const d = { ArrowLeft: -.5, ArrowRight: .5 }[e.key]; if (d) { clock.shift += d; clock.until = performance.now() + 4000; paintClock(); e.preventDefault(); e.stopPropagation(); } });
}

// ---------------------------------------------------------------- name
const say = $('#say'), voice = new Audio('assets/name-pronounce.mp3'); voice.preload = 'none';
say.addEventListener('click', () => { if (!voice.paused) { voice.pause(); voice.currentTime = 0; return; } voice.play().catch(() => { }); });
voice.addEventListener('play', () => say.querySelector('span').textContent = 'playing'); for (const e of ['pause', 'ended']) voice.addEventListener(e, () => say.querySelector('span').textContent = 'hear it');

function plain(on) { if (on) { clock.shift = 0; paintClock(); } body.classList.toggle('plain', on); body.classList.toggle('live', !on); body.classList.remove('wait'); clearTimeout(window.__late); }
$('#read').addEventListener('click', () => { running = false; tableOpen(false); plain(true); scrollTo(0, 0); }); $('#back').addEventListener('click', () => { if (world) { plain(false); running = true; last = 0; scrollTo(0, 0); requestAnimationFrame(frame); } else location.reload(); });

let world, stops, running = false, last = 0;
try { world = new World($('#sand'), { reduced, small }); } catch (e) { console.info('Plain page:', e.message); }
if (!world) plain(true); else boot();

function boot() {
  stops = makeStops(world); plain(false);
  const names = stops.map(s => s.id), sections = names.map(n => document.getElementById(n)); const T = world.tide;
  let cur = 0, mode = 'idle', mt = 0, from = 0, to = 0, next = null, clean = false, idleU = .34, camA = null, camB = null, camT = 1, drawn = 0, lastInput = -99, rub = 0, zoom = 0, zoomGoal = 0, apex = 5.4, star = [0, 0], shakeT = 0, pull = null, birdT = 14, pressT = 0, parx = 0, pary = 0, now = 0, ready = false;
  const cache = new Map(), S = () => stops[cur];

  // -------------------------------------------------------- building a stop
  const fonts = ['400 20px "Playpen Sans"', '500 20px "Baloo 2"'];
  async function load(i, fresh) {
    const s = stops[i]; if (cache.has(i) && !fresh) return cache.get(i);
    if (s.id === 'bengaluru-112') await Promise.all(LANGS.map(l => document.fonts.load(`500 20px ${l[2]}`, l[0]).catch(() => { })));
    const { canvas, o } = await s.plan(s), k = { target: world.build(canvas, { ...o }) };
    if (s.make && !s.obj) s.obj = s.make();
    if (s.pig && !s.pigT) { const im = await new Promise((ok, no) => { const a = new Image(); a.onload = () => ok(a); a.onerror = no; a.src = s.pig; }); const [x, y, w, h] = s.crop, c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, x, y, w, h, 0, 0, w, h); s.pigT = world.upload(c, false, true); }
    const old = cache.get(i); if (old && old.target !== world.target) world.free(old.target); cache.set(i, k); if (old && old.target === world.target) { world.free(old.target); world.target = k.target; }
    for (const [j, c] of cache) if (j !== i && j !== cur && j !== next && Math.abs(j - cur) > 1) { if (c.target !== world.target) { world.free(c.target); cache.delete(j); } } return k;
  }
  function install(i) { // swap what the beach is about to show; only ever called under water
    cur = i; const s = S(), o = world.o, k = cache.get(i); world.target = k.target; o.refill = s.refill || 0; o.sea = s.sea || 90; o.canal = s.canal || 0; o.flecks = null; o.press = null; o.shakeT = 0; o.shake = 0;
    if (s.obj) { o.hasObj = 1; world.obj = s.obj.tex; world.objM = s.obj.mat; o.objRect = s.obj.rect; o.lock = s.obj.lock ? [s.obj.lock[0], s.obj.lock[1], s.obj.lock[2], s.obj.lock[3]] : null; } else o.hasObj = 0;
    world.pig = s.pigT || null; o.pig = s.pigT ? 1 : 0; o.pigRect = s.pigRect; o.sift = s.sift ? 0 : 1; o.macro = s.id === 'grain' ? 1 : 0; zoom = zoomGoal = 0; drawn = 0; if (s.piles) { const c = [Math.floor((s.piles[0][0] + .11) / .05), Math.floor((s.piles[0][1] + .07) / .05)]; o.star = c; star = c.map(v => (v + .5) * .05); } s.t = 0; s.enter && s.enter();
  }
  const pose = i => { const p = stops[i].pose, asp = innerWidth / innerHeight; return { d: p[0] * Math.max(1, (world.portrait ? .462 : 1.52) / asp), p: p[1], x: p[2], y: p[3], f: p[4], z: 0 }; };
  const mixPose = (a, b, t) => ({ d: Math.exp(mix(Math.log(a.d), Math.log(b.d), t)), p: mix(a.p, b.p, t), x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), f: mix(a.f, b.f, t), z: mix(a.z, b.z, t) });
  function aim() {
    let q = camB ? mixPose(camA, camB, smooth(0, 1, camT)) : pose(cur); const s = S();
    if (s.id === 'grain' && zoom > 0) { const z = smooth(0, 1, zoom), e = 1 - Math.pow(1 - clamp(zoom * 1.7, 0, 1), 3); q = { d: Math.exp(mix(Math.log(q.d), Math.log(world.portrait ? .25 : .135), zoom)), p: mix(q.p, 64, z), x: mix(q.x, star[0], e), y: mix(q.y, star[1], e), f: q.f, z: (apex + .02) * e }; }
    const dr = reduced ? 0 : 1, br = Math.sin(now * .23) * .5 * dr, r = q.p * Math.PI / 180 + (pary * .018 + br * .012) * dr, a = (parx * .035 + Math.sin(now * .17) * .012) * dr * (1 - zoom * .7);
    const t = [q.x, q.y, q.z]; world.cam = { tgt: t, eye: [t[0] - Math.sin(a) * Math.cos(r) * q.d, t[1] - Math.cos(a) * Math.cos(r) * q.d, t[2] + Math.sin(r) * q.d], fov: q.f, focus: q.d, aper: (s.aper || 0) * (1 + 1.6 * zoom) };
  }

  // -------------------------------------------------------- the tide
  const endY = () => -world.patch[1] * .5 - 62;
  const ui = i => { sections.forEach((s, j) => { const on = j === i; s.classList.toggle('on', on); s.toggleAttribute('inert', !on); }); $$('#table [data-go]').forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false')); $$('#gauge [data-go]').forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false')); body.dataset.stop = i < 0 ? '' : names[i]; $('#next').hidden = i === names.length - 1; $('#prev').hidden = i <= 0; if (i >= 0) history.replaceState(null, '', i ? '#' + names[i] : location.pathname + location.search); };
  async function travel(i, wipe) {
    if (i < 0 || i >= stops.length || !ready) return; if (i === cur && !wipe && mode === 'idle') return; if (reduced && !wipe) return fade(i);
    if (mode === 'rise') { next = i; load(i); return; }
    next = i; clean = !!wipe; pull = null; zoomGoal = 0; if (!wipe) { ui(-1); body.classList.add('sea'); }
    camA = camB && camT < 1 ? mixPose(camA, camB, smooth(0, 1, camT)) : pose(cur); camB = wipe ? pose(cur) : pose(i); camT = 0; if (!wipe) load(i);
    mode = 'rise'; mt = 0; from = T.front; to = endY(); $('#hint').classList.remove('on');
  }
  async function fade(i) { next = i; body.classList.add('dip'); ui(-1); await load(i); await new Promise(r => setTimeout(r, 260)); jump(i); body.classList.remove('dip'); }
  function jump(i) { install(i); camB = null; camT = 1; next = null; Object.assign(T, { front: -400, emerge: 1, sweep: 60, bore: 0 }); world.step(1); world.step(1); T.front = S().rest + S().swing; T.sweep = 7; for (let k = 0; k < 5; k++) world.step(1); mode = 'idle'; idleU = S().id === 'ps' ? .85 : .35; body.classList.remove('sea'); ui(i); T.foam = .62; T.stretch = 1.2; world.o.sift = 1; if (S().id === 'grain') apex = world.heightAt(...star); }
  function tide(dt) {
    mt += dt; T.phase += dt * .16; let bore = 0, foam = .6, stretch = 1; const s = S();
    if (mode === 'idle') {
      idleU += dt / (reduced ? 26 : 8.6); if (idleU >= 1) idleU -= 1; const up = .27, u = idleU; const w = u < up ? 1 - 2 * (1 - (1 - u / up) ** 2.1) : -1 + 2 * smooth(up, 1, u);
      T.front = s.rest + s.swing * w * (reduced ? .4 : 1); bore = u < up ? (1 - u / up) * .9 : 0; foam = u < up ? .95 : mix(.9, .5, smooth(up, .8, u)); stretch = u < up ? 1 : 1 + .9 * smooth(up, 1, u); T.emerge = 1; T.sweep = 4;
      if (drawn && !s.noClean && now - lastInput > 13) { drawn = 0; travel(cur, true); }
    } else if (mode === 'pull') { T.front += (pull.y - T.front) * (1 - Math.exp(-dt * 9)); bore = .7; foam = 1; T.emerge = 1; }
    else if (mode === 'rise') { const D = 1.5, u = clamp(mt / D, 0, 1); T.front = mix(from, to, 1 - (1 - u) ** 1.75); bore = 1; foam = 1.12; T.emerge = clean ? 1 : 0; T.sweep = 7; if (u >= 1 && (clean || cache.has(next))) { if (!clean) install(next); T.emerge = 1; T.sweep = 11; mode = 'hold'; mt = 0; } }
    else if (mode === 'hold') { foam = 1; bore = .3; if (mt > .34) { mode = 'fall'; mt = 0; from = T.front; to = s.rest + s.swing; } }
    else if (mode === 'fall') { const D = 2.7, u = clamp(mt / D, 0, 1), e = u * u * (3 - 2 * u) * .75 + u * .25; T.front = mix(from, to, e); foam = mix(.95, .55, u); stretch = 1 + 1.1 * u; if (mt > 1.3 && next !== null) { if (!clean) { body.classList.remove('sea'); ui(cur); } next = null; } if (u >= 1) { mode = 'idle'; idleU = 0; clean = false; if (s.id === 'grain') apex = world.heightAt(...star); setTimeout(() => load(Math.min(cur + 1, stops.length - 1)), 500); } }
    const k = 1 - Math.exp(-dt * 5); T.bore += (bore - T.bore) * k; T.foam += (foam - T.foam) * k; T.stretch += (stretch - T.stretch) * k; camT = Math.min(1, camT + dt / 3.1);
    if (s.sift && T.front > -world.patch[1] * .2) world.o.sift = Math.min(1, world.o.sift + dt * .42);
  }

  // -------------------------------------------------------- things that happen at a stop
  const press = (x, y, r, rate, t) => { world.o.press = [x, y, r, rate]; pressT = t; };
  const rebuild = () => load(cur, true); const act = {};
  act.stamp = async (x, y) => { const s = S(), n = s.stamps.length; if (n > 13) s.stamps.shift(); const st = { x, y: -y, r: (Math.random() - .5) * .5, w: 17 + Math.random() * 5, k: n % 6, s: Math.random() * 1e6 | 0 }; s.stamps.push(st); s.count = (s.count || 0) + 1; await rebuild(); press(x, y, st.w * .72, 13, .7); sound.hit('thud'); $('#made').textContent = s.count === 1 ? 'You’ve made 1. Users have made 10M+.' : `You’ve made ${s.count}. Users have made 10M+.`; };
  act.lang = async () => { const s = S(); if (s.busy) return; s.busy = true; s.lang = (s.lang + 1) % LANGS.length; s.t = 0; $$('#langs span').forEach((e, i) => e.classList.toggle('on', i === s.lang)); await rebuild(); world.o.shakeT = reduced ? 0 : 1; press(0, 0, 400, reduced ? 60 : 3.4, 1.9); sound.hit('tone', 150 + s.lang * 38); setTimeout(() => s.busy = false, 500); };
  act.lid = async () => { const s = S(); s.closed = !s.closed; $('#lid').textContent = s.closed ? 'Open the laptop' : 'Close the laptop'; device('macbook'); await rebuild(); const [x, y] = s.mach.laptop; press(x, -y - 3, 37, 9, .9); sound.hit('thud'); };
  act.rattle = () => { shakeT = .7; sound.hit('clank'); $('#shut').classList.add('on'); };
  act.reel = async () => { const s = S(); s.seed++; await rebuild(); };
  function device(id) { $$('#devices button').forEach(b => b.setAttribute('aria-pressed', b.dataset.device === id)); $$('#notes p').forEach(p => p.classList.toggle('on', p.dataset.note === id)); }
  function tap(x, y) {
    const s = S(); if (s.id === 'slidesgpt') return act.stamp(x, y); if (s.id === 'bengaluru-112') return act.lang();
    if (s.id === 'indian-government') { const [rx, ry, w, h] = s.obj.rect; if (Math.abs(x - rx) < w / 2 && Math.abs(y - ry) < h / 2) act.rattle(); return; }
    if (s.id === 'machines') { const near = Object.entries(s.mach).map(([k, [a, b]]) => [k, Math.hypot(x - a, y + b)]).sort((a, b) => a[1] - b[1])[0]; const id = { laptop: 'macbook', work: 'workstation', pi: 'pi', rack: 'hetzner', phone: 'iphone', ipad: 'ipad' }[near[0]]; if (near[1] < 26) { if (id === 'macbook') act.lid(); else { device(id); press(s.mach[near[0]][0], -s.mach[near[0]][1], 12, 5, .4); sound.hit('thud'); } } }
  }
  function tick(dt) {
    const s = S(), o = world.o; s.t = (s.t || 0) + dt; if (pressT > 0 && (pressT -= dt) <= 0) { o.press = null; } if (o.shakeT > 0) o.shakeT = Math.max(0, o.shakeT - dt * 1.1);
    shakeT = Math.max(0, shakeT - dt); o.shake = shakeT ? Math.sin(shakeT * 46) * .11 * shakeT / .7 : 0;
    if (s.id === 'viral-video-pipeline' && !reduced && mode === 'idle') { // a rake nobody is holding
      const t = s.track, L = 9.5, u = s.t % (L + 4.5); if (u < dt * 1.5 && s.t > 1) act.reel(); if (u > .3 && u < L) { const x = t.x - 3 + (t.w + 6) * (u - .3) / (L - .3), y0 = -(t.y[0] - t.h[0] / 2 - 1.5), y1 = -(t.y[3] + t.h[3] / 2 + 1.5); const px = s.px ?? x; if (x > px) for (const k of [0, .5]) world.brushes.push({ seg: [mix(px, x, k), y0, mix(px, x, k + .5), y1], par: [.62, .7, 0, 1] }); s.px = x; o.press = [x - 5.6, 0, -4.6, 7]; pressT = .1; } else { s.px = undefined; if (u > L + .2 && u < L + 1.8) { o.press = [t.out[0], -t.out[1], 27, 4]; pressT = .1; } } }
    if (s.id === 'bengaluru-112' && !reduced && mode === 'idle' && s.t > 6.5) act.lang();
    if (s.id === 'machines') { const F = s.fl ||= new Float32Array(72), n = 5; let k = 0; s.canals.forEach((c, ci) => { s.len ||= []; const seg = s.len[ci] ||= c.slice(1).map((p, i) => Math.hypot(p[0] - c[i][0], p[1] - c[i][1])), tot = seg.reduce((a, b) => a + b); for (let i = 0; i < n; i++) { let d = ((s.t * (reduced ? 0 : 6.5) + i * tot / n + ci * 3) % tot), j = 0; while (j < seg.length - 1 && d > seg[j]) d -= seg[j++]; const t = d / seg[j]; F[k * 3] = mix(c[j][0], c[j + 1][0], t) + Math.sin(i * 3 + s.t) * .25; F[k * 3 + 1] = -mix(c[j][1], c[j + 1][1], t); F[k * 3 + 2] = i * 1.7 + ci; k++; } }); o.flecks = F; o.fleckN = k; }
    if (s.id === 'grain') { zoom += (zoomGoal - zoom) * (1 - Math.exp(-dt * (reduced ? 30 : 2.6))); if (Math.abs(zoomGoal - zoom) < .0008) zoom = zoomGoal; grainUI(); }
    if (world.light.night > .3) world.bird[0] = 999; else if (!reduced && (birdT -= dt) < 0 && mode === 'idle' && zoom < .02) { const b = world.bird, a = -.5 + Math.random() * .5; if (b[0] > 900) { world.bird = [-95, -10 + Math.random() * 30, a, 0]; } else { b[0] += Math.cos(a * 0 + b[2]) * 62 * dt; b[1] += -Math.sin(b[2]) * 40 * dt; b[3] = Math.sin(now * 6) * (Math.sin(now * .9) > .2 ? .55 : .1) + .1; if (b[0] > 100) { world.bird = [999, 999, 0, 0]; birdT = 22 + Math.random() * 20; } } }
  }
  let said = ''; const labels = $$('.pile');
  function grainUI() {
    const s = S(), c = world.cam, H = 2 * world.dist * Math.tan(c.fov / 2), area = H * H * innerWidth / innerHeight / .85, n = area * 400; const r = n > 20 ? Number(n.toPrecision(2)) : Math.max(1, Math.round(n)); let t = '';
    if (zoom > .985) t = 'That one in the middle is one person.'; else if (zoom > .06) t = `About ${r.toLocaleString('en-US')} people in view.`; if (t !== said) { said = t; $('#count').textContent = t; sections[cur].classList.toggle('deep', !!t); }
    $('#zoom').textContent = zoomGoal > .5 ? 'Back up to the beach' : 'Go down to one grain';
    labels.forEach((l, i) => { const p = s.piles[i], q = world.project([p[0], p[1] - p[2] * .55 - (i ? 2.2 : 3.2), 0]); l.style.transform = `translate(${(q[0] * innerWidth).toFixed(1)}px,${(q[1] * innerHeight).toFixed(1)}px) translate(-50%,0)`; l.style.opacity = clamp(1 - zoom * 9, 0, 1); l.style.pointerEvents = zoom > .05 ? 'none' : ''; });
  }

  // -------------------------------------------------------- hands
  const canvas = world.canvas, ptr = new Map(); let pinch = 0;
  const at = e => world.pick(e.clientX / innerWidth, e.clientY / innerHeight, S().id === 'grain' ? 0 : 0);
  canvas.addEventListener('pointerdown', e => {
    if (!world.IVP) return; canvas.setPointerCapture(e.pointerId); const p = at(e); lastInput = now; $('#hint').classList.remove('on');
    if (mode === 'idle' && ptr.size === 0 && (!p || p[1] > T.front - 1)) { pull = { id: e.pointerId, y: T.front, p0: e.clientY, f0: T.front }; mode = 'pull'; body.classList.add('pulling'); return; }
    ptr.set(e.pointerId, { a: p, q: [], x: e.clientX, y: e.clientY, t: performance.now(), moved: false, sx: e.clientX, sy: e.clientY }); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  canvas.addEventListener('pointermove', e => {
    parx = e.clientX / innerWidth * 2 - 1; pary = e.clientY / innerHeight * 2 - 1;
    if (pull && pull.id === e.pointerId) { const p = at(e), base = world.pick(e.clientX / innerWidth, pull.p0 / innerHeight); pull.y = Math.min(pull.f0 + 6, p && base ? pull.f0 + (p[1] - base[1]) : pull.f0 - (e.clientY - pull.p0) * .16); return; }
    const q = ptr.get(e.pointerId); if (!q) { if (e.pointerType === 'mouse') { const p = at(e); canvas.style.cursor = !p || p[1] > T.front - 1 ? 'grab' : ''; } return; }
    q.x = e.clientX; q.y = e.clientY; if (Math.hypot(q.x - q.sx, q.y - q.sy) > 7) q.moved = true;
    if (S().id === 'grain' && ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoomGoal = clamp(zoomGoal + Math.log(d / pinch) * .22, 0, 1); pinch = d; q.a = null; return; }
    if (q.moved) { const p = at(e); if (p) q.q.push(p); }
  });
  const lift = e => {
    if (pull && pull.id === e.pointerId) { const d = pull.f0 - pull.y, moved = Math.abs(e.clientY - pull.p0) > 6; pull = null; body.classList.remove('pulling'); mode = 'idle'; if (moved && d > world.patch[1] * .17) travel(cur + 1 < stops.length ? cur + 1 : 0); else { mode = 'fall'; mt = 1.4; from = T.front; to = S().rest + S().swing; next = null; const u = clamp(mt / 2.7, 0, 1), k = u * u * (3 - 2 * u) * .75 + u * .25; from = (T.front - to * k) / (1 - k); } return; }
    const q = ptr.get(e.pointerId); if (!q) return; ptr.delete(e.pointerId); lastInput = now; stroke(q, 12); if (!q.moved && q.a && performance.now() - q.t < 450 && e.type === 'pointerup') { tap(...q.a); if (!S().hand && !['slidesgpt', 'bengaluru-112', 'machines'].includes(S().id)) brush(q.a, q.a); }
  };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  function brush(a, b) {
    const s = S(), e = world.cam.eye, d = Math.hypot(b[0] - e[0], b[1] - e[1], e[2]); let r = clamp(d * .0115, .12, 1.9); if (s.pig) r *= 1.5; if (s.id === 'june-2027') r *= 1.8;
    if (s.hand) r = d * .046; world.brushes.push({ seg: [...a, ...b], par: s.hand ? [r, 1.05, 1, 1] : [r, Math.min(r * 1.25, 1.7), 0, 1] }); drawn++; world.touch = [b[0], b[1], 1];
  }
  function stroke(q, budget) { // fold a burst of pointer samples into a few segments
    if (!q.q.length || !q.a) return 0; let len = 0; const n = Math.max(1, Math.ceil(q.q.length / budget)), end = q.q.length - 1; for (let i = 0; i <= end; i++) if ((end - i) % n === 0) { const p = q.q[i]; len += Math.hypot(p[0] - q.a[0], p[1] - q.a[1]); brush(q.a, p); q.a = p; } q.q.length = 0; lastInput = now; return len;
  }
  function hands(dt) {
    let moved = 0; for (const q of ptr.values()) moved += stroke(q, ptr.size > 2 ? 1 : 2);
    rub += (clamp(moved / Math.max(dt, .008) / 90, 0, 1) - rub) * .35; world.touch[2] = Math.max(0, world.touch[2] - dt * 1.3);
  }

  // -------------------------------------------------------- scroll, keys, buttons
  let acc = 0, quiet = 0, armed = true;
  addEventListener('wheel', e => { if (!running || tableIs()) return; e.preventDefault(); const t = performance.now(), d = clamp(e.deltaY * (e.deltaMode ? 30 : 1), -140, 140); if (t - quiet > 170) { armed = true; acc = 0; } quiet = t;
    if (S().id === 'grain' && mode === 'idle') { const g = zoomGoal + d * .00075; if (g > 0 && g < 1 || (d > 0 ? zoomGoal < 1 : zoomGoal > 0)) { zoomGoal = clamp(g, 0, 1); armed = false; return; } }
    if (!armed) return; acc += d; if (Math.abs(acc) > 70 && mode !== 'rise') { armed = false; travel(cur + Math.sign(acc)); acc = 0; } }, { passive: false });
  addEventListener('keydown', e => { if (!running || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'Escape') return tableOpen(false); const on = e.target.closest && e.target.closest('button,a,[role=slider]'); if (tableIs() || (on && (e.key === ' ' || e.key === 'Enter'))) return; const g = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (e.key === 'Home') travel(0); else if (e.key === 'End') travel(stops.length - 1); else if (g) { e.preventDefault(); travel((next ?? cur) + g); } });
  $('#next').addEventListener('click', () => travel((next ?? cur) + 1)); $('#prev').addEventListener('click', () => travel((next ?? cur) - 1));
  document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b && running) { e.preventDefault(); tableOpen(false); travel(names.indexOf(b.dataset.go)); } });
  $('#zoom').addEventListener('click', () => { zoomGoal = zoomGoal > .5 ? 0 : 1; }); $('#lid').addEventListener('click', () => act.lid()); $$('#devices button').forEach(b => b.addEventListener('click', () => device(b.dataset.device)));
  $('#lang').addEventListener('click', () => act.lang()); $('#stamp').addEventListener('click', () => { const w = world.portrait ? 26 : 46; act.stamp((Math.random() - .5) * 2 * w, (Math.random() - .35) * 40); }); $('#knock').addEventListener('click', () => act.rattle());
  $('#sound').addEventListener('click', () => { const on = !sound.on; on ? sound.start() : sound.stop(); $('#sound').setAttribute('aria-pressed', on); $('#sound span').textContent = on ? 'Sound on' : 'Sound off'; });
  $('#tide').addEventListener('click', () => tableOpen(!tableIs()));

  // -------------------------------------------------------- frame
  let slow = 0, fast = 0, warm = 0, held = false;
  function sim(dt) { now += dt; world.time += dt; if (!clock.held && clock.shift && !(clock.until > performance.now())) { clock.shift *= Math.exp(-dt * 2.6); if (Math.abs(clock.shift) < .01) clock.shift = 0; paintClock(); } world.light = lightAt(clock.fixed ?? hourNow(), ist().day); hands(dt); tide(dt); tick(dt); world.step(dt); }
  frame = t => {
    if (!running) return; requestAnimationFrame(frame); if (document.hidden || held) { last = 0; return; } const raw = last ? (t - last) / 1000 : 1 / 60; last = t; const dt = clamp(raw, .004, .05); sim(dt); aim(); world.render();
    sound.frame({ bore: T.bore, cover: clamp((world.o.sea - T.front) / 150, 0, 1), foam: T.foam, rub, macro: zoom });
    if (++warm > 40) { if (raw > .024) slow++; else fast++; if (slow + fast >= 45) { if (slow > 28 && world.scale > .5) { world.scale = Math.max(.5, world.scale * .82); world.resize(); } slow = fast = 0; } }
  };
  addEventListener('resize', () => { const p = innerWidth < innerHeight * .9; if (p !== world.portrait) { location.reload(); return; } world.resize(); }); document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden && sound.ctx) sound.ctx.suspend(); else if (sound.on) sound.ctx.resume(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; plain(true); });

  window.__world = { names, goto: async n => { const i = names.indexOf(n); if (i < 0) return false; await load(i); jump(i); aim(); return true; }, travel: n => travel(names.indexOf(n)), advance(sec, dt = .04) { for (let t = 0; t < sec; t += dt) sim(dt); aim(); }, hour: h => { clock.fixed = h; }, hold: v => { held = v; body.classList.toggle('held', v); }, async still(n, z = null, extra = 0) { held = true; body.classList.add('held'); if (n) await this.goto(n); if (z !== null) zoom = zoomGoal = z; if (extra) this.advance(extra); sim(.001); aim(); if (S().id === 'grain') { world.camera(); grainUI(); } world.render(); world.gl.finish(); return names[cur]; }, zoom: z => { zoom = zoomGoal = z; }, state: () => ({ cur: names[cur], mode, front: T.front, zoom, scale: world.scale }), world, act, device };
  const start = Math.max(0, names.indexOf(location.hash.slice(1)));
  Promise.race([Promise.all(fonts.map(f => document.fonts.load(f, 'Hi, I’m Pranav.'))), new Promise(r => setTimeout(r, 2500))]).then(() => load(start)).then(() => {
    jump(start); ready = true; running = true; body.classList.add('up'); if (!start && !reduced) { T.front = -40; mode = 'fall'; mt = .9; to = S().rest + S().swing; const u = mt / 2.7, k = u * u * (3 - 2 * u) * .75 + u * .25; from = (T.front - to * k) / (1 - k); world.step(.05); } requestAnimationFrame(frame); setTimeout(() => $('#hint').classList.add('on'), 2200);
  }).catch(e => { console.error(e); plain(true); });
}
function frame() { }
function tableIs() { return $('#table').classList.contains('open'); }
function tableOpen(v) { const t = $('#table'); t.classList.toggle('open', v); t.toggleAttribute('inert', !v); $('#tide').setAttribute('aria-expanded', v); if (v) t.querySelector('[aria-current=true], button').focus(); }
