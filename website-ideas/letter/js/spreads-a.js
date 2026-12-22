// Hello, June 2027, SlidesGPT, Indian Government, Namma 112
import { THREE, Spread, Param, Flex, Rope, sheet, solid, art, C, at, within, swing } from "./kit.js";
import { txt, para, hatch, dots, rr, serif, fat, hand } from "./cut.js";
import { boxR, boxL, vR, vL, pageR, pageL, flapR, W, H } from "./fold.js";

const PW = 140, PH = 190, clamp = THREE.MathUtils.clamp;
export const page = (draw, o = {}) => art(PW, PH, (x) => { x.fillStyle = o.stock ?? C.paper; x.fillRect(0, 0, PW, PH); if (o.border !== 0) { x.strokeStyle = o.border ?? "rgba(32,62,101,.55)"; x.lineWidth = 0.35; x.strokeRect(6.5, 6.5, PW - 13, PH - 13); } draw(x); });
// the first left page is pasted inside the cover, cloth turned in round the edge
export const pasted = (draw) => art(144, 198, (x) => { x.fillStyle = "#23406a"; x.fillRect(0, 0, 144, 198); x.fillStyle = C.paper; x.fillRect(3.2, 3.2, 140.8, 191.6); x.save(); x.translate(4, 4); x.strokeStyle = "rgba(32,62,101,.55)"; x.lineWidth = 0.35; x.strokeRect(6.5, 6.5, PW - 13, PH - 13); draw(x); x.restore(); });
const disc = (r, draw, o) => art(r * 2 + 2, r * 2 + 2, (x) => { x.translate(r + 1, r + 1); draw(x); }, o);
export { disc, PW, PH };

export async function svgLayer(app, inner, vb, w) {
  const [X, Y, VW, VH] = vb, h = (w * VH) / VW, px = Math.round(w * app.density);
  const src = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${vb.join(" ")}" width="${px}" height="${Math.round((px * VH) / VW)}">${app.stampDefs}${inner}</svg>`;
  const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src); await im.decode();
  return art(w, h, (x) => x.drawImage(im, 0, 0, w, h));
}

export const hello = {
  async build(sp) {
    const { app } = sp, K = 0.325, use = (id, t = "") => `<use href="#blr2-${id}" transform="${t}"/>`;
    sp.L = pasted((x) => {
      txt(x, "Hi, I’m", 14, 142, 17, { color: C.navy }); txt(x, "Pranav.", 14, 162, 24, { color: C.red, font: fat });
      para(x, "I live in Bengaluru.", 14, 174, 7, 110, { color: C.ink });
    });
    sp.R = page((x) => { para(x, "I build software that runs in production, and the bare metal it runs on. I’ve scaled products beyond $4M and 50K MAU.", 26, 139, 7.3, 98, { lh: 1.42 }); });
    const [main, front, steps] = await Promise.all([
      svgLayer(app, `<g>${use("wing")}<g transform="scale(-1 1)">${use("wing")}</g>${use("drum")}${use("dome")}${use("lions")}${use("tower", "translate(-119 0)")}${use("tower", "translate(119 0)")}<path d="M-104 163H104V300H-104Z" fill="#fff8e9" stroke="#203e65" stroke-width="2"/><path d="M-104 163H104V300H-104Z" fill="url(#blr2-engrave)" opacity=".5"/><path d="M-346 282H346V335H-346Z" fill="#203e65"/></g>`, [-352, 28, 704, 307], 704 * K),
      svgLayer(app, `<g>${use("portico")}${use("crest")}<path d="M-112 288H112V335H-112Z" fill="#fff8e9"/></g>`, [-130, 128, 260, 207], 260 * K),
      svgLayer(app, `<g>${use("stairs")}</g>`, [-152, 270, 304, 66], 304 * K),
    ]);
    const tufts = [145, 175, 205, 235, 265, 295, 325].map((t, i) => use("tuft" + (i % 3), `translate(${t} ${i % 2 ? 300 : 306}) scale(1.25)`)).join("") + use("tree0", "translate(330 322) scale(1.15)") + use("tree1", "translate(268 326) scale(.8)") + [160, 190, 222, 254, 286, 312].map((t, i) => use("tuft" + ((i + 1) % 3), `translate(${t} 325) scale(1.1)`)).join("");
    const hedge = await svgLayer(app, `<g>${tufts}</g><g transform="scale(-1 1)">${tufts}</g>`, [-400, 200, 800, 135], 800 * K);
    const rays = art(216, 112, (x) => {
      x.translate(108, 112); x.beginPath(); for (let i = 0; i <= 96; i++) { const a = Math.PI + (i / 96) * Math.PI, r = i % 2 ? 98 : 106; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fillStyle = "#f3dcb0"; x.fill(); x.save(); x.clip();
      for (let i = 0; i < 48; i++) { const a = Math.PI + ((i + 0.5) / 48) * Math.PI; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 110, a - 0.017, a + 0.017); x.closePath(); x.fillStyle = i % 2 ? "#d9a257" : "#cf8f45"; x.fill(); } x.restore();
      x.strokeStyle = C.red; x.lineWidth = 0.5; x.setLineDash([1.6, 1.6]); x.beginPath(); x.ellipse(0, -8, 84, 80, 0, Math.PI, 0); x.stroke();
    });
    sp.box(rays, -0.56, 0.3, { dir: -1 }); sp.box(main, -0.32, 0.4, { dir: -1, wall: [0.24, 40] }); sp.box(front, -0.1, 0.42, { dir: -1 }); sp.box(steps, 0.05, 0.42, { margin: 0.5 }); sp.box(hedge, 0.14, 0.95, { v: -0.03 });
    // sun and moon ride one wheel behind the building
    const sun = disc(14, (x) => { x.fillStyle = C.red; x.beginPath(); for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.2832, r = i % 2 ? 11.4 : 14; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.fillStyle = "#c2452f"; x.beginPath(); x.arc(0, 0, 9.4, 0, 7); x.fill(); x.fillStyle = hatch(x, "rgba(255,226,170,.75)", 1.3, 20, 0.4); x.fill(); });
    const moon = disc(13, (x) => { x.fillStyle = "#e9e4d2"; x.beginPath(); x.arc(0, 0, 12, 0, 7); x.fill(); x.fillStyle = C.navy; x.beginPath(); x.arc(0, 0, 12, -1.3, 1.9); x.arc(-3.5, 1, 10.6, 1.8, -1.2, true); x.fill(); x.fillStyle = hatch(x, "rgba(32,62,101,.35)", 1.2, 60, 0.3); x.beginPath(); x.arc(0, 0, 12, 0, 7); x.fill(); });
    const ride = (off) => () => (f) => { const h = (app.hour + off + 24) % 24, a = Math.PI - ((h - 6) / 12) * Math.PI, u = Math.cos(a) * 0.84, v = 0.08 + Math.sin(a) * 0.8; if (h < 5.2 || h > 18.8) return null; const m = (u >= 0 ? boxR : boxL)(-0.56, 0.3, -1)(f); return within(m, u, v, 0, 0.018); };
    const put = (a, off) => { const m = sheet(a, { ox: a.w / 2, oy: a.h / 2, t: 0.01 }), r = ride(off)(); sp.g.add(m); sp.items.push({ mesh: m, place: (f) => r(f) ?? { O: new THREE.Vector3(0, -3, 0), U: f.r, V: f.b, N: f.g } }); return m; };
    const s1 = put(sun, 0), s2 = put(moon, 12);
    sp.grab([s1, s2, ...sp.items.slice(0, 2).map((i) => i.mesh)], { cursor: "ew-resize", scrub: (dx) => { app.scrubHour((dx / Math.min(innerWidth, 900)) * 15); }, end: () => {} });
  },
};

