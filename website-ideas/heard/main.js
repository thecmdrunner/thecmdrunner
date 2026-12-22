import { Analyser, column, addDecimated, SR, RATE, BLOCK, THREADS, HOP, DEC, SA_THREAD, threadHz, FULL_DB, FLOOR_DB, TOP_DB } from "./analysis.js";
import { breath, pluck, climb, degree } from "./synth.js";
import { wordPicture, wordLength, FONT } from "./letters.js";
import { Cloth } from "./cloth.js";

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const world = $("#world"), stage = $("#stage"), root = document.documentElement;
const LOW = 102, HIGH = 120;                                  // the two rows words are written in

// ---- facts that change ------------------------------------------------------------------
const JUNE = Date.parse("2027-06-01T00:00:00+05:30");
const daysLeft = () => Math.max(0, Math.ceil((JUNE - Date.now()) / 864e5));
const ist = () => {
  const text = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date()).toLowerCase().replace(/\s/g, " ");
  const h = +new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }).format(new Date());
  return { text, aside: h >= 23 || h < 6 ? "so I’m either asleep or shouldn’t be awake." : h < 10 ? "probably starting the day with coffee." : h < 19 ? "probably at my desk shipping something." : "winding down or still at the keyboard." };
};
function tellTime() {
  const c = ist(), d = daysLeft();
  $$("[data-clock]").forEach(e => e.textContent = c.text); $$("[data-aside]").forEach(e => e.textContent = c.aside); $$("[data-ifclock]").forEach(e => e.hidden = false);
  $$("[data-days]").forEach(e => e.textContent = d > 1 ? `${d} days to go.` : d === 1 ? "One day to go." : "It’s June.");
}
tellTime(); setInterval(tellTime, 15000);

// ---- the way out --------------------------------------------------------------------------
let ready = false;
const asText = () => {
  const text = !ready || location.hash === "#text";
  root.classList.toggle("music", !text); world.hidden = text; $("#back").hidden = !(ready && text);
  if (text && ready) { pause(); scrollTo(0, 0); } else if (ready) { layout(); }
};
addEventListener("hashchange", asText);

let cloth; try { cloth = new Cloth($("#cloth")); } catch (e) { console.info("No WebGL2 here, so this is the text version.", e.message); }

// ---- the tape: one pair of sample arrays that is both played and analysed -----------------
const score = cloth && await fetch("score.json").then(r => r.json()).catch(() => { root.classList.remove("music"); });
const BAR = score?.bar, SIX = score?.six, LENGTH = score?.seconds;
let raw = null, node = null, ctx = null, worker = null, local = null, loaded, whenLoaded = new Promise(r => loaded = r);
const store = cloth?.tape(LENGTH), seen = new Uint8Array(cloth ? Math.ceil(LENGTH * RATE / BLOCK) : 0);
const mapInk = new Float32Array(seen.length * 34);

