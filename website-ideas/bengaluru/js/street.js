// The ordinary city: buildings, shops, trees, poles and wires, people. The stops live in stops.js.
import { rng } from './build.js';
import { board, HAND, CHUNK, UI } from './paint.js';
import { facade, frame, HALF, LINE, PATH } from './road.js';

const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const foot = (y) => .5 + .5 * sm(0, 1.8, y);
export const TUBE = '#dff5ea', BULB = '#ffc27a', SODIUM = '#ff9a3c';

const SIGNS = {
  bakery: ['ಅಯ್ಯಂಗಾರ್ ಬೇಕರಿ', 'Iyengar Bakery', ['#a3201b', '#7d1512'], '#ffe9a8', '#fff'],
  medical: ['ಮೆಡಿಕಲ್ಸ್', 'Medicals', ['#f4f7f3', '#dfe8e2'], '#0f6b45', '#c22626'],
  provision: ['ಪ್ರಾವಿಷನ್ ಸ್ಟೋರ್ಸ್', 'Provision Stores', ['#f2bd1d', '#dc9c10'], '#8f1717', '#1b2f52'],
  darshini: ['ನಮ್ಮ ದರ್ಶಿನಿ', 'Idli, Dosa, Coffee', ['#0f5a3c', '#0a3f2b'], '#ffe36b', '#fff'],
  tailor: ['ಲೇಡೀಸ್ ಟೈಲರ್', 'Ladies Tailor', ['#21508a', '#173b68'], '#fff', '#ffd35c'],
  flowers: ['ಹೂವಿನ ಅಂಗಡಿ', 'Flower Shop', ['#7a1f52', '#5b143c'], '#ffd9ec', '#ffe36b'],
  xerox: ['ಜೆರಾಕ್ಸ್', 'Xerox, Lamination', ['#e9eef2', '#ccd6de'], '#1d3f7a', '#bb2420'],
  cycle: ['ಸೈಕಲ್ ಪಂಚರ್', 'Cycle, Puncture', ['#3b3630', '#262320'], '#ffbe3c', '#fff'],
};
export const signOf = (A, k) => A.add('s_' + k, 512, 104, (g, w, h) => { const [a, b, bg, c1, c2] = SIGNS[k]; board(g, w, h, bg, [[a, .56, c1], [b, .36, c2, CHUNK, 600]], { seed: k.length, border: c2 }); });

export function shopfront(B, A, x0, x1, kind, r, { closed = false } = {}) {
  const y0 = .18, y1 = 2.75, d = -1.15, cx = (x0 + x1) / 2, w = x1 - x0;
  if (closed) { B.rect('fac', x0, y0, x1, y1 + .1, -.12, A.fac.map['shut' + (r() * 3 | 0)], { ao: foot, tint: '#d8d8d8' }); }
  else {
    const G = .72, warm = !['medical', 'xerox', 'darshini'].includes(kind), lc = warm ? '#ffcf8c' : TUBE;
    B.rect('fac', x0, y0, x1, y1 + .1, d, A.fac.map[kind], { glow: G, kind: 1, ao: .5 });
    B.quad('wall', [x0, y0, 0], [x0, y0, d], [x0, y1, d], [x0, y1, 0], [0, 0, .4, .9], { tint: lc, glow: .32, kind: 1, ao: .5 }); B.quad('wall', [x1, y0, d], [x1, y0, 0], [x1, y1, 0], [x1, y1, d], [0, 0, .4, .9], { tint: lc, glow: .32, kind: 1, ao: .5 });
    B.quad('wall', [x0, y1, 0], [x0, y1, d], [x1, y1, d], [x1, y1, 0], [0, 0, 1, .4], { tint: lc, glow: .4, kind: 1, ao: .4, n: [0, -1, 0] });
    B.light(cx, 2.45, .75, lc, warm ? 3.0 : 2.7, 10); B.halo(cx, 2.5, .1, 2.6, lc, .16, 1);
    // tube light
    B.box('fac', cx - .6, 2.62, -.12, cx + .6, 2.67, -.07, { uv: A.fac.map.white, tint: '#f4fffa', glow: 3.2, kind: 1, seg: 9 });
  }
  B.box('wall', x0, 0, -.2, x1, y0, .5, { tint: '#8d867a', ao: .8 });
}

