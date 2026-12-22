// Mirzapur, Copverse, video pipeline, machines, write to me
import { THREE, Spread, Param, Flex, Thread, sheet, solid, art, C, at, within, swing } from "./kit.js";
import { txt, para, hatch, dots, rr, serif, fat, hand, sig } from "./cut.js";
import { boxR, boxL, vR, vL, pageR, pageL, flapR, flapL, W, H } from "./fold.js";
import { page, disc, svgLayer } from "./spreads-a.js";
const clamp = THREE.MathUtils.clamp, V3 = THREE.Vector3;

export const mirzapur = {
  async build(sp) {
    const { app } = sp, st = { stock: "#efe3c8" };
    sp.L = page((x) => { txt(x, "Mirzapur S3", 14, 148, 17.5, { font: fat, color: C.red, max: 112 }); para(x, "300K+ users on the Season 3 AI campaign for Amazon Prime Video.", 14, 160, 6.8, 108, {}); }, st);
    sp.R = page((x) => { txt(x, "$500K+", 20, 146, 21, { font: fat, color: C.red }); txt(x, "Grand EMVIE Award 2025", 20, 158, 7.2, { color: C.ink }); }, st);
    const crop = (sx, sy, sw, sh, w) => art(w, (w * sh) / sw, (x, W1, H1) => { x.drawImage(app.img.mirzapur, sx, sy, sw, sh, 0, 0, W1, H1); x.fillStyle = dots(x, "rgba(255,190,90,.10)", 1.3, 0.35); x.fillRect(0, 0, W1, H1); });
    const back = [...sp.box(crop(214, 0, 322, 119, 118), -0.56, 0.46, { v: 0.45, mat: { glow: 0.12 }, margin: 1.3 }), ...sp.box(crop(222, 214, 306, 128, 100), -0.5, 0.52, { v: 0.04, mat: { glow: 0.12 }, margin: 0 })];
    let sd = 17; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const flames = (w, h, n, cols) => art(w, h, (x) => {
      cols.forEach((c, k) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); const m = n; for (let i = 0; i < m; i++) { const x0 = (i / m) * w, x1 = ((i + 1) / m) * w, xm = (x0 + x1) / 2 + (r() - 0.5) * 5, edge = Math.abs((xm / w) * 2 - 1), ht = h * (0.34 + 0.6 * edge * edge + r() * 0.16) * (1 - k * 0.24); x.lineTo(x0, h - ht * 0.3); x.bezierCurveTo(x0 + 3, h - ht * 0.62, xm - 5, h - ht * 0.6, xm + 1.5, h - ht); x.bezierCurveTo(xm + 1, h - ht * 0.72, x1 - 1, h - ht * 0.62, x1, h - ht * 0.3); } x.lineTo(w, h); x.fill(); });
    });
    sp.kick = 0; sp.ph = 0; const fl = (z, a, i, glow) => sp.box(a, z, 0.52, { mat: { glow, trans: 0.7, core: "#f3b45a" }, margin: 0.3, offs: () => [Math.sin(sp.ph * (3 + i) + i) * 0.014 * sp.kick, -0.05 - (1 - sp.p.open.v) * 0.26 + Math.sin(sp.ph * (5 + i * 1.3)) * 0.012 * sp.kick, 0, 0] });
    sp.p.open = new Param(1, { k: 34, c: 9 });
    fl(-0.38, flames(118, 40, 7, ["#8f2413", "#c4441c"]), 0, 0.18); fl(-0.25, flames(118, 33, 8, ["#c4441c", "#e8892b"]), 1, 0.28); fl(-0.12, flames(118, 24, 9, ["#e8892b", "#f7c765"]), 2, 0.4);
    const cur = (s) => art(44, 66, (x) => { x.scale(44 / 48, 66 / 70); const g = x.createLinearGradient(0, 0, 48, 0); for (let i = 0; i <= 14; i++) g.addColorStop(i / 14, i % 2 ? "#5f150c" : "#a82e1c"); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(48, 0); x.lineTo(48, 68); for (let i = 14; i >= 0; i--) x.quadraticCurveTo(((i + 0.5) / 14) * 48, i % 2 ? 70.5 : 66.5, (i / 14) * 48, 68); x.fill(); x.fillStyle = "#e2b673"; x.fillRect(0, 62.4, 48, 1.4); x.fillRect(0, 64.6, 48, 0.5); });
    const cR = sp.add(sp.slit(sheet(cur(1), { ox: 0, margin: 0, mat: { trans: 0.15, core: "#7a1f12" } })), boxR(0.0, 0.52), () => [-0.01 + sp.p.open.v * 0.28, 0.05, 0, 0.004]), cL = sp.add(sp.slit(sheet(cur(-1), { ox: 44, margin: 0, mat: { trans: 0.15, core: "#7a1f12" } })), boxL(0.0, 0.52), () => [0.01 - sp.p.open.v * 0.28, 0.05, 0, 0]);
    const aw = 156, ah = 88, arch = art(aw, ah, (x) => {
      x.translate(aw / 2, 0); const op = (e = 0) => { x.moveTo(-44 - e, 88); x.lineTo(-44 - e, 34); x.bezierCurveTo(-42 - e, 26 - e, -30, 27 - e, -24, 22 - e); x.bezierCurveTo(-14, 17 - e, -6, 18 - e, 0, 13.5 - e); x.bezierCurveTo(6, 18 - e, 14, 17 - e, 24, 22 - e); x.bezierCurveTo(30, 27 - e, 42 + e, 26 - e, 44 + e, 34); x.lineTo(44 + e, 88); };
      x.beginPath(); x.moveTo(-76, 88); x.lineTo(-76, 20); x.lineTo(-68, 12); x.lineTo(-52, 12); x.quadraticCurveTo(-44, 12, -40, 6); x.quadraticCurveTo(-20, 5, 0, 0.6); x.quadraticCurveTo(20, 5, 40, 6); x.quadraticCurveTo(44, 12, 52, 12); x.lineTo(68, 12); x.lineTo(76, 20); x.lineTo(76, 88); x.lineTo(44, 88); op(); x.closePath(); x.fillStyle = "#7c1d11"; x.fill("evenodd"); x.save(); x.clip("evenodd"); x.fillStyle = hatch(x, "rgba(255,214,150,.18)", 1.3, 90, 0.35); x.fillRect(-78, 0, 156, 88);
      x.strokeStyle = "#e2b673"; x.lineWidth = 1.5; x.beginPath(); op(3); x.stroke(); x.lineWidth = 0.4; x.beginPath(); op(5.4); x.stroke();
      for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.fillStyle = "#5e140b"; x.fillRect(52, 24, 18, 60); x.strokeStyle = "#e2b673"; x.lineWidth = 0.6; x.strokeRect(52, 24, 18, 60); for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(61, 27 + i * 11.4); x.lineTo(67, 32.6 + i * 11.4); x.lineTo(61, 38 + i * 11.4); x.lineTo(55, 32.6 + i * 11.4); x.closePath(); x.stroke(); x.fillStyle = "#e2b673"; x.beginPath(); x.arc(61, 32.6 + i * 11.4, 1.5, 0, 7); x.fill(); } x.restore(); }
      x.restore(); for (let i = 0; i < 17; i++) { const a = (i - 8) / 8; x.fillStyle = "#ffe2a0"; x.beginPath(); x.arc(a * 38, 8.6 + a * a * 1.8 - (Math.abs(a) < 0.1 ? 2.6 : 1) + 1.2, 0.95, 0, 7); x.fill(); }
    });
    const pr = sp.box(arch, 0.1, 0.52, { sc: 1, wall: [0.5, 50, "#8a2a1c"], margin: 0.5, mat: { core: "#d8b98a", stock: "#efe3c8" } });
    const apron = art(150, 15, (x) => { x.fillStyle = C.ink; x.beginPath(); x.moveTo(0, 15); x.lineTo(3, 2); x.lineTo(147, 2); x.lineTo(150, 15); x.fill(); for (let i = 0; i < 13; i++) { x.fillStyle = "#e2b673"; x.beginPath(); x.arc(12 + i * 10.5, 5, 3.3, Math.PI, 0); x.fill(); } x.fillStyle = "#8f2413"; x.fillRect(1, 9, 148, 1.2); });
    sp.box(apron, 0.22, 0.56, { margin: 0.3 });
    const cup = art(22, 34, (x) => { x.fillStyle = "#c98a3c"; x.beginPath(); x.moveTo(4, 2); x.lineTo(18, 2); x.quadraticCurveTo(18, 16, 12.4, 18); x.lineTo(12.4, 24); x.lineTo(16, 26); x.lineTo(16, 33); x.lineTo(6, 33); x.lineTo(6, 26); x.lineTo(9.6, 24); x.lineTo(9.6, 18); x.quadraticCurveTo(4, 16, 4, 2); x.fill(); x.lineWidth = 1.4; x.strokeStyle = "#c98a3c"; x.beginPath(); x.arc(4, 7, 3.2, 1.2, 5); x.stroke(); x.beginPath(); x.arc(18, 7, 3.2, -1.9, 1.9); x.stroke(); x.globalCompositeOperation = "source-atop"; x.fillStyle = hatch(x, "rgba(90,45,5,.55)", 1.1, 90, 0.35); x.fillRect(12, 0, 10, 34); x.fillStyle = "rgba(255,240,200,.6)"; x.fillRect(6.4, 3, 1.3, 10); x.fillStyle = C.red; x.fillRect(7, 27.4, 8, 4); });
    sp.add(sheet(cup, { margin: 0.6, t: 0.012, mat: { gloss: 0.18 } }), flapR(1.18, 0.5, () => 1.4), [0, 0, 0, 0.012]);
    const tab = art(34, 13, (x) => { x.fillStyle = C.red; rr(x, 0, 0, 34, 13, 3); x.fill(); txt(x, "Curtain", 17, 8.8, 7, { align: "center", color: "#fff5df", style: "italic" }); });
    const tm = sp.add(sheet(tab, { ox: 17, oy: 6, margin: 0, t: 0.012, mat: { stock: C.red } }), pageR(0.42, 0.79), () => [(sp.p.open.v - 0.5) * 0.5, 0, 0, 0.013]);
    const slot = art(90, 5, (x) => { x.fillStyle = "rgba(29,27,23,.55)"; rr(x, 2, 1.6, 86, 1.6, 0.8); x.fill(); }); sp.flat(1, slot, 0.42, 0.79, { margin: 0, t: 0.001 });
    sp.anim = (dt) => { if (Math.abs(sp.p.open.vel) > 0.02) sp.kick = Math.min(1, sp.kick + dt * 4); if (sp.kick > 0.01) { sp.ph += dt; sp.kick *= Math.exp(-dt * 0.35); return true; } sp.kick = 0; return false; };
    sp.before = () => { for (const m of back) m.material.uniforms.glow.value = 0.1 + 0.45 * sp.p.open.v; };
    sp.enter = () => { sp.p.open.v = 0; sp.p.open.set(1); sp.kick = 1; app.sound.curtain(); };
    const tog = () => { sp.p.open.set(sp.p.open.to > 0.5 ? 0 : 1); sp.kick = 1; app.sound.curtain(); };
    sp.grab([tm, cR, cL, ...pr, ...back], { cursor: "ew-resize", start: () => { sp.o0 = sp.p.open.to; sp.p.open.held = true; }, move: (dx) => { sp.p.open.set(sp.o0 + dx / 190); }, end: (tap) => { sp.p.open.held = false; if (tap) tog(); else sp.p.open.set(sp.p.open.to > 0.5 ? 1 : 0); } }); sp.act = tog;
  },
};

