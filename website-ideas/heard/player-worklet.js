// Plays the tape. While someone drags, it holds the sound under the playhead with short overlapping grains,
// so scrubbing keeps its pitch.
const soft = x => { const a = Math.abs(x); return a < .82 ? x : Math.sign(x) * (.82 + .16 * Math.tanh((a - .82) / .16)); }; // only a visitor's own pile of notes gets this loud
const GRAIN = 6144, GAP = GRAIN / 4;
registerProcessor("tape", class extends AudioWorkletProcessor {
  constructor() {
    super(); this.l = this.r = null; this.pos = 0; this.mode = "stop"; this.g = 0; this.goal = 0; this.shots = []; this.grains = []; this.wait = 0; this.tick = 0; this.sg = 0;
    this.port.onmessage = ({ data: m }) => {
      if (m.tape) { this.l = m.tape[0]; this.r = m.tape[1]; }
      if (m.add) { const { l, r, start, sign } = m.add; if (this.l) for (let i = Math.max(0, -start), e = Math.min(l.length, this.l.length - start); i < e; i++) { this.l[start + i] += sign * l[i]; this.r[start + i] += sign * r[i]; } }
      if (m.shot) this.shots.push({ l: m.shot.l, r: m.shot.r, i: 0 });
      if (m.play !== undefined) { if (this.mode !== "play") this.g = 0; this.pos = m.play; this.mode = "play"; this.slope = 1 / (m.ramp * sampleRate); }
      if (m.scrub !== undefined) { this.target = m.scrub; if (this.mode !== "scrub") { this.mode = "scrub"; this.wait = 0; } }
      if (m.stop) this.mode = "stop";
    };
  }
  process(_, [out]) {
    const L = out[0], R = out[1] || out[0], n = L.length;
    if (!this.l) return true;
    for (let i = 0; i < n; i++) {
      let a = 0, b = 0;
      if (this.mode === "play") this.g = Math.min(1, this.g + this.slope); else this.g = Math.max(0, this.g - 1 / (.03 * sampleRate));
      if (this.g > 0 && this.pos < this.l.length) { const e = this.g * this.g; a = this.l[this.pos] * e; b = this.r[this.pos] * e; this.pos++; }
      this.sg += ((this.mode === "scrub" ? 1 : 0) - this.sg) / (.05 * sampleRate);
      if (this.mode === "scrub" && --this.wait <= 0) { this.wait = GAP; this.grains.push({ from: Math.round(this.target - GRAIN / 2 + (Math.random() - .5) * 1100), i: 0 }); }
      for (const q of this.grains) { const w = (.5 - .5 * Math.cos(2 * Math.PI * q.i / GRAIN)) * .62 * this.sg, p = q.from + q.i++; if (p >= 0 && p < this.l.length) { a += this.l[p] * w; b += this.r[p] * w; } }
      if (this.grains.length && this.grains[0].i >= GRAIN) this.grains.shift();
      for (const s of this.shots) if (s.i < s.l.length) { a += s.l[s.i]; b += s.r[s.i++]; }
      L[i] = soft(a); R[i] = soft(b);
    }
    this.shots = this.shots.filter(s => s.i < s.l.length);
    if (this.mode === "play" && this.pos >= this.l.length) { this.mode = "stop"; this.port.postMessage({ ended: true }); }
    if (++this.tick % 8 === 0) this.port.postMessage({ pos: this.pos, at: currentTime, playing: this.mode === "play" });
    return true;
  }
});
