// The auto. exterior() is the whole vehicle in world light, Cabin is what you see from the driver's seat.
import { CanvasTexture, Group, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Matrix4 } from 'three';
import { Builder } from './build.js';
import { canvas, CHUNK, HAND, UI, board } from './paint.js';
import { glassMat, objMat, U, uWipe } from './gfx.js';

const GREEN = '#1f5a3a', YELLOW = '#e9b21c', RUB = '#15171a', CHR = '#c9ced0';
const M = (rough, tint, metal = 0, glow = 0, kind = 0) => ({ rough, tint, metal, glow, kind });

const wheel = (B, x, z, W) => { B.move(x, .22, z, Math.PI / 2, () => { B.grid('obj', 20, 8, (u, v) => { const a = u * 6.2832, b = v * 6.2832; const R = .165 + .055 * Math.cos(b); return [Math.cos(a) * R, Math.sin(a) * R, .05 * Math.sin(b)]; }, { wrapU: true, uv: W, ...M(.85, RUB) }); for (const s of [-1, 1]) B.move(0, 0, s * .025, s < 0 ? Math.PI : 0, () => B.grid('obj', 16, 3, (u, v) => { const a = u * 6.2832, R = [.135, .11, .05, .001][Math.round(v * 3)]; return [Math.cos(a) * R, Math.sin(a) * R, [.02, .005, .02, .03][Math.round(v * 3)]]; }, { wrapU: true, uv: W, ...M(.4, '#d8d4c6', .3) })); }); };
const nose = (x) => .2 * (1 - Math.pow(Math.abs(x) / .64, 2.4));

