import * as S from './shaders.js';

const ZERO = new Float32Array(72);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- tiny maths
function lookAt(e, t) {
  const f = norm(sub(t, e)); let r = cross(f, [0, 0, 1]); if (Math.hypot(...r) < 1e-4) r = [1, 0, 0]; r = norm(r); const u = cross(r, f);
  return [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, e), -dot(u, e), dot(f, e), 1];
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const persp = (fy, asp, n, f) => { const t = 1 / Math.tan(fy / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
function inv(m) {
  const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m;
  const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g, G = i * o - j * n, H = i * p - k * n, I = i * q - l * n, J = j * p - k * o, K = j * q - l * o, L = k * q - l * p;
  const t = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
  return [(f * L - g * K + h * J) * t, (c * K - b * L - d * J) * t, (o * F - p * E + q * D) * t, (k * E - j * F - l * D) * t, (g * I - e * L - h * H) * t, (a * L - c * I + d * H) * t, (p * C - n * F - q * B) * t, (i * F - k * C + l * B) * t, (e * K - f * I + h * G) * t, (b * I - a * K - d * G) * t, (n * E - o * C + q * A) * t, (j * C - i * E - l * A) * t, (f * H - e * J - g * G) * t, (a * J - b * H + c * G) * t, (o * B - n * D - p * A) * t, (i * D - j * B + k * A) * t];
}

// ---------------------------------------------------------------- daylight, from the real clock in Bengaluru
const LIGHT = [ // elevation, sun, zenith, horizon, ambient, deep water, shallow water, night, exposure
  [-14, [.27, .40, .66], [.004, .009, .022], [.020, .036, .062], [.030, .044, .074], [.004, .016, .024], [.03, .075, .09], 1, 1.75],
  [-6, [.42, .34, .42], [.035, .055, .14], [.34, .20, .20], [.095, .098, .155], [.006, .03, .045], [.04, .10, .115], .6, 1.6],
  [-1, [1.75, .92, .52], [.10, .13, .30], [.80, .34, .17], [.27, .245, .30], [.008, .05, .068], [.07, .19, .20], .08, 1.4],
  [6, [2.9, 1.72, .92], [.13, .23, .46], [.86, .55, .33], [.31, .32, .39], [.008, .068, .09], [.09, .27, .27], 0, 1.1],
  [22, [3.2, 2.58, 1.86], [.12, .29, .60], [.74, .82, .88], [.29, .36, .45], [.006, .085, .11], [.10, .33, .32], 0, .84],
  [60, [3.2, 2.86, 2.36], [.09, .26, .60], [.68, .82, .93], [.31, .40, .50], [.006, .095, .12], [.11, .36, .35], 0, .80],
];
export function sunElevation(h, day) { // latitude of Bengaluru, solar time from IST
  const lat = 12.97 * Math.PI / 180, dec = -23.44 * Math.PI / 180 * Math.cos(2 * Math.PI * (day + 10) / 365), ha = (h - 12.33) * 15 * Math.PI / 180;
  return Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha)) * 180 / Math.PI;
}
export function lightAt(h, day) {
  const e = sunElevation(h, day); let i = 0; while (i < LIGHT.length - 2 && e > LIGHT[i + 1][0]) i++;
  const a = LIGHT[i], b = LIGHT[i + 1], t = smooth(a[0], b[0], e); const m = k => typeof a[k] === 'number' ? mix(a[k], b[k], t) : a[k].map((v, j) => mix(v, b[k][j], t));
  const night = m(7); // the light stays low on purpose, so the relief always reads
  const day01 = clamp((h - 6) / 12, 0, 1); let az = mix(.16, 1.13, day01 ** 1.6), el = clamp(Math.abs(e) * .58, 3.4, 33);
  if (e < -7) { az = 2.62; el = 25; } else if (e < 0) el = 5;
  const c = Math.cos(el * Math.PI / 180);
  return { sun: [Math.cos(az) * c, Math.sin(az) * c, Math.sin(el * Math.PI / 180)], sunCol: m(1), zen: m(2), hor: m(3), amb: m(4), deep: m(5), shal: m(6), night, exp: m(8), elev: e, soft: mix(.10, .22, night) };
}

