import { clamp, mix, smooth } from './world.js';

export const HAND = '"Playpen Sans"', ROUND = '"Baloo 2"';
const GRAIN = .05; // cm. Medium beach sand. Every count on this beach uses it.

// True piles: n grains at 62% packing, resting at 33 degrees.
export function pileSize(n) { const v = n * Math.PI / 6 * GRAIN ** 3 / .62, r = Math.cbrt(3 * v / (Math.PI * Math.tan(33 * Math.PI / 180))); return [r, r * Math.tan(33 * Math.PI / 180)]; }

export const LANGS = [
  ['বাংলা', 'Bengali', '"Baloo Da 2"'], ['ગુજરાતી', 'Gujarati', '"Baloo Bhai 2"'], ['ଓଡ଼ିଆ', 'Odia', '"Baloo Bhaina 2"'], ['মণিপুরী', 'Manipuri', '"Baloo Da 2"'], ['कश्मीरी', 'Kashmiri', '"Baloo 2"'],
  ['नेपाली', 'Nepali', '"Baloo 2"'], ['অসমীয়া', 'Assamese', '"Baloo Da 2"'], ['Español', 'Spanish', '"Baloo 2"'], ['Français', 'French', '"Baloo 2"'], ['العربية', 'Arabic', '"Baloo Bhaijaan 2"'],
];
const MODES = [[3, 7], [2, 7], [4, 7], [1, 8], [3, 8], [5, 8], [2, 9], [4, 9], [6, 9], [1, 10]];

const REVEAL = Date.UTC(2027, 4, 31, 18, 30); // 1 June 2027, 00:00 IST
export const msLeft = () => Math.max(0, REVEAL - Date.now());
export const daysLeft = () => Math.ceil(msLeft() / 864e5);