const WALLS = ['#cfd9b4', '#e6c9b0', '#e9dcae', '#b9d0d6', '#e3b48c', '#d9d3c6', '#c4b7cf', '#d98f6d', '#9fc0ae'];
export function building(B, A, s, side, w, floors, { shops = [], seed = 1, back = 0, col, lit = 1 } = {}) {
  const r = rng(seed * 17 + s), gf = 3.55, fh = 3.05, H = gf + floors * fh, x0 = -w / 2, x1 = w / 2, D = 9; col ??= WALLS[r() * WALLS.length | 0];
  const trim = r() > .5 ? '#efe9da' : '#8f7f6d';
  B.at(facade(s, side, LINE + .05 + back), s, () => {
    const ao = y => foot(y) * (1 - .22 * sm(H - 1.6, H, y));
    B.rect('wall', x0, gf - .75, x1, H, 0, [seed * .3, 0, seed * .3 + w * .22, (H - gf) * .22], { tint: col, ao });
    B.quad('wall', [x1, 0, 0], [x1, 0, -D], [x1, H, -D], [x1, H, 0], [0, 0, D * .22, H * .22], { tint: col, ao, seg: 2.5 }); B.quad('wall', [x0, 0, -D], [x0, 0, 0], [x0, H, 0], [x0, H, -D], [0, 0, D * .22, H * .22], { tint: col, ao, seg: 2.5 });
    const n = Math.max(1, shops.length), sw = w / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * sw + .16, b = x0 + (i + 1) * sw - .16, k = shops[i];
      B.box('wall', a - .32, 0, -.15, a, gf - .7, .06, { tint: trim, ao: foot }); if (i === n - 1) B.box('wall', b, 0, -.15, b + .32, gf - .7, .06, { tint: trim, ao: foot });
      if (!k) { B.rect('wall', a, 0, b, gf - .7, 0, [0, 0, 1, .7], { tint: col, ao: foot }); const wx = (a + b) / 2; B.rect('fac', wx - .7, .9, wx + .7, 2.4, .03, A.fac.map['win' + (r() * 7 | 0)], { glow: .5, kind: 2, seed: r() }); continue; }
      shopfront(B, A, a, b, k, r, { closed: k === 'shut' });
      if (k !== 'shut') B.quad('sign', [a - .1, 2.72, .16], [b + .1, 2.72, .16], [b + .1, 3.5, .42], [a - .1, 3.5, .42], signOf(A.sign, k), { ao: .9, glow: .32, kind: 1 });
      // tarpaulin or tin awning
      if (r() > .35) { const blue = r() > .5, z = 1.25 + r() * .5; const uv = blue ? [0, 0, .8, .4] : A.fac.map.tin; B.quad(blue ? 'wall' : 'fac', [a - .1, 2.28 + r() * .14, z], [b + .1, 2.3, z], [b + .1, 2.78, .1], [a - .1, 2.78, .1], uv, { tint: blue ? ['#2c67a8', '#c67a28', '#3d7a52'][r() * 3 | 0] : '#9da39f', ao: .9 }); B.quad(blue ? 'wall' : 'fac', [b + .1, 2.3, z], [a - .1, 2.28, z], [a - .1, 2.78, .1], [b + .1, 2.78, .1], uv, { tint: blue ? '#2c67a8' : '#777', ao: .8, glow: .06, kind: 1 }); }
    }
    B.box('wall', x0 - .1, gf - .05, 0, x1 + .1, gf + .09, .5, { tint: trim, ao: .8, skip: 'k' });
    const bays = Math.max(2, Math.round(w / 2.6)), bw = w / bays, balF = r() > .45;
    for (let f = 0; f < floors; f++) {
      const y = gf + f * fh;
      if (f) B.box('wall', x0 - .05, y - .1, 0, x1 + .05, y + .06, .12, { tint: trim, ao: .85, skip: 'k' });
      const balAt = balF ? [r() * bays | 0, r() * bays | 0] : [];
      for (let i = 0; i < bays; i++) {
        const cx = x0 + (i + .5) * bw, isB = balAt.includes(i), q = r();
        if (isB) {
          B.rect('fac', cx - .95, y + .1, cx + .02, y + 2.3, .03, A.fac.map['door' + (r() * 2 | 0)], { ao: .7 }); B.rect('fac', cx + .1, y + .95, cx + .98, y + 2.3, .03, A.fac.map['win' + (2 + r() * 5 | 0)], { glow: .85, kind: 2, seed: r() * lit, ao: .7 });
          B.box('wall', cx - 1.2, y - .06, 0, cx + 1.2, y + .08, 1.05, { tint: trim, ao: .75, skip: 'k' }); const rl = A.cut.map['rail' + ((Math.abs(seed) | 0) % 2)];
          B.rect('cut', cx - 1.2, y + .08, cx + 1.2, y + 1.05, 1.02, rl, { tint: '#d8d4c8' }); B.quad('cut', [cx - 1.2, y + .08, 0], [cx - 1.2, y + .08, 1.02], [cx - 1.2, y + 1.05, 1.02], [cx - 1.2, y + 1.05, 0], [rl[0], rl[1], (rl[0] + rl[2]) / 2, rl[3]], { tint: '#cfcabc' }); B.quad('cut', [cx + 1.2, y + .08, 1.02], [cx + 1.2, y + .08, 0], [cx + 1.2, y + 1.05, 0], [cx + 1.2, y + 1.05, 1.02], [rl[0], rl[1], (rl[0] + rl[2]) / 2, rl[3]], { tint: '#cfcabc' });
          if (r() > .45) B.rect('cut', cx - 1.1, y + .75, cx + 1.1, y + 1.9, .6, A.cut.map.wash, { ao: .8 });
          if (r() > .5) for (let p = 0; p < 3; p++) { const px = cx - .9 + p * .5; B.cyl('wall', px, y + 1.05, 1.02, .09, .13, .2, 7, { tint: '#a5522f' }); B.rect('leaf', px - .28, y + 1.16, px + .28, y + 1.7, 1.02, A.cut.map.leafB, { tint: '#cfe0b0' }); }
        } else {
          const ww = .62 + r() * .18, wy = y + .85; B.rect('fac', cx - ww, wy, cx + ww, wy + 1.42, .035, A.fac.map['win' + (r() * 7 | 0)], { glow: .85, kind: 2, seed: r() * lit, ao: .8 });
          B.box('wall', cx - ww - .22, wy + 1.52, 0, cx + ww + .22, wy + 1.62, .55, { tint: trim, ao: .85, skip: 'k' }); B.box('wall', cx - ww - .06, wy - .1, 0, cx + ww + .06, wy - .02, .14, { tint: trim, ao: .8, skip: 'kb' });
          if (q > .8) { B.box('fac', cx - .42, wy - .72, .02, cx + .38, wy - .16, .36, { uv: A.fac.map.ac, tint: '#d2d2cc' }); }
        }
      }
    }
    for (let i = 0; i < 2; i++) { const px = x0 + .25 + r() * (w - .5); B.tube('wall', [[px, .2, .07], [px, H * .5, .07], [px, H, .07]], .045, 5, { tint: '#b9b7ad', ao: .8 }); }
    // roofline
    B.box('wall', x0 - .06, H, -.2, x1 + .06, H + .85, .02, { tint: trim, ao: .85 });
    if (r() > .3) { const tx = x0 + 1.2 + r() * (w - 2.4); B.cyl('wall', tx, H + .7, -2, .72, .72, 1.25, 12, { tint: '#1d1f20', cap: false }); B.lathe('wall', tx, H + 1.95, -2, [[.72, 0], [.6, .16], [.2, .3], [0, .3]], 12, { tint: '#1d1f20' }); }
    if (r() > .5) { const tx = r() > .5 ? x0 : x1 - 2.6; B.box('wall', tx, H, -4, tx + 2.6, H + 2.5, -1.2, { tint: col, ao: .9, skip: 'b' }); }
    if (r() > .5) B.move(x0 + w * r(), H + 1.35, -.1, r() - .5, () => B.rect('cut', -.4, -.4, .4, .4, 0, A.cut.map.dish, { ao: 1 }), -.5);
    if (r() > .55) B.rect('cut', x0 + w * .2, H + .6, x0 + w * .2 + 3.4, H + 2, -.9, A.cut.map.wash, {});
    if (r() > .5) for (let i = 0; i < 4; i++) { const px = x0 + r() * w; B.rect('leaf', px - .5, H + .6, px + .5, H + 1.6, -.12, A.cut.map[r() > .6 ? 'boug' : 'leafB'], { tint: '#cfe0b0' }); }
  });
  return H;
}