export const june = {
  async build(sp) {
    const { app } = sp;
    const beams = (x, gx) => { x.save(); x.beginPath(); x.rect(6.5, 6.5, PW - 13, PH - 13); x.clip(); for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.2832; x.beginPath(); x.moveTo(gx, 70); x.arc(gx, 70, 260, a - 0.012, a + 0.012); x.closePath(); x.fillStyle = i % 2 ? "rgba(217,162,87,.5)" : "rgba(217,162,87,.26)"; x.fill(); } x.restore(); };
    sp.L = page((x) => { beams(x, 140); txt(x, "June", 14, 150, 30, { font: fat, color: C.navy }); txt(x, "2027", 14, 176, 30, { font: fat, color: C.red }); });
    sp.R = page((x) => { beams(x, 0); });
    // the gate: glow behind, doors, frame, then a paper seal across the join
    const gw = 128, gh = 90, arch = (x, hw, top, b = gh) => { x.moveTo(-hw, b); x.lineTo(-hw, top + hw * 0.72); x.quadraticCurveTo(-hw, top + hw * 0.18, 0, top); x.quadraticCurveTo(hw, top + hw * 0.18, hw, top + hw * 0.72); x.lineTo(hw, b); };
    const glow = art(gw, gh, (x) => { x.translate(gw / 2, 0); const g = x.createRadialGradient(0, 56, 2, 0, 56, 60); g.addColorStop(0, "#fff3cf"); g.addColorStop(0.5, "#f3b45a"); g.addColorStop(1, "#b9562a"); x.fillStyle = g; x.beginPath(); arch(x, 42, 9); x.fill(); }, { q: 0.4 });
    const G0 = sp.box(glow, -0.42, 0.36, { sc: 1.15, mat: { glow: 0.9 } });
    const door = (s) => art(38, 76, (x) => {
      x.beginPath(); if (s > 0) { x.save(); x.translate(0, -14); arch(x, 37, 14, 90); x.restore(); } else { x.save(); x.translate(38, -14); arch(x, 37, 14, 90); x.restore(); } x.save(); x.clip(); x.fillStyle = C.navy; x.fillRect(0, 0, 38, 76);
      x.strokeStyle = "#dcae66"; x.lineWidth = 0.5; const X = s > 0 ? 0 : 38; for (let r = 6; r < 60; r += 5) { x.beginPath(); x.arc(X, 34, r, 0, 7); x.stroke(); } for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; x.beginPath(); x.moveTo(X + Math.cos(a) * 6, 34 + Math.sin(a) * 6); x.lineTo(X + Math.cos(a) * 26, 34 + Math.sin(a) * 26); x.stroke(); }
      x.fillStyle = "#dcae66"; for (let y = 8; y < 76; y += 9) for (let q = 0; q < 4; q++) { x.beginPath(); x.arc((s > 0 ? 6 : 32) + s * q * 9, y, 0.9, 0, 7); x.fill(); } x.restore();
    });
    sp.p.pull = new Param(0, { k: 260, c: 9 });
    const DR = door(1), DL = door(-1), ang = () => sp.p.pull.v * 0.2, bR = boxR(-0.3, 0.36), bL = boxL(-0.3, 0.36);
    const big = (m) => { m.geometry = m.geometry.clone().scale(1.15, 1.15, 1); return m; };
    const mR = sp.add(sp.slit(big(sheet(DR, { ox: 38, margin: 0.2 }))), (f) => swing(bR(f), 0.44, ang())), mL = sp.add(sp.slit(big(sheet(DL, { ox: 0, margin: 0.2 }))), (f) => swing(bL(f), -0.44, -ang()));
    const frame = art(gw, gh, (x) => {
      x.translate(gw / 2, 0); x.beginPath(); arch(x, 60, 1); arch(x, 37, 14); x.fillStyle = C.cream; x.fill("evenodd"); x.save(); x.clip("evenodd"); x.fillStyle = hatch(x, "rgba(32,62,101,.55)", 1.5, 90, 0.35); x.fillRect(-64, 0, 128, 90); x.restore();
      x.strokeStyle = C.red; x.lineWidth = 1.4; x.beginPath(); arch(x, 40, 11); x.stroke(); x.lineWidth = 0.5; x.beginPath(); arch(x, 43, 9); x.stroke(); x.strokeStyle = C.navy; x.beginPath(); arch(x, 57, 3); x.stroke(); x.lineWidth = 1.2; x.beginPath(); arch(x, 55, 4.5); x.stroke();
      for (let i = 0; i < 11; i++) { const a = Math.PI + ((i + 0.5) / 11) * Math.PI; x.fillStyle = i % 2 ? C.red : C.navy; x.beginPath(); x.arc(Math.cos(a) * 49, 46 + Math.sin(a) * 38, 1.7, 0, 7); x.fill(); }
    });
    sp.box(frame, -0.24, 0.36, { sc: 1.15, margin: 0.6 });
    const tape = art(96, 15, (x) => { x.fillStyle = C.red; x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(i % 2 ? 1 : 3, (i / 8) * 15); for (let i = 8; i >= 0; i--) x.lineTo(i % 2 ? 95 : 93, (i / 8) * 15); x.fill(); x.strokeStyle = "#f1cf9b"; x.lineWidth = 0.4; x.strokeRect(6, 2, 84, 11); txt(x, "1 June", 24, 10.6, 9, { font: fat, color: "#f8e3bd", align: "center" }); txt(x, "2027", 73, 10.6, 9, { font: fat, color: "#f8e3bd", align: "center" }); });
    const T = sp.box(tape, -0.24, 0.36, { sc: 1.12, v: 0.34, lay: 2 });
    const waxG = new THREE.LatheGeometry([[0.0001, 0.02], [0.05, 0.02], [0.056, 0.03], [0.074, 0.03], [0.084, 0.018], [0.086, 0]].map((p) => new THREE.Vector2(...p)), 40).rotateX(Math.PI / 2), wax = solid(waxG, { stock: "#8e2214", gloss: 0.6, grain: 0.1, trans: 0, double: true }); wax.matrixAutoUpdate = false;
    sp.add(wax, bR, () => [0.0, 0.42, 0.2, 0.1]);
    sp.grab([mR, mL, ...T, wax, ...G0], { cursor: "grab", start: () => { sp.p.pull.held = true; app.sound.creak(); }, move: (dx, dy) => sp.p.pull.set(Math.min(1, (Math.hypot(dx, dy) / 240) ** 0.7)), end: () => { sp.p.pull.held = false; sp.p.pull.set(0); app.sound.thud(0.5); } });
    // the pad
    const units = ["days", "hours", "minutes", "seconds", "ask"], target = Date.UTC(2027, 4, 31, 18, 30), val = (i) => { const d = Math.max(0, target - Date.now()) / 1000; return i ? Math.floor(d / [0, 3600, 60, 1][i]) : Math.ceil(d / 86400); };
    const w = 66, h = 62, pads = units.map((u, i) => art(w, h, (x) => {
      x.fillStyle = "#f5eddb"; x.fillRect(0, 0, w, h); x.fillStyle = i === 4 ? C.navy : C.red; x.fillRect(0, 0, w, 9.5); x.fillStyle = "#fff5df"; for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(5 + k * 7, 4.6, 0.9, 0, 7); x.fill(); }
      x.strokeStyle = "rgba(29,27,23,.35)"; x.lineWidth = 0.3; x.setLineDash([1, 0.8]); x.beginPath(); x.moveTo(0, 11); x.lineTo(w, 11); x.stroke(); x.setLineDash([]);
      if (i === 4) { txt(x, "Ask me", w / 2, 33, 15, { font: fat, align: "center", color: C.navy }); txt(x, "in person.", w / 2, 48, 12.5, { align: "center", color: C.navy, style: "italic" }); }
      else { txt(x, val(i).toLocaleString("en-IN"), w / 2, 42, 34, { font: fat, align: "center", color: C.ink, max: w - 8 }); txt(x, u + " to go", w / 2, 55, 7.6, { align: "center", color: C.red, style: "italic" }); }
    }));
    sp.val = val; const SC = 1.24, X = 0.72, Z = 0.1, base = pageR(X - (w / 200) * SC, Z), sheets = pads.map((a, i) => { const F = new Flex(a, 5, 18, { stock: "#f3ead6", trans: 0.35 }); sp.g.add(F.mesh); return { F, a, t: new Param(0, { max: 1.2 }), fly: 0, gone: false, i }; });
    sp.top = 0; sp.landed = 0; const rest = [[0.62, 1.32, 0.35], [-0.2, 1.42, -0.5], [1.22, 1.5, 0.8], [0.3, 1.62, 0.2]];
    sp.after = (f) => {
      const b = base(f), T3 = new THREE.Vector3();
      for (const s of sheets) {
        s.F.mesh.visible = s.fly < 1 || f.phi > 0.4; const lift = Math.max(0, 0.022 - s.i * 0.0042) + 0.003, t = s.t.v, fl = s.fly, e = fl * fl * (3 - 2 * fl), R = rest[s.i % 4], cr = 0.10 + 0.05 * s.i;
        s.F.set((u, v, P) => {
          const U = ((u * w) / 100) * SC, L = ((v * h) / 100) * SC; // pulled up from the bottom edge: a rolling curl
          const k = Math.max(0, L - (h / 100) * SC * (1 - t * 0.95)), r = 0.16, an = Math.min(k / r, 2.4), z = L - k + Math.sin(an) * r + (k > 2.4 * r ? (k - 2.4 * r) * Math.cos(2.4) : 0), y = (1 - Math.cos(an)) * r + (k > 2.4 * r ? (k - 2.4 * r) * Math.sin(2.4) : 0);
          P.copy(b.O).addScaledVector(b.U, U).addScaledVector(b.V, -z).addScaledVector(b.N, y + lift);
          if (fl > 0) { const cu = (u - 0.5) * 0.66, cv = (v - 0.5) * 0.62, ca = Math.cos(R[2] + (1 - e) * 1.8), sa = Math.sin(R[2] + (1 - e) * 1.8), bow = cr * (cv * cv * 2.4) + Math.sin((v + fl * 3) * 5) * 0.05 * (1 - e); T3.set(R[0] + cu * ca - cv * sa, 0.012 + bow + Math.sin(e * 3.1416) * 0.55, R[1] + cu * sa + cv * ca); P.lerp(T3, Math.min(1, fl * 2.2) ** 1.5); }
        });
      }
    };
    sp.tear = () => { const s = sheets[sp.top]; if (!s || sp.top > 3) return; s.gone = true; s.t.set(1.2); app.sound.tear(); sp.top++; app.onTear?.(sp.top); };
    sp.reset = () => { for (const s of sheets) { s.fly = 0; s.gone = false; s.t.v = s.t.to = 0; } sp.top = 0; };
    sp.anim = (dt) => { let m = false; for (const s of sheets) { if (s.t.tick(dt)) m = true; if (s.gone && s.fly < 1 && s.t.v > 0.75) { s.fly = Math.min(1, s.fly + dt * 0.95); m = true; } } const sec = Math.floor(Date.now() / 1000); if (sec !== sp.sec && sp.top < 4) { sp.sec = sec; for (const i of [sp.top, sp.top + 1]) if (i < 4 && (i === 3 || sp["l" + i] !== val(i))) { sp["l" + i] = val(i); pads[i].redraw(); m = true; } } return m; };
    sp.grab(sheets.map((s) => s.F.mesh), { cursor: "grab", start: () => { sp.cur = sheets[sp.top]; if (sp.top < 4) sp.cur.t.held = true; app.sound.rustle(0.3); }, move: (dx, dy) => { if (sp.top > 3 || !sp.cur || sp.cur.gone) return; const t = Math.min(1, Math.hypot(dx, dy) / 170); sp.cur.t.set(t * 0.85); if (t >= 1) { sp.cur.t.held = false; sp.tear(); } }, end: (tap) => { if (!sp.cur) return; sp.cur.t.held = false; if (!sp.cur.gone) { if (tap) sp.tear(); else sp.cur.t.set(0); } } });
    sp.act = () => { if (sp.top > 3) sp.reset(); else sp.tear(); };
  },
};