function gotBlock(b, data) {
  cloth.write(store, b * BLOCK, BLOCK, data); seen[b] = 1;
  for (let y = 0; y < 34; y++) { let m = 0; for (let k = y * 4; k < y * 4 + 4; k++) for (let c = 0; c < BLOCK; c += 4) m += clamp((data[c * THREADS + k] / 255 * (TOP_DB - FLOOR_DB) + FLOOR_DB - FULL_DB) / 30 + 1, 0, 1) ** 2; mapInk[b * 34 + y] = m / 64; }
  mapDirty = true; wake();
}
function analyser() {
  try {
    worker = new Worker(new URL("./analysis.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data: m }) => { if (m.data) gotBlock(m.block, m.data); };
    worker.onerror = e => { e.preventDefault?.(); worker = null; begin(); if (raw) feed(raw[0], raw[1]); };
  } catch { worker = null; }
}
function begin() { if (worker) worker.postMessage({ init: LENGTH }); else { local = new Analyser(LENGTH, gotBlock); slice(); } }
let slicing = false;
function slice() { if (slicing || !local) return; slicing = true; const run = () => { const t = performance.now(); let more = true; while (more && performance.now() - t < 7) more = local.step(); if (more) setTimeout(run); else slicing = false; }; setTimeout(run); }
function listenTo(l, r, start) { if (worker) worker.postMessage({ l, r, start }, [l.buffer, r.buffer]); else { local.add(l, r, start); slice(); } }
function feed(l, r) { const n = SR * 6; for (let s = 0; s < l.length; s += n) listenTo(l.slice(s, s + n), r.slice(s, s + n), s); }

// mix a sound into the tape. Whatever plays the tape and whatever draws it both get the same samples.
function mix({ l, r, lead = 0 }, t, sign = 1) {
  const start = Math.round((t - lead) * SR);
  if (raw) for (let i = Math.max(0, -start), e = Math.min(l.length, raw[0].length - start); i < e; i++) { raw[0][start + i] += sign * l[i]; raw[1][start + i] += sign * r[i]; }
  node?.port.postMessage({ add: { l, r, start, sign } });
  if (raw || node) listenTo(sign > 0 ? l.slice() : l.map(v => -v), sign > 0 ? r.slice() : r.map(v => -v), start);
}
const live = {};
function setLive(name, sound, t) { if (live[name]) mix(live[name].sound, live[name].t, -1); live[name] = sound && { sound, t }; if (sound) mix(sound, t); }
const spoken = (text, lane) => { const p = wordPicture(text); return breath(p, wordLength(text) * SIX, lane, score.gain); };
let clockText = "", dayCount = -1;
function refreshLive() {
  if (!raw && !node) return;
  const c = ist().text, d = daysLeft();
  if (c !== clockText && !(playing && time > 7 * BAR && time < 10 * BAR)) { clockText = c; setLive("clock", spoken(c, HIGH), 8 * BAR); }
  if (d !== dayCount) {
    dayCount = d; setLive("days", d > 0 ? spoken(d === 1 ? "1 day" : `${d} days`, LOW) : null, 10.6 * BAR);
    const from = degree(10), to = from + 12 * clamp(1 - d / 365, 0, 1);  // a year out it starts at the bottom; on the day it arrives
    setLive("june", climb(from, to, 1.9 * BAR, .5 * BAR, score.gain), 11 * BAR);
    $("[data-june]").textContent = d > 0 ? "One line climbs towards a note and stops short of it. It gets a little higher every day." : "The line has reached its note.";
  }
}
setInterval(refreshLive, 5000);

async function decode(url) { const b = await (await fetch(url)).arrayBuffer(), a = await new OfflineAudioContext(2, 1, SR).decodeAudioData(b); return [a.getChannelData(0), a.getChannelData(Math.min(1, a.numberOfChannels - 1))]; }
async function load() {
  const font = document.fonts.load(FONT.replace("{}", 40), "0123456789 apmdys").catch(() => {});
  const full = decode("heard.mp3");
  decode("opening.mp3").then(o => { if (!raw && !node) feed(o[0], o[1]); }).catch(() => {});
  const a = await full, n = Math.round(LENGTH * SR), fit = x => { const y = new Float32Array(n); y.set(x.subarray(0, n)); return y; };
  raw = [fit(a[0]), fit(a[1])]; begin(); feed(raw[0], raw[1]);
  await Promise.race([font, new Promise(r => setTimeout(r, 2500))]); refreshLive(); setLine("write to me"); loaded();
}

// ---- sound --------------------------------------------------------------------------------
let sound = false, playing = false, base = 0, since = 0, report = null, fallback = null, out = null;
async function audio() {
  if (!ctx) {
    ctx = new AudioContext({ sampleRate: SR, latencyHint: "interactive" }); const wake = ctx.resume();
    out = ctx.createGain(); out.gain.value = .8; out.connect(ctx.destination);
    await whenLoaded;
    try {
      await ctx.audioWorklet.addModule(new URL("./player-worklet.js", import.meta.url));
      const n = new AudioWorkletNode(ctx, "tape", { numberOfInputs: 0, outputChannelCount: [2] });
      n.port.onmessage = ({ data: m }) => { if (m.ended) finish(); else if (m.playing) report = m; };
      n.connect(out); n.port.postMessage({ tape: raw }, [raw[0].buffer, raw[1].buffer]); node = n; raw = null;
    } catch { fallback = true; }
    await wake;
  } else { await ctx.resume(); await whenLoaded; }
}
const lag = () => (ctx?.outputLatency || 0) + (ctx?.baseLatency || 0);
function startSound(t) {
  report = null;
  if (node) node.port.postMessage({ play: Math.round(t * SR), ramp: .9 });
  else if (fallback) { fallback.stop?.(); const b = ctx.createBuffer(2, raw[0].length, SR); b.copyToChannel(raw[0], 0); b.copyToChannel(raw[1], 1); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(1, ctx.currentTime + .9); s.connect(g).connect(out); s.start(0, t); fallback = s; }
}
function stopSound() { node?.port.postMessage({ stop: 1 }); fallback?.stop?.(); if (fallback) fallback = true; }
function shot(s) { if (!sound || !ctx) return; if (node) node.port.postMessage({ shot: { l: s.l, r: s.r } }); else { const b = ctx.createBuffer(2, s.l.length, SR); b.copyToChannel(s.l, 0); b.copyToChannel(s.r, 1); const q = ctx.createBufferSource(); q.buffer = b; q.connect(out); q.start(); } }

async function play(loud, from) {
  hinted = true; started = true;
  if (loud) { sound = true; showSound(); if (!node && !fallback) say("Loading the sound."); await audio(); hush(); if (/iPhone|iPad/.test(navigator.userAgent) && !play.told) { play.told = 1; say("If it’s quiet, check the silent switch."); }
    if (!play.tip) { play.tip = 1; setTimeout(() => { if (playing && sound) say("Got a second phone? Open this page on it and press Listen. It draws all this from the sound alone.", 7000); }, 9000); } }
  if (from !== undefined) time = from; if (time >= LENGTH - .3) time = 0;
  base = time; since = performance.now(); playing = true; if (sound) startSound(time); showPlay(); wake();
}
function pause() { if (!playing) return; playing = false; stopSound(); showPlay(); wake(); }
function finish() { playing = false; time = LENGTH - .4; showPlay(); wake(); }
function seek(t, scrubbing) {
  started = true; hinted = true; time = clamp(t, 0, LENGTH - .3);
  if (scrubbing) { if (sound && node) node.port.postMessage({ scrub: Math.round(time * SR) }); }
  else if (playing) { base = time; since = performance.now(); if (sound) startSound(time); }
  wake();
}
let resume = null;
function endScrub(after = 0) { clearTimeout(resume); resume = setTimeout(() => { if (playing) { base = time; since = performance.now(); if (sound) startSound(time); } else if (sound) stopSound(); scrubbing = false; wake(); }, after); }
const showPlay = () => { const b = $("#play"); b.classList.toggle("on", playing); world.classList.toggle("playing", playing); b.setAttribute("aria-label", playing ? "Pause" : "Play"); };
const showSound = () => { const b = $("#sound"); b.setAttribute("aria-pressed", sound); b.textContent = sound ? "Sound is on" : "Sound is off"; };
let hushing; function say(t, ms = 3400) { const e = $("#say"); e.textContent = t; e.classList.add("on"); clearTimeout(hushing); hushing = setTimeout(hush, ms); }
const hush = () => $("#say").classList.remove("on");

// ---- where things are ---------------------------------------------------------------------
let w = 0, h = 0, phone = false, pps = 120, pitch = 4, bottom = 500, left = 0, time = 0, scroll = 0, started = false, hinted = false, scrubbing = false, mapDirty = true;
const STOPS = { hello: 0, here: 7.75, "june-2027": 10, slidesgpt: 13.9, government: 20, "namma-112": 22, mirzapur: 29, copverse: 34, pipeline: 38.9, machines: 43, write: 50, ps: 57.4 };
const names = Object.keys(STOPS);
function layout() {
  w = innerWidth; h = innerHeight; phone = w <= 900;
  const verse = phone ? clamp(h * .315, 222, 268) : clamp(h * .222, 184, 228), bar = phone ? 108 : 86, top = phone ? 10 : 16;
  root.style.setProperty("--verse", verse + "px"); root.style.setProperty("--bar", bar + "px");
  const room = h - verse - bar - top; pitch = clamp(room / (THREADS + 1), 1.6, 5.6); bottom = top + (room + pitch * THREADS) / 2; stage.style.height = `${h - verse - bar}px`;
  pps = phone ? w / 5.15 : clamp(w / 11.2, 84, 190); left = phone ? 16 : Math.max(84, w * .06) + 6;
  if (!started) scroll = opening();
  $("#axis").innerHTML = phone ? "" : [0, 24, 48, 72, 96].map(k => `<span style="top:${yOf(k + 4)}px">${Math.round(threadHz(k + 4))} Hz</span>`).join("");
  const map = $("#map canvas"), r = map.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); map.width = r.width * d; map.height = r.height * d; mapDirty = true;
  let edge = 0;
  if (!phone) $$("#map nav button").forEach(b => { const x = Math.max(STOPS[b.dataset.goto] * BAR / LENGTH * r.width, edge); b.style.left = x + "px"; edge = x + b.offsetWidth + 16; }); else $$("#map nav button").forEach(b => b.style.left = "");
  wake();
}
const yOf = k => bottom - (k + .5) * pitch;
const opening = () => phone ? 1.36 : -left / pps;             // the first view: on a phone it starts at the end of the spoken word
const reach = () => (phone ? .42 : .36) * w / pps;            // how far in the playhead settles, in seconds
// the playhead leaves the left edge and eases into place while the cloth picks up speed
function scrollAt(t) {
  const lead = left / pps, p = reach() - lead, T = 2 * p;
  if (calm.matches) { const page = (w - left) / pps * .86; return Math.floor(t / page) * page - lead; }
  return (t < T ? t * t / (2 * T) : t - p) - lead;
}
function timeAt(s) { const lead = left / pps, p = reach() - lead, T = 2 * p; s = Math.max(0, s + lead); if (calm.matches) return s + p; return s < T / 2 ? Math.sqrt(2 * T * s) : s + p; }
const verseAt = t => names.reduce((a, n) => STOPS[n] * BAR <= t + .02 ? n : a, "hello");

// ---- links that sit on the words that are playing -----------------------------------------
const LINKS = { "SlidesGPT": "https://slidesgpt.com", "10 languages": $('[data-verse="namma-112"] a').href, "Grand EMVIE": $('[data-verse="mirzapur"] a').href, "Smarties Gold": $('[data-verse="copverse"] a').href, "Remotion": "https://remotion.dev", "hey@pranava.dev": "mailto:hey@pranava.dev", "@thecmdrunner": "https://x.com/thecmdrunner", "GitHub": "https://github.com/thecmdrunner", "LinkedIn": "https://linkedin.com/in/pranavk7" };
const anchors = [];
if (cloth) for (const [text, t, dur, lane] of score.cues) if (LINKS[text]) {
  const a = document.createElement("a"); a.href = LINKS[text]; a.setAttribute("aria-label", text === "@thecmdrunner" ? "@thecmdrunner on X" : text); a.draggable = false;
  if (!a.href.startsWith("mailto")) { a.target = "_blank"; a.rel = "noopener"; }
  $("#words").append(a); anchors.push({ a, t, dur, lane });
  a.addEventListener("focus", () => { if (!scrubbing && a.matches(":focus-visible")) { pause(); seek(timeAt(t - (w / pps - dur) / 2)); } });
}

// ---- drawing ------------------------------------------------------------------------------
let raf = 0, last = 0, slow = 0, reveal = 0, verse = "", hold = false, ear = null;
const wake = () => { if (!raf && ready && !world.hidden && !document.hidden) raf = requestAnimationFrame(frame); };
function frame(now) {
  raf = 0; const dt = Math.min(.1, (now - last) / 1000 || .016); last = now;
  if (ear) { hear(); drawEar(now); raf = requestAnimationFrame(frame); return; }
  if (playing && !scrubbing) {
    time = sound && report ? report.pos / SR + (ctx.currentTime - report.at) - lag() : sound && (node || fallback) ? base + Math.max(0, (now - since) / 1000 - lag()) : base + (now - since) / 1000;
    time = clamp(time, 0, LENGTH); if (time >= LENGTH - .02) finish();
    slow += ((dt > .024 ? 1 : 0) - slow) * .04; if (slow > .7 && cloth.scale > .6 && !hold) { cloth.scale *= .85; slow = 0; }
  }
  if (fling) { fling *= Math.exp(-dt * 4.2); if (Math.abs(fling) < .06) { fling = 0; endScrub(); } else seek(time - fling * dt, true); }
  const goal = started ? scrollAt(time) : opening(), gap = goal - scroll; scroll = scrubbing && !settle ? goal : Math.abs(gap) < .002 ? goal : scroll + gap * (1 - Math.exp(-dt * (Math.abs(gap) > .5 ? 7 : 16)));
  if (settle && Math.abs(goal - scroll) < .01) settle = false;
  let done = Math.max(0, Math.floor(scroll * RATE / BLOCK)); while (done < seen.length && seen[done]) done++;
  const want = done * BLOCK; reveal = calm.matches ? want + 99 : reveal < want ? Math.min(want, Math.max(reveal, scroll * RATE) + dt * RATE * 9) : want; if (done >= seen.length) reveal = Math.max(reveal, 1e6);
  const headX = started ? (time - scroll) * pps : -99;
  cloth.draw(store, { w, h, dpr: Math.min(devicePixelRatio, phone ? 2 : 2), scroll, pps, base: bottom, pitch, head: headX, clock: now / 1000 % 1000, shake: calm.matches ? 0 : playing ? 1 : scrubbing ? .8 : .45, reveal });
  for (const { a, t, dur, lane } of anchors) { const x = (t - scroll) * pps, on = x < w && x + dur * pps > 0; a.style.visibility = on ? "" : "hidden"; if (on || a === document.activeElement) { a.style.width = dur * pps + "px"; a.style.height = 17 * pitch + "px"; a.style.transform = `translate(${x}px, ${bottom - (lane + 17) * pitch}px)`; } }
  const v = verseAt(started ? time : 0); if (v !== verse) showVerse(v);
  if (v === "machines") { const b = time / BAR; let on = null; for (const e of $("#machines").children) if (+e.dataset.from <= b) on = e; for (const e of $("#machines").children) e.classList.toggle("on", e === (on || $("#machines").firstElementChild)); }
  drawMap();
  worker?.postMessage({ look: Math.floor((scroll + w / pps / 2) * RATE / BLOCK) }); if (local) local.look = Math.floor((scroll + w / pps / 2) * RATE / BLOCK);
  if (playing || fling || scrubbing || Math.abs(scrollAt(time) - scroll) > .002 && started || reveal < want || (ringing = Math.max(0, ringing - dt)) > 0) wake();
}
let ringing = 0;
function showVerse(v) {
  verse = v; const i = names.indexOf(v);
  $$("#verses section").forEach(s => { const j = names.indexOf(s.dataset.verse); s.classList.toggle("on", s.dataset.verse === v); s.classList.toggle("past", j < i); });
  const part = v === "write" || v === "ps" ? "write" : v === "machines" ? "machines" : v === "hello" || v === "here" ? "hello" : "june-2027";
  $$("#map nav button").forEach(b => b.dataset.goto === part ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
}
function drawMap() {
  const c = $("#map canvas"), g = c.getContext("2d"); $("#map i").style.transform = `translateX(${(started ? time : 0) / LENGTH * c.clientWidth}px)`;
  stage.setAttribute("aria-valuenow", Math.round(time)); stage.setAttribute("aria-valuetext", `${verse.replace(/-/g, " ")}, ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, "0")}`);
  if (!mapDirty) return; mapDirty = false; g.clearRect(0, 0, c.width, c.height); g.fillStyle = "#10231e";
  const bw = c.width / seen.length, bh = c.height / 34; for (let b = 0; b < seen.length; b++) if (seen[b]) for (let y = 0; y < 34; y++) { const v = mapInk[b * 34 + y]; if (v > .04) { g.globalAlpha = Math.min(1, v * 2.1); g.fillRect(b * bw, c.height - (y + 1) * bh, bw + .4, bh * .8); } } g.globalAlpha = 1;
}

// ---- hands --------------------------------------------------------------------------------
let mode = "", px = 0, py = 0, sx = 0, sy = 0, fling = 0, speed = 0, stamp = 0, lastNote = null, holdTimer = 0, settle = false;
const mine = [];
const noteAt = y => { const st = ((bottom - y) / pitch - .5 - SA_THREAD) / 2; let best = 0; for (let d = -4; d <= 18; d++) if (Math.abs(degree(d) - st) < Math.abs(degree(best) - st)) best = d; return best; };
const SWARA = ["Sa", "Ri", "Ga", "Pa", "Dha"];
function strum(x, y, force) {
  const d = noteAt(y), t = scroll + x / pps;
  if (t < 0 || t > LENGTH - .5) return;
  if (!force && lastNote && lastNote.d === d && Math.abs(lastNote.t - t) < .17) return;
  const from = lastNote && !force ? lastNote : null, steps = from ? clamp(Math.abs(d - from.d), 1, 9) : 1;
  for (let i = 1; i <= steps; i++) note(from ? Math.round(from.d + (d - from.d) * i / steps) : d, from ? from.t + (t - from.t) * i / steps : t);
  lastNote = { d, t };
}
function note(d, t) {
  if (t > 20 * BAR - .1 && t < 22 * BAR) { say("Nothing you play in the rest is heard or drawn."); return; }
  const s = pluck(d, score.gain * 1.25, clamp((d - 7) / 14, -.6, .6), .75);
  mix(s, t); mine.push({ s, t }); shot(s); $("#undo").hidden = false; ringing = 1.2; wake();
  if (!sound && !note.told) { note.told = 1; say("Sound is off, so that note is only drawn. Play it out loud to hear it."); }
  if (d === 15 && t > 10.9 * BAR && t < 13.95 * BAR && !note.found) {   // the note the climbing line is after
    note.found = 1; [5, 8, 10, 12, 15, 17, 18].forEach((q, i) => setTimeout(() => { const c = pluck(q, score.gain, (i - 3) * .15, 1.6); mix(c, t + .25 + i * .11); mine.push({ s: c, t: t + .25 + i * .11 }); shot(c); wake(); }, 250 + i * 110));
    const n = daysLeft(); say(n > 0 ? `That’s the note. The track gets there by itself in ${n} ${n === 1 ? "day" : "days"}.` : "That’s the note.", 6000);
  }
}
function down(e) {
  if (ear || e.button > 0) return;
  px = sx = e.clientX; py = sy = e.clientY; mode = "maybe"; fling = 0; speed = 0; stamp = performance.now(); lastNote = null; down.link = e.target.closest?.("#words a");
  clearTimeout(resume); clearTimeout(holdTimer); if (!down.link) holdTimer = setTimeout(() => { if (mode === "maybe") { grab(); mode = "strum"; strum(px, py, true); } }, 260);
  addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
}
function grab() { if (!started) { started = true; time = timeAt(scroll); } hinted = true; }
function move(e) {
  const x = e.clientX, y = e.clientY;
  if (mode === "maybe") {
    const dx = Math.abs(x - sx), dy = Math.abs(y - sy); if (Math.max(dx, dy) < 7) return;
    clearTimeout(holdTimer); grab();
    if (dx >= dy) { mode = "scrub"; scrubbing = true; settle = false; } else { mode = "strum"; strum(sx, sy, true); }
  }
  if (mode === "scrub") { const dt = (x - px) / pps, now = performance.now(); seek(calm.matches ? time - dt : timeAt(scrollAt(time) - dt), true); speed = speed * .6 + dt / Math.max(.004, (now - stamp) / 1000) * .4; stamp = now; }
  else if (mode === "strum") for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) strum(q.clientX, q.clientY);
  px = x; py = y; tag(e);
}
function up(e) {
  removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); clearTimeout(holdTimer);
  if (mode === "maybe" && e.type === "pointerup" && !down.link) { grab(); strum(sx, sy, true); }
  if (mode === "scrub") { if (performance.now() - stamp < 70 && Math.abs(speed) > .5 && !calm.matches) { fling = clamp(speed, -9, 9); wake(); } else endScrub(120); }
  down.moved = mode !== "maybe"; mode = "";
}
stage.addEventListener("pointerdown", down);
stage.addEventListener("click", e => { if (down.moved) { e.preventDefault(); e.stopPropagation(); } }, true);
function tag(e) { const el = $("#tag"), over = e.pointerType === "mouse" && !ear && e.clientY < parseFloat(stage.style.height) && mode !== "scrub" && !e.target.closest?.("#words a"); el.style.opacity = over ? 1 : 0; if (over) { const d = noteAt(e.clientY); el.textContent = SWARA[((d % 5) + 5) % 5]; el.style.transform = `translate(${Math.min(w - 60, e.clientX + 16)}px, ${bottom - (28 + 2 * degree(d) + .5) * pitch - 13}px)`; } }
stage.addEventListener("pointermove", e => { if (!mode) tag(e); }); stage.addEventListener("pointerleave", () => $("#tag").style.opacity = 0);
world.addEventListener("wheel", e => { if (ear) return; e.preventDefault(); grab(); scrubbing = true; settle = false; const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 24 : 1); seek(calm.matches ? time + d / pps : timeAt(scrollAt(time) + d / pps), true); endScrub(220); }, { passive: false });