export class World {
  constructor(canvas, { reduced, small }) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('no webgl2');
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float targets');
    this.canvas = canvas; this.reduced = reduced; this.small = small;
    this.time = 0; this.scale = 1; this.brushes = []; this.touch = [0, 0, 0]; this.bird = [999, 999, 0, 0];
    this.tide = { front: 40, bore: 0, foam: .6, stretch: 1, lobe: 14, phase: 3, emerge: 1, sweep: 5 };
    this.cam = { eye: [0, -110, 60], tgt: [0, 0, 0], fov: .7, focus: 100, aper: 0 };
    this.o = { refill: 0, pig: 0, sift: 1, macro: 0, hasObj: 0, sea: 90, scrim: [.6, .6, .3, .4], shade: 0, sat: 1.04, swell: 1 };
    this.light = lightAt(12, 1);
    this.portrait = innerWidth < innerHeight * .9;
    this.patch = this.portrait ? [76, 132] : [140, 100];
    const res = small ? 9.6 : 11; this.sim = [Math.round(this.patch[0] * res / 8) * 8, Math.round(this.patch[1] * res / 8) * 8];
    this.init();
  }
  prog(vs, fs, attrs = ['aPos']) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); p['s' + t] = s; }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error([gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map(t => gl.getShaderInfoLog(p['s' + t])).join('\n') + gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), name = a.name.replace('[0]', ''); u[name] = { loc: gl.getUniformLocation(p, a.name), type: a.type }; }
    return { p, u };
  }
  use(pr, vals) {
    const gl = this.gl; gl.useProgram(pr.p); let unit = 0;
    for (const k in pr.u) { const { loc, type } = pr.u[k]; let v = vals[k]; if (v === undefined) { if (type === gl.SAMPLER_2D) v = this.black; else continue; }
      if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(loc, unit++); }
      else if (type === gl.FLOAT) gl.uniform1f(loc, v); else if (type === gl.INT) gl.uniform1i(loc, v);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(loc, v); else if (type === gl.FLOAT_VEC3) gl.uniform3fv(loc, v); else if (type === gl.FLOAT_VEC4) gl.uniform4fv(loc, v);
      else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(loc, false, v); }
  }
  tex(w, h, half, data = null, o = {}) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, data);
    const wrap = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); return t;
  }
  fbo(texs, depth) {
    const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    texs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, ...depth); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); f.rb = r; }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer'); return f;
  }
  quad(f, w, h) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.vaoQ); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  init() {
    const gl = this.gl, [W, H] = this.sim;
    this.black = this.tex(1, 1, false, new Uint8Array([0, 0, 0, 0]));
    this.P = { noise: this.prog(S.QUAD_VS, S.NOISE_FS), blur: this.prog(S.QUAD_VS, S.BLUR_FS), build: this.prog(S.QUAD_VS, S.BUILD_FS), sim: this.prog(S.QUAD_VS, S.SIM_FS), light: this.prog(S.QUAD_VS, S.LIGHT_FS), sky: this.prog(S.QUAD_VS, S.SKY_FS), main: this.prog(S.MAIN_VS, S.MAIN_FS), post: this.prog(S.QUAD_VS, S.POST_FS) };
    this.vaoQ = gl.createVertexArray(); gl.bindVertexArray(this.vaoQ); let b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // one grid: dense over the sand you can touch, stretched out to the horizon
    const nx = this.portrait ? 220 : 360, ny = this.portrait ? 340 : 280, v = new Float32Array((nx + 1) * (ny + 1) * 2), idx = new Uint32Array(nx * ny * 6); let k = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { v[k++] = i / nx * 2 - 1; v[k++] = j / ny * 2 - 1; } k = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; idx[k++] = a; idx[k++] = a + 1; idx[k++] = c; idx[k++] = a + 1; idx[k++] = c + 1; idx[k++] = c; }
    this.vaoG = gl.createVertexArray(); gl.bindVertexArray(this.vaoG); b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); this.nIdx = idx.length; gl.bindVertexArray(null);
    this.noise = this.tex(1024, 1024, false, null, { repeat: true, mip: true }); const nf = this.fbo([this.noise]); this.use(this.P.noise, {}); this.quad(nf, 1024, 1024); gl.bindTexture(gl.TEXTURE_2D, this.noise); gl.generateMipmap(gl.TEXTURE_2D);
    this.state = [0, 1].map(() => { const t = [this.tex(W, H, true), this.tex(W, H, true)]; return { t, f: this.fbo(t) }; }); this.cur = 0;
    for (const s of this.state) { gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.clearBufferfv(gl.COLOR, 0, [0, .5, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]); }
    const L = this.lightRes = this.sim.map(n => Math.round(n * (this.small ? .5 : .66))); this.lightT = this.tex(...L, false); this.lightF = this.fbo([this.lightT]);
    this.tmp = [0, 1, 2].map(() => { const t = this.tex(W, H, true); return { t, f: this.fbo([t]) }; });
    this.resize();
  }
  resize() {
    const gl = this.gl, c = this.canvas, cap = this.small ? 1.5 : 2; const d = Math.min(window.devicePixelRatio || 1, cap, Math.sqrt(4.4e6 / Math.max(1, c.clientWidth * c.clientHeight))) * this.scale;
    const w = Math.max(2, Math.round(c.clientWidth * d)), h = Math.max(2, Math.round(c.clientHeight * d)); if (this.w === w && this.h === h) return;
    this.w = c.width = w; this.h = c.height = h;
    if (this.sceneT) { gl.deleteTexture(this.sceneT); gl.deleteRenderbuffer(this.sceneF.rb); gl.deleteFramebuffer(this.sceneF); }
    this.sceneT = this.tex(w, h, true, null, { mip: true }); this.sceneF = this.fbo([this.sceneT], [w, h]);
  }

  // A plan is painted on a 2D canvas: red is dug, green is built up, blue is raked.
  build(canvas, { depth = 1.25, rim = 1.5, maxH = 3, rough = 1, small = .42, wide = 1.15, soft = 0, piles = [] } = {}) {
    const gl = this.gl, [W, H] = this.sim; const plan = this.upload(canvas, true);
    const blur = (src, sig, out) => { for (const [d, to, from] of [[[sig / this.patch[0], 0], this.tmp[2], src], [[0, sig / this.patch[1]], out, this.tmp[2].t]]) { this.use(this.P.blur, { uSrc: from, uDir: d, uSig: 1 }); this.quad(to.f, W, H); } };
    blur(plan, small, this.tmp[0]); blur(plan, wide, this.tmp[1]);
    const t = this.tex(W, H, true), f = this.fbo([t]);
    this.use(this.P.build, { uPlan: plan, uSmall: this.tmp[0].t, uWide: this.tmp[1].t, uNoise: this.noise, uPatch: this.patch, uDepth: depth, uRim: rim, uMaxH: maxH, uRough: rough, uSoftR: soft, uPile: new Float32Array([...piles.flat(), ...new Array(12).fill(0)].slice(0, 12)), uPileN: piles.length }); this.quad(f, W, H);
    gl.deleteTexture(plan); gl.deleteFramebuffer(f); return t;
  }
  upload(src, flip = false, mip = false) {
    const gl = this.gl, t = this.tex(1, 1, false, null, { mip }); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  // rgb albedo + height in cm, from a colour canvas and a Float32Array of heights
  objTex(canvas, height) {
    const gl = this.gl, w = canvas.width, h = canvas.height, px = canvas.getContext('2d').getImageData(0, 0, w, h).data, f = new Float32Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x), j = ((h - 1 - y) * w + x) * 4; f[j] = px[i * 4] / 255; f[j + 1] = px[i * 4 + 1] / 255; f[j + 2] = px[i * 4 + 2] / 255; f[j + 3] = height[i]; }
    const t = this.tex(1, 1, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, f); return t;
  }
  heightAt(x, y) {
    const gl = this.gl, a = new Float32Array(16), u = (x / this.patch[0] + .5) * this.sim[0] - .5, v = (y / this.patch[1] + .5) * this.sim[1] - .5, i = Math.floor(u), j = Math.floor(v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.state[this.cur].f); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(i, j, 2, 2, gl.RGBA, gl.FLOAT, a); return mix(mix(a[0], a[4], u - i), mix(a[8], a[12], u - i), v - j);
  }
  free(t) { if (t) this.gl.deleteTexture(t); }

  tideU() { const t = this.tide; return { uNoise: this.noise, uFront: t.front, uLobe: t.lobe, uPhase: t.phase, uTime: this.time, uBore: t.bore, uStretch: t.stretch, uFoam: t.foam }; }
  step(dt) {
    const gl = this.gl, a = this.state[this.cur], b = this.state[1 - this.cur], o = this.o, t = this.tide; const B = new Float32Array(16), Q = new Float32Array(16); const br = this.brushes.splice(0, 4), n = br.length;
    for (let i = 0; i < n; i++) { B.set(br[i].seg, i * 4); Q.set(br[i].par, i * 4); }
    this.use(this.P.sim, { ...this.tideU(), uS0: a.t[0], uS1: a.t[1], uTarget: this.target || this.black, uObj: o.hasObj ? this.obj : this.black, uPatch: this.patch, uPx: [1 / this.sim[0], 1 / this.sim[1]], uDt: dt, uEmerge: t.emerge, uSweep: t.sweep, uRefill: o.refill, uPig: o.pig, uHasObj: o.hasObj, uObjRect: o.objRect || [0, 0, 1, 1], uPress: o.press || [0, 0, 1, 0], uShakeT: o.shakeT || 0, uCanal: o.canal || 0, uBrush: B, uBrushP: Q, uBrushN: n });
    this.quad(b.f, ...this.sim); this.cur = 1 - this.cur;
  }
  camera() {
    const c = this.cam, dist = Math.hypot(...sub(c.tgt, c.eye)); const near = clamp(dist * .04, .004, 3), far = dist < 6 ? 400 : 30000;
    const V = lookAt(c.eye, c.tgt), P = persp(c.fov, this.w / this.h, near, far); this.VP = mul(P, V); this.IVP = inv(this.VP); this.dist = dist;
  }
  // Where a screen point lands on the sand.
  pick(x, y, z = 0) {
    const u = (px, py, pz) => { const m = this.IVP, v = [px, py, pz, 1], r = [0, 1, 2, 3].map(i => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2] + m[12 + i]); return r.slice(0, 3).map(q => q / r[3]); };
    const a = u(x * 2 - 1, 1 - y * 2, -1), b = u(x * 2 - 1, 1 - y * 2, .9), d = sub(b, a); if (d[2] > -1e-6) return null; const t = (z - a[2]) / d[2]; return t < 0 ? null : [a[0] + d[0] * t, a[1] + d[1] * t];
  }
  project(p) { const m = this.VP, r = [0, 1, 3].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]); return [r[0] / r[2] * .5 + .5, .5 - r[1] / r[2] * .5, r[2]]; }
  render() {
    const gl = this.gl, o = this.o, L = this.light, s = this.state[this.cur]; this.resize(); this.camera();
    this.use(this.P.light, { uS0: s.t[0], uPatch: this.patch, uSun: L.sun, uSoft: L.soft }); this.quad(this.lightF, ...this.lightRes);
    const sky = { uSun: L.sun, uSunCol: L.sunCol, uZen: L.zen, uHor: L.hor, uAmb: L.amb, uDeep: L.deep, uShal: L.shal, uNight: L.night, uCloud: .85 };
    this.use(this.P.sky, { ...sky, uIVP: this.IVP, uEye: this.cam.eye, uNoise: this.noise, uTime: this.time }); this.quad(this.sceneF, this.w, this.h);
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(this.vaoG);
    const c = this.cam, far = this.dist > 6; const gs = far ? [this.patch[0] * .5 / .78, this.patch[1] * .5 / .78] : [this.dist * 2.2, this.dist * 2.2];
    this.use(this.P.main, { ...sky, ...this.tideU(), uVP: this.VP, uEye: c.eye, uGridC: far ? [0, 0, 0] : [c.tgt[0], c.tgt[1], 0], uGridS: gs, uS0: s.t[0], uS1: s.t[1], uLight: this.lightT, uPatch: this.patch, uSwell: o.swell, uSea: o.sea,
      uPigTex: this.pig, uHasPig: this.pig ? 1 : 0, uPigRect: o.pigRect || [0, 0, 1, 1], uSift: o.sift, uObj: o.hasObj ? this.obj : this.black, uObjN: o.hasObj ? this.objM : this.black, uHasObj: o.hasObj, uObjRect: o.objRect || [0, 0, 1, 1], uMacro: o.macro, uPxCm: 2 * Math.tan(c.fov / 2) / this.h, uBird: this.bird, uTouch: [...this.touch, 0], uShake: o.shake || 0, uStar: o.star || [1e6, 1e6], uLock: o.lock || [0, 0, 1, 1], uFleck: o.flecks || ZERO, uFleckN: o.flecks ? o.fleckN : 0 });
    gl.drawElements(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_INT, 0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneT); gl.generateMipmap(gl.TEXTURE_2D);
    this.use(this.P.post, { uTex: this.sceneT, uRes: [this.w, this.h], uExp: L.exp, uFocus: c.focus || this.dist, uAper: c.aper, uTime: this.time, uShade: o.shade, uScrim: o.scrim, uSat: o.sat }); this.quad(null, this.w, this.h);
  }
}
export { clamp, mix, smooth };
