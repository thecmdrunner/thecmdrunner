import * as THREE from "three";
import { U, LENS, seaMat } from "./water.js";
import { clamp, lerp, smooth, damp, tube } from "./util.js";
import { backdrop, snow, beam } from "./env.js";
import { boat, submersible } from "./craft.js";
import { daylight, istClock, countdown } from "./bengaluru.js";
import { STOPS, SURFACE_Y } from "./stops.js";
import { SETS } from "./sets/index.js";
import { createSound } from "./sound.js";

const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const phone = () => innerWidth <= 880;

/* ---------- things that work with or without the sea ---------- */
const sound = createSound();
let hourOverride = null;
const nowDate = () => (hourOverride === null ? new Date() : new Date(Math.floor((Date.now() + 19.8e6) / 864e5) * 864e5 - 19.8e6 + hourOverride * 36e5));

function tickClock() {
  const c = istClock(nowDate());
  $("#clock").innerHTML = `It&rsquo;s <time>${c.text}</time> here right now, ${c.aside.replace("'", "&rsquo;")}`;
  const d = countdown();
  $("#days").textContent = d.arrived ? "June" : d.days;
  $(".count span").textContent = d.arrived ? "2027" : `${d.days === 1 ? "day" : "days"} to 1 June 2027`;
  $("#hms").textContent = d.arrived ? "" : `and ${d.hms}`;
}
tickClock();
setInterval(tickClock, 1000);

const say = $("#say"), voice = $("#name");
say.addEventListener("click", () => {
  if (!voice.paused) { voice.pause(); voice.currentTime = 0; return; }
  voice.play().catch(() => {});
});
voice.addEventListener("play", () => ($("span", say).textContent = "playing"));
for (const e of ["pause", "ended"]) voice.addEventListener(e, () => ($("span", say).textContent = "hear it"));