export function compound(B, A, s0, s1, side, { h = 2.1, col = '#d8cfb4', off = LINE, plants = .5, band = '#7d3b2a', seed = 2, skip = [] } = {}) {
  const r = rng(seed + s0); for (let s = s0; s < s1 - .01; s += 4) {
    const e = Math.min(s1, s + 4), m = (s + e) / 2; if (skip.some(([a, b]) => m > a && m < b)) continue;
    B.at(facade(m, side, off), m, () => {
      const w = (e - s) / 2 + .06; B.box('wall', -w, 0, -.24, w, h, 0, { tint: col, ao: foot, skip: 'b', off: r() }); if (band) B.rect('wall', -w, 0, w, .5, .008, [0, 0, 1, .15], { tint: band, ao: foot });
      B.box('wall', -w, h, -.32, w, h + .12, .08, { tint: '#8c857a', ao: .9 }); B.box('wall', -w - .02, 0, -.3, -w + .3, h + .3, .07, { tint: col, ao: foot, skip: 'b' });
      if (r() < plants) for (let k = 0; k < 7; k++) { const x = (r() - .5) * 2 * w, R = .55 + r() * .8, y = h + r() * .7 - .1, z = -.3 + r() * .5, b = r() > .35; B.move(x, y, z, r() * 2 - 1, () => B.rect('leaf', -R, -R, R, R, 0, A.cut.map[b ? 'boug' : 'leafB'], { ao: .85, n: [0, .5, .85], tint: b ? '#ffe0ee' : '#e0eebc' }), r() - .5, r() * 6); }
    });
  }
}