const jump = name => { settle = true; started = true; const t = STOPS[name] * BAR; seek(name === "hello" ? 0 : t + .03); };
const toMap = e => { const r = $("#map canvas").getBoundingClientRect(); settle = true; seek(clamp((e.clientX - r.left) / r.width, 0, 1) * LENGTH, true); };
$("#map").addEventListener("pointerdown", e => { if (e.target.closest("button")) return; scrubbing = true; toMap(e); $("#map").setPointerCapture(e.pointerId); $("#map").onpointermove = toMap; });
for (const k of ["pointerup", "pointercancel"]) $("#map").addEventListener(k, () => { if ($("#map").onpointermove) { $("#map").onpointermove = null; endScrub(80); } });
$$("[data-goto]").forEach(b => b.addEventListener("click", () => jump(b.dataset.goto)));
$("#play").addEventListener("click", () => playing ? pause() : play(sound));
$("#sound").addEventListener("click", async () => { if (sound) { sound = false; stopSound(); base = time; since = performance.now(); showSound(); } else { sound = true; showSound(); await audio(); if (playing) { base = time; since = performance.now(); startSound(time); } else play(true); } });
$$("[data-do]").forEach(b => b.addEventListener("click", () => ({ loud: () => play(true, started ? time : 0), silent: () => { if (sound) $("#sound").click(); play(false, started ? time : 0); }, again: () => { jump("hello"); play(sound, 0); }, unlisten: stopEar, listen: startEar })[b.dataset.do]()));
$("#undo").addEventListener("click", () => { for (const { s, t } of mine) mix(s, t, -1); mine.length = 0; $("#undo").hidden = true; ringing = 1; wake(); });
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey || world.hidden || ear || e.target.closest("input")) return;
  const beat = SIX * 4, k = e.key, i = "asdfghjkl".indexOf(k.toLowerCase());
  if (k === " " && !e.target.closest("button, a")) { e.preventDefault(); playing ? pause() : play(sound); }
  else if (k === "ArrowRight" || k === "ArrowLeft") { e.preventDefault(); grab(); settle = true; seek(time + (k === "ArrowRight" ? 1 : -1) * beat * (e.shiftKey ? 8 : 1)); }
  else if (k === "PageDown" || k === "PageUp") { e.preventDefault(); const n = clamp(names.indexOf(verseAt(time)) + (k === "PageDown" ? 1 : -1), 0, names.length - 1); jump(names[n]); }
  else if (k === "Home") jump("hello"); else if (k === "End") jump("ps");
  else if (i >= 0 && k.length === 1 && !e.repeat) { grab(); note(5 + i, time + (playing ? .04 : 0)); }
});

