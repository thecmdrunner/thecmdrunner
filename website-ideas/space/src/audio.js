import { NAME_FROM, NAME_TO } from './name.js';
import { clamp } from './lib.js';

/** Everything is synthesised, except the name, which is the real recording and can be scratched. */
export class Sound {
  on = false; ctx = null; name = null; rev = null; voices = []; grain = null;
  async boot() {
    if (this.ctx) return;
    const c = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.master = c.createGain(); this.master.gain.value = 0.9; const comp = c.createDynamicsCompressor(); this.master.connect(comp).connect(c.destination);
    this.world = c.createGain(); this.world.gain.value = 0; this.world.connect(this.master);
    const noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = noise.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = b * 6; }
    const crackle = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), k = crackle.getChannelData(0);
    for (let i = 0; i < k.length; i++) k[i] = (Math.random() * 2 - 1) * 0.05 + (Math.random() < 0.0006 ? (Math.random() * 2 - 1) * 0.9 : 0);
    const loop = (buf, gain, freq, type, q = 0.7) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = gain; s.connect(f).connect(g).connect(this.world); s.start(); return { s, f, g }; };
    this.air = loop(noise, 0.10, 240, 'lowpass'); this.groove = loop(crackle, 0, 2600, 'bandpass', 0.5);
    // four held voices: the laptop, the workstation, the pi, the rack
    this.voices = [220, 146.83, 110, 73.42].map((hz, i) => { const g = c.createGain(); g.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620; g.connect(f).connect(this.world);
      for (const det of [-3, 3.5]) { const o = c.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = hz; o.detune.value = det; o.connect(g); o.start(); }
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.05 + i * 0.023; lg.gain.value = 0.008; lfo.connect(lg).connect(g.gain); lfo.start(); return g; });
    try { const buf = await c.decodeAudioData(await (await fetch('assets/name-pronounce.mp3')).arrayBuffer()); this.name = buf; this.rev = c.createBuffer(1, buf.length, buf.sampleRate); const src = buf.getChannelData(0), r = this.rev.getChannelData(0); for (let i = 0; i < src.length; i++) r[i] = src[src.length - 1 - i]; } catch { this.name = null; }
  }
  async toggle() { await this.boot(); this.on = !this.on; await this.ctx.resume(); this.world.gain.setTargetAtTime(this.on ? 1 : 0, this.ctx.currentTime, 0.4); if (!this.on) this.stopScratch(); return this.on; }
  /** Hold levels for the four voices and the hiss of the groove under a moving stylus. */
  set(levels, speed) {
    if (!this.on) return; const t = this.ctx.currentTime;
    this.voices.forEach((g, i) => g.gain.setTargetAtTime(levels[i], t, 0.5));
    const v = clamp(Math.abs(speed) / 6); this.groove.g.gain.setTargetAtTime(v * 0.55, t, 0.04); this.groove.s.playbackRate.setTargetAtTime(0.5 + v * 1.4, t, 0.05);
  }
  tick(level = 1) { if (!this.on) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.09); g.gain.setValueAtTime(0.22 * level, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g).connect(this.world); o.start(t); o.stop(t + 0.2); }
  /** One revolution is one utterance. `at` is 0..1 around the disc, `rate` is revolutions per second. */
  scratch(at, rate) {
    if (!this.name) return; const dur = NAME_TO - NAME_FROM, sp = rate * dur;
    if (Math.abs(sp) < 0.06) return this.stopScratch(0.05);
    const dir = Math.sign(sp), c = this.ctx, now = c.currentTime;
    const want = dir > 0 ? NAME_FROM + at * dur : this.name.duration - (NAME_FROM + at * dur);
    const g = this.grain; const est = g ? g.pos + (now - g.t) * g.rate : 0;
    if (g && g.dir === dir && Math.abs(est - want) < 0.09) { g.pos = est; g.t = now; g.rate = clamp(Math.abs(sp), 0.1, 3.5); g.s.playbackRate.setTargetAtTime(g.rate, now, 0.02); return; }
    this.stopScratch(0.012);
    const s = c.createBufferSource(), v = c.createGain(); s.buffer = dir > 0 ? this.name : this.rev; s.playbackRate.value = clamp(Math.abs(sp), 0.1, 3.5); v.gain.setValueAtTime(0, now); v.gain.linearRampToValueAtTime(1, now + 0.012); s.connect(v).connect(this.master); s.start(0, clamp(want, 0, this.name.duration - 0.01));
    this.grain = { s, v, dir, pos: want, t: now, rate: s.playbackRate.value };
  }
  stopScratch(fade = 0.02) { const g = this.grain; if (!g) return; this.grain = null; const t = this.ctx.currentTime; g.v.gain.cancelScheduledValues(t); g.v.gain.setTargetAtTime(0, t, fade); g.s.stop(t + fade * 6); }
}
