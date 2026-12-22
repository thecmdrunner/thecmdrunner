import * as THREE from "three";
import { Studio, G } from "./engine.js";
import { cfg, art } from "./cut.js";
import { Spread, Param, Thread } from "./kit.js";
import { Book, Envelope, desk, N } from "./book.js";
import { W, H } from "./fold.js";
import { hello, june, slides, gov, namma } from "./spreads-a.js";
import { mirzapur, copverse, video, machines, write } from "./spreads-b.js";
import { Sound } from "./sound.js";

const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const names = $$("main > section").map((s) => s.id), secs = names.map((n) => document.getElementById(n));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sm = THREE.MathUtils.smoothstep;

// ---- Bengaluru time, copied word for word from the site ----
const aside = (h) => (h >= 23 || h < 6 ? "so I’m either asleep or shouldn’t be awake." : h < 10 ? "probably starting the day with coffee." : h < 19 ? "probably at my desk shipping something." : "winding down or still at the keyboard.");
const istHour = () => { const d = new Date(Date.now() + 5.5 * 3600e3); return d.getUTCHours() + d.getUTCMinutes() / 60; };
const fmt = (h) => { const m = Math.floor((h * 60 + 1e-4) % 1440), H12 = Math.floor(m / 60) % 12 || 12; return `${H12}:${String(m % 60).padStart(2, "0")} ${m >= 720 ? "pm" : "am"}`; };

const sound = new Sound();
const app = {
  sound, density: 5, hour: istHour(), shown: null, over: null, pool: new THREE.Vector4(), img: {}, wake: () => { stillFor = 0; },
  clock: { date: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).format(new Date()) },
  langs: [["বাংলা", "Bengali"], ["ગુજરાતી", "Gujarati"], ["ଓଡ଼ିଆ", "Odia"], ["মণিপুরী", "Manipuri"], ["कश्मीरी", "Kashmiri"], ["नेपाली", "Nepali"], ["অসমীয়া", "Assamese"], ["Español", "Spanish"], ["Français", "French"], ["العربية", "Arabic"]].map(([native, english]) => ({ native, english })),
  scrubHour(d) { this.over = (((this.over ?? istHour()) + d) % 24 + 24) % 24; clockText(); },
};
const clockText = () => {
  const now = istHour(), o = app.over; $$("[data-clock]").forEach((e) => (e.textContent = fmt(now)));
  $("[data-now]").textContent = o === null ? `It’s ${fmt(now)} here right now, ${aside(now)}` : `At ${fmt(o)}, ${aside(o).replace(/^so /, "")}`;
  $("#backnow").hidden = o === null;
};
clockText(); setInterval(clockText, 15000);