const sections = STOPS.map((s) => document.getElementById(s.id));
$("#line ol").append(
  ...STOPS.map((s, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<a href="#${s.id}"><span>${sections[i].dataset.label}<i>${s.depth.toLocaleString("en-IN")} m</i></span></a>`;
    return li;
  }),
);
const lineLinks = [...document.querySelectorAll("#line a")];

/* ---------- the sea ---------- */
function start() {
  if (!document.createElement("canvas").getContext("webgl2")) return;
  const canvas = document.createElement("canvas");
  canvas.id = "scene";
  canvas.setAttribute("aria-hidden", "true");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch {
    return;
  }
  document.body.prepend(canvas);
  root.classList.add("gl");
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);
  const back = backdrop();
  const flakes = snow(phone() ? 2000 : 4200);
  const cone = beam();
  const sub = submersible();
  scene.add(back, flakes, cone, sub.group);

  /* ---------- where the camera goes ---------- */
  const UP = new THREE.Vector3(0, 1, 0);
  STOPS.forEach((s, i) => {
    s.i = i;
    s.frame = new THREE.Object3D();
    s.frame.position.set(...s.pos);
    s.frame.rotation.y = s.yaw;
    s.frame.updateMatrixWorld();
    sections[i].style.setProperty("--hold", s.hold);
    sections[i].style.setProperty("--travel", s.travel ?? 0);
    if (s.side) sections[i].dataset.side = s.side;
  });

  const table = (rows) => (y) => {
    if (y >= rows[0][0]) return rows[0][1];
    for (let i = 1; i < rows.length; i++)
      if (y >= rows[i][0]) return lerp(rows[i - 1][1], rows[i][1], (y - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]));
    return rows.at(-1)[1];
  };
  const optical = table([[0, 0], [-14, 7], [-44, 21], [-84, 37], [-124, 72], [-164, 104], [-184, 130], [-200, 300], [-250, 500], [-320, 600]]);
  const metres = table(STOPS.slice(0, 9).map((s) => [s.pos[1], s.depth]).concat([[-312, 4100]]));

  const pose = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, ox: 0, oy: 0, dist: 9 };
  const ease = (q) => q * q * q * (q * (q * 6 - 15) + 10);
  function poseAt(u, out) {
    const i = Math.min(Math.floor(u), STOPS.length - 2), q = u - i;
    const a = STOPS[i], b = STOPS[i + 1], e = ease(q);
    const ph = phone();
    out.pos.set(lerp(a.pos[0], b.pos[0], e), lerp(a.pos[1], b.pos[1], smooth(0, 1, q)), lerp(a.pos[2], b.pos[2], e));
    out.yaw = lerp(a.yaw, b.yaw, e);
    out.pitch = lerp(a.pitch ?? 0, b.pitch ?? 0, e);
    const side = (s) => (ph ? 0 : s.side === "right" ? -s.shift : s.shift);
    out.ox = lerp(side(a), side(b), e);
    out.oy = lerp(ph ? a.lift : 0, ph ? b.lift : 0, e);
    if (i === 0) {
      // Sink in step with the page at first, so the words stay where the water found them.
      const px = (q * innerHeight * LENS) / focal();
      out.pos.y = SURFACE_Y - px - (14 - innerHeight * LENS / focal()) * Math.pow(q, 2.6);
      out.pitch = lerp(a.pitch, b.pitch, smooth(0.35, 1, q));
    }
    if (i === STOPS.length - 2) {
      // Going home: get clear of the seabed, look up, and let the light come.
      out.pos.x = lerp(a.pos[0], b.pos[0], smooth(0, 0.42, q));
      out.pos.z = lerp(a.pos[2], b.pos[2], smooth(0, 0.42, q));
      out.pos.y = lerp(a.pos[1], b.pos[1], 1 - Math.pow(1 - q, 1.7));
      out.pitch = lerp(lerp(a.pitch, 0.72, smooth(0, 0.3, q)), b.pitch, smooth(0.66, 0.985, q));
    }
    return out;
  }
  const focal = () => innerHeight / 2 / Math.tan((camera.fov * Math.PI) / 360);

  /* ---------- the cable ---------- */
  const cablePts = [];
  {
    const v = new THREE.Vector3(), m = new THREE.Object3D();
    const lastDrop = STOPS.findIndex((s) => s.id === "machines");
    const add = (i, q) => {
      const a = STOPS[i], b = STOPS[Math.min(i + 1, lastDrop)], e = smooth(0, 1, q);
      m.position.set(lerp(a.pos[0], b.pos[0], e), lerp(a.pos[1], b.pos[1], q), lerp(a.pos[2], b.pos[2], e));
      m.rotation.y = lerp(a.yaw, b.yaw, e);
      m.updateMatrixWorld();
      v.set(lerp(a.cable[0], b.cable[0], e), lerp(a.cable[1] ?? 0, b.cable[1] ?? 0, e), lerp(a.cable[2], b.cable[2], e));
      cablePts.push(v.applyMatrix4(m.matrixWorld).clone());
    };
    for (let i = 0; i < lastDrop; i++) for (let k = i === 0 ? 3 : 0; k < 9; k++) add(i, k / 9);
    const B = STOPS[0].boat;
    back.material.uniforms.uBoat.value.set(...B);
    cablePts.unshift(new THREE.Vector3(B[0] - 1.12, 0.6, B[2] + 0.1), new THREE.Vector3(B[0] - 1.1, 0.5, B[2] + 0.56), new THREE.Vector3(B[0] - 1.08, 0.2, B[2] + 0.68), new THREE.Vector3(B[0] - 1.05, -0.8, B[2] + 0.7));
    cablePts.push(...SETS.seabedCable());
  }
  const pulses = { value: 1 };
  const cableCurveGeo = tube(cablePts, 0.042, cablePts.length * 9, 7);
  const cable = new THREE.Mesh(cableCurveGeo, seaMat({
    uniforms: { uFlow: pulses },
    head: "uniform float uFlow;",
    surf: `float a=vUv.x*${(cablePts.length * 9).toFixed(1)};
      float tw=abs(fract(a*1.4+vUv.y*2.)-.5)*2.;
      s.alb=mix(vec3(.012,.014,.016),vec3(.07,.075,.075),smoothstep(.12,.4,tw));
      s.rough=.42;
      float band=step(.93,fract(a*.07));s.alb=mix(s.alb,vec3(.75,.42,.03),band);
      float pu=(fract(a*.045-uT*.55)-.5)/.045;float g=exp(-pu*pu*9.);
      s.emit=vec3(1.,.50,.14)*g*mix(.8,3.,smoothstep(0.,60.,uD))*uFlow;`,
  }));
  cable.frustumCulled = false;
  scene.add(cable);

  /* ---------- the boat ---------- */
  const skiff = boat();
  skiff.group.position.set(...STOPS[0].boat);
  skiff.group.rotation.y = 0;
  scene.add(skiff.group);

  /* ---------- sets ---------- */
  const glowClear = new THREE.Vector4(0, 9999, 0, 1);
  const shared = { pointer: null };
  const ctx = {
    scene, camera, sound, phone, calm, boat: skiff, pulses,
    glow(i, world, col, falloff = 0.06) { U.uGlowP.value[i].set(world.x, world.y, world.z, falloff); U.uGlowC.value[i].set(...col); },
    project(world, out) {
      out.copy(world).project(camera);
      return { x: (out.x * 0.5 + 0.5) * innerWidth, y: (0.5 - out.y * 0.5) * innerHeight, ok: out.z < 1 };
    },
    trench: back.material.uniforms.uTrench.value,
    aim: new THREE.Vector3(), lampOn: () => lampOn, strike: () => { relit = clockT; },
  };
  // Sets are built when needed, or one at a time once the surface is up, so the page opens at once.
  const live = STOPS.map(() => null);
  function ensure(i) {
    const s = STOPS[i], make = SETS[s.id];
    if (live[i] || !make) return live[i];
    const set = make({ ...ctx, get pointer() { return shared.pointer; }, stop: s, at: (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(s.frame.matrixWorld) });
    set.range ??= (v) => Math.abs(v - i) < 0.98;
    if (set.group) {
      if (!set.world) { set.group.position.copy(s.frame.position); set.group.rotation.y = s.yaw; }
      set.group.visible = false;
      scene.add(set.group);
    }
    return (live[i] = set);
  }
  function buildRest(i = 0) {
    while (i < STOPS.length && live[i]) i++;
    if (i >= STOPS.length) return;
    const set = ensure(i);
    if (set?.group) renderer.compile(set.group, camera, scene);
    setTimeout(buildRest, 30, i + 1);
  }

  /* ---------- light ---------- */
  function setDaylight() {
    const d = daylight(nowDate());
    U.uSunCol.value.set(...d.sun); U.uSea.value.set(...d.sea); U.uSkyZ.value.set(...d.zenith); U.uSkyH.value.set(...d.horizon);
    U.uCloud.value.set(...d.cloud); U.uNight.value = d.night;
    U.uSunDir.value.set(...d.dir).normalize();
    const w = U.uSunDir.value;
    U.uSunDirW.value.set(w.x * 0.62, Math.max(w.y, 0.3) + 0.5, w.z * 0.62).normalize();
    root.style.setProperty("--top", d.ink);
    root.style.setProperty("--air", d.ink);
  }
  setDaylight();
  setInterval(setDaylight, 60000);

  /* ---------- scroll ---------- */
  let anchors = [];
  let dpr = 1, locked = 0;
  function resize() {
    const w = innerWidth, h = canvas.clientHeight || innerHeight;
    const asp = w / h;
    const wide = (2 * Math.atan(Math.tan((18.5 * Math.PI) / 180) / asp) * 180) / Math.PI;
    camera.fov = clamp(Math.max(45, wide), 45, 72);
    camera.aspect = asp;
    dpr = locked || Math.min(devicePixelRatio || 1, phone() ? 1.5 : 2, Math.sqrt(3.6e6 / (w * h))) * quality;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    flakes.material.uniforms.uPx.value = (h * dpr) / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const vh = innerHeight;
    anchors = sections.map((s) => { const t = s.offsetTop; return [t, t + s.offsetHeight - vh]; });
    // where the waterline sits before anything moves
    const s0 = STOPS[0], ph = phone();
    const pitch = s0.pitch;
    const tilt = Math.atan2(SURFACE_Y, LENS);
    const y = 0.5 + Math.tan(tilt + pitch) / Math.tan((camera.fov * Math.PI) / 360) / 2 - (ph ? s0.lift : 0);
    root.style.setProperty("--wl", `${(y * h).toFixed(1)}px`);
  }
  let quality = 1;
  const scrollU = () => {
    const y = scrollY;
    for (let i = 0; i < anchors.length; i++) {
      if (y <= anchors[i][1]) {
        if (y >= anchors[i][0] || i === 0) return i;
        const from = anchors[i - 1][1];
        return i - 1 + (y - from) / (anchors[i][0] - from);
      }
    }
    return anchors.length - 1;
  };

  let u = 0, target = 0, veil = 0;
  function travelTo(i, instant) {
    i = clamp(i, 0, STOPS.length - 1);
    const [a, b] = anchors[i];
    const y = Math.round(lerp(a, b, i === STOPS.length - 1 ? 1 : 0.35));
    if (instant || calm.matches) { scrollTo({ top: y, behavior: "instant" }); return; }
    const from = scrollY, dist = y - from;
    const ms = clamp(Math.abs(dist) * 0.9, 900, 3600);
    const t0 = performance.now();
    cancelAnimationFrame(travelTo.raf);
    const step = (n) => {
      const k = clamp((n - t0) / ms);
      scrollTo({ top: from + dist * (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), behavior: "instant" });
      if (k < 1) travelTo.raf = requestAnimationFrame(step);
    };
    travelTo.raf = requestAnimationFrame(step);
  }
  for (const e of ["wheel", "touchstart"]) addEventListener(e, () => cancelAnimationFrame(travelTo.raf), { passive: true });
  const indexOf = (id) => STOPS.findIndex((s) => s.id === id);
  const current = () => clamp(Math.round(scrollU()), 0, STOPS.length - 1);

  addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a) return;
    const i = indexOf(a.getAttribute("href").slice(1));
    if (i < 0) return;
    e.preventDefault();
    openLine(false);
    travelTo(i);
  });
  addEventListener("hashchange", () => { const i = indexOf(location.hash.slice(1)); if (i >= 0) travelTo(i); });
  document.addEventListener("focusin", (e) => {
    if (!e.target.matches(":focus-visible")) return;
    const s = e.target.closest?.(".stop");
    if (s && sections.indexOf(s) !== current()) travelTo(sections.indexOf(s));
  });

  const depthBtn = $(".depth"), lineNav = $("#line");
  function openLine(v) {
    lineNav.toggleAttribute("data-open", v);
    depthBtn.setAttribute("aria-expanded", v);
  }
  depthBtn.addEventListener("click", () => openLine(!lineNav.hasAttribute("data-open")));
  lineNav.addEventListener("click", (e) => { if (e.target === lineNav || e.target.matches("ol")) openLine(false); });

  /* ---------- piloting ---------- */
  const ptr = { x: 0, y: 0, at: -1e9, sx: 0, sy: 0 };
  const steer = { x: 0, y: 0 };
  const held = new Set();
  const seen = (x, y) => { ptr.x = (x / innerWidth) * 2 - 1; ptr.y = 1 - (y / innerHeight) * 2; ptr.at = clockT; };
  addEventListener("pointermove", (e) => seen(e.clientX, e.clientY), { passive: true });
  addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) seen(t.clientX, t.clientY); }, { passive: true });
  addEventListener("pointerdown", (e) => { ptr.touch = e.pointerType !== "mouse"; seen(e.clientX, e.clientY); }, { passive: true });

  let lampOn = true;
  const lampBtn = $("#lamp");
  function setLamp(v) {
    lampOn = v;
    lampBtn.setAttribute("aria-pressed", v);
    $("span", lampBtn).textContent = v ? "Lamp on" : "Lamp off";
    sound.clunk(v);
  }
  lampBtn.addEventListener("click", () => setLamp(!lampOn));
  const soundBtn = $("#sound");
  soundBtn.addEventListener("click", () => {
    const on = sound.toggle();
    soundBtn.setAttribute("aria-pressed", on);
    $("span", soundBtn).textContent = on ? "Sound on" : "Sound off";
  });

  const act = (id, ndc) => {
    const set = ensure(indexOf(id));
    if (!set?.act) return;
    const on = set.act(ndc);
    const b = $(`[data-act="${id}"]`);
    if (b?.dataset.alt && typeof on === "boolean") {
      b.dataset.first ??= b.textContent;
      b.textContent = on ? b.dataset.alt : b.dataset.first;
    }
  };
  document.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); act(b.dataset.act, null); }));
  let down = null;
  addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY, scrollY]; }, { passive: true });
  addEventListener("click", (e) => {
    if (e.target.closest?.("a,button,input,#line,.bar") || !down) return;
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 9 || Math.abs(scrollY - down[2]) > 4) return;
    if (String(getSelection())) return;
    seen(e.clientX, e.clientY);
    act(STOPS[current()].id, new THREE.Vector2(ptr.x, ptr.y));
  });

  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "Escape") return openLine(false);
    const inUi = e.target.closest?.("a,button,input");
    if (["ArrowLeft", "ArrowRight", "w", "a", "s", "d", "W", "A", "S", "D"].includes(k)) { held.add(k.toLowerCase()); return; }
    if (k === "ArrowDown" || k === "PageDown" || (k === " " && !e.shiftKey && !inUi)) { e.preventDefault(); travelTo(current() + 1); }
    else if (k === "ArrowUp" || k === "PageUp" || (k === " " && !inUi)) { e.preventDefault(); travelTo(current() - 1); }
    else if (k === "Home") { e.preventDefault(); travelTo(0); }
    else if (k === "End") { e.preventDefault(); travelTo(STOPS.length - 1); }
    else if (k === "l" || k === "L") setLamp(!lampOn);
    else if (k === "m" || k === "M") soundBtn.click();
    else if (k === "Enter" && !inUi) act(STOPS[current()].id, null);
  });
  addEventListener("keyup", (e) => held.delete(e.key.toLowerCase()));
  addEventListener("blur", () => held.clear());

  /* ---------- every frame ---------- */
  let clockT = 0, last = 0, fall = 0, lampNow = 0, relit = -10, wasDark = false, spin = 0, bodyIn = 1;
  const aim = new THREE.Vector3(0, 0, -10), aimT = new THREE.Vector3(), subPos = new THREE.Vector3(), subT = new THREE.Vector3(), subVel = new THREE.Vector3();
  const qa = new THREE.Quaternion(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), rig = new THREE.Object3D(), ray = new THREE.Vector3();
  const lampW = new THREE.Vector3(), face = new THREE.Vector3(0, 0, 1);
  let fresh = true, shownStop = -1;

  function simulate(dt) {
    clockT += dt;
    const t = calm.matches ? 12 : clockT;
    target = scrollU();
    if (calm.matches) {
      const want = Math.round(target);
      if (Math.abs(want - u) > 0.01) { veil = Math.min(1, veil + dt * 7); if (veil >= 1) { u = want; fresh = true; } }
      else veil = Math.max(0, veil - dt * 4);
    } else u = fresh ? target : damp(u, target, u < 1 || u > STOPS.length - 2 ? 14 : 7, dt);

    const i = clamp(Math.round(u), 0, STOPS.length - 1), stop = STOPS[i];
    poseAt(clamp(u, 0, STOPS.length - 1.0001), pose);
    const y = pose.pos.y;
    const near = 1 - clamp(Math.abs(u - i) * 2);

    /* steering */
    if (held.size) {
      steer.x = clamp(steer.x + ((held.has("arrowright") || held.has("d")) - (held.has("arrowleft") || held.has("a"))) * dt * 1.3, -1, 1);
      steer.y = clamp(steer.y + (held.has("w") - held.has("s")) * dt * 1.3, -1, 1);
      ptr.x = steer.x; ptr.y = steer.y; ptr.at = clockT;
    } else { steer.x = ptr.x; steer.y = ptr.y; }
    const idle = smooth(6, 9, clockT - ptr.at);
    ptr.sx = damp(ptr.sx, ptr.x * (1 - idle), 5, dt);
    ptr.sy = damp(ptr.sy, ptr.y * (1 - idle), 5, dt);

    /* camera, with a little buoyancy */
    const sway = calm.matches ? 0 : smooth(-1, -8, y) * (phone() ? 0.3 : 1);
    rig.position.copy(pose.pos);
    rig.rotation.set(0, pose.yaw, 0);
    rig.updateMatrixWorld();
    tmp.set(ptr.sx * 0.55 + Math.sin(t * 0.31) * 0.12, ptr.sy * 0.3 + Math.sin(t * 0.43) * 0.1, 0).multiplyScalar(sway).applyQuaternion(rig.quaternion);
    camera.position.copy(pose.pos).add(tmp);
    camera.rotation.set(pose.pitch + ptr.sy * 0.035 * sway + Math.sin(t * 0.37) * 0.004 * sway, pose.yaw - ptr.sx * 0.05 * sway, Math.sin(t * 0.29) * 0.006 * sway, "YXZ");
    const W = innerWidth, H = canvas.clientHeight || innerHeight;
    camera.setViewOffset(W, H, -pose.ox * W, pose.oy * H, W, H);
    camera.updateMatrixWorld();

    U.uT.value = t;
    U.uCam.value.copy(camera.position);
    U.uSplit.value = y > -26 ? 1 : 0;
    U.uD.value = optical(y);
    U.uExpo.value = lerp(1, 1.5, smooth(-10, -150, y));
    back.material.uniforms.uInv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);

    /* the moment the light goes, the lamp takes a beat to catch */
    const k = STOPS.length - 2;
    const goingHome = u > k;
    const blackout = y < -176 && y > -201 && !goingHome;
    if (blackout) wasDark = true;
    else if (wasDark) { wasDark = false; relit = clockT; if (y < -200) sound.clunk(true); }
    const since = clockT - relit;
    const strike = since < 1.5 ? (since < 0.12 || (since > 0.3 && since < 0.36) || since > 0.62 ? smooth(0, 1.4, since + 0.25) : 0.03) : 1;
    const level = smooth(-20, -44, y) * lerp(0.6, 1, smooth(-60, -150, y)) * (blackout ? 0 : strike) * (goingHome ? 1 - smooth(k, k + 0.25, u) : 1);
    const lampT = lampOn ? level * lerp(1, stop.lamp ?? 1, near) : 0;
    lampNow = fresh ? lampT : damp(lampNow, lampT, blackout ? 9 : 22, dt);
    U.uLamp.value = lampNow * 5.2;
    U.uCone.value.set(stop.cone?.[0] ?? 0.9, stop.cone?.[1] ?? 0.985);

    /* where the lamp points */
    const active = live[i];
    const D = stop.reach ?? 14;
    ray.set(ptr.sx, ptr.sy, 0.5).unproject(camera).sub(camera.position).normalize();
    tmp2.copy(ray).multiplyScalar(D / Math.max(0.4, -tmp.copy(ray).applyQuaternion(qa.copy(rig.quaternion).invert()).z)).add(camera.position);
    const f = stop.focus ?? [0, 0, -D];
    tmp.set(f[0] + Math.sin(t * 0.36) * (stop.sweep ?? 1.6), f[1] + Math.sin(t * 0.53 + 1) * (stop.sweep ?? 1.6) * 0.5, f[2]).applyMatrix4(rig.matrixWorld);
    const manual = clamp(1 - idle) * (clockT - ptr.at < 9 ? 1 : 0);
    aimT.lerpVectors(tmp, tmp2, manual);
    if (fresh) aim.copy(aimT); else aim.lerp(aimT, 1 - Math.exp(-dt * 4.5));
    ctx.aim.copy(aim);

    /* the sub floats in front of us and leans into its own motion */
    const [sx, sy, sz] = (phone() && stop.subPhone) || stop.sub;
    subT.set(sx + ptr.sx * 1.5 + Math.sin(t * 0.5) * 0.06, sy + ptr.sy * 0.75 + Math.sin(t * 0.83) * 0.07, sz).applyMatrix4(rig.matrixWorld);
    if (fresh) { subPos.copy(subT); subVel.set(0, 0, 0); }
    else {
      const kx = 1 - Math.exp(-dt * 3.4);
      tmp.copy(subPos);
      subPos.lerp(subT, kx);
      const gap = subPos.distanceTo(subT);
      if (gap > 5) subPos.lerp(subT, 1 - 5 / gap);
      subVel.lerp(tmp.subVectors(subPos, tmp).divideScalar(Math.max(dt, 1e-3)), 0.1);
    }
    sub.group.position.copy(subPos);
    tmp.copy(aim).sub(subPos).normalize();
    tmp2.copy(tmp).setY(tmp.y * 0.35).normalize();
    face.lerp(tmp2, fresh ? 1 : 1 - Math.exp(-dt * 2.6)).normalize();
    sub.group.lookAt(tmp2.copy(subPos).add(face));
    sub.group.rotateX(clamp(subVel.y * 0.02, -0.3, 0.3));
    tmp2.set(1, 0, 0).applyQuaternion(rig.quaternion);
    sub.group.rotateZ(clamp(subVel.dot(tmp2) * 0.05, -0.3, 0.3));
    sub.group.visible = y < 1;
    spin += dt * (4 + subVel.length() * 5);
    sub.props[0].rotation.z = spin; sub.props[1].rotation.z = -spin;
    sub.cabin.value = smooth(-30, -120, y) * (lampNow > 0.02 || lampOn ? 1 : 0.12);
    sub.flare.k.value = lampNow * 1.5;
    lampW.set(0, 0.5, 0.36).applyMatrix4(sub.group.matrixWorld);
    sub.group.updateMatrixWorld();
    lampW.set(0, 0.5, 0.36).applyMatrix4(sub.group.matrixWorld);
    U.uLampPos.value.copy(lampW);
    U.uLampDir.value.copy(aim).sub(lampW).normalize();
    cone.position.copy(lampW);
    cone.lookAt(tmp.copy(lampW).add(U.uLampDir.value));
    const c0 = U.uCone.value.x, len = 32;
    cone.scale.set(len * Math.tan(Math.acos(c0)) * 1.12, len * Math.tan(Math.acos(c0)) * 1.12, len);
    cone.visible = lampNow > 0.004;

    /* snow */
    fall += dt * (calm.matches ? 0 : stop.id === "june" ? lerp(0.25, -0.9, near) : 0.25);
    const fu = flakes.material.uniforms;
    fu.uFall.value = fall;
    fu.uMid.value.set(0, 0, -10).applyMatrix4(rig.matrixWorld);
    fu.uWarm.value = 0;
    const deep = smooth(-150, -200, y) * (1 - (lampOn ? 1 : 0));
    fu.uWake.value.set(aim.x, aim.y, aim.z, damp(fu.uWake.value.w, deep * (0.25 + clamp(Math.hypot(ptr.x - ptr.sx, ptr.y - ptr.sy) * 5)), 4, dt));
    tmp.copy(ray).multiplyScalar(7).add(camera.position);
    if (deep > 0) fu.uWake.value.setX(tmp.x).setY(tmp.y).setZ(tmp.z);

    /* sets */
    ctx.trench.w = 0;
    for (let g = 0; g < 4; g++) { U.uGlowP.value[g].copy(glowClear); U.uGlowC.value[g].set(0, 0, 0); }
    tmp.set(0.3, 1.5, -1.1).applyMatrix4(sub.group.matrixWorld);
    ctx.glow(3, tmp, [0.95 * lampNow, 0.8 * lampNow, 0.6 * lampNow], 1.6);
    shared.pointer = manual > 0.5 ? ptr : null;
    skiff.group.visible = y > -34;
    if (skiff.group.visible) skiff.update(dt, t, calm.matches);
    live.forEach((set, j) => {
      if (!set) { if (Math.abs(u - j) < 1.2) set = ensure(j); if (!set) return; }
      const on = set.range(u);
      if (set.group) set.group.visible = on;
      set.shown = on;
      if (on) set.update?.(dt, t, { near: 1 - clamp(Math.abs(u - j)), u, here: i === j, lamp: lampNow, warm: fu.uWarm, fresh });
      else set.away?.();
    });

    sound.update({ y, lamp: lampNow, dt });
    if (i !== shownStop) {
      shownStop = i;
      lineLinks.forEach((a, j) => (j === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    }
    fresh = false;
  }

  const helloAbove = $("#surface .above");
  const depthEl = $("#depth"), veilEl = $("#veil"), bar = $(".bar"), tools = lampBtn;
  const copies = sections.map((s) => $(".copy", s));
  function paintDom() {
    const m = goingUpMetres();
    depthEl.textContent = `${m.toLocaleString("en-IN")} m`;
    const top = u < 0.12 || u > STOPS.length - 1.03;
    bar.style.color = lineNav.style.color = top ? "var(--air)" : "";
    tools.style.visibility = camera.position.y < -20 ? "visible" : "hidden";
    // the dark leg takes the words with it
    const k = indexOf("dark"), q = u - (k - 1);
    const hush = q > 0 && q < 1 ? smooth(0.3, 0.5, q) * (1 - smooth(0.93, 0.995, q)) : 0;
    copies.forEach((c, j) => {
      const d = u - j;
      const o = j === 0 ? 1 - smooth(0.6, 0.9, d) : d < 0 ? smooth(-0.72, -0.3, d) : 1 - smooth(0.2, 0.46, d);
      c.style.opacity = j === k && d < 0 ? smooth(-0.07, 0, d) : j === k - 1 ? o * (1 - smooth(0.25, 0.42, d)) : o;
    });
    helloAbove.style.opacity = 1 - smooth(0.3, 0.42, u);
    lineNav.style.opacity = phone() ? "" : 1 - hush;
    bar.style.opacity = 1 - hush;
    if (calm.matches) { veilEl.style.background = "#000"; veilEl.style.opacity = veil; copies.forEach((c) => (c.style.opacity = 1 - veil)); }
  }
  const goingUpMetres = () => {
    const y = pose.pos.y, home = STOPS.length - 2;
    if (y > -0.4) return 0;
    const i = Math.floor(u);
    if (u > home) return Math.max(0, Math.round((metres(y) / metres(STOPS[home].pos[1])) * STOPS[home].depth));
    if (y < -290) return Math.round(lerp(STOPS[i].depth, STOPS[Math.min(i + 1, STOPS.length - 1)].depth, u - i));
    return Math.max(0, Math.round(metres(y)));
  };

  let slow = 0, frames = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const raw = (now - last) / 1000 || 0.016;
    last = now;
    simulate(Math.min(raw, 0.05));
    paintDom();
    renderer.render(scene, camera);
    // drop resolution when the machine is struggling, climb back when it is not
    if (++frames > 40 && !locked && raw < 0.4) {
      slow = lerp(slow, raw, 0.05);
      const min = phone() ? 0.6 : 0.5;
      if (slow > 0.0235 && quality > min) { quality = Math.max(min, quality - 0.12); slow = 0.016; frames = 0; resize(); }
      else if (slow < 0.0125 && quality < 1 && frames > 400) { quality = Math.min(1, quality + 0.1); frames = 0; resize(); }
    }
  }

  let lastW = innerWidth;
  addEventListener("resize", () => {
    // phone toolbars resize the page on every scroll; only the width matters there
    if (phone() && innerWidth === lastW && Math.abs(canvas.clientHeight - renderer.domElement.height / dpr) < 2) {
      const vh = innerHeight;
      anchors = sections.map((s) => [s.offsetTop, s.offsetTop + s.offsetHeight - vh]);
      return;
    }
    lastW = innerWidth;
    resize();
  });
  resize();
  document.fonts?.ready.then(resize);
  addEventListener("load", resize);
  const h = indexOf(location.hash.slice(1));
  if (h > 0) travelTo(h, true);
  requestAnimationFrame(frame);
  setTimeout(buildRest, 250);

  window.__world = {
    names: STOPS.map((s) => s.id),
    goto(name) { const i = indexOf(name); if (i < 0) return false; travelTo(i, true); fresh = true; relit = -10; return true; },
    // test hooks: fix the resolution, set the Bengaluru hour, run the sea forward, look mid-travel
    lock(v) { locked = v; resize(); },
    hour(v) { hourOverride = v; setDaylight(); tickClock(); },
    step(s, dt = 1 / 30) { for (let n = 0; n < s / dt; n++) simulate(dt); },
    seek(v) { const i = Math.min(Math.floor(v), STOPS.length - 2); scrollTo({ top: lerp(anchors[i][1], anchors[i + 1][0], v - i), behavior: "instant" }); fresh = true; },
    point(x, y) { ptr.x = x; ptr.y = y; ptr.at = clockT; },
    info: () => ({ ...renderer.info.render, quality, u }),
  };
}
start();
if (!window.__world) window.__world = { names: STOPS.map((s) => s.id), goto(n) { document.getElementById(n)?.scrollIntoView(); } };