// ---- the visitor's line -------------------------------------------------------------------
const LINE_AT = 50.15;
function setLine(text) {
  let s = text; while (wordLength(s) > 44) s = [...s].slice(0, -1).join("");
  const pic = wordPicture(s, text === "write to me" ? FONT : FONT.replace("sans-serif", "'Noto Sans', sans-serif"));
  setLive("line", s.trim() ? breath(pic, wordLength(s) * SIX, HIGH, score.gain) : null, LINE_AT * BAR); return s;
}
$("#line").addEventListener("submit", e => {
  e.preventDefault(); const v = $("#yours").value.trim(); if (!raw && !node) return; const s = setLine(v || "write to me"); $("#yours").blur();
  $("#send").hidden = !v; $("#send").href = "mailto:hey@pranava.dev" + (v ? `?body=${encodeURIComponent(v)}` : "");
  if (s.length < v.length) say("It ran out of bar. The email link has the whole line."); ringing = 1; settle = true; play(sound, LINE_AT * BAR - .7);
});

// ---- the second phone: this page can listen too -------------------------------------------
async function startEar() {
  pause();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const c = new AudioContext({ sampleRate: SR }); await c.resume(); const a = c.createAnalyser(); a.fftSize = 32768; c.createMediaStreamSource(stream).connect(a);
    ear = { stream, c, a, buf: new Float32Array(32768), tape: startEar.tape ??= cloth.tape(90), col: Math.floor(c.currentTime * RATE), gain: 20 }; startEar.from = ear.col;
    showVerse("listening"); $("#bar").inert = true; $("#bar").style.opacity = .35; wake();
  } catch (e) { say(e.name === "NotAllowedError" ? "No microphone here. Any spectrogram app on another phone does the same job." : "No microphone found. Any spectrogram app does the same job.", 6000); }
}
function hear() {
  const now = Math.floor(ear.c.currentTime * RATE); if (now <= ear.col) return;
  ear.a.getFloatTimeDomainData(ear.buf); const low = new Float32Array(ear.buf.length / DEC); addDecimated(low, ear.buf, 0);
  const n = Math.min(now - ear.col, 24), data = new Uint8Array(n * THREADS); let peak = 0;
  for (let i = 0; i < n; i++) column(low, low, low.length - 2064 - (n - 1 - i) * HOP, data, i * THREADS, ear.gain);
  for (const v of data) if (v > peak) peak = v;
  const over = peak / 255 * (TOP_DB - FLOOR_DB) + FLOOR_DB - FULL_DB - 2; ear.gain = clamp(ear.gain - (over > 0 ? over * .25 : Math.max(-.12, over * .02)), -20, 62);
  for (let i = 0, c = now - n; i < n;) { const room = Math.min(n - i, 2048 - c % 2048); cloth.write(ear.tape, c, room, data.subarray(i * THREADS, (i + room) * THREADS)); i += room; c += room; }
  ear.col = now;
}
function drawEar(now) { const s = ear.col / RATE - (w * .94) / pps; cloth.draw(ear.tape, { w, h, dpr: Math.min(devicePixelRatio, 2), scroll: s, pps, base: bottom, pitch, head: w * .94, clock: now / 1000 % 1000, shake: calm.matches ? 0 : 1, reveal: ear.col, live: true }); anchors.forEach(({ a }) => a.style.visibility = "hidden"); }
function stopEar() { ear.stream.getTracks().forEach(t => t.stop()); ear.c.close(); ear = null; $("#bar").inert = false; $("#bar").style.opacity = ""; verse = ""; wake(); }
$("#listen").addEventListener("click", startEar);