// ---- state ----
let s = 0, to = 0, sv = 0, cur = 0, dragging = null, wheelT = 0, stillFor = 0, booted = false, zoom = new Param(0, { k: 40, c: 12.5 }), stage, book, env, props, spreads = [], loose;
const setStop = (i, instant) => {
  i = clamp(i, 0, N); to = i; if (instant || calm) { s = i; sv = 0; } if (i !== N) $("#msg")?.blur();
  show(i);
};
let shownStop = -1;
function show(i) {
  if (i === shownStop) return; const prev = shownStop; shownStop = i; cur = i;
  secs.forEach((e, k) => { e.classList.toggle("on", k === i); e.setAttribute("aria-hidden", "false"); });
  $("#at").textContent = secs[i].dataset.name; $("#prev").disabled = i === 0; $("#next").disabled = i === N;
  $$("#knots button").forEach((b, k) => (k === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
  if (booted) { if (prev === 2) setTimeout(() => shownStop !== 2 && spreads[2]?.reset?.(), 900); spreads[i]?.enter?.(); if (history.replaceState) try { history.replaceState(null, "", "#" + names[i]); } catch {} }
  if (i !== N) zoom.set(0);
  say("");
}
let sayT; const say = (t, ms) => { const e = $("#say"); clearTimeout(sayT); e.textContent = t; e.classList.toggle("on", !!t); if (ms) sayT = setTimeout(() => say(""), ms); };

window.__world = {
  names, goto(n) { const i = typeof n === "number" ? n : names.indexOf(n); if (i >= 0) { setStop(i, true); const sp = spreads[i]; if (sp) for (const k in sp.p) { sp.p[k].v = sp.p[k].to; sp.p[k].vel = 0; } stillFor = 0; } },
  set s(v) { to = s = v; hold = true; }, get s() { return s; }, app, get spreads() { return spreads; }, get frames() { return stage?.n; },
  hour(h) { app.over = h; clockText(); }, fits() { return fits(); },
};
let hold = false;

// ---- navigation ----
const knots = $("#knots"); secs.forEach((e, i) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `<i></i><span>${e.dataset.name}</span>`; b.setAttribute("aria-label", e.dataset.name); b.onclick = () => setStop(i); knots.append(b); });
$("#prev").onclick = () => setStop(to - 1); $("#next").onclick = () => setStop(to + 1); $$("[data-go]").forEach((b) => (b.onclick = () => setStop(+b.dataset.go)));
const list = $("#list"); secs.forEach((e, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = e.dataset.name; b.onclick = () => { toggleList(false); setStop(i); }; list.append(b); });
const toggleList = (v) => { list.hidden = !v; $("#where").setAttribute("aria-expanded", v); }; $("#where").onclick = () => toggleList(list.hidden);
secs.forEach((e, i) => e.addEventListener("focusin", () => { if (Math.round(to) !== i) setStop(i); }));
addEventListener("keydown", (e) => {
  if (e.target.closest?.("textarea,input")) { if (e.key === "Escape") e.target.blur(); return; } if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
  if (["ArrowRight", "ArrowDown", "PageDown"].includes(k)) { setStop(Math.round(to) + 1); e.preventDefault(); } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(k)) { setStop(Math.round(to) - 1); e.preventDefault(); }
  else if (k === "Home") setStop(0); else if (k === "End") setStop(N); else if (k === "Escape") toggleList(false);
  else if (k === " " && !e.target.closest?.("button,a")) { const sp = spreads[cur]; sp?.act ? sp.act() : setStop(Math.round(to) + 1); e.preventDefault(); }
});
addEventListener("wheel", (e) => {
  if (e.target.closest?.("#list,textarea")) return; e.preventDefault(); if (e.ctrlKey || !booted) return; const d = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 28 : 1);
  const now = performance.now(); const mag = Math.abs(d), fading = mag <= (app.lastMag ?? 0) * 1.08; app.lastMag = mag; if (now < (app.wheelLock ?? 0)) { if (fading) app.wheelLock = Math.max(app.wheelLock, now + 150); return; } clearTimeout(wheelT); if (!app.wheeling) { app.wheeling = true; app.w0 = Math.round(to); }
  to = clamp(to + d / (s < 1 ? 1300 : 760), Math.max(0, app.w0 - 1), Math.min(N, app.w0 + 1));
  if (Math.abs(to - app.w0) > 0.97) { settle(); app.wheelLock = now + 420; } else wheelT = setTimeout(settle, 170);
}, { passive: false });
function settle() { app.wheeling = false; const d = to - app.w0, i = clamp(app.w0 + (Math.abs(d) > 0.13 ? Math.sign(d) : 0), 0, N); if (calm) setStop(i); else { to = i; show(i); } }

