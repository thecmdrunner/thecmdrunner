// Frequency analysis of the samples being played. Nothing here knows what the track is meant to show.
// 137 bands, 24 to the octave, each measured with its own window length (a constant-Q transform
// done as one 4096-point FFT per column and a short dot product per band).
// Runs as a worker when it can and on the main thread when it cannot.
export const SR = 44100, DEC = 4, HOP = 128, N = 4096, THREADS = 137, SA = 127, SA_THREAD = 28;
export const RATE = SR / DEC / HOP;                         // columns per second
export const BLOCK = 64;                                    // columns analysed in one go
export const FULL_DB = -32.5, FLOOR_DB = FULL_DB - 76, TOP_DB = FULL_DB + 8; // what a byte in the picture means
export const threadHz = k => SA * 2 ** ((k - SA_THREAD) / 24);
const SRD = SR / DEC, TILT = 4.5;                           // dB per octave, so that music looks as even as it sounds

const cos = new Float64Array(N / 2), sin = new Float64Array(N / 2), rev = new Uint16Array(N);
for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
for (let i = 0, b = Math.log2(N); i < N; i++) { let r = 0; for (let j = 0; j < b; j++) r |= (i >> j & 1) << (b - 1 - j); rev[i] = r; }
function fft(re, im) {
  for (let size = 2; size <= N; size *= 2) {
    const h = size / 2, step = N / size;
    for (let i = 0; i < N; i += size) for (let j = 0, k = 0; j < h; j++, k += step) {
      const a = i + j, b = a + h, xr = re[b] * cos[k] - im[b] * sin[k], xi = re[b] * sin[k] + im[b] * cos[k];
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}

const re = new Float64Array(N), im = new Float64Array(N);
let bands;
function buildBands() {
  bands = [];
  for (let k = 0; k < THREADS; k++) {
    const f = threadHz(k), secs = Math.min(4 / (f * (2 ** (1 / 24) - 1)), .3), L = Math.floor(secs * SRD / 2) * 2;
    const wr = new Float64Array(N), wi = new Float64Array(N);
    for (let i = 0; i < L; i++) {
      const n = N / 2 - L / 2 + i, w = (.5 - .5 * Math.cos(2 * Math.PI * i / L)) / (L / 2), p = 2 * Math.PI * f * (n - N / 2) / SRD;
      wr[n] = w * Math.cos(p); wi[n] = w * Math.sin(p);
    }
    for (let i = 0; i < N; i++) { re[rev[i]] = wr[i]; im[rev[i]] = wi[i]; }
    fft(re, im);
    const spread = 3 / secs, lo = Math.max(1, Math.floor((f - spread) * N / SRD)), hi = Math.min(N / 2 - 1, Math.ceil((f + spread) * N / SRD));
    bands.push({ lo, n: hi - lo + 1, kr: re.slice(lo, hi + 1).map(v => v / N), ki: im.slice(lo, hi + 1).map(v => -v / N), tilt: TILT * Math.log2(f / 1000) });
  }
}

// l and r are the two channels at 11025 Hz; the column is centred on sample c. gain is in dB.
export function column(l, r, c, out, at, gain = 0) {
  if (!bands) buildBands();
  for (let i = 0, s = c - N / 2; i < N; i++, s++) { const j = rev[i]; re[j] = l[s] || 0; im[j] = r[s] || 0; }
  fft(re, im);                                              // left in the real part, right in the imaginary: one FFT for both
  for (let k = 0; k < THREADS; k++) {
    const { lo, n, kr, ki, tilt } = bands[k]; let ar = 0, ai = 0, br = 0, bi = 0;
    for (let i = 0; i < n; i++) {
      const p = lo + i, q = N - p, x = kr[i], y = ki[i], zr = re[p], zi = im[p], cr = re[q], ci = -im[q];
      ar += zr * x - zi * y; ai += zr * y + zi * x; br += cr * x - ci * y; bi += cr * y + ci * x;
    }
    const db = 10 * Math.log10((ar * ar + ai * ai + br * br + bi * bi) / 4 + 1e-18) + tilt + gain;
    out[at + k] = Math.max(0, Math.min(255, (db - FLOOR_DB) / (TOP_DB - FLOOR_DB) * 255));
  }
}

const TAPS = 129, fir = new Float32Array(TAPS);
{ let s = 0; const fc = .9 / DEC / 2; for (let i = 0; i < TAPS; i++) { const m = i - 64; fir[i] = (m ? Math.sin(2 * Math.PI * fc * m) / (Math.PI * m) : 2 * fc) * (.54 - .46 * Math.cos(2 * Math.PI * i / (TAPS - 1))); s += fir[i]; } for (let i = 0; i < TAPS; i++) fir[i] /= s; }
// adds x, whose first sample sits at `start` on the 44.1 kHz tape, into the 11 kHz tape
export function addDecimated(tape, x, start) {
  const a = Math.max(0, Math.ceil((start - 64) / DEC)), b = Math.min(tape.length, Math.floor((start + x.length + 64) / DEC) + 1);
  for (let i = a; i < b; i++) { let s = 0, o = i * DEC - 64 - start; const j0 = Math.max(0, -o), j1 = Math.min(TAPS, x.length - o); for (let j = j0; j < j1; j++) s += fir[j] * x[o + j]; tape[i] += s; }
}

export class Analyser {
  constructor(seconds, emit) {
    const n = Math.ceil(seconds * SRD); this.l = new Float32Array(n); this.r = new Float32Array(n);
    this.blocks = Math.ceil(seconds * RATE / BLOCK); this.dirty = new Uint8Array(this.blocks); this.emit = emit; this.look = 0;
  }
  add(l, r, start) {
    addDecimated(this.l, l, start); addDecimated(this.r, r, start);
    const pad = N / 2, a = Math.floor((start / DEC - pad) / HOP / BLOCK), b = Math.floor(((start + l.length) / DEC + pad) / HOP / BLOCK);
    for (let i = Math.max(0, a); i <= Math.min(this.blocks - 1, b); i++) this.dirty[i] = 1;
  }
  step() {                                                  // analyse the waiting block closest to what is on screen
    let best = -1, d = 1e9;
    for (let i = 0; i < this.blocks; i++) if (this.dirty[i]) { const e = Math.abs(i - this.look) + (i < this.look ? .5 : 0); if (e < d) { d = e; best = i; } }
    if (best < 0) return false;
    this.dirty[best] = 0;
    const data = new Uint8Array(BLOCK * THREADS);
    for (let c = 0; c < BLOCK; c++) column(this.l, this.r, (best * BLOCK + c) * HOP, data, c * THREADS);
    this.emit(best, data); return true;
  }
}

if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) {
  let an, busy = false;
  const run = () => { const t = performance.now(); while (performance.now() - t < 12) if (!an.step()) { busy = false; postMessage({ idle: true }); return; } setTimeout(run); };
  onmessage = ({ data: m }) => {
    if (m.init) an = new Analyser(m.init, (block, data) => postMessage({ block, data }, [data.buffer]));
    if (m.look !== undefined) an.look = m.look;
    if (m.l) { an.add(m.l, m.r, m.start); if (!busy) { busy = true; setTimeout(run); } }
  };
  postMessage({ ready: true });
}