export const copverse = {
  async build(sp) {
    const { app } = sp;
    sp.L = page((x) => { txt(x, "Join The Copverse", 14, 150, 13.4, { font: fat, color: C.navy, max: 112 }); para(x, "Amazon Prime Video India AI campaign for Indian Police Force.", 14, 160.5, 6.4, 112, {}); });
    sp.R = page((x) => { txt(x, "Sole engineer.", 30, 150, 10, { style: "italic", color: C.navy }); txt(x, "MMA Smarties Gold.", 30, 161, 7, { color: C.ink }); });
    const pw = 168, ph = 88, pos = art(pw, ph, (x) => {
      x.beginPath(); x.moveTo(0, 88); x.lineTo(0, 20); x.quadraticCurveTo(8, 8, 26, 9); x.quadraticCurveTo(48, 9, 58, 3); x.quadraticCurveTo(84, -2, 110, 3); x.quadraticCurveTo(120, 9, 142, 9); x.quadraticCurveTo(160, 8, 168, 20); x.lineTo(168, 88); x.closePath(); x.save(); x.clip(); x.drawImage(app.img.copverse, 0, 0, 750, 375, -2, 2, 172, 86); x.fillStyle = dots(x, "rgba(255,240,210,.10)", 1.3, 0.35); x.fillRect(0, 0, 168, 88); x.restore();
    });
    sp.box(pos, -0.5, 0.5, { dir: -1, margin: 1.6, wall: [0.3, 40], mat: { trans: 0.18 } });
    const sky = art(200, 40, (x) => { x.fillStyle = C.navy; x.beginPath(); x.moveTo(0, 40); let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); let X = 0; while (X < 200) { const w = 6 + r() * 12, c = Math.abs(X + w / 2 - 100) / 100, h = 8 + c * 20 + r() * 9; x.lineTo(X, 40 - h); if (r() > 0.6) { x.lineTo(X + w * 0.4, 40 - h); x.lineTo(X + w * 0.4, 36 - h); x.lineTo(X + w * 0.6, 36 - h); x.lineTo(X + w * 0.6, 40 - h); } X += w; x.lineTo(X, 40 - h); } x.lineTo(200, 40); x.fill(); x.save(); x.clip(); x.fillStyle = "rgba(245,205,130,.85)"; for (let i = 0; i < 420; i++) { const a = Math.floor(r() * 80) * 2.5, b = 40 - Math.floor(r() * 12) * 3 - 2; if (r() > 0.5) x.fillRect(a, b, 1.1, 1.4); } x.restore(); });
    sp.box(sky, -0.26, 0.62, { dir: -1, margin: 0.3, mat: { stock: C.navy, core: "#6b84a6" } });
    const doll = (k, w = 17, h = 40, lead) => art(w, h, (x) => {
      const m = w / 2, kh = lead ? C.red : ["#b0935c", "#a88a52", "#b99c66"][k], dk = lead ? "#6e1b10" : "#7c6237"; x.fillStyle = kh;
      x.beginPath(); x.moveTo(m - 4.6, 14); x.lineTo(m + 4.6, 14); if (!lead) { x.lineTo(w, 19.5); x.lineTo(w, 23); x.lineTo(m + 4.4, 19.6); } else { x.lineTo(m + 7.6, 20); x.lineTo(m + 5, 25); } x.lineTo(m + 4.2, 26); x.lineTo(m + 4.6, h); x.lineTo(m + 0.5, h); x.lineTo(m, 29); x.lineTo(m - 0.5, h); x.lineTo(m - 4.6, h); x.lineTo(m - 4.2, 26); if (!lead) { x.lineTo(m - 4.4, 19.6); x.lineTo(0, 23); x.lineTo(0, 19.5); } else { x.lineTo(m - 5, 25); x.lineTo(m - 7.6, 20); } x.closePath(); x.fill();
      x.fillStyle = ["#8a5a3a", "#a06c48", "#754a2e"][k]; x.beginPath(); x.arc(m, 9.2, 3.5, 0, 7); x.fill(); x.fillRect(m - 1.4, 11, 2.8, 3.4);
      if (!lead) { x.fillStyle = kh; x.beginPath(); x.ellipse(m, 5, 5.2, 2.5, 0, 0, 7); x.fill(); x.fillStyle = C.red; x.fillRect(m - 4, 5.9, 8, 1.5); x.fillStyle = C.ink; x.beginPath(); x.ellipse(m, 7.6, 4.3, 0.8, 0, 0, 7); x.fill(); x.fillStyle = "#e2b673"; x.beginPath(); x.arc(m, 4.7, 0.8, 0, 7); x.fill(); x.fillStyle = C.ink; x.fillRect(m - 3.1, 9, 2.6, 1.2); x.fillRect(m + 0.5, 9, 2.6, 1.2); }
      else { x.fillStyle = C.ink; x.beginPath(); x.arc(m, 7.6, 3.9, Math.PI * 0.95, Math.PI * 2.05); x.fill(); x.fillStyle = C.navy; x.fillRect(m - 7.6, 18.6, 15.2, 9.4); x.fillStyle = "#f0d5a4"; x.fillRect(m - 6.6, 19.6, 13.2, 7.4); txt(x, "~", m, 25, 6, { align: "center", color: C.navy }); }
      x.fillStyle = C.ink; if (!lead) x.fillRect(m - 4.4, 24.6, 8.8, 1.5); x.strokeStyle = dk; x.lineWidth = 0.35; if (!lead) { x.beginPath(); x.moveTo(m, 14); x.lineTo(m, 24); x.stroke(); x.strokeRect(m - 3.6, 16.6, 2.6, 2.4); x.strokeRect(m + 1, 16.6, 2.6, 2.4); } x.fillStyle = C.ink; x.fillRect(m - 4.8, h - 1.8, 4.2, 1.8); x.fillRect(m + 0.6, h - 1.8, 4.2, 1.8);
    }, { q: 1.2 });
    sp.p.pull = new Param(1, { k: 46, c: 8 }); const ds = [0, 1, 2].map((k) => doll(k)), pwid = 0.17, NP = 7, z0 = 0.3;
    const chain = [];
    for (const s of [1, -1]) for (let i = 0; i < NP; i++) {
      const m = sheet(ds[(i * 2 + (s > 0 ? 0 : 1)) % 3], { margin: 0.35, ox: 8.5 }); chain.push(m);
      sp.add(m, (f) => { const t = clamp(sp.p.pull.v, 0, 1.05) * f.pack, p = 0.022 + t * 0.135, zz = Math.sqrt(Math.max(0, pwid * pwid - p * p)) * (i % 2 ? 1 : -1), e = s > 0 ? f.r : f.l, x = 0.13 + (i + 0.5) * p, U = e.clone().multiplyScalar(p / pwid).addScaledVector(f.g, zz / pwid), V = f.b.clone().addScaledVector(U, -f.b.dot(U)).normalize(); if (s < 0) U.negate(); return { O: f.O.clone().addScaledVector(e, x).addScaledVector(f.g, z0 + 0.07 * Math.sin(i * 0.9)), U, V, N: new V3().crossVectors(U, V) }; });
    }
    const lead = art(24, 48, (x) => { x.drawImage(doll(1, 24, 46, true).cv, 0, 0, 24, 48); }, { q: 1.4 }); sp.box(lead, 0.34, 0.14, { margin: 0.7 });
    const tab = art(74, 17, (x) => { x.fillStyle = "#fffaf0"; rr(x, 0, 0, 74, 17, 2.5); x.fill(); x.fillStyle = C.red; rr(x, 52, 0, 22, 17, 2.5); x.fill(); x.fillRect(52, 0, 8, 17); txt(x, "20K users", 5, 12, 10, { font: fat, color: C.navy }); txt(x, "pull", 63, 10.6, 6.6, { align: "center", color: "#fff5df", style: "italic" }); });
    const tm = sp.add(sheet(tab, { ox: 0, oy: 8.5, margin: 0, t: 0.01 }), pageR(0.66, 0.79), (f) => [sp.p.pull.v * 0.17 * f.pack, 0, 0, 0.007]);
    const go = (v) => { sp.p.pull.set(v); app.sound.riffle(); };
    sp.enter = () => { sp.p.pull.v = 0; go(1); };
    sp.grab([tm, ...chain], { cursor: "ew-resize", start: () => { sp.o0 = sp.p.pull.to; sp.p.pull.held = true; }, move: (dx) => { const v = clamp(sp.o0 + dx / 210, 0, 1); if (Math.floor(v * 14) !== Math.floor(sp.p.pull.to * 14)) app.sound.tick(0.4); sp.p.pull.set(v); }, end: (tap) => { sp.p.pull.held = false; if (tap) sp.act(); } });
    sp.act = () => go(sp.p.pull.to > 0.5 ? 0 : 1);
  },
};

