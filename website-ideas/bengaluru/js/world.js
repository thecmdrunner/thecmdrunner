// Lays the street out and returns everything the loop needs.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Group, Mesh, Scene, Sprite, SpriteMaterial, SRGBColorSpace } from 'three';
import { Builder, rng } from './build.js';
import { Atlas, canvas, cutAtlas, facadeAtlas, paver, plaster, slidesCanvas } from './paint.js';
import { groundMat, haloMesh, makeNoise, objMat, rainMesh, skyMesh, statMat, tex, U, uGust, wireMesh } from './gfx.js';
import { facade, frame, HALF, heading, LINE, pos } from './road.js';
import { barricade, building, compound, covered, dog, ground, palm, person, pole, strand, tree } from './street.js';
import { cinema, copverse, copverseCanvas, gate, helloWall, namma112, pipeline, screens, soudha, stopSigns, viaduct, wrapped } from './stops.js';
import { autoSigns, exterior } from './auto.js';
import { house, room } from './flat.js';

export const POTS = [[52, -2.4, .7], [73, -1.4, .8], [119, -2.6, .75], [172, -1.6, .9], [193, -2.5, .6], [246, -1.5, .7], [329, -2.3, .85], [371, -1.4, .7], [388, -2.7, .8], [452, -1.7, .8], [470, -2.6, .7], [535, -1.6, .9], [572, -2.2, .7]];
export const HUMPS = [64, 332, 462, 552];
const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });

export async function buildWorld(phone, step) {
  const [mz, cp, lg] = await Promise.all(['assets/mirzapur-painted.jpg', 'assets/copverse-painted.jpg', 'assets/slidesgpt-logo.png'].map(img)); await step();
  U.uNoise.value = makeNoise(); const k = phone ? .5 : 1, A = { fac: facadeAtlas(k), cut: cutAtlas(k) }; await step();
  A.sign = new Atlas(2048, phone ? .75 : 1, false, 3072); A.logo = lg; autoSigns(A); stopSigns(A); await step();
  const scene = new Scene(), group = new Group(); scene.add(group); const B = new Builder(), live = {}, mats = {};
  mats.wall = statMat(tex(plaster(phone ? 512 : 1024), true)); mats.fac = statMat(null); mats.sign = statMat(null); mats.cut = statMat(null, { cut: true, two: true }); mats.leaf = statMat(null, { cut: true, two: true, sway: true });
  mats.scr = statMat(tex(slidesCanvas(lg, phone ? .5 : .75)), { screens: true }); mats.mirz = statMat(tex(mz)); mats.cop = statMat(tex(copverseCanvas(cp))); A.signT = new CanvasTexture(A.sign.c); A.signT.colorSpace = SRGBColorSpace; mats.obj = objMat(A.signT, false);
  const ctx = { B, A, mats, live, group };

  const hello = helloWall(ctx, innerHeight > innerWidth);
  compound(B, A, -46, 26, 1, { h: 2.2, col: '#c9cbb8', plants: .5, seed: 5 });
  const sh = ['bakery', 'medical', 'provision', 'darshini', 'tailor', 'flowers', 'xerox', 'cycle', 'shut'];
  const row = (side, list) => { for (const [s, w, f, shops, o] of list) building(B, A, s, side, w, f, { shops, seed: s * 3 + side, ...o }); };
  row(-1, [[36.5, 10, 2, ['bakery', 'medical']], [47, 10, 3, ['darshini', 'darshini']], [57.5, 10, 2, ['shut', 'provision']], [68, 10, 3, ['tailor', 'xerox']], [78.5, 10, 2, ['flowers', 'provision']], [89, 10, 3, ['medical', 'shut']], [99.5, 10, 2, ['cycle', 'bakery']], [110, 10, 3, ['provision', 'tailor']], [120.5, 10, 2, ['shut', 'flowers']], [170, 10, 2, ['bakery', 'cycle']], [181, 10, 3, ['tailor', 'medical']], [192, 10, 2, ['darshini', 'provision']], [217.5, 11, 3, ['medical', 'darshini']], [229, 11, 2, ['xerox', 'shut']], [240, 10, 3, ['provision', 'bakery']], [250.8, 9.5, 2, ['cycle', 'tailor']]]);
  row(1, [[31.5, 10, 3, ['provision', 'xerox']], [42, 10, 2, ['tailor', 'cycle']], [52.5, 10, 3, ['shut', 'medical']], [63, 10, 2, ['darshini', 'flowers']], [73.5, 10, 2, ['provision', 'shut']], [84, 9.5, 1, ['xerox', 'bakery']], [126, 10, 3, ['bakery', 'provision']], [136.5, 10, 2, ['medical', 'tailor']], [147, 10, 3, ['shut', 'cycle']], [157.5, 10, 2, ['darshini', 'xerox']], [168, 10, 3, ['provision', 'flowers']], [179, 10, 2, ['tailor', 'shut']], [190, 10.5, 3, ['bakery', 'darshini']], [237, 11, 2, ['provision', 'medical']], [248.6, 11, 3, ['cycle', 'xerox']]]);
  await step();
  cinema(ctx); copverse(ctx); namma112(ctx); screens(ctx); await step();
  row(-1, [[320, 10, 2, ['bakery', 'xerox']], [331, 10, 3, ['tailor', 'provision']], [342, 10, 2, ['flowers', 'medical']], [353, 10, 3, ['shut', 'darshini']], [364, 10, 2, ['cycle', 'shut']]]);
  row(1, [[320, 10, 3, ['medical', 'provision']], [331, 10, 2, ['darshini', 'tailor']], [339.8, 6.6, 3, ['shut']], [370, 11, 2, ['shut', 'provision']]]);
  const film = pipeline(ctx), gov = gate(ctx); soudha(ctx); viaduct(ctx); wrapped(ctx); await step();
  compound(B, A, 372, 466, -1, { h: 1.25, col: '#9d9a8d', plants: .25, band: null, seed: 3 }); compound(B, A, 376, 392, 1, { h: 2.3, col: '#b9b5a4', plants: .5, seed: 8 }); compound(B, A, 458, 470, 1, { h: 2.3, col: '#b9b5a4', plants: .4, seed: 9 });
  row(1, [[486, 10, 2, ['provision', 'shut']], [496.5, 10, 3, ['tailor', 'bakery']], [507, 10, 2, ['darshini', 'medical']], [518, 10, 3, ['shut', 'xerox']], [529, 10, 2, ['flowers', 'provision']]]); row(-1, [[527, 10, 3, ['medical', 'provision']], [538, 10, 2, ['bakery', 'shut']]]);
  // the lane home: houses, not shops
  const lane = (side, list) => { for (const [s, w, f, o] of list) building(B, A, s, side, w, f, { shops: [null, null, null], seed: s * 5 + side, back: 1.7, ...o }); }; lane(-1, [[549, 10, 2], [560, 10, 1], [571, 10, 2], [582, 10, 1], [593, 10, 2]]); lane(1, [[540, 10, 2], [551, 10, 1], [562, 10, 2], [573, 10, 2], [584, 10, 1], [595, 10, 2]]);
  compound(B, A, 544, 604, -1, { h: 1.35, col: '#d9cba8', plants: .75, seed: 21, off: LINE - .3 }); compound(B, A, 535, 604, 1, { h: 1.35, col: '#c4cdb6', plants: .75, seed: 22, off: LINE - .3 });
  house(ctx); const home = room(ctx); await step();

  // trees where the footpath would have them
  const N = phone ? 95 : 165, T = (s, x, o) => tree(B, A, s, x, { n: N, seed: s | 0, ...o });
  T(-9, -5.4, { k: 1.15 }); T(23.5, -5.5, { k: 1.12, lean: 1.2, petals: true }); T(-4, 5.6); T(27, 5.5, { k: .95, lean: -1 }); T(61, 5.4, { k: .85, lean: -1 }); T(74, -5.4, { k: .85, lean: 1 }); T(129, -5.6, { k: .9 }); T(168, -5.5, { k: .85, lean: 1, petals: true }); T(198, 5.7, { k: .9 }); T(319, 5.5, { k: .8 }); T(361, -5.5, { k: .85, lean: 1 });
  for (const [s, x, o] of [[377, -5.6, { k: 1.1, lean: 1.6 }], [383, 5.7, { k: 1.15, lean: -1.6 }], [392, -5.7, { k: 1.2, lean: 1.4, petals: true }], [402, 5.7, { k: 1.1, lean: -1.4 }], [411, 5.8, { k: .8, lean: -.6 }], [438, 5.8, { k: 1.1, lean: -1.4 }], [422, -5.7, { k: 1.15, lean: 1.5 }], [436, -5.7, { k: 1.1, lean: 1.3 }], [451, -5.6, { k: 1.05, lean: 1.2 }], [454, 5.7, { k: 1.05, lean: -1.2 }]]) T(s, x, o);
  T(545, 5.3, { k: .85, lean: -1 }); T(566, -5.3, { k: .85, lean: 1, petals: true }); T(588, 5.3, { k: .75, lean: -.8 }); palm(B, A, 601, -7.3, { k: .85 }); palm(B, A, 604, 5.8, { k: .7, seed: 4 }); palm(B, A, 30, 7.4, { k: 1.1, seed: 2 });
  await step();
  // poles and wires; the government wall gets no street light
  let pv = { '-1': null, 1: null }; const lampS = []; for (let i = 0, s = -20; s < 606; i++, s += 19.5) { const side = i % 2 ? 1 : -1, dark = s > 396 && s < 456, skip = (s > 202 && s < 226) || (s > 131 && s < 141) || s > 592 || (s > 344 && s < 356); if (skip) { pv[side] = null; continue; } pole(B, A, s, side, { lamp: !dark, box: i % 6 === 3, seed: i }); lampS.push(s); if (pv[side] !== null) strand(B, pv[side], side * (HALF + .42), s, side * (HALF + .42), phone ? 6 : 9, i); if (i % 3 === 0 && !dark) strand(B, s, side * (HALF + .42), s + 9, -side * (LINE + .1), 3, i + 9); pv[side] = s; }
  // people and sleepers
  const r = rng(71), um = ['#17181b', '#17181b', '#2a3a58', '#7a1e22', '#c89a2a', '#2c5a48']; B.tag = 'crowd'; const spots = [[34, -1], [45, -1], [48.6, -1], [50, -1], [40, 1], [55, 1], [66, 1], [70, -1], [88, -1], [111, -1], [128, 1], [140, 1], [172, -1], [184, 1], [194, -1], [219, -1], [238, 1], [243, -1], [322, -1], [333, 1], [345, -1], [366, -1], [497, 1], [509, 1], [528, -1]];
  spots.forEach(([s, side], i) => { const a = i % 5; B.at(facade(s, side, HALF + .75 + r() * .7), s, () => person(B, A, 0, 0, r() * 6.3, { seed: i + 3, umb: a !== 3 ? um[i % 6] : null, saree: a === 1 ? ['#b8324e', '#2f6a5a', '#c47a1e', '#5b3f86'][i % 4] : null, lungi: a === 2, phone: a === 3 })); }); B.tag = '';
  for (const [s, x] of [[29, -5.2], [97, -5.3], [236, -5.4], [555, -5.1]]) B.at(frame(s, x), s, () => dog(B, 0, 0, s, s % 2 ? '#a9824f' : '#5a4632'));
  for (const [s, x, c] of [[17, 3.6, '#a4adb0'], [98, 3.5, '#8f9aa6'], [176, -3.5, '#a4adb0'], [248, 3.5, '#b0a58c'], [325, 3.5, '#a4adb0'], [558, 3.5, '#a4adb0'], [579, -3.6, '#8f9aa6']]) covered(B, s, x, c, s);
  ground(B, A); await step();

  mats.fac.uniforms.map.value = tex(A.fac.c); mats.sign.uniforms.map.value = tex(A.sign.c); A.signT.needsUpdate = true; A.signT.generateMipmaps = true; A.signT.anisotropy = 8; const ct = tex(A.cut.c); mats.cut.uniforms.map.value = ct; mats.leaf.uniforms.map.value = ct;
  // smaller chunk objects are drawn once in the main pass only
  for (const m of B.meshes(mats, { leaf: .38, cut: .4 })) { group.add(m); } await step();

  // carriageway, footpaths, bare ground
  const P = [], R = [], L = [], I = [], X = []; for (let x = -HALF; x <= HALF + .01; x += HALF / 7) X.push([x, 0, 0]); const out = [0, 0, 0, 0];
  const strip = (xs, kind, y, s0, s1, ds) => { const n = xs.length, b0 = P.length / 3, rows = Math.round((s1 - s0) / ds); for (let j = 0; j <= rows; j++) { const s = s0 + j * ds, h = heading(s); for (const x of xs) { const p = pos(s, x); P.push(p.x, y, p.z); let pk = 0; for (const [ps, px, pr] of POTS) pk = Math.max(pk, 1 - Math.hypot(s - ps, (x - px) * 1.1) / (pr * 1.5)); let hy = 0; R.push(x, s, kind + (kind === 0 ? -Math.max(0, pk) : 0)); B.bakeAt(p.x, y, p.z, 0, 1, 0, .1, out); L.push(...out); } } for (let j = 0; j < rows; j++) for (let i = 0; i < n - 1; i++) { const a = b0 + j * n + i; I.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); } };
  strip(X.map(q => q[0]), 0, 0, -60, 612, .7); for (const d of [-1, 1]) { const xs = [HALF, HALF + .65, HALF + 1.3, LINE + .3].map(v => v * d); if (d < 0) xs.reverse(); strip(xs, 1, .15, -60, 202, 1); strip(xs, 1, .15, 211, 612, 1); const ys = [LINE, LINE + 5, LINE + 12, LINE + 22, LINE + 60].map(v => v * d); if (d < 0) ys.reverse(); strip(ys, 2, -.02, -60, 612, 4); } strip([-7.4, -4, 0, 4, 7.4], 1, .012, 602, 612, 1);
  const gg = new BufferGeometry(); gg.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); gg.setAttribute('rd', new BufferAttribute(new Float32Array(R), 3)); gg.setAttribute('lit', new BufferAttribute(new Float32Array(L), 4)); gg.setIndex(new BufferAttribute(new Uint32Array(I), 1)); const gm = new Mesh(gg, groundMat(tex(paver(), true))); gm.layers.set(2); gm.frustumCulled = false; scene.add(gm);
  const sky = skyMesh(); scene.add(sky); const halo = haloMesh(B.halos.filter(h => h.kind < 5)); home.out = haloMesh(B.halos.filter(h => h.kind === 7)); scene.add(home.out); home.glow = haloMesh(B.halos.filter(h => h.kind === 5)); scene.add(home.glow); halo.layers.enable(1); scene.add(halo); const wires = wireMesh(B.wires); wires.layers.set(2); scene.add(wires); const rain = rainMesh(phone ? 2600 : 5200); rain.layers.set(2); scene.add(rain);

  // vehicles
  const glow = (() => { const c = canvas(64, 64), g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.18, 'rgba(255,255,255,.5)'); q.addColorStop(.5, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new CanvasTexture(c); })();
  const spr = (g, x, y, z, s, col, o = 1) => { const m = new Sprite(new SpriteMaterial({ map: glow, color: col, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); m.material.color.multiplyScalar(o * 1.6); m.position.set(x, y, z); m.scale.setScalar(s); g.add(m); return m; };
  const veh = (B2, lamps) => { const g = new Group(); for (const m of B2.meshes({ obj: mats.obj, fac: mats.fac })) g.add(m); for (const l of lamps) spr(g, ...l); g.matrixAutoUpdate = false; scene.add(g); return g; }; const HL = [0, .72, -1.25, 1.7, '#ffe2a6', 1], TL = [[-.52, .44, 1.32, .5, '#ff2a12', .55], [.52, .44, 1.32, .5, '#ff2a12', .55]];
  const mine = veh(exterior(A, A.sign.map.rearA, { rider: false }), [HL, ...TL]), rode = veh(exterior(A, A.sign.map.rearA, { passenger: true }), [HL, ...TL]), last = veh(exterior(A, A.sign.map.rearP), TL), t1 = veh(exterior(A, A.sign.map.rearA, { passenger: true }), [HL, ...TL]), t2 = veh(exterior(A, A.sign.map.rearA), [HL, ...TL]);
  const bus = new Builder(), F = A.fac.map; bus.box('fac', -1.2, .4, -4.6, 1.2, 3.1, 4.6, { uv: F.bus, glow: .28, seg: 9 }); bus.rect('fac', 1.2, .4, -1.2, 3.1, -4.61, F.busF, { glow: .5 }); bus.quad('fac', [1.2, .4, -4.62], [-1.2, .4, -4.62], [-1.2, 3.1, -4.62], [1.2, 3.1, -4.62], F.busF, { glow: .5, seg: 9 }); bus.box('fac', -1.1, .08, -3.6, 1.1, .4, 3.6, { uv: F.white, tint: '#111', seg: 9 }); const busG = veh(bus, [[-.8, .95, -4.8, 2, '#fff0c8', 1], [.8, .95, -4.8, 2, '#fff0c8', 1]]);
  const sc = new Builder(), WH = { uv: A.sign.map.white, seg: 9 }, ob = (rough, tint, metal = 0) => ({ rough, tint, metal, ...WH }); for (const z of [-.62, .58]) sc.move(0, .25, z, Math.PI / 2, () => sc.grid('obj', 16, 6, (u, v) => { const a = u * 6.2832, b = v * 6.2832, q = .2 + .05 * Math.cos(b); return [Math.cos(a) * q, Math.sin(a) * q, .045 * Math.sin(b)]; }, { wrapU: true, ...ob(.8, '#141416') })); sc.grid('obj', 10, 8, (u, v) => { const a = u * 6.2832, z = -.2 + v * .95, q = .13 + .07 * Math.sin(v * 3); return [Math.cos(a) * q, .5 + Math.sin(a) * q * .9, z]; }, { wrapU: true, ...ob(.25, '#7a1e22') }); sc.box('obj', -.17, .3, -.5, .17, .95, -.42, ob(.3, '#7a1e22')); sc.tube('obj', [[-.32, 1.02, -.36], [0, 1.06, -.42], [.32, 1.02, -.36]], .018, 6, ob(.3, '#bbb', .8)); const rc = '#26436b'; sc.lathe('obj', 0, .72, .12, [[.24, 0], [.23, .2], [.25, .48], [.1, .62]], 12, ob(.35, rc)); sc.lathe('obj', 0, 1.3, .08, [[.06, 0], [.13, .06], [.145, .16], [.12, .28], [0, .33]], 14, ob(.12, '#1b1b1d')); for (const d of [-1, 1]) { sc.tube('obj', [[d * .22, 1.16, .1], [d * .33, .98, -.1], [d * .28, 1.02, -.34]], .055, 6, ob(.35, rc)); sc.tube('obj', [[d * .12, .74, .12], [d * .2, .68, -.22], [d * .16, .32, -.28]], .075, 6, ob(.4, rc)); } const scoot = veh(sc, [[0, .86, -.56, 1.4, '#fff0cf', 1], [0, .66, .84, .5, '#ff2a12', .6]]);
  const metro = new Builder(); for (let i = 0; i < 3; i++) metro.box('sign', -9.6 + i * 6.5, 9.6, -1.3, -3.2 + i * 6.5, 12.2, 1.3, { uv: A.sign.map.metro, glow: .7, kind: 3, seg: 9 }); const train = new Group(); for (const m of metro.meshes({ sign: mats.sign })) train.add(m); train.matrixAutoUpdate = false; scene.add(train);
  const winG = haloMesh([{ p: gov.window, size: 4, c: [1, .62, .28], k: .5, kind: 2 }]); scene.add(winG); const wb = new Builder(); wb.sub(gov.F, () => wb.rect('fac', 10.9, 8.75, 12.1, 10.6, -1.42, F.win2, { glow: 1.6, kind: 3 })); const winM = wb.meshes({ fac: mats.fac })[0]; scene.add(winM);
  return { scene, group, B, A, mats, live, hello, film, gov, home, rain, sky, halo, mine, rode, last, traffic: [{ g: t1, s: 150, v: 8 }, { g: scoot, s: 60, v: 11 }, { g: busG, s: 330, v: 6.5, big: 1 }, { g: t2, s: 470, v: 8.5 }], train, govWin: [winG, winM], uGust };
}