export function exterior(A, rear, { rider = true, passenger = false } = {}) {
  const B = new Builder(), W = A.sign.map.white, uv = W, g = { uv, seg: 9 };
  wheel(B, 0, -1.02, W); wheel(B, -.55, .82, W); wheel(B, .55, .82, W);
  // nose: a rounded green shell up to the windscreen, mudguard, lamp
  B.grid('obj', 14, 9, (u, v) => { const x = (u - .5) * 1.28, y = .34 + v * .66; return [x * (1 - .05 * (1 - v)), y, -.86 - nose(x) * (1 - v * .72) - .05 * Math.sin(v * 3.14)]; }, { uv, flip: true, ...M(.28, GREEN) });
  B.grid('obj', 10, 8, (u, v) => { const a = -.5 + v * 3.4, x = (u - .5) * .25; return [x, .22 + Math.sin(a) * .27 * (1 - .4 * (2 * u - 1) ** 2 * .3), -1.02 - Math.cos(a) * .29]; }, { uv, flip: true, ...M(.3, GREEN) });
  
  B.move(0, .72, -1.04, 0, () => { B.lathe('obj', 0, 0, 0, [[.0, -.1], [.08, -.08], [.115, 0], [.12, .02], [.105, .03]], 18, { uv, ...M(.2, CHR, .9) }); B.lathe('obj', 0, 0, 0, [[.105, .025], [.06, .045], [0, .05]], 16, { uv, ...M(.1, '#fff0c8', 0, 6, 5) }); }, -Math.PI / 2);
  // floor and side sills
  B.box('obj', -.6, .3, -.86, .6, .36, 1.18, { ...g, ...M(.6, '#20342a') });
  for (const s of [-1, 1]) {
    B.grid('obj', 8, 5, (u, v) => { const z = .18 + u * 1.02, y = .34 + v * .52; return [s * (.62 + .035 * Math.sin(v * 3.14)), y, z]; }, { uv, flip: s > 0, ...M(.28, GREEN) });
    B.box('obj', Math.min(s * .6, s * .66), .5, .2, Math.max(s * .6, s * .66), .54, 1.2, { ...g, ...M(.3, YELLOW) });
    B.tube('obj', [[s * .6, .98, -.88], [s * .6, 1.3, -.84], [s * .585, 1.6, -.76]], .022, 6, { uv, ...M(.35, RUB) }); B.tube('obj', [[s * .62, .84, .2], [s * .62, 1.2, .16], [s * .6, 1.6, .14]], .017, 6, { uv, ...M(.4, '#2a2c2c', .4) });
    B.tube('obj', [[s * .62, .84, .2], [s * .64, .87, .7], [s * .62, .86, 1.2]], .018, 6, { uv, ...M(.5, RUB) });
    // mirror
    B.tube('obj', [[s * .6, 1.2, -.86], [s * .74, 1.25, -.9]], .01, 5, { uv, ...M(.3, CHR, .9) }); B.move(s * .8, 1.26, -.9, 0, () => B.lathe('obj', 0, 0, 0, [[0, -.02], [.07, -.015], [.075, .01], [0, .012]], 14, { uv, ...M(.2, RUB) }), Math.PI / 2);
  }
  // canopy: one long canvas from the windscreen over the bows and down the back
  const top = z => 1.68 + .05 * Math.sin((z + .8) / 2 * 3.14) + .012 * Math.cos(z * 14);
  B.grid('obj', 18, 22, (u, v) => { const z = -.84 + v * 2.02, t = (u - .5) * 2; const e = Math.pow(Math.abs(t), 6), y = top(z) - .2 * e - (v > .93 ? (v - .93) * 1.4 : 0); return [t * (.62 + .03 * Math.sin(v * 3.1)), y, z]; }, { uv, ...M(.62, YELLOW) });
  B.grid('obj', 18, 22, (u, v) => { const z = -.84 + v * 2.02, t = (u - .5) * 2; const e = Math.pow(Math.abs(t), 6), y = top(z) - .02 - .2 * e; return [t * .61, y, z]; }, { uv, flip: true, ...M(.9, '#2b2520') });
  for (const s of [-1, 1]) B.grid('obj', 6, 6, (u, v) => { const z = .5 + u * .68, y = .86 + v * .66; return [s * (.635 + .012 * Math.sin(u * 9)), y - (u < .3 ? (.3 - u) * .0 : 0), z + (1 - v) * .12 * (1 - u) * -1]; }, { uv, flip: s > 0, ...M(.62, YELLOW) });
  // back: canvas with a plastic window, lettered panel, plate, lamps
  B.grid('obj', 20, 6, (u, v) => { const t = (u - .5) * 2, y = 1.0 + v * (.6 - .2 * Math.pow(Math.abs(t), 6)); return [t * .625, y, 1.2 - .03 * v * v + .01 * Math.sin(u * 20)]; }, { uv, ...M(.62, YELLOW) }); B.rect('obj', -.32, 1.17, .32, 1.42, 1.213, W, M(.12, '#22282a', 0, .02)); B.tube('obj', [[-.33, 1.16, 1.215], [.33, 1.16, 1.215], [.33, 1.43, 1.21], [-.33, 1.43, 1.21], [-.33, 1.16, 1.215]], .009, 4, { uv, ...M(.6, '#6b5110') });
  B.box('obj', -.64, .36, 1.12, .64, 1.0, 1.215, { ...g, ...M(.3, GREEN), skip: 'k' }); B.rect('obj', -.6, .53, .6, .985, 1.222, rear, M(.42, '#fff', 0, .05)); B.rect('obj', -.2, .385, .2, .49, 1.224, A.sign.map.plate, M(.4, '#fff', 0, .12));
  for (const s of [-1, 1]) { B.rect('obj', s * .52 - .075, .385, s * .52 + .075, .5, 1.226, W, M(.2, '#ff2a14', 0, 2.2, 0)); B.halo(s * .52, .44, 1.3, 1.1, '#ff2a12', .42, 2); }
  B.tube('obj', [[-.62, .33, 1.24], [.62, .33, 1.24]], .028, 7, { uv, ...M(.3, '#30332f', .5) });
  B.box('obj', -.56, .5, .52, .56, .62, 1.0, { ...g, ...M(.5, '#5a1e1a') }); B.box('obj', -.56, .62, .96, .56, 1.12, 1.06, { ...g, ...M(.5, '#5a1e1a') }); B.box('obj', -.24, .5, -.2, .24, .66, .14, { ...g, ...M(.5, '#1c1c1c') });
  // windscreen from outside
  B.grid('obj', 8, 4, (u, v) => { const x = (u - .5) * 1.16; return [x, 1.0 + v * .58, -.92 + v * .1 - nose(x) * .16]; }, { uv, flip: true, ...M(.08, '#0b0f10') });
  B.tube('obj', [[-.28, 1.0, -.62], [0, 1.03, -.68], [.28, 1.0, -.62]], .014, 6, { uv, ...M(.3, CHR, .8) });
  if (rider) { const s = '#a8874e'; B.lathe('obj', 0, .64, -.02, [[.17, 0], [.18, .2], [.21, .42], [.1, .52], [.05, .55]], 12, { uv, ...M(.85, s) }); B.lathe('obj', 0, 1.17, -.02, [[.05, 0], [.09, .08], [.1, .17], [.07, .26], [0, .29]], 11, { uv, ...M(.6, '#5a3826') }); B.lathe('obj', 0, 1.28, .0, [[.108, 0], [.1, .1], [.04, .185], [0, .19]], 11, { uv, ...M(.9, '#120f0d') }); for (const d of [-1, 1]) B.tube('obj', [[d * .2, 1.03, -.04], [d * .32, .86, -.24], [d * .27, .99, -.58]], .045, 6, { uv, ...M(.8, s) }); }
  if (passenger) { B.lathe('obj', .12, .62, .82, [[.2, 0], [.2, .25], [.22, .45], [.09, .55], [.05, .6]], 12, { uv, ...M(.85, '#3a4a5c') }); B.lathe('obj', .12, 1.2, .8, [[.05, 0], [.09, .08], [.1, .17], [.07, .26], [0, .29]], 11, { uv, ...M(.6, '#5a3826') }); }
  return B;
}