/** Rain tree: forked trunk, umbrella crown of frond cards. x is measured from the centre line. */
export function tree(B, A, s, x, { k = 1, seed = 1, lean = 0, n = 150, tint = '#b4c48c', petals = false } = {}) {
  const r = rng(seed * 11 + s), bark = { tint: '#6d6152', ao: y => .55 + .45 * sm(0, 2, y), uvs: 1 };
  B.at(frame(s, x), s, () => {
    const lx = lean * .9, P = [[0, 0, 0], [.08 + lx * .1, 1.3 * k, .05], [lx * .35, 2.7 * k, -.1], [lx * .8, 3.9 * k, 0]]; B.tube('wall', P, t => (.42 - .2 * t + (t < .05 ? .16 : 0)) * k, 9, bark);
    const tips = []; const nb = 6; for (let i = 0; i < nb; i++) { const a = i / nb * 6.28 + r() * .7, R = (3 + r() * 2.2) * k, tx = lx * 2.2 + Math.cos(a) * R, tz = Math.sin(a) * R, ty = (5.9 + r() * 1.3) * k; const b = P[3]; B.tube('wall', [[b[0], b[1] - .3, b[2]], [b[0] + (tx - b[0]) * .3, b[1] + (ty - b[1]) * .55, b[2] + (tz - b[2]) * .3], [b[0] + (tx - b[0]) * .68, b[1] + (ty - b[1]) * .82, b[2] + (tz - b[2]) * .68], [tx, ty, tz]], t => (.2 - .15 * t) * k, 6, bark); tips.push([tx, ty, tz], [(tx + b[0]) / 2, ty * .93, (tz + b[2]) / 2]); }
    for (let i = 0; i < n; i++) { const t = tips[i % tips.length], a = r() * 6.28, q = Math.sqrt(r()) * 1.75 * k, X = t[0] + Math.cos(a) * q, Z = t[2] + Math.sin(a) * q, Y = t[1] + (r() - .35) * 1.35 * k, R = (.75 + r() * .75) * k; const dn = 1 - Math.min(1, Math.max(0, (Y / k - 5.2) / 2.6)); B.move(X, Y, Z, r() * 6.28, () => B.rect('leaf', -R, -R, R, R, 0, A.cut.map.leafA, { tint, ao: .4 + .6 * (1 - dn), n: [(r() - .5) * .8, dn > .5 ? -.7 : .8, .5], kind: 1, seg: 9 }), -1.57 + (r() - .5) * 1.5); }
    if (petals) for (let i = 0; i < 9; i++) { const a = r() * 6.28, q = 1 + r() * 4; const px = Math.cos(a) * q, pz = Math.sin(a) * q; B.quad('cut', [px - 1, .03, pz + 1], [px + 1, .03, pz + 1], [px + 1, .03, pz - 1], [px - 1, .03, pz - 1], A.cut.map.petal, { tint: '#fff', seg: 9 }); }
  });
}
export function palm(B, A, s, x, { k = 1, seed = 1 } = {}) { const r = rng(seed + s); B.at(frame(s, x), s, () => { const H = 8 * k; B.tube('wall', [0, .3, .6, 1].map(t => [Math.sin(t * 1.6) * .7, t * H, t * .3]), t => .17 - .06 * t, 7, { tint: '#857a68' }); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28 + r(); B.move(Math.sin(1.6) * .7, H, .3, a, () => { const g = A.cut.map.banana; B.grid('leaf', 1, 5, (u, v) => { const q = v * 3.1; return [(u - .5) * 1.1, .5 * q - q * q * .24, q]; }, { uv: [g[0], g[1], g[2], g[3]], tint: '#c2d49a', ao: .8, kind: 1 }); }); } }); }