export const slides = {
  async build(sp) {
    const { app } = sp, logo = app.img.logo;
    sp.L = page((x) => { x.drawImage(logo, 13, 140, 78, 78 * (322 / 1200)); para(x, "Top AI presentation maker in the ChatGPT and Claude Store.", 14, 169, 6, 112, {}); }, { stock: "#f7f1e4" });
    sp.R = page((x) => { txt(x, "5M+", 30, 160, 25, { font: fat, color: C.navy }); txt(x, "users", 30, 171, 8.5, { style: "italic", color: C.navy }); txt(x, "10M+", 78, 160, 25, { font: fat, color: C.red, max: 54 }); txt(x, "decks", 78, 171, 8.5, { style: "italic", color: C.red }); }, { stock: "#f7f1e4" });
    const cw = 60, ch = 34, inks = [C.navy, C.red, "#c98a3c", "#3d6b73", C.ink];
    const card = (k) => art(cw, ch, (x) => {
      const dark = k % 3 === 1, c = inks[k % 5], bg = dark ? c : "#fffdf6", fg = dark ? "#fff5df" : c; x.fillStyle = bg; rr(x, 0.4, 0.4, cw - 0.8, ch - 0.8, 1.6); x.fill(); x.save(); x.clip(); x.fillStyle = fg; x.strokeStyle = fg;
      const bar = (X, Y, w, h, a = 1) => { x.globalAlpha = a; x.fillRect(X, Y, w, h); x.globalAlpha = 1; };
      switch (k % 8) {
        case 0: bar(5, 5, 24, 2.6); for (let i = 0; i < 7; i++) bar(6 + i * 7, 29 - [6, 9, 8, 13, 12, 17, 19][i], 4.6, [6, 9, 8, 13, 12, 17, 19][i], i === 6 ? 1 : 0.55); break;
        case 1: x.beginPath(); x.arc(44, 17, 11, 0, 7); x.globalAlpha = 0.35; x.fill(); x.globalAlpha = 1; x.beginPath(); x.moveTo(44, 17); x.arc(44, 17, 11, -1.57, 1.9); x.fill(); bar(5, 8, 22, 3); for (let i = 0; i < 4; i++) bar(5, 15 + i * 3.4, 20 - i * 3, 1.2, 0.6); break;
        case 2: x.lineWidth = 1; x.beginPath(); [26, 22, 23, 16, 17, 10, 7].forEach((y, i) => (i ? x.lineTo(5 + i * 8.2, y) : x.moveTo(5, y))); x.stroke(); x.lineTo(54.2, 30); x.lineTo(5, 30); x.globalAlpha = 0.2; x.fill(); x.globalAlpha = 1; bar(5, 4.5, 16, 2.2); break;
        case 3: for (let i = 0; i < 3; i++) { x.globalAlpha = 0.25 + i * 0.25; rr(x, 5 + i * 17, 11, 15, 17, 1); x.fill(); x.globalAlpha = 1; } bar(5, 4.5, 28, 2.6); break;
        case 4: bar(8, 12, 44, 4); bar(14, 19, 32, 2, 0.55); break;
        case 5: x.fillStyle = hatch(x, fg, 1.2, 45, 0.4); x.fillRect(30, 0, 30, 34); x.fillStyle = fg; bar(5, 7, 20, 3); for (let i = 0; i < 4; i++) { bar(5, 15 + i * 3.6, 1.4, 1.4); bar(8, 15 + i * 3.6, 15, 1.2, 0.6); } break;
        case 6: for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(10 + i * 10, 18, 3, 0, 7); x.fill(); if (i < 4) bar(13 + i * 10, 17.6, 4, 0.8); } bar(5, 5, 22, 2.4); break;
        case 7: x.globalAlpha = 0.85; x.beginPath(); x.moveTo(0, 34); x.lineTo(18, 14); x.lineTo(28, 24); x.lineTo(42, 8); x.lineTo(60, 34); x.fill(); x.globalAlpha = 1; x.beginPath(); x.arc(14, 9, 3.4, 0, 7); x.fill(); break;
      }
      x.restore(); x.strokeStyle = "rgba(20,30,40,.25)"; x.lineWidth = 0.3; rr(x, 0.4, 0.4, cw - 0.8, ch - 0.8, 1.6); x.stroke();
    });
    sp.p.fan = new Param(1, { k: 60, c: 9 }); sp.p.deal = new Param(0, { k: 80, c: 13, max: 1e4, min: -1e4 });
    const al = 1.22, z0 = 0.0, R = vR(z0, al), L = vL(z0, al), cards = [], rows = [[6, 0.83, 0.34, 0.178], [5, 0.47, 0.46, 0.17]];
    rows.forEach(([n, r0, a0, da], row) => { for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const m = sheet(card(row * 5 + i * 2 + (s > 0 ? 0 : 1)), { ox: cw / 2, oy: ch / 2, margin: 0.5, t: 0.0065 }), pop = (m.userData.pop = new Param(0, { k: 130, c: 13 })); sp.p[`c${row}${s}${i}`] = pop;
      sp.add(m, s > 0 ? R : L, () => { const q = sp.p.fan.v * sp.f.pack, a = a0 + q * i * da, r = r0 * (0.72 + 0.28 * q) + (i % 2) * 0.03 * q + pop.v * 0.15; return [s * Math.sin(a) * r, Math.cos(a) * r + 0.1, -s * a, 0.012 + row * 0.06 + (n - i) * 0.009 + pop.v * 0.03]; }); cards.push(m);
    } });
    // two slides folded on the crease itself
    const mid = (k) => art(cw, ch, (x) => { const c = k ? C.red : C.navy; x.fillStyle = k ? "#fffdf6" : c; rr(x, 0.4, 0.4, cw - 0.8, ch - 0.8, 1.6); x.fill(); x.fillStyle = k ? c : "#fff5df"; if (k) { [9, 15, 22, 15, 9].forEach((h, i) => x.fillRect(12 + i * 7.6, 29 - h, 5.6, h)); } else { x.fillRect(12, 9, 36, 3.4); x.globalAlpha = 0.55; x.fillRect(18, 16, 24, 1.6); x.fillRect(18, 19.4, 24, 1.6); x.fillRect(22, 22.8, 16, 1.6); x.globalAlpha = 1; } x.strokeStyle = "rgba(20,30,40,.25)"; x.lineWidth = 0.3; rr(x, 0.4, 0.4, cw - 0.8, ch - 0.8, 1.6); x.stroke(); });
    [0.83, 0.47].forEach((r, k) => sp.pair(mid(k), R, L, { margin: 0.5, oy: ch / 2, offs: () => [0, r * (0.72 + 0.28 * sp.p.fan.v * sp.f.pack) + 0.12, 0, 0.075 + k * 0.06] }));
    // the deck box they come out of
    const bx = art(84, 33, (x) => { x.fillStyle = C.navy; x.beginPath(); x.moveTo(0, 33); x.lineTo(0, 2); x.lineTo(26, 2); x.quadraticCurveTo(42, 13, 58, 2); x.lineTo(84, 2); x.lineTo(84, 33); x.fill(); x.save(); x.clip(); x.fillStyle = hatch(x, "rgba(240,213,164,.28)", 2.4, 45, 0.4); x.fillRect(0, 0, 84, 33); x.fillStyle = hatch(x, "rgba(240,213,164,.28)", 2.4, -45, 0.4); x.fillRect(0, 0, 84, 33); x.restore(); x.fillStyle = "#fffaf0"; rr(x, 15, 17.4, 54, 13, 1); x.fill(); x.drawImage(logo, 20.5, 19, 43, 43 * (322 / 1200)); });
    const B = sp.box(bx, 0.34, 0.42, { wall: [0.26, 31, C.navy], margin: 0.3, mat: { stock: C.navy, core: "#6b84a6" } });
    sp.grab([...cards, ...sp.items.filter((i) => !cards.includes(i.mesh)).map((i) => i.mesh)], { cursor: "grab", start: () => { sp.f0 = sp.p.fan.to; sp.p.fan.held = true; }, move: (dx, dy) => { const v = clamp(sp.f0 + (Math.abs(dx) > Math.abs(dy) ? dx * (sp.f0 > 0.5 ? -1 : 1) * (sp.sgn || 1) : -dy) / 260, 0, 1.12); if (Math.floor(v * 9) !== Math.floor(sp.p.fan.to * 9)) app.sound.tick(0.35); sp.p.fan.max = 1.15; sp.p.fan.set(v); }, end: (tap, hit) => { sp.p.fan.held = false; if (tap) { const p = hit?.userData.pop; if (p) { for (const c of cards) c.userData.pop.set(c === hit && p.to < 0.5 ? 1 : 0); app.sound.tick(0.6); } else sp.act(); } else sp.p.fan.set(sp.p.fan.to > 0.45 ? 1 : 0); } });
    sp.act = () => { const to = sp.p.fan.to > 0.5 ? 0 : 1; sp.p.fan.set(to); app.sound.riffle(); };
  },
};