export const video = {
  async build(sp) {
    const { app } = sp; sp.dim = 0.72;
    sp.L = page((x) => { txt(x, "Built on", 92, 150, 7.6, { style: "italic", color: C.ink }); txt(x, "Remotion", 92, 160.5, 9.4, { font: fat, color: C.red }); }, { stock: "#efe6d2" });
    sp.R = page((x) => { txt(x, "Autonomous YouTube", 24, 146, 10.4, { font: fat, color: C.navy, max: 104 }); txt(x, "Channel Pipeline", 24, 157, 10.4, { font: fat, color: C.navy }); txt(x, "Acquired for $50K.", 24, 169, 8, { style: "italic", color: C.red }); }, { stock: "#efe6d2" });
    const NF = 5, fw = 54, fh = 96, bg = ["#1c3557", "#6e1b10", "#17262f", "#203e65", "#8a5a1e"];
    const frame = (x, k) => {
      x.fillStyle = bg[k]; x.fillRect(0, 0, fw, fh); const c = "#fff2d2", g = "#f4b84f"; x.fillStyle = c;
      if (k === 0) { txt(x, "Script", 7, 21, 13, { color: g, font: fat }); for (let i = 0; i < 9; i++) x.fillRect(7, 32 + i * 5.6, [38, 34, 40, 22, 0, 36, 40, 30, 12][i], 1.6); x.fillStyle = g; x.fillRect(21, 76, 1.2, 4.4); }
      if (k === 1) { txt(x, "Voiceover", 7, 21, 10, { color: g, font: fat }); for (let i = 0; i < 21; i++) { const h = 4 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) * 40; x.fillStyle = i < 12 ? c : "rgba(255,242,210,.4)"; rr(x, 6 + i * 2.05, 54 - h / 2, 1.2, h, 0.6); x.fill(); } }
      if (k === 2) { txt(x, "synced", 27, 48, 14, { align: "center", color: c, font: fat }); x.fillStyle = g; rr(x, 3, 53, 48, 17, 2); x.fill(); txt(x, "captions", 27, 65.4, 12.4, { align: "center", color: "#17262f", font: fat, max: 44 }); }
      if (k === 3) { txt(x, "Render", 7, 21, 12, { color: g, font: fat }); [[28, 34, 30], [16, 18, 14, 20, 18], [88], [94]].forEach((t, i) => { let X = 7; t.forEach((w, j) => { x.fillStyle = [g, c, "#c2553d", "#7fa3cf"][i]; x.globalAlpha = j % 2 ? 0.7 : 1; x.fillRect(X, 36 + i * 10, w * 0.4, 7); X += w * 0.4 + 0.7; }); }); x.globalAlpha = 1; x.fillStyle = "#fff"; x.fillRect(33, 32, 0.8, 46); }
      if (k === 4) { txt(x, "Acquired", 27, 45, 12, { align: "center", color: c, font: fat, max: 46 }); txt(x, "for $50K", 27, 59, 12, { align: "center", color: "#ffd680", font: fat, max: 46 }); }
    };
    const S = 0.3, pitch = fh * S + 3.2, fwid = fw * S + 8, film = art(fwid, pitch * NF, (x) => {
      x.fillStyle = "#1a1612"; x.fillRect(0, 0, fwid, pitch * NF); for (let k = 0; k < NF; k++) { x.save(); x.translate(4, k * pitch + 1.6); x.scale(S, S); frame(x, k); x.restore(); } x.fillStyle = "#e9dfc6"; for (let i = 0; i < NF * 8; i++) for (const X of [1, fwid - 3]) { rr(x, X, ((i + 0.3) / 8) * pitch, 2, 2.1, 0.5); x.fill(); }
    }, { q: 1.5 }); film.tex.wrapT = THREE.RepeatWrapping;
    sp.p.f = new Param(0, { k: 70, c: 13, min: -1e4, max: 1e4 });
    const al = 1.24, z0 = -0.05, R = vR(z0, al), L = vL(z0, al);
    // screen on the right wing
    const scr = art(fw, fh, (x) => { const v = ((sp.p.f.v % NF) + NF) % NF, k = Math.floor(v), t = v - k, e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2; x.save(); x.beginPath(); x.rect(0, 0, fw, fh); x.clip(); x.translate(0, -e * fh); frame(x, k); x.translate(0, fh); frame(x, (k + 1) % NF); x.restore(); x.fillStyle = dots(x, "rgba(0,0,0,.08)", 1, 0.3); x.fillRect(0, 0, fw, fh); }, { q: 1.1 });
    const wingR = art(112, 100, (x) => { x.fillStyle = C.navy; x.beginPath(); x.moveTo(0, 100); x.lineTo(0, 24); x.quadraticCurveTo(6, 6, 26, 2); x.lineTo(100, 2); x.quadraticCurveTo(110, 2, 110, 12); x.lineTo(110, 100); x.fill(); x.save(); x.clip(); x.fillStyle = hatch(x, "rgba(240,213,164,.16)", 2, 90, 0.4); x.fillRect(0, 0, 112, 100); x.restore(); x.fillStyle = "#efe6d2"; rr(x, 38, 3.4, 62, 94, 1.5); x.fill(); });
    const wR = sp.add(sheet(wingR, { ox: 0, margin: 0.6, mat: { stock: "#efe6d2" } }), R), sm = sp.add(sheet(scr, { ox: 0, oy: fh, margin: 0, t: 0.004, slip: 0, mat: { glow: 0.85, grain: 0.35, trans: 0 } }), R, () => [0.42, 0.036, 0, 0.012]); sm.geometry = sm.geometry.clone().scale(0.94, 0.94, 1);
    const wingL = art(112, 100, (x) => { x.fillStyle = "#7c1d11"; x.beginPath(); x.moveTo(112, 100); x.lineTo(112, 24); x.quadraticCurveTo(106, 6, 86, 2); x.lineTo(12, 2); x.quadraticCurveTo(2, 2, 2, 12); x.lineTo(2, 100); x.fill(); x.save(); x.clip(); x.fillStyle = hatch(x, "rgba(255,214,150,.16)", 2, 90, 0.4); x.fillRect(0, 0, 112, 100); x.restore(); });
    const wL = sp.add(sheet(wingL, { ox: 112, margin: 0.6, mat: { stock: "#efe6d2" } }), L);
    const body = art(74, 82, (x) => {
      const ink = C.ink, gld = "#d9a653"; x.fillStyle = ink; rr(x, 8, 34, 46, 36, 3); x.fill(); x.fillRect(53, 45, 10, 14); x.fillStyle = gld; x.fillRect(61, 42.5, 11, 19); x.fillStyle = hatch(x, "rgba(60,30,0,.5)", 1.1, 90, 0.35); x.fillRect(61, 42.5, 11, 19); x.fillStyle = ink; x.beginPath(); x.moveTo(14, 70); x.lineTo(10, 82); x.lineTo(18, 82); x.lineTo(22, 70); x.moveTo(40, 70); x.lineTo(44, 82); x.lineTo(52, 82); x.lineTo(48, 70); x.fill(); x.lineWidth = 5; x.strokeStyle = ink; x.beginPath(); x.moveTo(18, 36); x.lineTo(16, 16); x.moveTo(44, 36); x.lineTo(50, 18); x.stroke();
      x.strokeStyle = gld; x.lineWidth = 0.5; rr(x, 10.5, 36.5, 41, 31, 2); x.stroke(); for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(34, 41 + i * 2.4); x.lineTo(48, 41 + i * 2.4); x.stroke(); } x.fillStyle = "#efe6d2"; x.fillRect(20, 40, 9.5, 24);
    });
    const bm = sp.add(sheet(body, { ox: 74, oy: 82, margin: 0.6, t: 0.02 }), L, [-0.22, 0.05, 0, 0.06]);
    const reel = disc(17, (x) => { x.fillStyle = "#d9a653"; x.beginPath(); x.arc(0, 0, 17, 0, 7); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; x.moveTo(Math.cos(a) * 9.6 + 4.6, Math.sin(a) * 9.6); x.arc(Math.cos(a) * 9.6, Math.sin(a) * 9.6, 4.6, 0, 7, true); } x.moveTo(1.6, 0); x.arc(0, 0, 1.6, 0, 7, true); x.fill("evenodd"); x.strokeStyle = "rgba(60,30,0,.6)"; x.lineWidth = 0.5; x.beginPath(); x.arc(0, 0, 15.4, 0, 7); x.stroke(); });
    const reels = [[-0.8, 0.71], [-0.46, 0.69]].map(([u, v], i) => sp.add(sheet(reel, { ox: 18, oy: 18, margin: 0, t: 0.012, mat: { gloss: 0.15 } }), L, () => [u, v, -sp.p.f.v * 1.5 + i, 0.085]));
    // the strip: down from the gate, over the page, off the edge of the desk
    const fx = new Flex(film, 4, 64, { stock: "#1a1612", trans: 0.25, gloss: 0.3, grain: 0.3, side: 0 }); sp.g.add(fx.mesh); const hw = fwid / 200, LU = -0.715;
    const beam = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(18 * 3), 3)).setAttribute("k", new THREE.BufferAttribute(new Float32Array(18), 1)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { s: { value: 1 } }, vertexShader: "attribute float k; varying float vk; void main(){vk=k;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}", fragmentShader: "varying float vk; uniform float s; void main(){ gl_FragColor = vec4(vec3(1.,.8,.48)*(.24*(1.-vk)+.035)*s,1.); }" })); beam.frustumCulled = false; beam.userData.noShadow = true; sp.g.add(beam); beam.renderOrder = 5;
    let last = 1e9;
    sp.after = (f) => {
      const l = L(f), pg = pageL(1, 0)(f), top = at(l, LU + 0.02, 0.68, 0.082), mid = at(l, LU + 0.02, 0.2, 0.085), pz = (z, dy) => f.O.clone().addScaledVector(f.l, 0.7).addScaledVector(f.g, z).addScaledVector(f.nL, 0.006 + dy + f.bL * 0.25);
      const pts = [top, at(l, LU + 0.02, 0.45, 0.085), mid, pz(0.42, 0.03), pz(0.62, 0.0), pz(0.96, 0.002)]; const open = f.pack; if (open > 0.98) { const o = pz(0.96, 0); pts.push(new V3(o.x, o.y - 0.035, 1.03), new V3(o.x + 0.01, 0.014, 1.2), new V3(o.x + 0.03, 0.012, 1.5), new V3(o.x + 0.06, 0.03, 1.72)); }
      const c = new THREE.CatmullRomCurve3(pts, false, "centripetal"), len = (sp.len = c.getLength()), n = 64, q = c.getSpacedPoints(n), axis = [];
      const a0 = l.U, a1 = pg.U; for (let j = 0; j <= n; j++) axis.push(a0.clone().lerp(a1, THREE.MathUtils.smoothstep(j / n, 0.2, 0.42)).normalize());
      fx.set((u, v, P) => { const j = Math.round(v * n); P.copy(q[j]).addScaledVector(axis[j], (u - 0.5) * 2 * hw); }); const uv = fx.geo.attributes.uv, span = len / ((pitch * NF) / 100); if (!sp.uv0) sp.uv0 = uv.array.slice(); for (let i = 0; i < uv.count; i++) uv.array[i * 2 + 1] = 1 - ((1 - sp.uv0[i * 2 + 1]) * span - sp.p.f.v / NF - 0.055); uv.needsUpdate = true;
      const lens = at(l, -0.225, 0.35, 0.07), r = R(f), Q = [[0.44, 0.05], [0.92, 0.05], [0.92, 0.94], [0.44, 0.94]].map(([u, v]) => at(r, u, v, 0.02)), p = beam.geometry.attributes.position, k = beam.geometry.attributes.k; let i = 0; for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) for (const [P, kk] of [[lens, 0], [Q[a], 1], [Q[b], 1]]) { p.setXYZ(i, P.x, P.y, P.z); k.setX(i++, kk); } beam.geometry.setDrawRange(0, 12); p.needsUpdate = k.needsUpdate = true;
      beam.material.uniforms.s.value = f.pack ** 3; const mid2 = at(r, 0.66, 0.5, 0.5); app.pool.set(mid2.x, mid2.y, mid2.z, 0.16 * f.pack ** 3);
      if (Math.abs(sp.p.f.v - last) > 0.004) { last = sp.p.f.v; scr.redraw(); }
    };
    let tk = 0; sp.anim = () => { const t = Math.floor(sp.p.f.v * 4); if (t !== tk) { tk = t; app.sound.tick(0.45); } return false; };
    sp.grab([fx.mesh, ...reels, bm, wL, wR, sm], { cursor: "grab", start: () => { sp.o0 = sp.p.f.to; sp.p.f.held = true; }, move: (dx, dy) => sp.p.f.set(sp.o0 + (Math.abs(dy) > Math.abs(dx) ? dy : dx) / 95), end: (tap) => { sp.p.f.held = false; sp.p.f.set(Math.round(sp.p.f.to) + (tap ? 1 : 0)); } });
    sp.act = () => sp.p.f.set(Math.round(sp.p.f.to) + 1);
  },
};

