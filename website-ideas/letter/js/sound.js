// Paper noises, made from filtered noise. Silent until the toggle is pressed.
export class Sound {
  constructor() { this.on = false; }
  toggle() {
    this.on = !this.on;
    if (this.on && !this.c) {
      const c = (this.c = new (window.AudioContext || window.webkitAudioContext)()), n = (this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)), d = n.getChannelData(0);
      let env = 0; for (let i = 0; i < d.length; i++) { if (Math.random() < 0.004) env = 0.4 + Math.random() * 0.6; env *= 0.9965; d[i] = (Math.random() * 2 - 1) * (0.28 + env * 0.72); } // crackle rides on hiss, like fibre
      this.out = c.createGain(); this.out.gain.value = 0; const k = c.createDynamicsCompressor(); this.out.connect(k); k.connect(c.destination);
      const s = c.createBufferSource(); s.buffer = n; s.loop = true; const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2400; bp.Q.value = 0.6; this.swishF = bp; this.swishG = c.createGain(); this.swishG.gain.value = 0; s.connect(bp); bp.connect(this.swishG); this.swishG.connect(this.out); s.start();
      // room: a slow fan, far away
      const r = c.createBufferSource(); r.buffer = n; r.loop = true; r.playbackRate.value = 0.23; const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 170; const rg = c.createGain(); rg.gain.value = 0.10; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 1.7; lg.gain.value = 0.025; lfo.connect(lg); lg.connect(rg.gain); lfo.start(); r.connect(lp); lp.connect(rg); rg.connect(this.out); r.start();
      this.bird();
    }
    if (this.c) { if (this.on) this.c.resume(); this.out.gain.setTargetAtTime(this.on ? 0.9 : 0, this.c.currentTime, 0.08); }
    return this.on;
  }
  get live() { return this.on && this.c; }
  swish(v) { if (!this.live) return; const t = this.c.currentTime; this.swishG.gain.setTargetAtTime(Math.min(0.32, v * 0.17), t, 0.035); this.swishF.frequency.setTargetAtTime(1500 + Math.min(3200, v * 1500), t, 0.05); }
  burst(f, q, dur, vol, type = "bandpass", f2 = f, at = 0) { if (!this.live) return; const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(b); b.connect(g); g.connect(this.out); s.start(t, Math.random() * 2, dur + 0.05); }
  tone(f, f2, dur, vol, at = 0, type = "sine") { if (!this.live) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.02); }
  thud(v = 1) { this.burst(260, 0.7, 0.16, 0.7 * v, "lowpass", 90); this.tone(120, 58, 0.13, 0.32 * v); this.burst(2600, 0.7, 0.05, 0.12 * v); }
  tick(v = 1) { this.burst(3400, 2.5, 0.028, 0.4 * v); this.tone(900, 420, 0.03, 0.07 * v); }
  rustle(v = 1) { for (let i = 0; i < 4; i++) this.burst(2600 + Math.random() * 2400, 0.8, 0.07 + Math.random() * 0.09, 0.22 * v, "bandpass", 1800, i * 0.045); }
  page(v = 1) { this.burst(1500, 0.6, 0.34, 0.26 * v, "bandpass", 4200); this.burst(700, 0.7, 0.12, 0.22 * v, "lowpass", 160, 0.3); }
  tear() { for (let i = 0; i < 26; i++) this.burst(2200 + i * 90 + Math.random() * 900, 1.2, 0.03, 0.16 + Math.random() * 0.26, "bandpass", 1800, i * 0.013); }
  riffle() { for (let i = 0; i < 11; i++) { this.burst(2700 - i * 60, 2.2, 0.03, 0.26, "bandpass", 1500, i * 0.036 + i * i * 0.0012); } }
  chain(v = 1) { for (let i = 0; i < 7; i++) { const a = Math.random() * 0.22; this.tone(1700 + Math.random() * 1900, 1500, 0.05, 0.05 * v, a, "triangle"); this.burst(4200, 4, 0.025, 0.12 * v, "bandpass", 3200, a); } }
  creak() { this.tone(210, 170, 0.12, 0.05, 0, "sawtooth"); this.rustle(0.4); }
  curtain() { this.burst(900, 0.5, 0.7, 0.26, "bandpass", 2600); for (let i = 0; i < 6; i++) this.burst(4200, 5, 0.02, 0.1, "bandpass", 3600, 0.05 + i * 0.08); }
  scratch(v) { this.burst(3600 + Math.random() * 900, 1.6, 0.05, 0.09 * v); }
  // a koel somewhere outside, in the daytime
  bird() { setTimeout(() => { if (this.live && this.day && !document.hidden) for (let i = 0; i < 4; i++) { const u = 1 + i * 0.05; this.tone(760 * u, 880 * u, 0.12, 0.012, i * 0.95); this.tone(900 * u, 1260 * u, 0.34, 0.016, i * 0.95 + 0.16); } this.bird(); }, 14000 + Math.random() * 26000); }
}