/** Concrete pole with lamp arm, insulators, a nest of cable. Returns wire anchor offsets. */
export function pole(B, A, s, side, { lamp = true, box = false, seed = 1 } = {}) {
  const x = side * (HALF + .42), r = rng(seed * 3 + s); B.at(frame(s, x), s, () => {
    B.box('wall', -.13, 0, -.1, .13, 8.2, .1, { tint: '#9c968b', ao: foot, seg: 1.4, skip: 'b' }); B.box('wall', -.8, 7.5, -.05, .8, 7.62, .05, { tint: '#54504a' }); B.box('wall', -.55, 6.7, -.05, .55, 6.8, .05, { tint: '#54504a' }); for (const i of [-.7, -.35, .35, .7]) B.cyl('wall', i, 7.6, 0, .05, .035, .16, 6, { tint: '#e8e2d2' });
    if (lamp) { const d = -side; B.tube('wall', [[0, 6.3, 0], [d * .7, 6.95, 0], [d * 1.6, 7.1, 0]], .04, 6, { tint: '#6f6c66' }); B.box('wall', d * 1.5 - .1 * 0 - (d < 0 ? .5 : 0), 6.98, -.13, d * 1.5 + (d < 0 ? 0 : .5), 7.12, .13, { tint: '#4b4a47' }); const lx = d * 1.75; B.quad('fac', [lx - .2, 6.97, -.1], [lx + .2, 6.97, -.1], [lx + .2, 6.97, .1], [lx - .2, 6.97, .1], A.fac.map.white, { tint: SODIUM, glow: 9, kind: 4, n: [0, -1, 0] }); B.light(lx, 6.9, 0, SODIUM, 11.5, 19, 'sod'); B.halo(lx, 6.9, 0, 3.4, '#ff8f33', .62, 0); }
    if (box) { B.box('wall', -.5, 3.2, .1, .5, 4.5, .75, { tint: '#6e7670' }); for (let i = 0; i < 3; i++) B.cyl('wall', -.3 + i * .3, 4.5, .4, .07, .05, .3, 6, { tint: '#8f3f2a' }); B.box('fac', -.32, 1.3, .1, .32, 2.3, .4, { uv: A.fac.map.white, tint: '#8c9296' }); }
    for (let k = 0; k < 5; k++) { const R = .18 + r() * .28, y = 5.2 + r() * 1.7, o = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.28; o.push([Math.cos(a) * R * .55 + (r() - .5) * .04, y + Math.sin(a) * R - r() * .03, .12 + k * .02]); } B.wire(o, .012); }
    for (let k = 0; k < 3; k++) { const q = (r() - .5) * .8; B.sag([q, 6.7, 0], [q * .4 + .1, 3.2 + r(), .13], .1, .011, 6); }
  });
}
export function strand(B, sA, xA, sB, xB, n, seed = 1) { const r = rng(seed + sA); const a = frame(sA, xA), b = frame(sB, xB); for (let i = 0; i < n; i++) { const o = (i / Math.max(1, n - 1) - .5) * 1.5, y = i < 4 ? 7.72 : 5.9 + r() * .9; const p = [a.elements[12] + a.elements[0] * o * (y > 7 ? 1 : .3), y, a.elements[14] + a.elements[2] * o * (y > 7 ? 1 : .3)], q = [b.elements[12] + b.elements[0] * o * (y > 7 ? 1 : .3), y + (y > 7 ? 0 : (r() - .5) * .6), b.elements[14] + b.elements[2] * o * (y > 7 ? 1 : .3)]; B.sag(p, q, (y > 7 ? .5 : .75) + r() * .5, .011 + r() * .009, 10); } }

