import { clamp, smooth } from "./util.js";

/** Everything you hear is synthesised here. Nothing plays until the visitor asks. */
export function createSound() {
  let ac, master, wet, dry, sea, seaF, seaG, swell, hum, humG, on = false, brown;
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const hz = (n) => 196 * Math.pow(2, n / 12);

  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const len = ac.sampleRate * 4;
    brown = ac.createBuffer(1, len, ac.sampleRate);
    const d = brown.getChannelData(0);
    let v = 0;
    for (let i = 0; i < len; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.4; }
    for (let i = 0; i < 4000; i++) d[i] = d[i] * (i / 4000) + d[len - 4000 + i] * (1 - i / 4000);
    const ir = ac.createBuffer(2, ac.sampleRate * 3.2, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); let lp = 0; for (let i = 0; i < b.length; i++) { const k = i / b.length; lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.42 * k); b[i] = lp * Math.pow(1 - k, 2.6); } }
    master = ac.createGain(); master.gain.value = 0;
    const lim = ac.createDynamicsCompressor(); master.connect(lim).connect(ac.destination);
    dry = ac.createGain(); dry.connect(master);
    const rev = ac.createConvolver(); rev.buffer = ir;
    wet = ac.createGain(); wet.gain.value = 0.9; wet.connect(rev).connect(master);
    sea = ac.createBufferSource(); sea.buffer = brown; sea.loop = true;
    seaF = ac.createBiquadFilter(); seaF.type = "lowpass"; seaF.frequency.value = 900;
    seaG = ac.createGain(); seaG.gain.value = 0.4;
    swell = ac.createOscillator(); swell.frequency.value = 0.13;
    const sg = ac.createGain(); sg.gain.value = 0.12; swell.connect(sg).connect(seaG.gain); swell.start();
    sea.connect(seaF).connect(seaG).connect(dry); sea.start();
    humG = ac.createGain(); humG.gain.value = 0;
    hum = [55, 82.6, 110.4].map((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = [0.5, 0.22, 0.08][i]; o.connect(g).connect(humG); o.start(); return o; });
    humG.connect(dry); humG.connect(wet);
  }
  const live = () => on && ac;
  function tone(f, t, dur, vol, { type = "sine", to = f, attack = 0.01, send = 0.6 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dry); const s = ac.createGain(); s.gain.value = send; g.connect(s).connect(wet);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function hiss(t, dur, vol, f0, f1, q = 1.2, type = "bandpass") {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = brown; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g); g.connect(dry); g.connect(wet); s.start(t, Math.random() * 3); s.stop(t + dur + 0.05);
  }
  const play = (fn) => (...a) => { if (live()) fn(ac.currentTime + 0.01, ...a); };

  document.addEventListener("visibilitychange", () => { if (live()) document.hidden ? ac.suspend() : ac.resume(); });
  return {
    toggle() {
      if (!ac) build();
      on = !on;
      ac.resume();
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.setTargetAtTime(on ? 0.75 : 0, ac.currentTime, 0.25);
      return on;
    },
    update({ y }) {
      if (!live()) return;
      const t = ac.currentTime, under = smooth(0, -2, y), deep = smooth(-60, -240, y);
      seaF.frequency.setTargetAtTime(y > 0 ? 1500 : 620 - 470 * smooth(-2, -160, y), t, 0.3);
      seaG.gain.setTargetAtTime(0.5 - 0.12 * under + 0.35 * deep, t, 0.4);
      humG.gain.setTargetAtTime(0.02 * under + 0.10 * deep, t, 0.8);
    },
    clunk: play((t, up) => { tone(up ? 150 : 110, t, 0.16, 0.4, { to: 48, attack: 0.002, send: 0.5 }); hiss(t, 0.05, 0.5, 2600, 1200, 2); if (up) tone(1240, t + 0.05, 0.5, 0.012, { attack: 0.02 }); }),
    whoosh: play((t) => { hiss(t, 1.3, 1.5, 300, 1700, 0.8); hiss(t + 0.7, 1.2, 0.8, 1500, 380, 0.9); }),
    clank: play((t) => {
      for (const [d, k] of [[0, 1], [0.11, 0.55], [0.19, 0.7], [0.34, 0.3]]) for (const [f, v] of [[178, 0.16], [431, 0.12], [703, 0.09], [1187, 0.05], [1893, 0.03]]) tone(f * (0.96 + Math.random() * 0.08), t + d, 0.9 + 60 / f, v * k, { type: "triangle", attack: 0.002, send: 1 });
      tone(58, t, 1.6, 0.6, { to: 34, attack: 0.004, send: 1 });
    }),
    voice: play((t, i) => { tone(hz(SCALE[i] + 12), t, 1.5, 0.10, { attack: 0.05 }); tone(hz(SCALE[i] + 24), t, 0.9, 0.03, { attack: 0.05 }); }),
    answer: play((t, i) => { tone(hz(SCALE[i]), t, 2.2, 0.14, { attack: 0.06, send: 1 }); tone(hz(SCALE[i] + 7), t + 0.06, 2, 0.06, { attack: 0.08, send: 1 }); }),
    run: play((t) => [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(hz(n + 12), t + i * 0.36, 0.6, 0.05, { attack: 0.01 }))),
    pop: play((t) => { tone(320, t, 0.16, 0.24, { to: 980, attack: 0.004 }); tone(420, t + 0.1, 0.12, 0.14, { to: 1300, attack: 0.004 }); }),
    whale: play((t) => { tone(74, t, 3.6, 0.42, { to: 128, attack: 0.9, send: 1 }); tone(148, t, 3.6, 0.13, { to: 256, attack: 0.9, send: 1 }); tone(128, t + 3.3, 3.2, 0.36, { to: 52, attack: 0.5, send: 1 }); tone(390, t + 3.5, 2.4, 0.03, { to: 150, attack: 0.4, send: 1 }); }),
    fan: play((t, k) => { hiss(t, 2.6, 0.7 + k, 240 + 700 * k, 170, 2.4); tone(70 + 120 * k, t, 2.4, 0.10, { type: "triangle", to: 46, attack: 0.15, send: 0.2 }); }),
    slide: play((t, out) => { hiss(t, 0.5, 1.1, out ? 500 : 900, out ? 900 : 420, 3); tone(120, t + 0.42, 0.14, 0.34, { to: 52, attack: 0.002 }); }),
  };
}