// ---- hands ----
const ray = new THREE.Raycaster(), P2 = new THREE.Vector2(), V = new THREE.Vector3();
const canvas = $("canvas"), toScreen = (p) => { V.copy(p).project(stage.cam); return [((V.x + 1) / 2) * innerWidth, ((1 - V.y) / 2) * innerHeight]; };
const pick = (x, y) => {
  P2.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2); ray.setFromCamera(P2, stage.cam);
  const sp = Math.abs(s - Math.round(s)) < 0.12 ? spreads[Math.round(s)] : null, all = [...(loose?.mesh.visible && s > 0.95 ? [loose.hit] : []), ...(sp?.g.visible ? sp.hits.filter((m) => m.visible) : [])];
  const h = ray.intersectObjects(all, false)[0]; return h && { m: h.object, h: h.object.userData.grab, uv: h.uv, pt: h.point, side: h.object.geometry.attributes.side?.getX(h.face.a) ?? 0 };
};
const pagePx = () => Math.max(60, Math.abs(toScreen(V.set(W, 0.1, 0.2))[0] - toScreen(new THREE.Vector3(0, 0.1, 0.2))[0]));
canvas.addEventListener("pointerdown", (e) => {
  if (!booted || dragging || e.button) return; toggleList(false); document.activeElement?.blur?.(); canvas.setPointerCapture(e.pointerId); const k = pick(e.clientX, e.clientY); hold = false;
  dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, t: performance.now(), k, moved: false, s0: Math.round(s), v: 0 };
  if (k) { k.h.start?.(k); if (k.h.rotary) { const c = toScreen(k.h.rotary()); dragging.c = c; dragging.a = Math.atan2(e.clientY - c[1], e.clientX - c[0]); dragging.sum = 0; } if (k.h.uv && k.side === 0) k.h.uv(k.uv, true, 0, k.pt); canvas.style.cursor = k.h.cursor === "grab" ? "grabbing" : k.h.cursor; }
});
addEventListener("pointermove", (e) => {
  app.mx = (e.clientX / innerWidth) * 2 - 1; app.my = (e.clientY / innerHeight) * 2 - 1; const d = dragging;
  if (!d) { if (booted && e.pointerType === "mouse" && e.target === canvas) { const k = pick(e.clientX, e.clientY); canvas.style.cursor = k ? k.h.cursor : "default"; const g = toScreen(V.set(W * 0.86, 0.1, 0.5)), over = !k && e.clientX > g[0] && e.clientX < g[0] + 220 && e.clientY > innerHeight * 0.3; app.peek = over && cur < N ? 1 : 0; if (over) canvas.style.cursor = "grab"; } return; }
  if (e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y, now = performance.now(); if (Math.hypot(dx, dy) > 7) d.moved = true;
  d.v = lerp(d.v, (e.clientX - d.lx) / Math.max(4, now - d.t), 0.4); d.vy = lerp(d.vy ?? 0, (e.clientY - (d.ly ?? d.y)) / Math.max(4, now - d.t), 0.4); const sx = e.clientX - d.lx; d.lx = e.clientX; d.ly = e.clientY; d.t = now;
  if (d.k) { const h = d.k.h; if (h.rotary) { const a = Math.atan2(e.clientY - d.c[1], e.clientX - d.c[0]); let q2 = a - d.a; q2 -= Math.round(q2 / 6.28319) * 6.28319; d.sum -= q2; d.a = a; if (d.moved) h.turn(d.sum); } else if (h.uv) { const k = pick(e.clientX, e.clientY); if (k?.h === h && k.side === 0) h.uv(k.uv, false, 0, k.pt); } else if (h.scrub) h.scrub(sx); else if (d.moved) h.move?.(dx, dy, e); return; }
  if (!d.moved || calm) return; const horiz = Math.abs(dx) >= Math.abs(dy), f = horiz ? -dx : -dy, i = d.s0; let v;
  if (i === 0 || (i === 1 && f < 0)) v = i + f / Math.min(760, innerWidth * 1.35); else if (horiz) { const c = clamp(1 - Math.abs(dx) / pagePx(), -1, 1); v = i + (Math.sign(f) * Math.acos(c)) / Math.PI; } else v = i + f / (innerHeight * 0.42);
  to = clamp(v, Math.max(0, i - 1), Math.min(N, i + 1)); d.turn = true;
});
const up = (e) => {
  const d = dragging; if (!d || e.pointerId !== d.id) return; dragging = null; canvas.style.cursor = "default"; const tap = !d.moved && e.type === "pointerup";
  if (d.k) { d.k.h.end?.(tap, d.k.m); return; }
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (calm && d.moved) { const f = Math.abs(dx) >= Math.abs(dy) ? -dx : -dy; if (Math.abs(f) > 40) setStop(d.s0 + Math.sign(f)); return; }
  if (d.turn) { const m = to - d.s0, fl = Math.abs(d.v) > Math.abs(d.vy ?? 0) ? -d.v : -(d.vy ?? 0), go = Math.abs(fl) > 0.45 ? (Math.sign(fl) === Math.sign(m) ? Math.sign(m) : 0) : Math.abs(m) > 0.4 ? Math.sign(m) : 0; const i = clamp(d.s0 + go, 0, N); to = i; show(i); }
  else if (tap) { if (d.s0 === 0) setStop(1); else { const g = toScreen(new THREE.Vector3(0, 0.1, 0.4))[0], w = pagePx(); if (e.clientX > g && e.clientX < g + w * 1.15) setStop(d.s0 + 1); else if (e.clientX < g && e.clientX > g - w * 1.1) setStop(d.s0 - 1); } }
};
addEventListener("pointerup", up); addEventListener("pointercancel", up);

// ---- the loose thread ----
app.sag = new Param(0, { k: 70, c: 9, max: 1.4 }); app.tug = new Param(0, { k: 160, c: 12 }); app.dark = new Param(0, { k: 200, c: 24 });
function yank() {
  if (app.down) return; app.down = true; app.tug.held = false; app.tug.set(0); app.sag.set(0.62); app.dark.set(1); sound.thud(1); sound.rustle(1); say("");
  setTimeout(() => { app.dark.set(0.35); }, 420); setTimeout(() => app.dark.set(0.95), 560);
  setTimeout(() => { app.dark.set(0); app.sag.set(0); app.down = false; sound.page(1); say("Prod is fine, trust me.", 5200); }, 1500);
}

// ---- light: whatever the sky over Bengaluru is doing ----
const L = { pos: new THREE.Vector3(), aim: new THREE.Vector3(0, 0.15, 0.1), fov: 50, near: 1, far: 12, sky: new THREE.Color(), window: new THREE.Vector3(-0.7, 0.4, 0.2).normalize() }, c1 = new THREE.Color(), c2 = new THREE.Color();
function light(h, dim) {
  const t = clamp((h - 5.8) / 12.8, 0, 1), day = sm(h, 5.8, 7.2) * (1 - sm(h, 17.7, 18.7)), lamp = Math.max(1 - sm(h, 5.0, 5.8), sm(h, 18.7, 19.4)), low = Math.abs(t - 0.5) * 2, out = 1 - app.dark.v * 0.93;
  if (lamp > 0.001) { L.pos.set(1.75, 3.05, 1.25); L.fov = 78; L.near = 0.8; L.far = 9; c1.setRGB(1, 0.67, 0.37).multiplyScalar(2.1 * lamp); G.spot.value = 1; G.gobo.value = 0; stage.lightSize = 0.34; }
  else { L.pos.set(lerp(-3.6, 3.3, t), 1.75 + 2.6 * Math.sin(Math.PI * t), 1.75 - 0.2 * Math.sin(Math.PI * t)).normalize().multiplyScalar(6.4); L.fov = 49; L.near = 2.2; L.far = 11; c1.setRGB(1, 0.955, 0.87).lerp(c2.setRGB(1, 0.6, 0.33), low ** 2.2).multiplyScalar(1.62 * day); G.spot.value = 0; G.gobo.value = 0.82; stage.lightSize = 0.36; }
  G.keyCol.value.copy(c1).multiplyScalar((1 - 0.62 * dim) * out);
  L.sky.setRGB(0.50, 0.56, 0.66).multiplyScalar(0.78).lerp(c2.setRGB(0.62, 0.42, 0.36), sm(low, 0.72, 1) * 0.6).multiplyScalar(0.25 + 0.75 * day).lerp(c2.setRGB(0.062, 0.078, 0.125), Math.max(lamp, 1 - day) * (day > 0 ? 1 - day : 1)).multiplyScalar((1 - 0.6 * dim) * (0.35 + 0.65 * out));
  G.ambient.value.copy(L.sky).multiplyScalar(0.34).add(c2.copy(G.keyCol.value).multiplyScalar(lamp > 0 ? 0.03 : 0.045)); stage.light = L; sound.day = day > 0.3;
}

// ---- camera ----
const stacked = () => innerWidth <= 700 || innerWidth <= innerHeight; // words under the book; same rule as style.css
const shots = names.map(() => ({ w: 3.05, h: 2.5, el: 39, az: 0, y: 0.32, z: 0.1 }));
Object.assign(shots[0], { w: 2.62, h: 2.0, el: 60, az: -5, y: 0.1, z: 0.02 }); Object.assign(shots[7], { w: stacked() ? 3.42 : 3.2 }); Object.assign(shots[8], { el: 36, z: 0.2 }); Object.assign(shots[9], { el: 40, z: 0.12 }); Object.assign(shots[10], { el: 42, z: 0.18 });
const view = { mx: 0, my: 0 }; const camT = new THREE.Vector3();
function camera(dt) {
  const i = Math.floor(clamp(s, 0, N)), f = sm(s - i, 0, 1), a = shots[i], b = shots[Math.min(N, i + 1)], g = (k) => lerp(a[k], b[k], f), z = zoom.v, ph = stacked();
  const k = Math.min(1, dt * 4), tx = calm || ph ? 0 : (app.mx ?? 0) * (dragging ? 0.4 : 1), ty = calm || ph ? 0 : (app.my ?? 0) * (dragging ? 0.4 : 1), m0 = view.mx, m1 = view.my; view.mx += (tx - view.mx) * k; view.my += (ty - view.my) * k;
  if (Math.abs(tx - view.mx) < 0.002) view.mx = tx; if (Math.abs(ty - view.my) < 0.002) view.my = ty;
  const w = lerp(g("w") * (ph ? 0.965 : 1), ph ? 1.78 : 2.72, z), h = lerp(g("h"), 1.5, z), el = ((lerp(g("el") + (ph ? 5 : 0), 62, z) - view.my * 2.2) * Math.PI) / 180, az = ((g("az") + view.mx * 4.5) * Math.PI) / 180;
  const R = ph ? [0, innerHeight * 0.075, innerWidth, innerHeight * (z > 0.5 || app.kb ? 0.5 : 0.535)] : [Math.min(innerWidth * 0.285, 430), innerHeight * 0.03, innerWidth - Math.min(innerWidth * 0.285, 430) - 24, innerHeight * 0.86];
  const ppu = Math.min(R[2] / w, R[3] / h), d = innerHeight / (2 * ppu * Math.tan((stage.cam.fov * Math.PI) / 360));
  camT.set(0, lerp(g("y"), 0.42, z), lerp(g("z"), 0.52, z)); const c = stage.cam; c.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(camT); c.lookAt(camT); c.near = d - 4; c.far = d + 14;
  stage.viewOff = [innerWidth / 2 - (R[0] + R[2] / 2), innerHeight / 2 - (R[1] + R[3] / 2)]; stage.focus = camT; stage.aperture = 0.018;
  const u = stage.outMat.uniforms.shade.value; ph ? u.set(-1, 0, 0, 1) : u.set(-0.12, 0.34, 0.78, 0.5);
  return Math.abs(m0 - view.mx) + Math.abs(m1 - view.my) > 1e-4;
}

// ---- frame ----
let last = 0, lastS = -1, lastH = -1, snd = 0;
function tick(now) {
  requestAnimationFrame(tick); if (document.hidden || (soft && building && stage.shownOnce)) { last = now; return; } const dt = Math.min(0.05, (now - last) / 1000 || 0.016), raw = (now - last) / 1000; last = now; let mv = false;
  // the page has weight: a damped spring, slower for the long unpacking
  if (!hold) {
    if (calm) s = Math.round(to); else { const slow = s < 1 && to >= s && !dragging && !app.wheeling, far = Math.abs(to - s), kk = dragging || app.wheeling ? 190 : 26, cc = dragging || app.wheeling ? 27 : 9.6, n = Math.ceil(dt / 0.006); for (let i = 0; i < n; i++) { const h = dt / n; sv += ((to - s) * kk - sv * cc) * h; const mx = slow ? 0.27 : Math.max(1.25, far * 1.6); sv = clamp(sv, -mx, mx); s += sv * h; } if (Math.abs(to - s) < 4e-4 && Math.abs(sv) < 4e-3) { if (s !== to) { s = to; sv = 0; } } }
    if (s < 0) s = sv = 0; if (s > N) { s = N; sv = 0; }
  }
  const sB = Math.floor(s + 1e-3); if (snd !== sB) { if (Math.abs(s - to) < 1.1 || Math.random() < 0.5) sound.thud(0.55); snd = sB; } sound.swish(Math.abs(sv));
  if (s !== lastS) mv = true; lastS = s;
  const hNow = app.over ?? istHour(); let dh = hNow - app.hour; dh -= Math.round(dh / 24) * 24; if (Math.abs(dh) > 0.004) { app.hour = (app.hour + dh * Math.min(1, dt * 7) + 24) % 24; mv = true; } else app.hour = hNow;
  for (const p of [zoom, app.sag, app.tug, app.dark]) if (p.tick(dt)) mv = true;
  const pk = (app.peek ?? 0) * 0.075 * (Math.abs(s - Math.round(s)) < 0.01 ? 1 : 0) - book.lift; if (!calm && Math.abs(pk) > 1e-4) { book.lift += pk * Math.min(1, dt * 9); mv = true; }
  book.liftLeaf = Math.round(s); book.sag = Math.abs(app.sag.v) + Math.max(0, app.tug.v) * 0.09; app.tight = innerWidth < 1240 && !stacked();
  book.pose(s, calm ? 0 : sv); env.pose(s, book, app.tight); let live = false, dim = 0; app.pool.w = 0;
  for (let i = 1; i <= N; i++) { const sp = spreads[i]; if (!sp) continue; const near = Math.abs(s - i) < 1; if (!near) { sp.g.visible = false; continue; } const m = sp.tick(calm ? 1 : dt); if (m === "live") { if (Math.abs(s - i) < 0.5 && !calm) live = true; } else if (m) mv = true; if (sp.live && !live && !calm) mv = true; const A = book.angles; sp.update(A[i], A[i - 1], book.gy + 0.002, book.leaves[i]?.bend ?? 0, -(book.leaves[i - 1]?.bend ?? 0)); if (sp.dim) dim = sp.dim * sm(1 - Math.abs(s - i), 0.3, 1); }
  if (Object.values(spreads[cur]?.p ?? {}).some((p) => Math.abs(p.vel) > 1e-3)) mv = true;
  G.pool.value.copy(app.pool);
  // thread hanging out of the binding
  loose.mesh.visible = s > 0.9; const tg = app.tug.v, v3 = (x, y, z) => new THREE.Vector3(x, y, z); if (loose.mesh.visible) loose.set([v3(0, 0.06, 0.93), v3(0.006, 0.05, 0.985), v3(0.03 + tg * 0.02, 0.016, 1.06 + tg * 0.05), v3(0.13 + tg * 0.04, 0.012, 1.13 + tg * 0.12 ), v3(0.27 + tg * 0.03, 0.012, 1.1 + tg * 0.3), v3(0.36 + tg * 0.05, 0.012, 1.17 + tg * 0.36), v3(0.3 + tg * 0.2, 0.012 + tg * 0.05, 1.25 + tg * 0.42), v3(0.42 + tg * 0.2, 0.014 + tg * 0.14, 1.31 + tg * 0.5)]);
  if (app.penAt) props.pen.position.lerp(V.copy(app.penAt).add(v3(0.36, 0.42, 0.25)), 0.6), props.pen.quaternion.setFromUnitVectors(v3(-1, 0, 0), v3(-0.36, -0.42, -0.25).normalize()), (mv = true); else restPen(); if (Math.abs(zoom.vel) > 1e-4) setCup();
  light(app.hour, dim); if (camera(dt)) mv = true;
  stage.frame(raw, !mv && !dragging?.turn, live); if (!stage.shownOnce) { stage.shownOnce = true; document.body.classList.add("lit"); }
}
const setCup = () => { const ph = stacked(); props.cup.position.set(ph ? 0.95 + zoom.v * 0.8 : 2.12, 0, ph ? -1.42 : -0.92); props.cup.updateMatrixWorld(true); };
const restPen = () => { const p = props.pen, ph = stacked(); p.position.set(ph ? 1.8 : 2.02, 0.027, ph ? 0.2 : 0.75); p.rotation.set(0, ph ? 1.45 : 1.18, 0); };

// Honest folding, checked: shut, every piece lies inside its page; part open, nothing goes through the paper except where there is a slit for it.
function fits() {
  const over = [], poke = {}, v = new THREE.Vector3();
  spreads.forEach((sp, i) => {
    if (!sp) return;
    for (const a of [0.03, 0.4, 0.8, 1.2, 1.5]) {
      if (a === 0.03) sp.update(0.03, 0.09, 0.13, 0, 0); else sp.update(1.5708 - a, 1.5708 + a, 0.13, 0, 0); const f = sp.f;
      sp.items.forEach((it, n) => {
        if (!it.mesh.visible) return; const p = it.mesh.geometry.attributes.position, slit = !!it.mesh.userData.cut; let mx = -9, mz = 0, low = 9;
        for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(it.mesh.matrix); mx = Math.max(mx, v.x); mz = Math.max(mz, Math.abs(v.z)); v.sub(f.O); low = Math.min(low, v.dot(f.nR), v.dot(f.nL)); }
        if (a === 0.03) { if (mx > W + 0.02 || mz > H / 2 + 0.03) over.push([names[i], n, +mx.toFixed(2), +mz.toFixed(2)]); } else if (!slit && low < -0.035) { const k = names[i] + ":" + n; poke[k] = Math.min(poke[k] ?? 0, +low.toFixed(2)); }
      });
    }
  });
  return { over, poke };
}