export function digits(g, s, x, y, h, col) { // seven segment, slanted a little
  const map = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' }, w = h * .52, t = h * .13, k = -.1;
  g.save(); g.transform(1, 0, k, 1, 0, 0); let cx = x - k * y;
  for (const ch of s) {
    if (ch === '.' || ch === ':') { g.fillStyle = col; if (ch === ':') { g.fillRect(cx, y + h * .28, t, t); g.fillRect(cx, y + h * .64, t, t); } else g.fillRect(cx - t * .3, y + h - t, t, t); cx += t * 1.9; continue; }
    const S = { a: [t, 0, w - 2 * t, t], b: [w - t, t * .6, t, h / 2 - t], c: [w - t, h / 2 + t * .4, t, h / 2 - t], d: [t, h - t, w - 2 * t, t], e: [0, h / 2 + t * .4, t, h / 2 - t], f: [0, t * .6, t, h / 2 - t], g: [t, h / 2 - t / 2, w - 2 * t, t] };
    for (const q in S) { const on = map[ch]?.includes(q); g.globalAlpha = on ? 1 : .07; g.fillStyle = col; g.fillRect(cx + S[q][0], y + S[q][1], S[q][2], S[q][3]); } g.globalAlpha = 1; cx += w + t * 1.5;
  }
  g.restore(); return cx;
}
const QR = 'juovz a6sld ejyvx ekpjx ejn19 a5jr5 jvfy7 2a68 a7hla h8muo fskkj jhka3 1i357 fxk6k daogb bvgpb ddmgm 1s7s ju0kd a63vc ejsan ejqvf ejbfp a62c1 jvaht'.split(' ');

