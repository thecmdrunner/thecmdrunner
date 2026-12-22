// The few sounds the page makes itself: the clock, the day count, the climbing line, and whatever a visitor plays or writes.
// They are the same recipes compose.py uses, and they are mixed into the track before it is analysed or played.
import { SR, threadHz } from "./analysis.js";
const TAU = Math.PI * 2, STEP = 64;
export const SCALE = [0, 2, 4, 7, 9];                        // Mohanam: S R G P D
export const degree = d => 12 * Math.floor(d / 5) + SCALE[((d % 5) + 5) % 5];
const hz = st => 127 * 2 ** (st / 12);
const stereo = s => [new Float32Array(Math.ceil(s * SR)), new Float32Array(Math.ceil(s * SR))];
const panned = p => [Math.cos((p + 1) * Math.PI / 4) * Math.SQRT2, Math.sin((p + 1) * Math.PI / 4) * Math.SQRT2];

export function breath({ rows, cols, data }, seconds, low, gain) {
  const lead = .06, slant = .0018, [L, R] = stereo(seconds + 2 * lead + rows * slant), n = L.length, m = Math.ceil(n / STEP) + 1;
  const env = new Float32Array(m), raw = new Float32Array(m);
  for (let r = 0; r < rows; r++) {
    const f = threadHz(low + r), sig = Math.max(.007, .01 * 1000 / f) * SR / STEP; let peak = 0;
    for (let i = 0; i < m; i++) { const c = (i * STEP / SR - lead - r * slant) * cols / seconds - .5, a = Math.floor(c), w = c - a; const v = q => q < 0 || q >= cols ? 0 : data[r * cols + q]; raw[i] = (v(a) * (1 - w) + v(a + 1) * w) / 255; peak = Math.max(peak, raw[i]); }
    if (peak < .01) continue;
    for (let i = 0; i < m; i++) { let s = 0; for (let j = -12; j <= 12; j++) s += (raw[i + j] || 0) * Math.exp(-.5 * (j / sig) ** 2); env[i] = s / (sig * 2.5066); }
    const g = gain * .02 * (f / 1000) ** -.75, [pl, pr] = panned((Math.random() - .5) * .5);
    let ph = Math.random() * TAU, drift = 0;
    for (let i = 0; i < n; i++) {
      const b = i / STEP | 0, w = i / STEP - b;
      if (i % STEP === 0) drift = drift * .94 + (Math.random() + Math.random() + Math.random() - 1.5) * 2 * .342 * 8 * f / 1500;
      ph += TAU * (f + drift) / SR; const e = env[b] * (1 - w) + env[b + 1] * w; if (e < 1e-4) continue;
      const s = Math.sin(ph) * e * g; L[i] += s * pl; R[i] += s * pr;
    }
  }
  return { l: L, r: R, lead };
}

export function pluck(d, gain, pan = 0, length = 1.2) {
  const f = hz(degree(d)), [L, R] = stereo(length + .3), n = L.length, k = (f / 254) ** -.45, a = gain * .085 * (f / 500) ** -.35, [pl, pr] = panned(pan);
  for (const [h, v, dec] of [[1, 1, .42 * k], [2, .3, .3 * k], [3, .13, .2 * k], [4, .05, .12 * k]]) {
    const top = h > 1 ? 1 / (1 + (f * h / 1050) ** 8) : 1, p = Math.random() * TAU;
    for (let i = 0; i < n; i++) { const t = i / SR, s = v * top * Math.sin(TAU * f * h * t + p) * Math.exp(-t / dec) * a; L[i] += s * pl; R[i] += s * pr; }
  }
  const at = .004 * SR, rel = .3 * SR;
  for (let i = 0; i < n; i++) { const e = Math.min(1, i / at) * Math.min(1, (n - i) / rel); L[i] *= e; R[i] *= e; }
  return { l: L, r: R, lead: 0 };
}

// a bowed line that climbs from one pitch to another and holds
export function climb(from, to, rise, hold, gain) {
  const [L, R] = stereo(rise + hold + .5), n = L.length; let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = Math.min(1, t / rise), st = from + (to - from) * u * u * (3 - 2 * u) + .1 * Math.sin(TAU * 5.2 * t) * Math.min(1, t / .5);
    const f = hz(st); ph += TAU * f / SR;
    const e = Math.min(1, t / .25) * Math.min(1, (n - i) / (.5 * SR)) * gain * .046 * (f / 1000) ** -.75;
    const s = e * (Math.sin(ph) + .10 * Math.sin(2 * ph)); L[i] = R[i] = s;
  }
  return { l: L, r: R, lead: 0 };
}