export function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------------------------------------------------------------- pen over a plan canvas, in cm
class Pen {
  constructor(world, maxH) {
    const c = this.canvas = document.createElement('canvas'); [c.width, c.height] = world.sim; const g = this.g = c.getContext('2d'); this.maxH = maxH;
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); const k = c.width / world.patch[0]; g.setTransform(k, 0, 0, c.height / world.patch[1], c.width / 2, c.height / 2);
    g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round'; g.textBaseline = 'alphabetic'; this.dig();
  }
  col(c) { this.g.fillStyle = this.g.strokeStyle = c; return this; }
  dig(v = 1) { this.g.globalCompositeOperation = 'lighter'; return this.col(`rgb(${v * 255 | 0},0,0)`); }
  up(h) { this.g.globalCompositeOperation = 'lighter'; return this.col(`rgb(0,${clamp(h / this.maxH, 0, 1) * 255 | 0},0)`); }
  down(h) { this.g.globalCompositeOperation = 'difference'; return this.col(`rgb(0,${clamp(h / this.maxH, 0, 1) * 255 | 0},0)`); }
  rake(v = 1) { this.g.globalCompositeOperation = 'lighter'; return this.col(`rgb(0,0,${v * 255 | 0})`); }
  at(x, y, rot, f) { this.g.save(); this.g.translate(x, y); this.g.rotate(rot); f(); this.g.restore(); return this; }
  text(s, x, y, size, { font = HAND, weight = 400, align = 'center', sy = 1 } = {}) { const g = this.g; g.save(); g.translate(x, y); g.scale(1, sy); g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.fillText(s, 0, 0); g.restore(); return this; }
  line(pts, w) { const g = this.g; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); return this; }
  curve(pts, w) { const g = this.g; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.lineTo(...pts[pts.length - 1]); g.stroke(); return this; }
  box(x, y, w, h, r = .8) { const g = this.g; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); return this; }
  ring(x, y, r, w, a = 0, b = 6.2832) { const g = this.g; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); return this; }
  disc(x, y, r) { const g = this.g; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); return this; }
  mound(x, y, rad, h, sign = 1) { const g = this.g; g.globalCompositeOperation = sign > 0 ? 'lighter' : 'difference'; const q = g.createRadialGradient(x, y, 0, x, y, rad); for (let i = 0; i <= 16; i++) q.addColorStop(i / 16, `rgb(0,${Math.round(clamp(h / this.maxH, 0, 1) * 255 * (.5 + .5 * Math.cos(Math.PI * i / 16)))},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y, rad, 0, 6.2832); g.fill(); return this; }
  poly(pts) { const g = this.g; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fill(); return this; }
}

// ---------------------------------------------------------------- things pressed into the sand
function slide(p, x, y, w, rot, kind, seed) {
  const h = w * 9 / 16, R = rng(seed + 7), u = w / 22;
  p.at(x, y, rot, () => {
    p.up(1.05).box(-w / 2, -h / 2, w, h, .5 * u); p.down(.5); const L = -w / 2 + 2 * u, T = -h / 2 + 1.7 * u;
    if (kind === 0) { p.box(L, T, 11 * u, 1.5 * u, .5 * u); for (let i = 0; i < 4; i++) { p.disc(L + .5 * u, T + (3.8 + i * 1.9) * u, .42 * u); p.box(L + 1.7 * u, T + (3.4 + i * 1.9) * u, (8 + 8 * R()) * u, .8 * u, .4 * u); } }
    if (kind === 1) { p.box(L, T, 8 * u, 1.3 * u, .5 * u); p.box(L, h / 2 - 2 * u, w - 4 * u, .45 * u, .2 * u); p.up(.75); let b = 1.4; for (let i = 0; i < 6; i++) { b += .3 + R() * 1.2; const bh = Math.min(b, 6.6) * u; p.box(L + (.6 + i * 2.9) * u, h / 2 - 2 * u - bh, 1.9 * u, bh, .2 * u); } }
    if (kind === 2) { const a = .6 + R() * 1.5; p.disc(-4.6 * u, .3 * u, 4 * u); p.up(.75); p.g.beginPath(); p.g.moveTo(-4.4 * u, .1 * u); p.g.arc(-4.4 * u, .1 * u, 3.9 * u, -1.57, -1.57 + a + 1.2); p.g.closePath(); p.g.fill(); p.down(.5); for (let i = 0; i < 4; i++) p.box(2 * u, (-3.6 + i * 2.1) * u, (4 + 3.4 * R()) * u, .85 * u, .4 * u); }
    if (kind === 3) { p.box(L, T, w - 4 * u, h - 3.4 * u, .4 * u); p.up(.62); p.poly([[L + 1 * u, h / 2 - 2.3 * u], [L + 6.4 * u, -1.4 * u], [L + 9.2 * u, 1.4 * u], [L + 12.2 * u, -2.6 * u], [w / 2 - 3 * u, h / 2 - 2.3 * u]]); p.disc(w / 2 - 5 * u, -h / 2 + 4 * u, 1.05 * u); }
    if (kind === 4) { p.box(L, -1.7 * u, 14 * u, 2.2 * u, .6 * u); p.box(L, 1.4 * u, 8.5 * u, .9 * u, .4 * u); }
    if (kind === 5) { p.g.lineWidth = .75 * u; const pts = []; for (let i = 0; i < 7; i++) pts.push([L + i * 2.9 * u, h / 2 - (2.6 + i * .95 + R() * 1.6) * u]); p.line(pts, .8 * u); p.box(L, T, 7 * u, 1.1 * u, .4 * u); }
  });
}
let logo; const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function logoMask(world) { // solid mask in green, so 'difference' sinks it into the slide
  if (logo) return logo; const i = await loadImg('assets/slidesgpt-logo.png'), c = document.createElement('canvas'); c.width = 900; c.height = 242; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 900, 242);
  const d = g.getImageData(0, 0, 900, 242); for (let k = 0; k < d.data.length; k += 4) { const x = (k / 4) % 900, a = d.data[k + 3] / 255, l = d.data[k] / 255; const m = x < 232 ? a * (.30 + .70 * (1 - l)) : a; d.data[k] = 0; d.data[k + 1] = m * 255 * .95 / 3; d.data[k + 2] = 0; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); return logo = c;
}
function shoe(p, x, y, rot, flip) {
  p.at(x, y, rot, () => { const g = p.g; g.scale(flip ? -1 : 1, 1); const path = () => { g.beginPath(); g.moveTo(-1.2, -14); g.bezierCurveTo(3.6, -14.8, 5.6, -10.6, 5.3, -6.4); g.bezierCurveTo(5.1, -2.4, 3.6, .2, 3.7, 3.6); g.bezierCurveTo(3.9, 7, 4.5, 8.6, 3.9, 11); g.bezierCurveTo(3, 14.4, -2.7, 14.4, -3.5, 11); g.bezierCurveTo(-4.1, 7.6, -3.1, 4.6, -3.7, .8); g.bezierCurveTo(-4.4, -3, -5.3, -5.4, -4.9, -8.6); g.bezierCurveTo(-4.6, -11.6, -3.4, -13.6, -1.2, -14); };
    p.dig(.62); path(); g.fill(); g.save(); path(); g.clip(); p.rake(1);
    for (let i = 0; i < 9; i++) p.line([[-6, -12.4 + i * 1.75], [0, -13.6 + i * 1.75], [6, -12.4 + i * 1.75]], .72);
    for (let i = 0; i < 4; i++) p.line([[-6, 7 + i * 1.75], [0, 8.2 + i * 1.75], [6, 7 + i * 1.75]], .72); p.ring(0, 3.6, 1.9, .55); g.restore(); });
}
function chladni(p, x, y, size, [n, m]) {
  const N = 420, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N), P = Math.PI;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + .5) / N, v = (j + .5) / N; const f = Math.cos(n * P * u) * Math.cos(m * P * v) - Math.cos(m * P * u) * Math.cos(n * P * v);
    const gx = Math.hypot(u - .5, v - .5) * 2, k = smooth(1, .955, gx); const w = .062 * Math.sqrt(n * n + m * m) / 6; const r = Math.exp(-((f / (w * 3)) ** 2)); const q = (j * N + i) * 4;
    d.data[q] = 95 * (1 - r) * k; d.data[q + 1] = r * k * 255 * .82 / p.maxH; d.data[q + 3] = 255; }
  g.putImageData(d, 0, 0); p.g.globalCompositeOperation = 'lighter'; p.g.drawImage(c, x - size / 2, y - size / 2, size, size);
}

// ---------------------------------------------------------------- hard things under the sand
function blurF(a, w, h, r, n = 2) { const b = new Float32Array(a.length); for (let k = 0; k < n; k++) { for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * w + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { b[y * w + x] = s / (2 * r + 1); s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { a[y * w + x] = s / (2 * r + 1); s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; } } } return a; }
const cv = (w, h, fill) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = fill; g.fillRect(0, 0, w, h); return [c, g]; };

export function trunk(world) { // a steel trunk, the kind every Indian government office has, padlocked
  const w = 1040, h = 680, k = 20, [c, g] = cv(w, h, '#4c5a50'), [mc, mg] = cv(w, h, 'rgb(0,150,40)'), [hc, hg] = cv(w, h, '#000');
  const H = (v, f) => { hg.fillStyle = hg.strokeStyle = `rgb(${v},${v},${v})`; f(hg); }, C = (col, f) => { g.fillStyle = g.strokeStyle = col; f(g); }, M = (col, f) => { mg.fillStyle = mg.strokeStyle = col; f(mg); };
  const rr = (q, x, y, W, Hh, r) => { q.beginPath(); q.roundRect ? q.roundRect(x, y, W, Hh, r) : q.rect(x, y, W, Hh); };
  const X = 40, Y = 40, W = w - 80, D = h - 80; H(120, q => { rr(q, X, Y, W, D, 26); q.fill(); });
  for (const x of [X + 150, X + 300, X + W - 300, X + W - 150]) { H(146, q => { rr(q, x - 17, Y + 46, 34, D - 92, 17); q.fill(); }); C('#56655a', q => { rr(q, x - 17, Y + 46, 34, D - 92, 17); q.fill(); }); }
  H(138, q => { q.lineWidth = 18; rr(q, X + 10, Y + 10, W - 20, D - 20, 20); q.stroke(); });
  for (const [x, y, a] of [[X, Y, 0], [X + W, Y, 1], [X + W, Y + D, 2], [X, Y + D, 3]]) for (const [q, v] of [[hg, 'rgb(158,158,158)'], [g, '#8d8672'], [mg, 'rgb(0,235,60)']]) { q.save(); q.translate(x, y); q.rotate(a * Math.PI / 2); q.fillStyle = v; q.beginPath(); q.moveTo(-2, -2); q.lineTo(96, -2); q.lineTo(-2, 96); q.closePath(); q.fill(); q.restore(); }
  for (const [x, y] of [[X + 24, Y + 24], [X + W - 24, Y + 24], [X + 24, Y + D - 24], [X + W - 24, Y + D - 24]]) { H(200, q => { q.beginPath(); q.arc(x, y, 9, 0, 7); q.fill(); }); C('#a59c84', q => { q.beginPath(); q.arc(x, y, 9, 0, 7); q.fill(); }); }
  const L = w / 2; // hasp, staple, padlock
  H(165, q => { rr(q, L - 44, h - 262, 88, 226, 12); q.fill(); }); C('#7d7866', q => { rr(q, L - 44, h - 262, 88, 226, 12); q.fill(); }); M('rgb(0,220,60)', q => { rr(q, L - 44, h - 262, 88, 226, 12); q.fill(); });
  for (const y of [h - 238, h - 216]) H(195, q => { q.beginPath(); q.arc(L + (y % 2 ? 0 : -22), y, 8, 0, 7); q.arc(L + 22, y, 8, 0, 7); q.fill(); });
  const ly = h - 218; for (const [f, col] of [[H, 228], [C, '#c2c3c0'], [M, 'rgb(0,255,120)']]) f(col, q => { q.lineWidth = 27; q.lineCap = 'round'; q.beginPath(); q.moveTo(L - 52, ly + 74); q.lineTo(L - 52, ly + 30); q.arc(L, ly + 30, 52, Math.PI, 0); q.lineTo(L + 52, ly + 74); q.stroke(); });
  for (const [f, col] of [[H, 255], [C, '#a8792f'], [M, 'rgb(0,240,160)']]) f(col, q => { rr(q, L - 88, ly + 66, 176, 136, 20); q.fill(); });
  H(238, q => { rr(q, L - 70, ly + 84, 140, 100, 10); q.fill(); }); C('#996b26', q => { rr(q, L - 70, ly + 84, 140, 100, 10); q.fill(); }); C('#120e09', q => { q.beginPath(); q.arc(L, ly + 124, 13, 0, 7); q.fill(); q.fillRect(L - 5, ly + 128, 10, 32); }); H(170, q => { q.beginPath(); q.arc(L, ly + 124, 13, 0, 7); q.fill(); q.fillRect(L - 5, ly + 128, 10, 32); }); M('rgb(0,40,160)', q => { q.beginPath(); q.arc(L, ly + 124, 15, 0, 7); q.fill(); q.fillRect(L - 6, ly + 128, 12, 34); });
  const R = rng(5); for (let i = 0; i < 420; i++) { const x = R() * w, y = R() * h, l = R() * 46; g.strokeStyle = R() < .5 ? 'rgba(20,18,12,.16)' : 'rgba(210,210,190,.10)'; g.lineWidth = .6 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * (R() - .5), y + l * (R() - .5)); g.stroke(); }
  for (let i = 0; i < 80; i++) { const x = R() * w, y = R() < .5 ? R() * h : (R() < .5 ? 44 : h - 44) + (R() - .5) * 26; g.fillStyle = `rgba(96,48,20,${.05 + R() * .16})`; g.beginPath(); g.arc(x, y, 4 + R() * 22, 0, 7); g.fill(); }
  const px = hg.getImageData(0, 0, w, h).data, f = new Float32Array(w * h); for (let i = 0; i < f.length; i++) f[i] = px[i * 4] ? (px[i * 4] / 255) * 4.2 - .9 : -9; const soft = blurF(Float32Array.from(f, v => Math.max(v, -.9)), w, h, 3, 2); for (let i = 0; i < f.length; i++) if (f[i] > -8) f[i] = soft[i];
  return { tex: world.objTex(c, f), mat: world.upload(mc, true), rect: [0, 0, w / k, h / k], lock: [0, -(ly + 118 - h / 2) / k, 5.4, 6.6, 4.6] };
}
export function hull(world, show) { // something large and smooth. It comes up a little every day.
  const n = 640, size = 62, Rs = 34, cap = .7 + 6.4 * show, [c, g] = cv(n, n, '#4a423a'), [mc] = cv(n, n, 'rgb(0,215,40)'), f = new Float32Array(n * n);
  g.strokeStyle = '#1a1612'; for (const r of [96, 210]) { g.lineWidth = 3; g.beginPath(); g.arc(n / 2, n / 2, r, 0, 7); g.stroke(); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2, y - n / 2) * size / n, pr = r * n / size; f[y * n + x] = r < Rs * .9 ? Math.sqrt(Rs * Rs - r * r) - Rs + cap - (Math.abs(pr - 96) < 2.4 || Math.abs(pr - 210) < 2.4 ? .09 : 0) : -9; }
  return { tex: world.objTex(c, f), mat: world.upload(mc, true), rect: [0, 0, size, size] };
}

// ---------------------------------------------------------------- the stops
// pose: [distance, pitch in degrees, target x, target y, fov]; l landscape, p portrait. Plans use y down.
export function makeStops(world) {
  const P = world.portrait, pick = (l, p) => P ? p : l;
  const plan = (o, f) => async (st) => { const p = new Pen(world, o.maxH || 3); await f(p, st); return { canvas: p.canvas, o }; };
  const [r5, h5] = pileSize(5e6), [r3, h3] = pileSize(3e5), [r2, h2] = pileSize(2e4);
  const piles = pick([[-7.5, 1, r5, h5], [9.6, -1.6, r3, h3], [18.6, -3, r2, h2]], [[-1, 7.5, r5, h5], [-5.6, -10.6, r3, h3], [6.8, -10.8, r2, h2]]);
  const D = daysLeft(), show = clamp(1 - D / 420, 0, 1) ** 1.7;
  const langAt = pick([21, -6.5, 54], [0, -28, 52]);
  const mach = pick(
    { laptop: [-39, -12], work: [-3, -19], pi: [6, 13], rack: [39, -13], phone: [24, 21], ipad: [42, 20] },
    { laptop: [-10, -33], work: [-23, 4], pi: [0, 26], rack: [22, 7], phone: [27, -33], ipad: [-24, 29] });
  const canals = pick(
    [[[-21, -14], [-17, -17], [-13, -18]], [[-21, -5], [-12, -2], [-4, 3], [2, 9]], [[-21, -9], [-12, 0], [8, 1.5], [15, -2], [22, -6]]],
    [[[-14, -14], [-17, -12], [-22, -8]], [[-8, -14], [-5, 0], [-1, 10], [0, 20]], [[-3, -14], [3, -10], [8, -8], [11, -4]]]);

  const S = [
    { id: 'hello', pose: pick([128, 18.5, 0, 14, .84], [163, 24, 0, 15, .98]), rest: pick(41, 50), swing: 7, sea: pick(100, 104),
      plan: plan({ depth: 1.5, rim: 1.7 }, p => { if (P) p.text('Hi, I’m', -2, -14, 16, { sy: 1.6 }).text('Pranav.', 0, 13, 16, { sy: 1.6 }); else p.text('Hi, I’m Pranav.', 0, 13, 16.8, { sy: 1.95 }); }) },

    { id: 'grain', pose: pick([45, 47, 3.5, -2.2, .72], [72, 52, 0, -5.5, .72]), rest: pick(24, 30), swing: 3, aper: .9, noClean: true,
      plan: plan({ depth: .5, rim: .7, piles, rough: .45, small: .18, wide: .5 }, p => {}), piles },

    { id: 'june-2027', pose: pick([94, 58, 0, -5, .72], [196, 64, 0, -21, .72]), rest: pick(37, 50), swing: 5, refill: .42, noClean: true,
      make: () => { const o = hull(world, show); o.rect[0] = pick(27, 5); o.rect[1] = pick(6, 26); return o; },
      plan: plan({ depth: .8, rim: 1.2, small: .2, wide: .7, rough: .35 }, p => { const [hx, hy] = pick([27, -6], [5, -26]); p.mound(hx - 9, hy + 9, 25, 2.9).mound(hx - 20, hy + 3, 14, .9);
        const R = rng(11), cols = pick(9, 9), x0 = pick(-52, -31), y0 = pick(-17, -2), dx = pick(6.9, 7.3), dy = pick(8.6, 8.4); p.g.lineCap = 'round';
        for (let i = 0; i < D; i++) { const gI = i / 5 | 0, k = i % 5, x = x0 + (gI % cols) * dx, y = y0 + (gI / cols | 0) * dy; const j = () => (R() - .5) * .4; p.dig(1); if (k < 4) p.line([[x + k * 1.12 + j(), y - 2.7 + j()], [x + k * 1.12 + j(), y + 2.7 + j()]], .5); else p.line([[x - .9 + j(), y + 1.9 + j()], [x + 4.2 + j(), y - 1.9 + j()]], .5); } }) },

    { id: 'slidesgpt', pose: pick([98, 62, 0, -4, .72], [198, 66, 0, -19, .72]), rest: pick(41, 52), swing: 5, stamps: [], noClean: true,
      plan: plan({ depth: .9, rough: .3, small: .3, wide: .9, maxH: 3 }, async (p, st) => { const L = await logoMask(world);
        const spots = pick([[-41, -21, 23, -.12, 1], [-47, 1, 20, .09, 0], [41, -22, 24, .10, 2], [46, .5, 21, -.10, 5], [35, 20, 23, .06, 3], [8, 22, 19, -.05, 1], [-15, 23, 18, .13, 4]], [[-20, -32, 25, -.09, 1], [15, -33, 24, .08, 2], [-19, 10, 25, .07, 3], [16, 12, 24, -.08, 5], [-1, 30, 22, .05, 0]]);
        for (const [i, s] of spots.entries()) slide(p, ...s, i + 3); const w = pick(46, 48), h = w * 9 / 16, cy = pick(-6, -11);
        p.at(0, cy, -.015, () => { p.g.globalCompositeOperation = 'source-over'; p.col('#000').box(-w / 2 - 1.2, -h / 2 - 1.2, w + 2.4, h + 2.4, 1.2); p.up(1.7).box(-w / 2, -h / 2, w, h, 1); p.g.globalCompositeOperation = 'difference'; p.g.drawImage(L, -w * .39, -w * .39 * 242 / 900, w * .78, w * .78 * 242 / 900); });
        for (const s of st.stamps) { p.at(s.x, s.y, s.r, () => { p.g.globalCompositeOperation = 'source-over'; p.col('#000').box(-s.w / 2 - .6, -s.w * 9 / 32 - .6, s.w + 1.2, s.w * 9 / 16 + 1.2, .6); }); slide(p, s.x, s.y, s.w, s.r, s.k, s.s); } }) },

    { id: 'indian-government', pose: pick([84, 63, 0, -5, .72], [166, 66, 0, -16, .72]), rest: pick(37, 44), swing: 4, hand: true, noClean: true,
      make: () => { const o = trunk(world); const s = pick(1, 1); o.rect[1] = pick(2, 6); o.lock[1] += o.rect[1]; return o; },
      plan: plan({ depth: .5, rim: .6, rough: 1.4, small: 1.3, wide: 3.4, soft: 1 }, p => { const cy = pick(-2, -6), g = p.g; p.up(2.5).box(-26, cy - 17, 52, 34, 7);
        p.mound(-20, cy - 12, 12, 1.9, -1).mound(0, cy + 8.4, 11, 1.25, -1).mound(21, cy + 13, 8, 1, -1); }) },

    { id: 'bengaluru-112', pose: pick([96, 64, 0, -3, .72], [186, 66, 0, -14, .72]), rest: pick(40, 62), swing: 3, lang: 0, noClean: true,
      plan: plan({ depth: 1.05, rim: 1.2, rough: .35, small: .3, wide: .9, maxH: 1.6 }, (p, st) => { const [x, y, s] = langAt, L = LANGS[st.lang]; chladni(p, x, y, s, MODES[st.lang]); p.ring(x, y, s / 2 + .8, .7);
        if (P) { p.text('112', 0, 15, 17, { font: ROUND, weight: 500 }); p.text(L[0], 0, 29, 11, { font: L[2], weight: 500 }); } else { p.text('112', -36, -8, 27, { font: ROUND, weight: 500 }); p.text(L[0], -36, 9.5, 12.5, { font: L[2], weight: 500 }); } }) },

    { id: 'mirzapur-s3', pose: pick([57, 66, -4.5, 1, .72], [122, 68, 0, -9, .72]), rest: pick(25, 37), swing: 2.5, pig: 'assets/mirzapur-s3.jpg', crop: [213, 0, 324, 375], pigRect: pick([8, 3.4, 25.45, 29.45], [0, 3, 25.45, 29.45]), sift: true,
      plan: plan({ depth: .85, rim: 1.2, small: .3, wide: .85, rough: .8 }, p => { const [x, y] = pick([8, -3.4], [0, -3]); p.dig(.22).box(x - 13.6, y - 15.6, 27.2, 31.2, .6); if (P) p.dig().text('300K+', 0, -22.6, 9); else p.dig().text('300K+', -22.6, -5, 8.6); }) },

    { id: 'join-the-copverse', pose: pick([74, 60, -2, -2, .72], [168, 64, 0, -17, .72]), rest: pick(33, 41), swing: 3.5, pig: 'assets/copverse.jpg', crop: [0, 0, 750, 375], pigRect: pick([-7, 4, 10, 5], [-9, 9, 10, 5]), sift: true,
      plan: plan({ depth: 1.35, rim: 1.4, small: .32, wide: .9, rough: .5 }, p => { const [x, y] = pick([-7, -4], [-9, -9]); p.dig(.12).box(x - 5.5, y - 3, 11, 6, .3); if (P) { shoe(p, 13, 14, .22, false); shoe(p, 21, -22, .22, true); p.dig(.8).text('20K', -14, 8, 11); } else { shoe(p, 14, 12, .5, false); shoe(p, 36, -12, .5, true); shoe(p, 56, -37, .5, false); p.dig(.8).text('20K', -29, 0, 12); } }) },

    { id: 'viral-video-pipeline', pose: pick([98, 62, 0, -3, .72], [200, 66, 0, -21, .72]), rest: pick(41, 54), swing: 4, seed: 1, noClean: true,
      track: pick({ x: -52, w: 68, y: [-23, -11, 1, 12], h: [7.6, 7.6, 7.6, 4.4], out: [36, -7, 23.6, 42] }, { x: -31, w: 61, y: [6, 16.4, 27, 36.4], h: [7, 7, 7, 4], out: [0, -25, 24.7, 44] }),
      plan: plan({ depth: .85, rim: 1, rough: .28, small: .26, wide: .8, maxH: 3 }, (p, st) => { const R = rng(st.seed * 977 + 3), t = st.track;
        t.y.forEach((y, i) => { const h = t.h[i], defs = [[28, 34, 30], [16, 18, 14, 20, 18], [88], [94]][i]; p.rake(.8).line([[t.x, y + h / 2 + 1.3], [t.x + t.w, y + h / 2 + 1.3]], .4); let x = t.x; const j = defs.map(w => w * (.8 + .4 * R())), sum = j.reduce((a, b) => a + b, 0), fill = i === 2 ? .92 : i === 3 ? .97 : 1;
          j.forEach(w0 => { const w = w0 / sum * t.w * fill - 1.1; p.up(.95).box(x, y - h / 2, w, h, .7); p.down(.5);
            if (i === 0) { const n = Math.max(1, Math.floor(w / 5)); for (let k = 0; k < n; k++) picture(p, x + (k + .5) * w / n, y, 3.7, h - 1.5, R() * 5 | 0, R); }
            if (i === 1) { p.box(x + 1, y - 1.7, (w - 2) * (.55 + .4 * R()), 1.05, .5); p.box(x + 1, y + .8, (w - 2) * (.4 + .5 * R()), 1.05, .5); }
            if (i === 2) for (let k = 0; k * 1.15 < w - 1.8; k++) { const a = (.12 + .88 * Math.abs(Math.sin(k * .37 + st.seed) * Math.sin(k * .11 + 1))) * (.5 + .5 * R()) * (h - 1.6); p.box(x + 1 + k * 1.15, y - a / 2, .62, a, .3); }
            if (i === 3) for (let k = 0; k * 4 < w - 3; k++) p.poly([[x + 1.4 + k * 4, y - 1], [x + 3 + k * 4, y], [x + 1.4 + k * 4, y + 1]]);
            x += w + 1.1; }); });
        const [ox, oy, ow, oh] = t.out; p.up(1.5).box(ox - ow / 2, oy - oh / 2, ow, oh, 2.2); p.down(.75).box(ox - ow / 2 + 1.2, oy - oh / 2 + 1.2, ow - 2.4, oh - 2.4, 1.3); picture(p, ox, oy - 3, ow - 5, oh - 13, st.seed % 5, R, true); p.up(.55).box(ox - ow / 2 + 3, oy + oh / 2 - 7.4, ow - 9, 1.4, .7).box(ox - ow / 2 + 3, oy + oh / 2 - 4.8, ow - 13, 1.4, .7); }) },

    { id: 'machines', pose: pick([106, 62, -3, -3, .72], [202, 66, 0, -22, .72]), rest: pick(43, 57), swing: 4, canal: 1, closed: false, noClean: true, mach, canals,
      plan: plan({ depth: 1.35, rim: 1.1, rough: .3, small: .3, wide: 1, maxH: 3 }, (p, st) => { const m = mach, S1 = pick(.92, .72);
        for (const c of canals) p.dig().curve(c, 2.5);
        const [lx, ly] = m.laptop; if (st.closed) { p.up(1.5).box(lx - 17, ly - 12, 34, 24, 1.6); p.down(.3).disc(lx, ly, 2.2); } else { const s = pick(1, .9); p.at(lx, ly, 0, () => { p.g.scale(s, s); p.up(1.2).box(-17, -19, 34, 21, 1.4); p.down(.7).box(-15.8, -17.8, 31.6, 18.6, .7); p.up(.5); p.box(-13.8, -15.6, 12, 1, .5).box(-13.8, -13, 18, 1, .5).box(-13.8, -10.4, 9, 1, .5).box(-13.8, -7.8, 15, 1, .5); p.up(1.55).box(-18, 2.6, 36, 19, 1.4); p.down(.5); for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) p.box(-15.6 + k * 2.42, 4.2 + r * 2.3, 1.9, 1.75, .3); p.box(-6, 14, 12, 6.2, .7); }); }
        p.at(...m.work, 0, () => { p.g.scale(S1, S1); p.up(2.3).box(-10.5, -17, 21, 34, 1.4); p.down(.8).box(-8.6, -15, 17.2, 11, .6); p.up(.7).ring(0, -9.5, 3.9, .8).disc(0, -9.5, 1.3); p.down(.7); for (let i = 0; i < 6; i++) p.box(-8.2, -1 + i * 2.2, 16.4, 1, .5); p.disc(6.8, 14.4, .9); });
        p.at(...m.pi, 0, () => { p.up(1.7).box(-5.6, -5.6, 11.2, 11.2, 1.8); p.down(.6).ring(0, 0, 2.3, .55, -1.05, 4.2); p.box(-.3, -3.2, .6, 2.6, .3); });
        p.at(...m.rack, 0, () => { p.g.scale(S1, S1); p.up(1.1).box(-18, -27, 36, 54, 1); p.down(.6).box(-16.4, -25.4, 32.8, 50.8, .4); for (let i = 0; i < 9; i++) { const mine = i === 3; p.up(mine ? 2.3 : 1.05).box(mine ? -17.8 : -15.8, -24.6 + i * 5.55, mine ? 35.6 : 31.6, 4.6, .5); p.down(.45); for (let k = 0; k < 3; k++) p.disc(-13.4 + k * 2.1, -22.3 + i * 5.55, .62); p.box(-4, -23.1 + i * 5.55, 17, 1.6, .5); } });
        p.at(...m.phone, 0, () => { p.g.scale(pick(1, .9), pick(1, .9)); p.up(.9).box(-3.8, -7.7, 7.6, 15.4, 1.4); p.down(.4).box(-3.1, -7, 6.2, 14, 1); p.up(.4).box(-1.1, -6.5, 2.2, .7, .35); });
        p.at(...m.ipad, pick(1.5708, 0), () => { p.g.scale(pick(.7, .55), pick(.7, .55)); p.up(.9).box(-9, -12.6, 18, 25.2, 1.4); p.down(.4).box(-7.7, -11.3, 15.4, 22.6, .7); }); }) },

    { id: 'write', pose: pick([104, 54, 0, -4, .72], [192, 60, 0, -22, .72]), rest: pick(39, 48), swing: 6,
      plan: plan({ depth: 1.3, rim: 1.5, small: .36, wide: 1 }, p => { if (P) { p.text('Write', -3, -22, 18).text('to me', 3, -2, 18); } else p.text('Write to me', 0, -5, 19.5, { sy: 1.12 }); }) },

    { id: 'ps', pose: pick([122, 23, 0, 12, .78], [152, 30, 0, 10, .96]), rest: pick(35, 40), swing: pick(20, 22), sea: pick(94, 100), refill: 1.1, noClean: true,
      plan: plan({ depth: 1.4, rim: 1.6, small: .36, wide: 1 }, p => { if (P) p.text('Prod is fine,', 0, -14, 10.8, { sy: 1.7 }).text('trust me.', 0, 7, 10.8, { sy: 1.7 }); else p.text('Prod is fine, trust me.', 0, 1, 11.6, { sy: 1.75 }); }) },
  ];
  return S;
}
function picture(p, x, y, w, h, kind, R, big) { // little scenes for the video frames
  p.at(x, y, 0, () => { const g = p.g; if (!big) { p.down(.42).box(-w / 2, -h / 2, w, h, .4); } g.save(); g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip(); p.up(big ? .8 : .45); const u = w / 10;
    if (kind === 0) { p.poly([[-6 * u, h / 2], [-1.6 * u, -h * .06], [1.2 * u, h * .16], [3 * u, 0], [7 * u, h / 2]]); p.disc(2.4 * u, -h * .27, 1.5 * u); }
    if (kind === 1) { p.disc(0, -h * .1, 2.5 * u); g.beginPath(); g.ellipse(0, h * .5, 4.4 * u, h * .3, 0, 0, 7); g.fill(); }
    if (kind === 2) { p.poly([[-1.6 * u, -h * .24], [3.2 * u, 0], [-1.6 * u, h * .24]]); p.ring(0, 0, 4.2 * u, .7 * u); }
    if (kind === 3) { for (let i = 0; i < 5; i++) p.box(-4.2 * u + i * 1.8 * u, h * .36 - h * (.16 + .13 * i), 1.2 * u, h * (.16 + .13 * i), .1); }
    if (kind === 4) { for (let i = 0; i < 4; i++) { const pts = []; for (let k = 0; k <= 12; k++) pts.push([(-5 + k * .84) * u, h * (-.28 + i * .19) + Math.sin(k * .9 + i) * u * .8]); p.curve(pts, .75 * u); } } g.restore(); });
}