export class Cabin extends Group {
  constructor(A) {
    super(); const W = A.sign.map.white, uv = W, mat = objMat(A.signT, true); this.mat = mat; this.A = A;
    const make = fn => { const B = new Builder(); fn(B); const G = new Group(); for (const m of B.meshes({ obj: mat })) { m.frustumCulled = false; G.add(m); } return G; };
    this.glass = new Mesh(new PlaneGeometry(1.16, .62, 1, 1), glassMat()); this.glass.position.set(0, 1.285, -.8); this.glass.rotation.x = .1; this.glass.frustumCulled = false; this.add(this.glass);
    const g = { uv, seg: 9 };
    this.shell = make(B => {
      // dash: a pressed-steel shelf with a rolled lip, then a sloping panel
      B.grid('obj', 20, 12, (u, v) => { const x = (u - .5) * 1.36, P = [[-.86, .985], [-.74, .975], [-.64, .97], [-.6, .955], [-.585, .925], [-.6, .895], [-.625, .86], [-.63, .78], [-.6, .66], [-.56, .5], [-.55, .42], [-.5, .36], [-.1, .34]]; const p = P[Math.round(v * 12)]; const c = 1 - Math.pow(Math.abs(u - .5) * 2, 3); return [x, p[1] - .012 * (1 - c), p[0] - .05 * c * (v < .5 ? 1 : .3)]; }, { uv, flip: true, ...M(.3, GREEN) });
      B.tube('obj', [[-.67, .94, -.565], [-.3, .945, -.62], [0, .946, -.632], [.3, .945, -.62], [.67, .94, -.565]], .009, 6, { uv, ...M(.35, YELLOW) });
      // rubber seal and painted frame around the glass
      const loop = (x, y0, y1, r, z) => { const o = []; for (const [cx, cy, a0] of [[x - r, y1 - r, 0], [-x + r, y1 - r, 1.571], [-x + r, y0 + r, 3.142], [x - r, y0 + r, 4.712]]) for (let i = 0; i <= 5; i++) { const a = a0 + i / 5 * 1.571; const yy = cy + Math.sin(a) * r; o.push([cx + Math.cos(a) * r, yy, z + (yy - 1.28) * .1]); } o.push(o[0]); return o; };
      B.tube('obj', loop(.575, .985, 1.585, .07, -.785), .012, 7, { uv, ...M(.55, RUB) }); B.tube('obj', loop(.592, .968, 1.604, .082, -.777), .013, 7, { uv, ...M(.32, YELLOW) });
      for (const s of [-1, 1]) { B.tube('obj', [[s * .635, .9, -.72], [s * .64, 1.25, -.74], [s * .625, 1.6, -.72], [s * .6, 1.68, -.6]], .017, 8, { uv, ...M(.4, '#23282a', .3) }); B.tube('obj', [[s * .64, .3, .12], [s * .645, 1.1, .1], [s * .62, 1.6, .08]], .02, 8, { uv, ...M(.4, '#23282a', .4) }); }
      // canopy from inside, two steel bows, stitched edge, dripping rubber flap
      B.grid('obj', 18, 16, (u, v) => { const z = -.82 + v * 1.7, t = (u - .5) * 2, e = Math.pow(Math.abs(t), 5); return [t * .66, 1.69 + .035 * Math.sin(v * 3.1) - .13 * e + .006 * Math.cos(v * 40), z]; }, { uv, flip: true, ...M(.95, '#5e4526') });
      for (const z of [-.42, .06]) B.tube('obj', [-1, -.8, -.4, 0, .4, .8, 1].map(t => [t * .64, 1.675 - .13 * Math.abs(t) ** 5, z]), .012, 7, { uv, ...M(.35, '#3a3d3d', .6) });
      for (const s of [-1, 1]) B.grid('obj', 120, 2, (u, v) => { const z = -.8 + u * 1.7; return [s * (.665 + .01 * v), 1.585 - v * (.03 + .014 * Math.abs(Math.sin(u * 47))), z]; }, { uv, ...M(.7, '#121314') });
      B.rect('obj', -.56, 1.545, .56, 1.612, -.752, A.sign.map.visor, M(.5, '#fff', 0, .035));
      // QR card, wired to the dash like every shop in the city
      B.move(.31, .862, -.602, 0, () => { B.box('obj', -.058, -.075, -.004, .058, .062, .002, { ...g, ...M(.25, '#f4f1e6') }); B.rect('obj', -.056, -.073, .056, .06, .0035, A.sign.map.qr, M(.3, '#fff', 0, .05)); }, -.16);
      // switches and a coin tray
      for (let i = 0; i < 3; i++) B.move(.12 + i * .045, .87, -.612, 0, () => B.lathe('obj', 0, 0, 0, [[.015, 0], [.013, .012], [0, .014]], 9, { uv, ...M(.35, ['#c0392b', '#d8d4c6', '#2b2b2b'][i], .1) }), Math.PI / 2 - .15);
    }); this.add(this.shell);
    this.bar = make(B => { // handlebar, origin at the column
      B.tube('obj', [[-.335, .012, .1], [-.23, .02, .05], [-.09, .035, .0], [0, .038, -.005], [.09, .035, 0], [.23, .02, .05], [.335, .012, .1]], .013, 8, { uv, ...M(.18, CHR, .95) });
      for (const s of [-1, 1]) { B.tube('obj', Array.from({ length: 13 }, (_, i) => [s * (.22 + i * .0105), .0205 - i * .0008, .045 + i * .0052]), t => .0185 + .0018 * Math.sin(t * 42), 10, { uv, ...M(.8, '#17181a') }); B.tube('obj', [[s * .19, .03, .02], [s * .24, .018, .0], [s * .335, .0, .045]], .0062, 6, { uv, ...M(.25, CHR, .9) }); B.box('obj', s * .18 - .022, .008, .0, s * .18 + .022, .052, .05, { ...g, ...M(.5, '#1b1c1d') }); }
      B.grid('obj', 18, 8, (u, v) => { const a = u * 6.2832, P = [[.0, .06], [.055, .058], [.07, .045], [.076, .01], [.072, -.04], [.05, -.09], [.03, -.14], [.028, -.22], [.028, -.24]][Math.round(v * 8)]; return [Math.cos(a) * P[0] * 1.15, P[1], -Math.sin(a) * P[0] - .015]; }, { wrapU: true, flip: true, uv, ...M(.35, '#1d2022') });
      B.move(0, .0605, -.012, 0, () => B.grid('obj', 18, 1, (u, v) => { const a = u * 6.2832, R = v ? .058 : 0; return [Math.cos(a) * R, 0, -Math.sin(a) * R]; }, { wrapU: true, uv, ...M(.2, '#e9e3cf', 0, .25) }), .35);
    }); this.barG = new Group(); this.barG.position.set(0, .945, -.5); this.barG.rotation.x = .34; this.barG.add(this.bar); this.add(this.barG);
    // speedo needle dial as a live canvas
    this.dialC = canvas(192, 192); this.dialT = new CanvasTexture(this.dialC); this.dialT.colorSpace = SRGBColorSpace; const live = (t, tw = '#fff', gl = .9) => { const m = objMat(t, true); const B = new Builder(); B.rect('obj', -.5, -.5, .5, .5, 0, [0, 0, 1, 1], M(.35, tw, 0, gl)); const q = B.meshes({ obj: m })[0]; q.frustumCulled = false; return q; };
    this.dial = new Group(); const dm = live(this.dialT, '#fff', .55); dm.matrixAutoUpdate = true; dm.scale.setScalar(.112); this.dial.add(dm); this.dial.position.set(0, .068, -.008); this.dial.rotation.x = -Math.PI / 2 + .42; this.barG.add(this.dial);
    // fare meter
    this.mC = canvas(512, 288); this.mT = new CanvasTexture(this.mC); this.mT.colorSpace = SRGBColorSpace; this.mT.anisotropy = 4; this.meter = new Group(); this.meter.add(make(B => { B.box('obj', -.098, -.055, -.05, .098, .06, 0, { ...g, ...M(.35, '#23272a') }); B.box('obj', -.104, -.062, -.054, .104, -.055, .006, { ...g, ...M(.3, CHR, .8) }); B.box('obj', -.104, .06, -.054, .104, .066, .006, { ...g, ...M(.3, CHR, .8) }); B.tube('obj', [[0, -.06, -.03], [0, -.1, -.03]], .012, 7, { uv, ...M(.4, '#333', .5) }); }));
    const mm = live(this.mT, '#fff', 1.1); mm.matrixAutoUpdate = true; mm.scale.set(.19, .107, 1); mm.position.set(0, .0025, .003); this.meter.add(mm); this.add(this.meter);
    // flag on the meter, flips down when hired
    this.flag = new Group(); this.flag.add(make(B => { B.box('obj', -.004, 0, -.003, .004, .055, .003, { ...g, ...M(.3, CHR, .8) }); B.rect('obj', -.05, .02, .05, .058, .004, A.sign.map.hire, M(.4, '#fff', 0, .3)); B.quad('obj', [.05, .02, -.004], [-.05, .02, -.004], [-.05, .058, -.004], [.05, .058, -.004], A.sign.map.hire, M(.4, '#fff', 0, .3)); })); this.flag.position.set(0, .065, -.02); this.meter.add(this.flag);
    // mirror with the person in the back seat
    this.mirC = canvas(384, 144); this.mirT = new CanvasTexture(this.mirC); this.mirT.colorSpace = SRGBColorSpace; this.mir = new Group(); this.mir.add(make(B => { B.grid('obj', 20, 5, (u, v) => { const a = u * 6.2832, k = [0, .8, 1, 1, .98, .94][Math.round(v * 5)], z = [-.022, -.02, -.008, .004, .008, .008][Math.round(v * 5)]; const c = Math.cos(a), s = Math.sin(a), n = 4; const q = Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, -1 / n); return [c * q * .108 * k, s * q * .043 * k, z]; }, { wrapU: true, uv, ...M(.4, '#17191a') }); B.tube('obj', [[0, .04, -.01], [0, .08, -.02]], .006, 6, { uv, ...M(.3, CHR, .9) }); }));
    const mr = live(this.mirT, '#fff', .8); mr.matrixAutoUpdate = true; mr.scale.set(.196, .076, 1); mr.position.z = .0085; this.mir.add(mr); this.mir.rotation.x = .16; this.add(this.mir);
    // jasmine and marigold string
    this.str = new Group(); this.str.add(make(B => { const bead = (a, b) => Array.from({ length: 9 }, (_, q) => { const t = q / 8 * Math.PI; return [Math.sin(t) * a + 1e-5, -Math.cos(t) * b]; }); for (let i = 0; i < 14; i++) { const mg = i % 5 === 4; B.lathe('obj', Math.sin(i * 2.1) * .003, -.02 - i * .0098, 0, mg ? bead(.0105, .0075) : bead(.0062, .0056), 14, { uv, ...M(.8, mg ? '#f39a12' : '#fbf8e8') }); } B.lathe('obj', 0, -.168, 0, bead(.0135, .012), 16, { uv, ...M(.7, '#f2b31c') }); })); this.add(this.str);
    // bulb horn
    this.horn = new Group(); this.horn.add(make(B => { const br = M(.16, '#d9a441', .95); B.move(0, 0, 0, 0, () => B.lathe('obj', 0, 0, 0, [[.052, .13], [.04, .118], [.022, .09], [.013, .05], [.011, 0], [.013, -.012]], 16, { uv, ...br }), -1.2, .35); }));
    this.bulb = new Group(); this.bulb.add(make(B => B.lathe('obj', 0, 0, 0, [[0, -.05], [.022, -.045], [.034, -.025], [.034, -.002], [.02, .02], [.012, .034]], 14, { uv, ...M(.55, '#141516') }))); this.bulb.position.set(.006, -.03, .03); this.horn.add(this.bulb); this.add(this.horn);
    // wiper
    this.wip = new Group(); this.wip.add(make(B => { B.tube('obj', [[0, 0, 0], [0, .34, .004]], .0042, 5, { uv, ...M(.4, '#1a1b1c') }); B.box('obj', -.003, .13, -.005, .003, .625, .003, { ...g, ...M(.6, '#0d0e0f') }); B.lathe('obj', 0, -.012, 0, [[.018, 0], [.016, .02], [0, .024]], 10, { uv, ...M(.4, '#222') }); })); this.wip.position.set(0, -.335, .012); this.glass.add(this.wip);
    this.flagA = 0; this.swing = [0, 0]; this.layout(1.6);
  }
  layout(aspect) {
    const p = aspect < 1; this.portrait = p;
    this.meter.position.set(p ? -.105 : -.37, p ? .985 : 1.045, p ? -.7 : -.72); this.meter.rotation.set(p ? -.06 : 0, p ? .12 : .34, 0); this.meter.scale.setScalar(p ? .82 : 1.02);
    this.mir.position.set(p ? .055 : .16, p ? 1.5 : 1.545, -.7); this.mir.rotation.y = p ? -.08 : -.22; this.mir.scale.setScalar(p ? .55 : .8); this.str.position.set(p ? .055 : -.5, p ? 1.478 : 1.575, -.735);
    this.horn.position.set(p ? .175 : .47, p ? .985 : .985, -.7); this.horn.scale.setScalar(.78); this.str.scale.setScalar(p ? .34 : .8);
  }
  draw(info) {
    const g = this.mC.getContext('2d'), red = '#ff3a22'; g.fillStyle = '#160605'; g.fillRect(0, 0, 512, 288); g.strokeStyle = '#3a3f42'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 278);
    g.fillStyle = '#d8d2c0'; g.font = `600 25px ${UI}`; g.fillText('Fare ₹', 30, 48); g.fillText('km', 30, 196); g.fillText('Waiting', 262, 196); digits(g, info.fare.padStart(5, ' '), 150, 34, 104, red); digits(g, info.km, 30, 212, 48, red); digits(g, info.wait, 262, 212, 48, red); g.fillStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(300, 0); g.lineTo(120, 288); g.lineTo(0, 288); g.fill(); this.mT.needsUpdate = true;
  }
  drawDial(v) {
    const g = this.dialC.getContext('2d'); g.clearRect(0, 0, 192, 192); g.fillStyle = '#101214'; g.fillRect(0, 0, 192, 192); g.fillStyle = '#e8e2cd'; g.beginPath(); g.arc(96, 96, 90, 0, 7); g.fill(); g.fillStyle = '#1a1a1a'; g.font = `600 20px ${UI}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i <= 6; i++) { const a = -3.9 + i / 6 * 4.66, c = Math.cos(a), s = Math.sin(a); g.save(); g.translate(96 + c * 80, 96 + s * 80); g.rotate(a); g.fillRect(-9, -2, 14, 4); g.restore(); g.fillText(i * 10, 96 + c * 56, 97 + s * 56); }
    const a = -3.9 + Math.min(1, v / 60) * 4.66; g.strokeStyle = '#c62516'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(96 - Math.cos(a) * 14, 96 - Math.sin(a) * 14); g.lineTo(96 + Math.cos(a) * 66, 96 + Math.sin(a) * 66); g.stroke(); g.fillStyle = '#222'; g.beginPath(); g.arc(96, 96, 9, 0, 7); g.fill(); this.dialT.needsUpdate = true;
  }
  drawMirror(t, lamp, lid) { // back seat: the hood's rear window, a passenger, a laptop
    const g = this.mirC.getContext('2d'); g.fillStyle = '#0c0b0c'; g.fillRect(0, 0, 384, 144); const q = g.createLinearGradient(0, 20, 0, 80); q.addColorStop(0, '#2c2a30'); q.addColorStop(1, `rgb(${60 + lamp * 90},${44 + lamp * 50},${36 + lamp * 12})`); g.fillStyle = q; g.fillRect(112, 20, 160, 58);
    for (let i = 0; i < 9; i++) { const x = 112 + ((i * 53 + t * 9) % 160); g.fillStyle = i % 3 ? 'rgba(255,160,70,.45)' : 'rgba(255,240,200,.5)'; g.beginPath(); g.arc(x, 38 + (i * 17) % 34, 3 + i % 4, 0, 7); g.fill(); }
    const gl = lid * (.9 + .1 * Math.sin(t * 7)); g.fillStyle = '#16171b'; g.beginPath(); g.moveTo(150, 144); g.quadraticCurveTo(152, 96, 196, 92); g.quadraticCurveTo(242, 96, 246, 144); g.fill(); g.fillStyle = '#17120f'; g.beginPath(); g.ellipse(198, 66, 21, 27, 0, 0, 7); g.fill(); g.fillRect(189, 84, 18, 16);
    if (gl > .02) { const r = g.createRadialGradient(198, 128, 4, 198, 112, 74); r.addColorStop(0, `rgba(190,225,255,${.75 * gl})`); r.addColorStop(1, 'rgba(120,170,220,0)'); g.fillStyle = r; g.fillRect(110, 40, 180, 104); g.fillStyle = `rgba(214,236,255,${.95 * gl})`; g.fillRect(160, 128, 78, 16); } this.mirT.needsUpdate = true;
  }
  /** Which cabin object is under this ray: 'horn' | 'qr' | null, by projected distance. */
  update(dt, st) {
    this.barG.rotation.y = st.steer * .42; uWipe.value = st.wipe; this.wip.rotation.z = -1.02 * Math.cos(st.wipe) - .5 * st.park;
    this.flagA += ((st.hired ? 1 : 0) - this.flagA) * (1 - Math.exp(-dt * 9)); this.flag.rotation.x = -this.flagA * 1.9;
    const s = this.swing; s[1] += (-s[0] * 34 - s[1] * 1.6 + st.lat * 3.2) * dt; s[0] += s[1] * dt; this.str.rotation.z = Math.max(-.7, Math.min(.7, s[0])); this.str.rotation.x = st.pitchS * 1.5;
    const sq = st.honk; this.bulb.scale.set(1 + sq * .12, 1 - sq * .1, 1 - sq * .45);
  }
}
export function autoSigns(A) {
  A.sign.add('white', 16, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(-2, -2, w + 4, h + 4); });
  A.sign.add('visor', 760, 46, (g, w, h) => { board(g, w, h, ['#7e1613', '#5c0f0e'], [], {}); g.fillStyle = '#ffd24a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 36px ${HAND}`; g.fillText('ಬೆಂಗಳೂರು', w / 2, h * .56); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#f7f0d8' : '#2f8f5b'; g.beginPath(); const x = w / 2 + s * (120 + i * 27); g.moveTo(x, 8); g.lineTo(x + 11, h / 2); g.lineTo(x, h - 8); g.lineTo(x - 11, h / 2); g.fill(); } });
  A.sign.add('hire', 200, 76, (g, w, h) => { g.fillStyle = '#c4241b'; g.fillRect(-2, -2, w + 4, h + 4); g.fillStyle = '#fff'; g.font = `700 38px ${CHUNK}`; g.textAlign = 'center'; g.fillText('For hire', w / 2, 52); });
  A.sign.add('plate', 240, 62, (g, w, h) => { g.fillStyle = '#e9b81e'; g.fillRect(-2, -2, w + 4, h + 4); g.strokeStyle = '#1a1a1a'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#141414'; g.font = `700 36px ${CHUNK}`; g.textAlign = 'center'; g.fillText('KA 01', w / 2, 46); });
  A.sign.add('rearA', 640, 242, (g, w, h) => { board(g, w, h, ['#22603f', '#174a2f'], [['ಹಾರ್ನ್ ಮಾಡಿ', .42, '#ffd23f'], ['Sound horn', .42, '#fff6de']], { border: '#e9b21c', drop: '#7e1613' }); });
  A.sign.add('rearP', 900, 340, (g, w, h) => { board(g, w, h, ['#22603f', '#174a2f'], [['Prod is fine,', .46, '#ffd23f'], ['trust me.', .44, '#fff6de']], { border: '#e9b21c', drop: '#7e1613', wear: .25, pad: .05 }); });
  A.sign.add('qr', 336, 396, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(-2, -2, w + 4, h + 4); const n = QR.length, m = Math.floor((w - 60) / n), o = (w - m * n) / 2; g.fillStyle = '#101010'; QR.forEach((r, y) => { const b = parseInt(r, 36).toString(2).padStart(n, '0'); for (let x = 0; x < n; x++) if (b[x] === '1') g.fillRect(o + x * m, 26 + y * m, m, m); }); g.fillStyle = '#1f5a3a'; g.font = `700 42px ${CHUNK}`; g.textAlign = 'center'; g.fillText('Scan to write', w / 2, h - 30); });
}
