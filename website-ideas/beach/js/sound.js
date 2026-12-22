// The whole beach from one noise buffer and a few oscillators. Silent until asked.
export class Sound {
  constructor() { this.on = false; }
  start() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.ctx = new C(); const n = c.sampleRate * 4, b = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let p = [0, 0, 0]; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p[0] = .997 * p[0] + w * .03; p[1] = .97 * p[1] + w * .06; p[2] = .7 * p[2] + w * .2; d[i] = (p[0] * 1.6 + p[1] + p[2] * .6) * .55; } }
      this.buf = b; this.out = c.createGain(); this.out.gain.value = 0; const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
      const layer = (type, f, q, rate) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.out); s.start(0, Math.random() * 3); return { g: g.gain, f: fl.frequency }; };
      this.deep = layer('lowpass', 220, .4, .5); this.wash = layer('bandpass', 900, .5, 1); this.fizz = layer('highpass', 4200, .3, 1.4); this.rub = layer('bandpass', 1900, 1.1, 1.2);
    }
    this.ctx.resume(); this.on = true; this.out.gain.setTargetAtTime(.8, this.ctx.currentTime, .4);
  }
  stop() { this.on = false; if (this.ctx) this.out.gain.setTargetAtTime(0, this.ctx.currentTime, .15); }
  frame({ bore, cover, foam, rub, macro }) {
    if (!this.on) return; const t = this.ctx.currentTime, q = 1 - macro * .85; this.deep.g.setTargetAtTime((.35 + bore * .7 + cover * .5) * q, t, .15);
    this.wash.g.setTargetAtTime((.05 + bore * .5 + cover * .3) * q, t, .12); this.wash.f.setTargetAtTime(600 + bore * 900, t, .2); this.fizz.g.setTargetAtTime((.02 + foam * .11 * (.4 + cover)) * q, t, .3); this.rub.g.setTargetAtTime(Math.min(rub, 1) * .55, t, .03); this.rub.f.setTargetAtTime(1300 + Math.min(rub, 1) * 1500, t, .05);
  }
  hit(kind, a = 1) {
    if (!this.on) return; const c = this.ctx, t = c.currentTime; const g = c.createGain(); g.connect(this.out);
    if (kind === 'thud') { const o = c.createOscillator(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + .12); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g); o.start(t); o.stop(t + .25); }
    if (kind === 'clank') { for (const [f, v, d] of [[523, .16, .5], [1187, .12, .35], [1763, .1, .22], [2890, .06, .12]]) { const o = c.createOscillator(), h = c.createGain(); o.type = 'triangle'; o.frequency.value = f * (1 + Math.random() * .01); h.gain.setValueAtTime(v, t); h.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(h); h.connect(g); o.start(t); o.stop(t + d); } this.hit('thud'); }
    if (kind === 'tone') { for (const [m, v] of [[1, .13], [2.01, .04]]) { const o = c.createOscillator(), h = c.createGain(); o.frequency.value = a * m; h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(v, t + .08); h.gain.setTargetAtTime(0, t + .7, .35); o.connect(h); h.connect(g); o.start(t); o.stop(t + 3); } }
  }
}