export const machines = {
  async build(sp) {
    const { app } = sp; sp.live = true; sp.spin = 0; sp.rate = 1;
    sp.L = page((x) => { txt(x, "MacBook Pro 16″", 40, 178, 7.4, { style: "italic", color: C.navy }); });
    sp.R = page((x) => { txt(x, "Raspberry Pi 5", 16, 178, 7, { style: "italic", color: C.navy }); txt(x, "iPhone", 70, 178, 7, { style: "italic", color: C.navy }); txt(x, "iPad", 104, 178, 7, { style: "italic", color: C.navy }); });
    const h = 80, ws = art(88, h, (x) => { // left half of the cutaway: the workstation
      x.fillStyle = C.ink; rr(x, 4, 2, 80, 76, 2); x.fill(); x.fillStyle = "#35312a"; x.fillRect(8, 6, 62, 58); x.fillStyle = C.navy; rr(x, 11, 9, 46, 52, 1); x.fill(); x.strokeStyle = "#6f8fbf"; x.lineWidth = 0.3; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(13, 44 + i * 1.6); x.lineTo(20 + i, 44 + i * 1.6); x.lineTo(26 + i, 52 + i); x.lineTo(56, 52 + i); x.stroke(); }
      x.fillStyle = "#cdbf9f"; x.fillRect(14, 11, 30, 4); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? C.ink : "#efe3c8"; x.fillRect(48 + i * 2.1, 12, 1.5, 27); } x.fillStyle = "#d8ccb0"; x.fillRect(15, 17, 29, 29); x.fillStyle = hatch(x, "rgba(29,27,23,.5)", 1.2, 90, 0.35); x.fillRect(15, 17, 29, 29); x.fillStyle = C.ink; x.beginPath(); x.arc(29.5, 31.5, 13.6, 0, 7); x.fill();
      x.fillStyle = "#c2b494"; rr(x, 9, 49, 58, 11, 1); x.fill(); x.fillStyle = "#1a1814"; rr(x, 10, 50, 56, 9, 1); x.fill(); x.fillStyle = hatch(x, "#6a6352", 1.1, 90, 0.35); x.fillRect(12, 51, 18, 7); x.fillStyle = C.ink; x.beginPath(); x.arc(47, 54.5, 4.1, 0, 7); x.fill();
      for (let i = 0; i < 3; i++) { x.strokeStyle = "#8c8573"; x.lineWidth = 0.5; x.beginPath(); x.arc(77, 14 + i * 16, 5.6, 0, 7); x.stroke(); } x.strokeStyle = "#4a443a"; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(72.4 + i * 0.1, 6); x.lineTo(72.4, 64); x.stroke(); } x.fillStyle = "#efe3c8"; x.fillRect(4, 66, 80, 0.5); txt(x, "Workstation", 44, 74.6, 7.4, { align: "center", color: "#f6e7c6", style: "italic" });
    });
    const rk = art(88, h, (x) => { x.fillStyle = "#e6dac0"; rr(x, 4, 0, 80, 78, 1.5); x.fill(); x.fillStyle = hatch(x, "rgba(32,62,101,.5)", 1.4, 90, 0.35); x.fillRect(4, 0, 80, 78); x.fillStyle = C.ink; x.fillRect(12, 4, 64, 60); let s = 21; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 9; i++) { const Y = 5.4 + i * 6.5; x.fillStyle = "#3a3e45"; x.fillRect(14, Y, 60, 5.4); x.fillStyle = hatch(x, "rgba(233,223,201,.4)", 0.9, 90, 0.3); x.fillRect(17, Y + 1.2, 26, 3); for (let k = 0; k < 7; k++) { x.fillStyle = r() > 0.4 ? "#f4b84f" : "#7d7665"; x.fillRect(48 + k * 3.2, Y + 2, 1.5, 1.5); } } x.fillStyle = "#e6dac0"; x.fillRect(24, 66, 40, 11); txt(x, "Hetzner", 44, 74.6, 8, { align: "center", color: C.navy, style: "italic" }); });
    const place = [boxL(-0.42, 0.56, -1), boxR(-0.42, 0.56, -1)], wm = sp.add(sp.slit(sheet(ws, { ox: 88, margin: 0.4 })), place[0]), rm = sp.add(sp.slit(sheet(rk, { ox: 0, margin: 0.4 })), place[1]);
    const fan = (r, col, hub = "#23262b", n = 9) => disc(r, (x) => { for (let i = 0; i < n; i++) { x.save(); x.rotate((i / n) * 6.283); x.beginPath(); x.moveTo(r * 0.2, -r * 0.22); x.quadraticCurveTo(r * 0.62, -r * 0.5, r * 0.5, -r * 0.86); x.lineTo(r * 0.12, -r * 0.985); x.quadraticCurveTo(r * 0.2, -r * 0.5, -r * 0.1, -r * 0.24); x.closePath(); x.fillStyle = col; x.fill(); x.strokeStyle = "rgba(0,0,0,.45)"; x.lineWidth = r * 0.03; x.stroke(); x.restore(); } x.fillStyle = hub; x.beginPath(); x.arc(0, 0, r * 0.34, 0, 7); x.fill(); x.strokeStyle = C.red; x.lineWidth = r * 0.05; x.beginPath(); x.arc(0, 0, r * 0.22, 0, 7); x.stroke(); x.fillStyle = C.red; x.beginPath(); x.arc(0, -r * 0.1, r * 0.045, 0, 7); x.fill(); }, { q: 1.4 });
    const f1 = fan(13, "#9aa6b4"), f2 = fan(3.9, "#c98a3c", "#23262b", 7), fans = [sp.add(sheet(f1, { ox: 14, oy: 14, margin: 0, t: 0.012 }), place[0], () => [-0.585, 0.485, -sp.spin * 3, 0.03]), sp.add(sheet(f2, { ox: 4.9, oy: 4.9, margin: 0 }), place[0], () => [-0.41, 0.255, -sp.spin * 5, 0.02])];
    const f3 = fan(5.2, "#8b95a1", "#23262b", 7); for (let i = 0; i < 3; i++) fans.push(sp.add(sheet(f3, { ox: 6.2, oy: 6.2, margin: 0 }), place[0], () => [-0.11, 0.66 - i * 0.16, sp.spin * (3 + i * 0.4), 0.02]));
    // one slice of the rack
    sp.p.slice = new Param(0.35, { k: 90, c: 12 }); const sl = art(62, 6.4, (x) => { x.fillStyle = C.red; x.fillRect(0, 0, 62, 6.4); x.fillStyle = hatch(x, "rgba(255,230,190,.55)", 0.9, 90, 0.3); x.fillRect(3, 1.6, 22, 3.2); txt(x, "mine", 34, 4.9, 5, { color: "#fff5df", style: "italic" }); for (let k = 0; k < 4; k++) { x.fillStyle = "#ffd680"; x.fillRect(48 + k * 3, 2.4, 1.5, 1.5); } }, { q: 1.4 }), top = art(62, 26, (x) => { x.fillStyle = "#7c1d11"; x.fillRect(0, 0, 62, 26); x.fillStyle = hatch(x, "rgba(255,230,190,.2)", 1.5, 0, 0.4); x.fillRect(0, 0, 62, 26); }, { q: 0.5 });
    const sm = sp.add(sheet(sl, { ox: 31, oy: 6.4, margin: 0, t: 0.012, mat: { stock: C.red, glow: 0.05 } }), place[1], () => [0.44, 0.41, 0, 0.016 + sp.p.slice.v * 0.22]);
    const st = sp.add(sheet(top, { ox: 31, oy: 0, margin: 0, mat: { stock: C.red } }), (f) => { const p = place[1](f); return { O: at(p, 0.44, 0.47, 0.012 + sp.p.slice.v * 0.22 * (0.15 + 0.85 * f.pack)), U: p.U, V: p.N.clone(), N: p.V.clone().negate() }; });
    // laptop
    sp.p.lid = new Param(1.92, { k: 60, c: 11, min: 0, max: 3.05 }); const lx = 0.72, lz = 0.36, lw = 66, lh = 43;
    const deck = art(lw, lh, (x) => { x.fillStyle = "#c9c3b4"; rr(x, 0, 0, lw, lh, 3); x.fill(); x.fillStyle = "#26231d"; rr(x, 7, 4, 52, 19, 1); x.fill(); x.fillStyle = "#4a453b"; for (let j = 0; j < 5; j++) for (let i = 0; i < 13; i++) x.fillRect(8 + i * 3.88, 5 + j * 3.55, 3.2, 2.9); x.strokeStyle = "#a59e8c"; x.lineWidth = 0.4; rr(x, 21, 26, 24, 14, 1); x.stroke(); });
    const scr = art(lw, lh, (x) => { x.fillStyle = "#17150f"; rr(x, 0, 0, lw, lh, 3); x.fill(); x.fillStyle = "#1c3557"; rr(x, 2, 2, lw - 4, lh - 4.5, 1); x.fill(); const m = "'IBM Plex Mono', monospace"; txt(x, "~ agents", 6, 11, 5.4, { font: m, color: "#ffe2a8" }); ["Workstation", "Raspberry Pi 5", "Hetzner"].forEach((t, i) => { txt(x, t, 6, 20 + i * 6.4, 4.6, { font: m, color: "#e9e0cb" }); x.fillStyle = "#f4b84f"; x.beginPath(); x.arc(56, 18.4 + i * 6.4, 1.1, 0, 7); x.fill(); }); }, { q: 1.6 });
    const shell = art(lw, lh, (x) => { x.fillStyle = "#c9c3b4"; rr(x, 0, 0, lw, lh, 3); x.fill(); x.fillStyle = "#8f8874"; txt(x, "P", lw / 2, 27, 15, { font: fat, align: "center", color: "#8f8874" }); });
    const dm = sp.add(sheet(deck, { oy: 0, margin: 0, t: 0.018, slip: 0, mat: { stock: "#c9c3b4", core: "#a9a291", gloss: 0.2, grain: 0.4, trans: 0 } }), pageL(lx, lz), [0, 0, 0, 0.012]);
    const lid = sp.add(sheet(scr, { margin: 0, t: 0.012, slip: 0, back: shell, mat: { stock: "#c9c3b4", core: "#a9a291", gloss: 0.15, grain: 0.3, trans: 0, glow: 0.35 } }), (f) => { const p = pageL(lx, lz)(f), a = (Math.PI - sp.p.lid.v) * f.pack, c = Math.cos(a), s = Math.sin(a), V = p.V.clone().multiplyScalar(c).addScaledVector(p.N, s), N = p.N.clone().multiplyScalar(c).addScaledVector(p.V, -s); return { O: p.O.clone().addScaledVector(p.N, 0.026), U: p.U, V, N }; });
    // the Pi, the iPhone, the iPad: small easels
    const pi = art(34, 38, (x) => { x.fillStyle = "#efe3c8"; rr(x, 1, 1, 32, 36, 2); x.fill(); x.strokeStyle = C.navy; x.lineWidth = 0.7; x.stroke(); x.fillStyle = C.ink; rr(x, 4, 4, 26, 18, 1); x.fill(); x.fillStyle = "#2f6b4a"; x.fillRect(6, 6, 18, 13); x.fillStyle = C.ink; x.fillRect(8, 8, 6, 6); x.fillStyle = "#d9a653"; for (let i = 0; i < 8; i++) x.fillRect(7 + i * 2, 16.6, 1.2, 1.2); x.fillStyle = "#c9c3b4"; x.fillRect(20, 8, 5, 4); x.fillRect(20, 13, 5, 4); const on = sp.piOn !== false; x.fillStyle = on ? C.red : "#8c8573"; x.beginPath(); x.arc(24, 29.5, 4, 0, 7); x.fill(); x.strokeStyle = "#fff5df"; x.lineWidth = 0.8; x.beginPath(); x.arc(24, 29.8, 1.7, -0.9, 4.05); x.moveTo(24, 27); x.lineTo(24, 29.4); x.stroke(); x.fillStyle = on ? "#ffb02e" : "#6b6455"; x.beginPath(); x.arc(9, 29.5, 1.6, 0, 7); x.fill(); }, { q: 1.4 });
    const pm = sp.add(sheet(pi, { margin: 0.4, t: 0.03 }), flapR(0.34, 0.64, () => 1.3), [0, 0, 0, 0.02]); f3; const pf = sp.add(sheet(fan(4.4, "#8b95a1", "#23262b", 7), { ox: 5.4, oy: 5.4, margin: 0 }), flapR(0.34, 0.64, () => 1.3), () => [0.055, 0.255, sp.piSpin ?? 0, 0.045]); pf.visible = true;
    const dev = (w, hh, fn) => art(w, hh, (x) => { x.fillStyle = C.ink; rr(x, 0.5, 0.5, w - 1, hh - 1, 2.4); x.fill(); x.fillStyle = "#23406a"; rr(x, 1.8, 1.8, w - 3.6, hh - 3.6, 1.5); x.fill(); fn(x, w, hh); }, { q: 1.4 });
    sp.add(sheet(dev(16, 32, (x) => { x.fillStyle = C.ink; rr(x, 5.4, 3, 5.2, 1.6, 0.8); x.fill(); x.strokeStyle = "#ffe2a8"; x.lineWidth = 0.8; for (let i = 1; i < 4; i++) { x.beginPath(); x.arc(8, 19, i * 2, Math.PI * 1.2, Math.PI * 1.8); x.stroke(); } x.fillStyle = "#ffe2a8"; x.beginPath(); x.arc(8, 19.6, 1, 0, 7); x.fill(); }), { margin: 0, t: 0.018, mat: { glow: 0.15, trans: 0 } }), flapR(0.8, 0.68, () => 1.2), [0, 0, 0, 0.014]);
    sp.add(sheet(dev(42, 31, (x) => { x.fillStyle = "#efe3c8"; x.beginPath(); x.moveTo(15, 12); x.lineTo(27, 12); x.lineTo(25.5, 22); x.lineTo(16.5, 22); x.fill(); x.lineWidth = 1; x.strokeStyle = "#efe3c8"; x.beginPath(); x.arc(28, 16, 2.6, -1.4, 1.6); x.stroke(); x.lineWidth = 0.6; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(18 + i * 3, 10); x.quadraticCurveTo(19.5 + i * 3, 8.4, 18 + i * 3, 6.6); x.stroke(); } }), { margin: 0, t: 0.018, mat: { glow: 0.12, trans: 0 } }), flapR(1.13, 0.7, () => 1.2), [0, 0, 0, 0.014]);
    // the thread that joins them
    sp.th = [0, 1, 2, 3].map((i) => new Thread(70, 0.0085)); for (const t of sp.th) { sp.g.add(t.mesh); t.mesh.material.uniforms.glow.value = 2.4; }
    sp.after = (f) => {
      const k = f.pack, P = (sd, x, z, n = 0.014) => { const p = (sd > 0 ? pageR : pageL)(x, z)(f); return at(p, 0, 0, n); }, a = P(-1, lx, lz - 0.012, 0.03), kn = P(-1, 0.3, 0.12, 0.016);
      const w = place[0](f), r = place[1](f), pf2 = flapR(0.34, 0.64, () => 1.3)(f); sp.th[0].set([a, P(-1, 0.6, 0.2), P(-1, 0.42, 0.19), kn]);
      sp.th[1].set([kn, P(-1, 0.34, 0.02), at(w, -0.3, 0.02, 0.05), at(w, -0.3, 0.12, 0.018), at(w, -0.3, 0.16, 0.008)]);
      sp.th[2].set([kn, P(-1, 0.14, 0.18), P(1, 0.12, 0.17), P(1, 0.4, 0.14), at(r, 0.5, 0.02, 0.07), at(r, 0.79, 0.12, 0.03), at(r, 0.79, 0.4, 0.02 + sp.p.slice.v * 0.1), at(r, 0.74, 0.44, 0.03 + sp.p.slice.v * 0.22 * k)]);
      sp.th[3].set([kn, P(-1, 0.1, 0.28), P(1, 0.14, 0.38), P(1, 0.12, 0.6), P(1, 0.16, 0.74), at(pf2, -0.1, 0.03, 0.055), at(pf2, -0.08, 0.08, 0.036)]);
    };
    sp.t = 0; sp.anim = (dt) => { const r = sp.rate; sp.rate += ((app.down ? 0 : 1) - sp.rate) * Math.min(1, dt * (app.down ? 6 : 1.4)); sp.spin += dt * r * 2.1; sp.t += dt * r; sp.piSpin = (sp.piSpin ?? 0) + dt * (sp.piRate = (sp.piRate ?? 1) + ((sp.piOn === false ? 0 : r) - (sp.piRate ?? 1)) * Math.min(1, dt * 2)) * 7; sp.th.forEach((t, i) => { const c = (sp.t * 0.42) % 2.2; t.mesh.material.uniforms.pulse.value = i ? c - 1.5 : c - 0.5; t.mesh.material.uniforms.glow.value = i === 3 && sp.piOn === false ? 0 : 2.4 * r; }); return "live"; };
    sp.grab([lid, dm], { cursor: "ns-resize", start: () => { sp.o0 = sp.p.lid.to; sp.p.lid.held = true; }, move: (dx, dy) => sp.p.lid.set(sp.o0 - dy / 90), end: (tap) => { sp.p.lid.held = false; if (tap) sp.act(); else if (sp.p.lid.to < 0.5) { sp.p.lid.set(0); app.sound.thud(0.4); } } });
    sp.act = () => { const shut = sp.p.lid.to > 0.5; sp.p.lid.set(shut ? 0 : 1.92); if (shut) setTimeout(() => app.sound.thud(0.4), 330); app.onLid?.(shut); };
    sp.pi = () => { sp.piOn = sp.piOn === false; pi.redraw(); app.sound.tick(1); app.onPi?.(sp.piOn); };
    sp.grab([pm, pf], { cursor: "pointer", end: (tap) => tap && sp.pi() }); sp.grab([sm, st, rm], { cursor: "pointer", end: (tap) => { if (tap) { sp.p.slice.set(sp.p.slice.to > 0.5 ? 0.12 : 1); app.sound.rustle(0.4); app.onSlice?.(); } } });
  },
};