// ---- boot ----
let soft = false, building = true;
const load = (u) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = u; });
async function boot() {
  const phone = Math.min(innerWidth, innerHeight) < 700; cfg.density = app.density = phone ? 3.6 : 5.2;
  const gpu = gpuName(); if (!gpu) throw new Error("no WebGL"); soft = /swiftshader|llvmpipe|software/i.test(gpu); stage = new Studio(canvas, { phone, soft });
  const fonts = ['400 20px Newsreader', 'italic 400 20px Newsreader', '600 20px Newsreader', '400 20px "Rozha One"', '400 20px "Nanum Pen Script"', '400 20px "Mrs Saint Delafield"', '400 20px "IBM Plex Mono"'].map((f) => document.fonts.load(f, "Pranav 112 ₹")).concat([["Noto Serif Bengali", "বাংলা মণিপুরী অসমীয়া"], ["Noto Serif Gujarati", "ગુજરાતી"], ["Noto Sans Oriya", "ଓଡ଼ିଆ"], ["Noto Serif Devanagari", "कश्मीरी नेपाली"], ["Noto Naskh Arabic", "العربية"]].map(([f, t]) => document.fonts.load(`400 20px "${f}"`, t)));
  const [svg, logo, mz, cv] = await Promise.all([fetch("assets/bengaluru-stamp.svg").then((r) => r.text()), load("assets/slidesgpt-logo.png"), load("assets/mirzapur-s3.jpg"), load("assets/copverse.jpg"), Promise.race([Promise.allSettled(fonts), new Promise((r) => setTimeout(r, 3500))])]);
  Object.assign(app.img, { logo, mirzapur: mz, copverse: cv }); app.stampDefs = svg.slice(svg.indexOf("<defs>"), svg.lastIndexOf("</defs>") + 7);
  const st = await load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", '<svg width="1086" height="729" '))); const vb = [724, 486]; app.stampArt = art(64, (64 * vb[1]) / vb[0], (x, w, h) => { x.save(); x.beginPath(); x.drawImage(st, 0, 0, w, h); x.restore(); }, { q: 2 });
  const sc = stage.scene; props = desk(sc, app); setCup(); restPen(); book = new Book(app); env = new Envelope(app, app.stampArt); sc.add(book.g, env.g);
  loose = new Thread(60, 0.0095); sc.add(loose.mesh); loose.hit = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.42).translate(0.24, 0.04, 1.18), new THREE.MeshBasicMaterial()); loose.hit.updateMatrixWorld(); loose.hit.userData.grab = { cursor: "grab", start: () => { app.tug.held = true; }, move: (dx, dy) => { app.tug.set(Math.hypot(dx, dy) / 130); if (Math.hypot(dx, dy) > 118) yank(); }, end: (tap) => { app.tug.held = false; if (tap) yank(); else app.tug.set(0); } };
  const defs = [null, hello, june, slides, gov, namma, mirzapur, copverse, video, machines, write];
  const make = async (i) => { const sp = new Spread(app, defs[i]); await defs[i].build(sp); sc.add(sp.g); spreads[i] = sp; };
  await make(1); book.build(0, null, spreads[1].L); hook(1);
  const start = () => { booted = true; app.hour = istHour(); requestAnimationFrame((t) => { last = t; tick(t); }); };
  const want = names.indexOf(location.hash.slice(1)); if (want < 1) start();
  for (let i = 2; i <= N; i++) { await new Promise((r) => setTimeout(r, booted && !calm ? 30 : 0)); await make(i); book.build(i - 1, spreads[i - 1].R, spreads[i].L); hook(i); } book.build(N, spreads[N].R, null); app.wake(); lastS = -1;
  if (want >= 1) { setStop(want, true); start(); } building = false; document.body.classList.add("ready");
}
function gpuName() { try { const g = document.createElement("canvas").getContext("webgl2"), e = g.getExtension("WEBGL_debug_renderer_info"); const n = g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); g.getExtension("WEBGL_lose_context")?.loseContext(); return n; } catch { return ""; } }