const SHIRT = ['#c9c2b2', '#7a2f2c', '#355b78', '#c89a3c', '#3d5a40', '#8a8f98', '#5b4a72'];
/** Someone standing in the rain. o: umbrella colour, saree, phone. Local origin at the feet, facing +z. */
export function person(B, A, x, z, ry, o = {}) {
  const r = rng(o.seed ?? 1), skin = ['#6e4630', '#8a5a3c', '#5a3826'][r() * 3 | 0], shirt = o.shirt ?? SHIRT[r() * SHIRT.length | 0], leg = o.lungi ? '#d8d2c0' : ['#2b2f38', '#4a4238', '#23262b'][r() * 3 | 0], k = o.k ?? (.94 + r() * .1);
  B.move(x, o.y ?? .14, z, ry, () => {
    const T = (t, e) => ({ tint: t, ao: .85, ...e });
    if (o.saree) { B.lathe('wall', 0, 0, 0, [[.24, 0], [.23, .4], [.19, .85], [.15, 1.02], [.19, 1.22], [.2, 1.36], [.07, 1.44]], 10, T(o.saree)); B.tube('wall', [[-.16, 1.4, .06], [.02, 1.2, .2], [.18, .95, .1], [.24, .5, -.05]], .055, 5, T(o.border ?? '#d8a32c')); }
    else { if (o.lungi) B.lathe('wall', 0, .02, 0, [[.19, .1], [.2, .5], [.17, .92]], 9, T(leg)); else for (const d of [-1, 1]) B.tube('wall', [[d * .1, 0, d * .05], [d * .1, .45, d * .02 + .02], [d * .08, .9, 0]], t => .06 + .03 * t, 6, T(leg)); B.lathe('wall', 0, .82, 0, [[.15, 0], [.17, .1], [.17, .3], [.21, .52], [.16, .6], [.06, .66]], 10, T(shirt)); }
    B.lathe('wall', 0, 1.42, .01, [[.045, 0], [.05, .06], [.085, .12], [.1, .2], [.085, .28], [0, .33]], 9, T(skin)); B.lathe('wall', 0, 1.6, -.012, [[.105, 0], [.106, .08], [.08, .14], [0, .17]], 9, T(o.saree ? '#0f0c0b' : '#16110e')); if (o.saree) B.lathe('wall', 0, 1.5, -.12, [[0, 0], [.06, .05], [0, .11]], 7, T('#0f0c0b'));
    const h = o.umb ? [.13, 1.3, .24] : o.phone ? [.05, 1.2, .3] : [.23, .85, .04]; B.tube('wall', [[.2, 1.36, 0], [.27, 1.1, .08], h], .042, 5, T(skin)); B.tube('wall', o.phone ? [[-.2, 1.36, 0], [-.26, 1.1, .1], [-.03, 1.19, .3]] : [[-.2, 1.36, 0], [-.26, 1.08, .02], [-.24, .8, .06]], .042, 5, T(skin));
    if (o.phone) { B.box('fac', -.045, 1.17, .31, .055, 1.34, .325, { uv: A.fac.map.white, tint: '#bfe6d2', glow: 2.6, kind: 6, seg: 9 }); B.light(0, 1.32, .27, '#bfe6d2', .32, 1.6); }
    if (o.umb) { B.tube('wall', [[.13, 1.28, .24], [.08, 1.9, .16], [.05, 2.12, .1]], .012, 5, T('#333')); const n = 16; B.grid('wall', n, 5, (u, v) => { const a = u * 6.2832, sc = 1 - .07 * Math.abs(Math.sin(a * 4)) * v, R = .62 * Math.sin(v * 1.35) / Math.sin(1.35) * sc; return [.05 + Math.cos(a) * R, 2.1 - .3 * v * v, .1 - Math.sin(a) * R]; }, { wrapU: true, tint: o.umb, ao: 1, flip: true }); B.grid('wall', n, 3, (u, v) => { const a = u * 6.2832, sc = 1 - .07 * Math.abs(Math.sin(a * 4)) * v, R = .61 * Math.sin(v * 1.35) / Math.sin(1.35) * sc; return [.05 + Math.cos(a) * R, 2.085 - .3 * v * v, .1 - Math.sin(a) * R]; }, { wrapU: true, tint: o.umb, ao: .4 }); }
  }, 0, 0, k);
}
export function dog(B, x, z, ry, tint = '#a9824f') { B.move(x, .16, z, ry, () => { const o = { tint, ao: .8 }; B.grid('wall', 10, 7, (u, v) => { const a = u * 6.283, q = Math.sin(v * 3.14); return [(v - .5) * .72, .1 + Math.sin(a) * .11 * q + .02, Math.cos(a) * .17 * q - .14 * Math.sin(v * 3)]; }, { wrapU: true, ...o }); B.move(.36, .1, .1, .6, () => { B.lathe('wall', 0, -.04, 0, [[.03, 0], [.09, .06], [.07, .14], [0, .17]], 8, o); B.tube('wall', [[.02, .03, .02], [.12, 0, .06], [.18, -.02, .08]], t => .055 - .02 * t, 6, o); }); B.tube('wall', [[-.34, .08, -.05], [-.42, .05, .1], [-.3, .04, .22]], .022, 5, o); }); }
/** Car asleep under its silver cover. */
export function covered(B, s, x, tint = '#9aa3a6', seed = 1) { B.at(frame(s, x), s, () => { const r = rng(seed); const P = (e, q) => Math.sign(e) * Math.pow(Math.abs(e), q); B.grid('wall', 26, 26, (u, v) => { const th = Math.PI * (1 - u), Z = -Math.cos(v * Math.PI), c = P(Math.cos(th), .5), q = Math.pow(Math.sin(th), .42), end = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(Z), 7)), .5), cab = sm(.72, .34, Math.abs(Z + .08)), h = (.86 + .56 * cab) * end + .02, w = .84 * (1 - .16 * cab * q) * (.72 + .28 * end); return [c * w * (1 + .02 * Math.sin(Z * 17 + q * 3)), .1 + h * q * (1 + .012 * Math.sin(Z * 26)), Z * 2.05 * (1 - .04 * q)]; }, { tint, flip: true, ao: y => .35 + .65 * sm(.05, .9, y), uv: [0, 0, 1, 2] }); for (const z of [-1.3, 1.25]) for (const d of [-1, 1]) B.move(d * .74, .3, z, 1.571, () => B.lathe('wall', 0, -.08, 0, [[0, 0], [.27, 0], [.3, .04], [.3, .12], [.27, .16], [0, .16]], 12, { tint: '#121314' }), 1.571); }); }
export function barricade(B, A, s, x, ry = 0) { B.at(frame(s, x, 0, ry), s, () => { const u = A.sign.map.barri; B.quad('sign', [-1, .25, .12], [1, .25, .12], [1, 1.55, 0], [-1, 1.55, 0], u, { ao: foot }); B.quad('sign', [1, .25, -.12], [-1, .25, -.12], [-1, 1.55, 0], [1, 1.55, 0], u, { ao: foot }); for (const q of [-.9, .9]) { B.box('wall', q - .03, 0, -.3, q + .03, .06, .3, { tint: '#444' }); B.box('wall', q - .03, 0, -.03, q + .03, 1.55, .03, { tint: '#555' }); } }); }

export function ground(B, A) {
  // tiles of the road surface live in their own geometry, built by main
  for (const side of [-1, 1]) for (let s = -60; s < 616; s += 2) { if (s > 203 && s < 211) continue; const m = s + 1; B.at(facade(m, side, HALF), m, () => { const c = (s / 2 & 1) ? '#d9d4c4' : '#2a2a2a'; B.box('wall', -1.03, 0, -.16, 1.03, .15, 0, { tint: c, ao: .7, skip: 'bklr', seg: 3 }); }); }
}