export const gov = {
  async build(sp) {
    const { app } = sp, bars = (x, X, Y, w, n, lh, s = 3, hh = 0.62) => { let sd = s; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < n; i++) { let q = X; while (q < X + w - 6) { const l = Math.min(X + w - q, 8 + r() * 34); x.fillRect(q, Y + i * lh, l, lh * hh); q += l + 2.2; if (r() < 0.12) break; } } };
    sp.L = page((x) => { x.fillStyle = C.ink; bars(x, 14, 16, 112, 11, 10, 41); }, { stock: "#f3ecdc" });
    sp.R = page((x) => {
      x.fillStyle = C.ink; bars(x, 14, 16, 112, 8, 10, 99); // what is under the flap: another flap, also chained
      x.fillStyle = "#17150f"; x.fillRect(25, 94, 90, 82); x.fillStyle = "#29261f"; rr(x, 40, 106, 60, 58, 1); x.fill(); x.strokeStyle = "#5b564a"; x.lineWidth = 0.5; x.stroke(); x.strokeStyle = "#8c8573"; x.lineWidth = 1.3; for (let i = 0; i < 11; i++) { x.save(); x.translate(28 + i * 8.4, 128 + Math.sin(i / 10 * 3.14) * 9); x.rotate(Math.cos(i / 10 * 3.14) * 0.4); rr(x, -4, i % 2 ? -0.4 : -2, 8, i % 2 ? 0.8 : 4, 2); x.stroke(); x.restore(); } x.fillStyle = "#8c8573"; rr(x, 64, 138, 12, 10, 1); x.fill(); x.beginPath(); x.arc(70, 138, 4, Math.PI, 0); x.stroke();
    }, { stock: "#f3ecdc" });
    const doc = (w, h, sd, text) => art(w, h, (x) => {
      x.fillStyle = text ? "#fdf8ec" : sd % 2 ? "#e9dfc9" : "#f0e7d3"; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(29,27,23,.16)"; x.lineWidth = 0.3; for (let y = 10; y < h; y += 6) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
      x.fillStyle = C.ink; if (!text) { bars(x, 8, 7, w - 16, Math.floor((h - 10) / 7), 7, sd); return; }
      bars(x, 9, 8, w - 18, 4, 7, sd); const c = w / 2; txt(x, "Sovereign AI", c, 53, 15.5, { font: fat, align: "center", color: C.ink }); txt(x, "for the Indian Government.", c, 65, 8.8, { max: 88, align: "center", style: "italic", color: C.ink }); bars(x, 9, 73, w - 18, 4, 7, sd + 5);
    });
    sp.box(doc(150, 88, 12), -0.62, 0.3, { dir: -1, mat: { trans: 0.35 } }); sp.box(doc(126, 100, 77), -0.46, 0.34, { dir: -1 }); const D = sp.box(doc(104, 104, 31, 1), -0.3, 0.34, { dir: -1, wall: [0.3, 40] });
    // the flap, its hasp and the chain
    sp.p.pull = new Param(0, { k: 210, c: 8.5 });
    const fw = 88, fh = 80, fa = art(fw, fh, (x) => {
      x.fillStyle = "#1f1c17"; x.fillRect(0, 0, fw, fh); x.fillStyle = hatch(x, "rgba(240,225,195,.07)", 1.1, 45, 0.35); x.fillRect(0, 0, fw, fh); x.strokeStyle = "rgba(233,223,201,.6)"; x.lineWidth = 0.6; x.strokeRect(3.5, 3.5, fw - 7, fh - 7); x.lineWidth = 0.25; x.strokeRect(5, 5, fw - 10, fh - 10);
      x.fillStyle = "#b9ad93"; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(82, 12 + i * 18.6, 1.4, 0, 7); x.fill(); }
    });
    const hingeX = 1.16, fz = 0.41, pg = pageR(hingeX, fz), ang = () => 0.03 + sp.p.pull.v * 0.3, flapF = (f) => { const b = pg(f), a = ang() * f.pack, c = Math.cos(a), s = Math.sin(a), U = b.U.clone().multiplyScalar(c).addScaledVector(b.N, -s); return { O: b.O.clone().addScaledVector(b.N, 0.01), U, V: b.V, N: new THREE.Vector3().crossVectors(U, b.V) }; };
    const flap = sp.add(sheet(fa, { ox: fw, oy: fh / 2, margin: 0, t: 0.014, mat: { stock: "#1f1c17", core: "#4a4438", trans: 0 } }), flapF);
    const lockA = art(26, 31, (x) => { x.strokeStyle = C.ink; x.lineWidth = 4; x.beginPath(); x.moveTo(6, 15); x.lineTo(6, 9.5); x.arc(13, 9.5, 7, Math.PI, 0); x.lineTo(20, 15); x.stroke(); x.fillStyle = "#c08a3e"; rr(x, 1, 13, 24, 17, 2); x.fill(); x.fillStyle = hatch(x, "rgba(60,35,10,.5)", 1, 0, 0.3); x.fill(); x.fillStyle = "#1d1b17"; x.beginPath(); x.arc(13, 20, 2.2, 0, 7); x.fill(); x.beginPath(); x.moveTo(12, 20); x.lineTo(14, 20); x.lineTo(15, 26.5); x.lineTo(11, 26.5); x.fill(); });
    const lock = sheet(lockA, { ox: 13, oy: 7, margin: 0.25, t: 0.032, mat: { trans: 0, core: "#8a6128", gloss: 0.12 } }); sp.add(lock, flapF, () => [-0.8, 0.02, -0.16 + sp.swingA, 0.035]); sp.swingA = 0;
    const ringL = solid(new THREE.TorusGeometry(0.045, 0.011, 10, 30), { stock: "#2a2822", gloss: 0.35, trans: 0, grain: 0.3 }); ringL.matrixAutoUpdate = false; sp.add(ringL, pageL(1.02, 0.52), [0, 0, 0, 0.014]);
    const NL = 25, rope = new Rope(NL + 1, 0.0735), lg = new THREE.TorusGeometry(0.03, 0.0088, 8, 20).scale(1.62, 1, 1).toNonIndexed(), links = []; for (let i = 0; i < NL; i++) { const m = solid(lg.clone(), { stock: "#312e27", gloss: 0.4, trans: 0, grain: 0.3 }); m.matrixAutoUpdate = false; sp.g.add(m); links.push(m); }
    const A = new THREE.Vector3(), B2 = new THREE.Vector3();
    sp.after = (f) => {
      const a = pageL(1.02, 0.52)(f), b = flapF(f); A.copy(a.O).addScaledVector(a.N, 0.03).addScaledVector(a.U, 0.03); B2.copy(b.O).addScaledVector(b.U, -0.8).addScaledVector(b.V, 0.04).addScaledVector(b.N, 0.055);
      const floor = (p) => { const s = p.x > 0 ? f.r : f.l, x = Math.abs(p.x) / Math.max(0.05, Math.abs(s.x)); let y = f.O.y + s.y * x + 0.018; if (p.x > 0.28 && Math.abs(p.z - fz) < 0.42) y = Math.max(y, b.O.y + b.U.y * (p.x - b.O.x) + 0.024); return y; };
      sp.mv = rope.step(sp.dt ?? 0.016, A, B2, floor); const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Vector3();
      for (let i = 0; i < NL; i++) { const p = rope.p[i], q = rope.p[i + 1]; X.subVectors(q, p).normalize(); M.addVectors(p, q).multiplyScalar(0.5); Y.set(0, 1, 0.01).addScaledVector(X, -X.y).normalize(); Z.crossVectors(X, Y); const an = i % 2 ? 0.25 : 1.45, c = Math.cos(an), s = Math.sin(an), y2 = Y.clone().multiplyScalar(c).addScaledVector(Z, s), z2 = new THREE.Vector3().crossVectors(X, y2); links[i].matrix.makeBasis(X, y2, z2).setPosition(M); links[i].matrixWorldNeedsUpdate = true; }
    };
    sp.anim = (dt) => { sp.dt = dt; sp.swingA += ((sp.p.pull.vel * 0.05) - sp.swingA) * Math.min(1, dt * 14); return (sp.mv ?? 1) > 0.0006 || Math.abs(sp.swingA) > 0.002; };
    sp.grab([flap, lock, ...links, ringL], { cursor: "grab", start: () => { sp.p.pull.held = true; sp.taut = false; app.sound.chain(0.5); }, move: (dx, dy) => { const t = Math.min(1, Math.hypot(dx, dy) / 110); const e = t < 0.8 ? t : 0.8 + (t - 0.8) * 0.4; sp.p.pull.set(e); if (t > 0.78 && !sp.taut) { sp.taut = true; app.sound.chain(1); } if (t < 0.5) sp.taut = false; }, end: (tap) => { sp.p.pull.held = false; if (tap) sp.act(); else { sp.p.pull.set(0); app.sound.thud(0.7); app.sound.chain(0.8); } } });
    sp.act = () => { sp.p.pull.set(0.95); app.sound.chain(1); setTimeout(() => { sp.p.pull.set(0); app.sound.thud(0.6); app.wake(); }, 620); };
  },
};