// ---- go -------------------------------------------------------------------------------------
if (!cloth) root.classList.remove("music");
if (cloth) {
  ready = true; analyser(); begin(); asText(); showVerse("hello"); addEventListener("resize", layout); document.fonts.ready.then(layout);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { if (playing && !sound) pause(); } else { last = performance.now(); wake(); } });
  $("#cloth").addEventListener("webglcontextlost", e => { e.preventDefault(); ready = false; asText(); });
  load().catch(e => { location.hash = "text"; console.error(e); say("The track didn’t load. The text version has everything.", 8000); });
  window.__world = {
    names: names.concat("text"),
    goto(n) { hold = true; pause(); if (n === "text") { location.hash = "text"; return; } if (location.hash === "#text") location.hash = ""; if (n === "hello") { started = false; time = 0; scroll = opening(); wake(); return; } started = true; time = STOPS[n] * BAR + .02; const s = STOPS[n] * BAR - left / pps; time = Math.max(time, calm.matches ? time : timeAt(Math.min(s, LENGTH - w / pps))); time = Math.min(time, (names[names.indexOf(n) + 1] ? STOPS[names[names.indexOf(n) + 1]] * BAR : LENGTH) - .1); scroll = scrollAt(time); wake(); },
    get state() { return { time, scroll, playing, sound, seen: seen.reduce((a, b) => a + b, 0), blocks: seen.length, notes: mine.length, worker: !!worker, node: !!node, scale: cloth.scale, verse }; },
    test: { get raw() { return raw; }, hz: threadHz, live, get ctx() { return ctx; }, get out() { return out; }, get ear() { return ear; } }
  };
}