export const write = {
  async build(sp) {
    const { app } = sp;
    const lines = (x) => { x.strokeStyle = "rgba(32,62,101,.22)"; x.lineWidth = 0.35; for (let i = 0; i < 15; i++) { x.beginPath(); x.moveTo(14, 40 + i * 9.4); x.lineTo(126, 40 + i * 9.4); x.stroke(); } };
    sp.L = page(lines); sp.R = page(lines);
    const u = (id, t = "") => `<use href="#blr2-${id}" transform="${t}"/>`, K = 0.3, far = await svgLayer(app, `<g>${u("wing")}<g transform="scale(-1 1)">${u("wing")}</g>${u("drum")}${u("dome")}${u("lions")}${u("tower", "translate(-119 0)")}${u("tower", "translate(119 0)")}<path d="M-104 163H104V300H-104Z" fill="#fff8e9"/><path d="M-346 282H346V335H-346Z" fill="#203e65"/></g>`, [-352, 28, 704, 307], 704 * K);
    sp.box(art(far.w, far.h, (x) => { x.drawImage(far.cv, 0, 0, far.w, far.h); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(240,221,184,.74)"; x.fillRect(0, 0, far.w, far.h); }), -0.66, 0.4, { dir: -1 });
    const pil = art(60, 94, (x) => { // the red pillar box
      const g = x.createLinearGradient(6, 0, 54, 0); g.addColorStop(0, "#6f170c"); g.addColorStop(0.18, "#b2301c"); g.addColorStop(0.42, "#c8402a"); g.addColorStop(0.75, "#9b2615"); g.addColorStop(1, "#5d1209"); x.fillStyle = g; x.beginPath(); x.moveTo(8, 88); x.lineTo(8, 20); x.lineTo(52, 20); x.lineTo(52, 88); x.fill(); x.beginPath(); x.moveTo(4, 20); x.quadraticCurveTo(8, 3, 30, 2); x.quadraticCurveTo(52, 3, 56, 20); x.lineTo(56, 24); x.lineTo(4, 24); x.fill(); x.fillStyle = "#17130f"; x.fillRect(4, 84, 52, 10);
      x.fillStyle = hatch(x, "rgba(40,5,0,.4)", 1.1, 90, 0.35); x.fillRect(38, 20, 14, 64); x.strokeStyle = "rgba(255,214,170,.45)"; x.lineWidth = 0.5; x.beginPath(); x.moveTo(4, 24); x.lineTo(56, 24); x.moveTo(8, 27); x.lineTo(52, 27); x.stroke(); x.fillStyle = "#17100c"; rr(x, 15, 32, 30, 5, 1); x.fill(); x.strokeStyle = "rgba(255,214,170,.6)"; rr(x, 13.5, 30.5, 33, 8, 1.4); x.stroke();
      x.fillStyle = "#fdf3dc"; rr(x, 18, 47, 24, 22, 0.8); x.fill(); txt(x, "Letters", 30, 55, 6.2, { align: "center", font: fat, color: C.red }); txt(x, "Bengaluru", 30, 61.6, 4.2, { align: "center", color: C.ink }); x.strokeStyle = "rgba(255,214,170,.35)"; rr(x, 14, 43, 32, 38, 1); x.stroke();
    });
    sp.box(pil, -0.32, 0.3, { margin: 0.4 });
    const tufts = [104, 128, 150, 185, 225, 262, 300, 335].map((t, i) => u("tuft" + (i % 3), `translate(${t} ${i % 2 ? 308 : 314}) scale(1.2)`)).join("") + u("tree1", "translate(318 326) scale(.72)"), hedge = await svgLayer(app, `<g>${tufts}</g><g transform="scale(-1 1)">${tufts}</g>`, [-380, 230, 760, 105], 760 * K); sp.box(hedge, -0.12, 0.7, {});
    // the reply card
    const cw = 158, ch = 104; sp.text = ""; sp.ink = document.createElement("canvas"); sp.ink.width = cw * 6; sp.ink.height = ch * 6; const ictx = sp.ink.getContext("2d"); ictx.lineCap = ictx.lineJoin = "round"; ictx.strokeStyle = "#22355c";
    const front = (sp.front = art(cw, ch, (x) => {
      x.fillStyle = "#fffaf0"; x.fillRect(0, 0, cw, ch); x.save(); x.beginPath(); x.rect(0, 0, cw, ch); x.rect(3.4, 3.4, cw - 6.8, ch - 6.8); x.clip("evenodd"); for (let i = -10; i < 40; i++) { x.fillStyle = i % 2 ? C.red : C.navy; x.beginPath(); x.moveTo(i * 9, 0); x.lineTo(i * 9 + 5, 0); x.lineTo(i * 9 + 5 - 104 * 0.6 + 0, 104); x.lineTo(i * 9 - 104 * 0.6, 104); x.fill(); } x.restore();
      x.strokeStyle = "rgba(32,62,101,.5)"; x.lineWidth = 0.35; x.beginPath(); x.moveTo(101, 12); x.lineTo(101, 94); for (let i = 0; i < 6; i++) { x.moveTo(10, 28.5 + i * 12); x.lineTo(96, 28.5 + i * 12); } for (let i = 0; i < 3; i++) { x.moveTo(106, 60 + i * 11); x.lineTo(149, 60 + i * 11); } x.stroke();
      txt(x, "Pranav", 107, 58, 11, { font: hand, color: "#22355c" }); txt(x, "hey@pranava.dev", 107, 69, 9.4, { font: hand, color: "#22355c", max: 42 }); txt(x, "Bengaluru", 107, 80, 10, { font: hand, color: "#22355c" });
      const sz = 11.5; x.font = `400 ${sz}px ${hand}`; const ls = []; for (const pg of (sp.text || "Dear Pranav,").split("\n")) { let l = ""; for (const w of pg.split(" ")) { const t = l ? l + " " + w : w; if (x.measureText(t).width > 84 && l) { ls.push(l); l = w; } else l = t; } ls.push(l); } ls.slice(-6).forEach((l, i) => txt(x, l, 11, 26.6 + i * 12, sz, { font: hand, color: sp.text ? "#22355c" : "rgba(34,53,92,.55)" }));
      x.drawImage(app.stampArt.cv, 113, 10, 37, 37 * (app.stampArt.h / app.stampArt.w)); x.drawImage(sp.ink, 0, 0, cw, ch);
      if (sp.franked) { x.save(); x.translate(112, 34); x.rotate(-0.2); x.globalAlpha = 0.75; x.strokeStyle = C.ink; x.lineWidth = 0.8; x.beginPath(); x.arc(0, 0, 14, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 9.6, 0, 7); x.stroke(); txt(x, app.clock.date, 0, 1.6, 5, { align: "center", color: C.ink }); for (let i = 0; i < 4; i++) { x.beginPath(); for (let k = 0; k <= 30; k++) x.lineTo(16 + k, -7 + i * 4.6 + Math.sin(k * 0.6)); x.stroke(); } x.restore(); }
    }, { q: 1.25 }));
    const back = art(cw, ch, (x) => {
      x.fillStyle = "#fffaf0"; x.fillRect(0, 0, cw, ch); x.strokeStyle = C.red; x.lineWidth = 0.7; x.strokeRect(5, 5, cw - 10, ch - 10); x.lineWidth = 0.3; x.strokeRect(6.6, 6.6, cw - 13.2, ch - 13.2);
      txt(x, "p.s.", 16, 34, 15, { style: "italic", color: C.red }); txt(x, "Prod is fine,", 16, 56, 21, { font: fat, color: C.navy }); txt(x, "trust me.", 16, 77, 21, { font: fat, color: C.navy }); txt(x, "Pranav", 98, 92, 24, { font: sig, color: "#22355c" });
      x.strokeStyle = "#b3271a"; x.lineWidth = 0.9; x.beginPath(); x.moveTo(cw, 20); x.bezierCurveTo(140, 16, 138, 30, 128, 27); x.bezierCurveTo(120, 24, 128, 14, 133, 22); x.bezierCurveTo(137, 31, 126, 40, 118, 34); x.stroke();
    }, { q: 1.1 });
    sp.p.flip = new Param(0, { k: 46, c: 10 }); sp.p.post = new Param(0, { k: 30, c: 10 }); sp.p.up = new Param(0, { k: 50, c: 13 });
    const card = (sp.card = sheet(front, { oy: ch / 2, margin: 0, t: 0.013, slip: 0, back, mat: { stock: "#fffaf0", trans: 0.12, grain: 0.7 } })), ex = new V3(), T = new V3();
    sp.add(card, (f) => {
      const p = sp.p.post.v, up = sp.p.up.v, r = sp.p.flip.v * Math.PI, el = 0.42 + up * 0.55, O = f.O.clone().addScaledVector(f.b, 0.3 + up * 0.1 + Math.sin(sp.p.flip.v * 3.14159) * 0.5).addScaledVector(f.g, 0.56);
      const U = new V3(1, 0, 0), V = new V3(0, Math.sin(el), -Math.cos(el)); const N = new V3().crossVectors(U, V), Ur = U.clone().multiplyScalar(Math.cos(r)).addScaledVector(N, Math.sin(r)), sc = 1; let u2 = Ur, v2 = V.clone();
      if (f.pack < 1) { u2.lerp(f.r, 1 - f.pack); O.lerp(f.O.clone().addScaledVector(f.r, 0.5), 1 - f.pack); u2.normalize(); v2.lerp(f.g.clone().negate(), 1 - f.pack); v2.addScaledVector(u2, -v2.dot(u2)).normalize(); }
      if (p > 0) { const b = boxR(-0.32, 0.3)(f), e = THREE.MathUtils.smoothstep(p, 0, 0.62), g = THREE.MathUtils.smoothstep(p, 0.6, 1); T.copy(at(b, 0, 0.6, 0.75)); O.lerp(T, e).addScaledVector(b.N, -g * 1.3); O.y += Math.sin(e * 3.14159) * 0.35; v2.lerp(b.N.clone().negate(), e).normalize(); u2.addScaledVector(v2, -u2.dot(v2)).normalize(); const k = 1 - 0.8 * e; return { O, U: u2.multiplyScalar(k), V: v2.multiplyScalar(k), N: new V3().crossVectors(u2, v2).normalize() }; }
      return { O, U: u2, V: v2, N: new V3().crossVectors(u2, v2) };
    });
    sp.before = () => { card.userData.gone = sp.p.post.v > 0.985; card.material.uniforms.fade.value = card.userData.gone ? 0 : 1; };
    let lastP = null; const pen = (uv, first) => { const X = uv.x * sp.ink.width, Y = (1 - uv.y) * sp.ink.height; if (!first && lastP) { const d = Math.hypot(X - lastP[0], Y - lastP[1]); ictx.lineWidth = clamp(7 - d * 0.09, 2.6, 6); ictx.beginPath(); ictx.moveTo(...lastP); ictx.lineTo(X, Y); ictx.stroke(); if (d > 6) app.sound.scratch(Math.min(1, d / 60)); } else { ictx.beginPath(); ictx.arc(X, Y, 2.4, 0, 7); ictx.fillStyle = "#22355c"; ictx.fill(); } lastP = [X, Y]; front.redraw(); };
    sp.grab([card], { cursor: "crosshair", uv: (uv, first, side, pt) => { if (sp.p.flip.to > 0.5) return; sp.inked = true; app.penAt = pt; pen(uv, first); }, start: () => { lastP = null; }, end: (tap) => { app.penAt = null; if (tap && sp.p.flip.to > 0.5) sp.flip(); app.onInk?.(); } });
    sp.flip = () => { sp.p.flip.set(sp.p.flip.to > 0.5 ? 0 : 1); app.sound.page(0.8); app.onFlip?.(sp.p.flip.to > 0.5); }; sp.act = sp.flip;
    sp.type = (t) => { sp.text = t; front.redraw(); }; sp.wipe = () => { ictx.clearRect(0, 0, 1e4, 1e4); sp.inked = false; front.redraw(); };
    sp.post = () => { sp.franked = true; front.redraw(); app.sound.thud(1); sp.p.flip.set(0); setTimeout(() => { sp.p.post.set(1); app.wake(); setTimeout(() => app.sound.thud(0.8), 900); }, 520); };
    sp.unpost = () => { sp.p.post.v = 0; sp.p.post.set(0); sp.franked = false; front.redraw(); };
  },
};