export const namma = {
  async build(sp) {
    const { app } = sp, LANG = app.langs, nf = "'Noto Serif Bengali','Noto Serif Gujarati','Noto Sans Oriya','Noto Serif Devanagari','Noto Naskh Arabic',Newsreader,serif"; sp.idx = 0;
    sp.L = page((x) => { txt(x, "Bengaluru Police 112", 14, 148, 10.4, { font: fat, color: C.navy, max: 112 }); para(x, "AI voice agents for the Namma 112 emergency helpline, answering in 10 languages.", 14, 159, 6, 112, {}); });
    sp.R = page((x) => { x.strokeStyle = "rgba(32,62,101,.4)"; x.lineWidth = 0.4; x.beginPath(); x.arc(73, 131, 57, 0, 7); x.stroke(); });
    // sound rings, one behind the other
    const ring = (r, wd, col, tooth) => art(r * 2 + 4, r + 4, (x) => { x.translate(r + 2, r + 4); x.beginPath(); const n = Math.round(r * 0.9); for (let i = 0; i <= n * 2; i++) { const a = Math.PI + (i / (n * 2)) * Math.PI, q = r - (tooth && i % 2 ? 2.2 : 0); x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.lineTo(r - wd, 0); x.arc(0, 0, r - wd, 0, Math.PI, true); x.closePath(); x.fillStyle = col; x.fill(); x.save(); x.clip(); x.fillStyle = hatch(x, "rgba(255,245,223,.35)", 1.6, 0, 0.35); x.fillRect(-r, -r, 2 * r, r); x.restore(); });
    sp.wave = 0; sp.kick = 0; const rs = [[104, 13, "#d9a257", 1], [86, 14, C.navy, 0], [67, 13, C.red, 1]];
    rs.forEach(([r, w, c, t], i) => sp.box(ring(r, w, c, t), -0.62 + i * 0.13, 0.32 + i * 0.02, { dir: -1, offs: () => [0, Math.sin(sp.wave * 7 - i * 1.1) * 0.035 * sp.kick * sp.f.pack, 0, 0], margin: 0.4 }));
    const board = art(118, 62, (x) => {
      x.fillStyle = "#fffaf0"; rr(x, 1, 1, 116, 60, 7); x.fill(); x.strokeStyle = C.navy; x.lineWidth = 0.9; rr(x, 3.6, 3.6, 110.8, 54.8, 5); x.stroke(); const l = LANG[sp.idx];
      txt(x, l.native, 59, 37, 25, { font: nf, align: "center", color: C.navy, max: 98 }); txt(x, l.english, 59, 51, 8.4, { align: "center", color: C.red, style: "italic" });
    });
    const Bd = sp.box(board, -0.22, 0.56, { wall: [0.3, 36], margin: 0.3 });
    const num = art(92, 34, (x) => { txt(x, "112", 46, 32, 42, { font: fat, align: "center", color: C.red, stroke: C.red, lw: 0.8 }); x.globalCompositeOperation = "source-atop"; x.fillStyle = hatch(x, "rgba(255,230,190,.4)", 1.5, 0, 0.35); x.fillRect(0, 17, 92, 17); });
    sp.box(num, 0.1, 0.42, { margin: 1.8, v: -0.01, sc: 0.84 });
    // the wheel
    const R = 56; sp.p.rot = new Param(0, { k: 120, c: 13, min: -1e5, max: 1e5 });
    const wheel = disc(R, (x) => {
      x.beginPath(); const n = 40; for (let i = 0; i < n; i++) { const a0 = (i / n) * 6.2832, a1 = ((i + 0.5) / n) * 6.2832; x.arc(0, 0, R, a0, a1); x.arc(0, 0, R - 2.4, a1, ((i + 1) / n) * 6.2832); } x.closePath(); x.fillStyle = C.navy; x.fill();
      x.fillStyle = "#fffaf0"; x.beginPath(); x.arc(0, 0, R - 5, 0, 7); x.fill();
      for (let i = 0; i < 10; i++) { x.save(); x.rotate((i / 10) * 6.2832); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R - 5, -1.5708 - 0.3142, -1.5708 + 0.3142); x.closePath(); x.fillStyle = i % 2 ? "#f3dcb0" : "#fffaf0"; x.fill(); x.strokeStyle = C.navy; x.lineWidth = 0.4; x.stroke(); txt(x, LANG[i].native, 0, -R + 16.5, 8.2, { font: nf, align: "center", color: C.navy, max: 24 }); x.restore(); }
      x.fillStyle = C.red; x.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832; x.lineTo(Math.cos(a) * (i % 2 ? 15 : 17.5), Math.sin(a) * (i % 2 ? 15 : 17.5)); } x.fill(); x.fillStyle = "#fffaf0"; x.beginPath(); x.arc(0, 0, 11.5, 0, 7); x.fill();
    });
    const cx = 0.73, cz = 1.31 - 0.95, wm = sp.add(sheet(wheel, { ox: R + 1, oy: R + 1, margin: 0, t: 0.012 }), pageR(cx, cz), () => [0, 0, sp.p.rot.v * 0.62832, 0.013]);
    const ptr = art(20, 24, (x) => { x.fillStyle = C.red; x.beginPath(); x.moveTo(2, 1); x.lineTo(18, 1); x.lineTo(10, 14); x.fill(); }), pm = sp.add(sheet(ptr, { ox: 10, oy: 12 }), pageR(cx, cz - 0.6), [0, 0.02, 0, 0.026]);
    const riv = solid(new THREE.SphereGeometry(0.035, 24, 10, 0, 6.3, 0, 1.2).rotateX(Math.PI / 2).translate(0, 0, -0.012), { kind: 2, stock: "#d9a653" }); riv.matrixAutoUpdate = false; sp.add(riv, pageR(cx, cz), [0, 0, 0, 0.022]);
    const sync = () => { const i = ((Math.round(sp.p.rot.v) % 10) + 10) % 10; if (i !== sp.idx) { sp.idx = i; board.redraw(); sp.kick = 1; app.sound.tick(0.7); app.onLang?.(i); } };
    sp.anim = (dt) => { sync(); if (sp.kick > 0.01) { sp.wave += dt; sp.kick *= Math.exp(-dt * 1.7); return true; } sp.kick = 0; return false; };
    sp.grab([wm, riv], { cursor: "grab", rotary: () => at(pageR(cx, cz)(sp.f), 0, 0), start: () => { sp.r0 = sp.p.rot.to; sp.p.rot.held = true; }, turn: (a) => sp.p.rot.set(sp.r0 + a / 0.62832), end: (tap) => { sp.p.rot.held = false; sp.p.rot.set(tap ? Math.round(sp.p.rot.to) + 1 : Math.round(sp.p.rot.to)); } });
    sp.grab(Bd, { cursor: "pointer", end: (tap) => tap && sp.act() });
    sp.act = () => sp.p.rot.set(Math.round(sp.p.rot.to) + 1);
  },
};