// ---- words that answer back ----
function hook(i) { const sp = spreads[i]; $$(`[data-act="${i}"]`).forEach((b) => (b.onclick = () => { hold = false; sp.act?.(); app.wake(); })); }
app.onTear = (n) => { $("#tear").textContent = n > 3 ? "Put them back" : "Tear off a sheet"; };
app.onLang = (i) => { $("#lang").textContent = `${app.langs[i].native} · ${app.langs[i].english}`; };
app.onLid = (shut) => { $("#lid").textContent = shut ? "Open the laptop" : "Shut the laptop"; say(shut ? "Still running." : "", 3200); };
app.onPi = (on) => { $("#pi").textContent = on ? "Pi: on" : "Pi: off"; };
app.onSlice = () => say("One slice of this rack is mine.", 3200);
app.onFlip = (b) => { $("#flip").textContent = b ? "Back to the card" : "Read the p.s."; };
$("#pi").onclick = () => spreads[9]?.pi(); $("#backnow").onclick = () => { app.over = null; clockText(); };
$("#dusk").onclick = () => { const h = app.over ?? istHour(); app.over = h >= 6 && h < 18.5 ? 21.5 : 9; clockText(); };
const mp3 = new Audio("assets/name-pronounce.mp3"); mp3.preload = "none"; const hear = $("#hear"); hear.onclick = () => { if (!mp3.paused) { mp3.pause(); mp3.currentTime = 0; } else mp3.play().catch(() => {}); }; mp3.onplay = () => (hear.lastElementChild.textContent = "playing"); mp3.onpause = mp3.onended = () => (hear.lastElementChild.textContent = "hear it");
$("#sound").onclick = (e) => { const on = sound.toggle(); e.currentTarget.setAttribute("aria-pressed", on); $("#sound span").textContent = on ? "Sound on" : "Sound off"; };
const msg = $("#msg"), post = $("#post"); const mail = () => { post.href = "mailto:hey@pranava.dev" + (msg.value.trim() ? "?subject=" + encodeURIComponent("A reply to your letter") + "&body=" + encodeURIComponent(msg.value) : ""); };
msg.oninput = () => { spreads[N]?.type(msg.value); mail(); app.wake(); }; msg.onfocus = () => { zoom.set(1); app.kb = true; const sp = spreads[N]; if (sp?.p.post.to) sp.unpost(); if (sp?.p.flip.to) sp.flip(); }; msg.onblur = () => { app.kb = false; zoom.set(0); };
post.onclick = () => { const sp = spreads[N]; if (!sp) return; msg.blur(); sp.post(); setTimeout(() => { say("Posted. If your mail app didn’t open, it’s hey@pranava.dev.", 9000); }, 1700); setTimeout(() => { sp.unpost(); app.wake(); }, 9500); };
$("#flip").onclick = () => spreads[N]?.flip();
app.onInk = () => { $("#wipe").hidden = !spreads[N].inked; }; $("#wipe").onclick = () => { spreads[N].wipe(); $("#wipe").hidden = true; };

addEventListener("resize", () => { if (stage && props) { stage.resize(); setCup(); app.wake(); lastS = -1; } });
addEventListener("hashchange", () => { const i = names.indexOf(location.hash.slice(1)); if (i >= 0 && i !== cur) setStop(i); });
document.body.classList.add("js"); show(0);
boot().catch((e) => { console.info("Reading version:", e.stack); document.body.classList.remove("js"); document.body.classList.add("plain"); });
