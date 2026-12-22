// Draws the analysis as cloth: one horizontal thread per frequency band, as thick as that band is loud right now.
import { THREADS, RATE, BLOCK, FULL_DB, FLOOR_DB, TOP_DB } from "./analysis.js";
const W = 2048, HUSH_DB = 40, ROWS = THREADS + 1;              // the extra row says how quiet each column is
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
out vec4 o;
uniform sampler2DArray tape; uniform vec2 size; uniform float dpr, scroll, pps, base, pitch, head, clock, shake, reveal, layers, live;
const float THREADS = ${THREADS}., RATE = ${RATE};
const vec3 GROUND = vec3(.929,.690,.165), DEEP = vec3(.063,.137,.118), LEAF = vec3(.035,.251,.196), LAC = vec3(.604,.055,.204), NOW = vec3(.80,.055,.10);
float at(float i, int c){
  if (c < 0 || i < 0. || i >= THREADS) return 0.;
  if (live > .5) c = c % int(layers * ${W}.); else if (float(c) >= layers * ${W}.) return 0.;
  return texelFetch(tape, ivec3(c % ${W}, int(i), c / ${W}), 0).r;
}
float hush = 0.;                                                              // dB added when the track is almost silent
float loud(float i, float col){
  float c = floor(col), f = col - c, v = mix(at(i,int(c)), at(i,int(c)+1), f);
  if (v < .012) return 0.;
  float db = mix(${FLOOR_DB.toFixed(1)}, ${TOP_DB.toFixed(1)}, v) + hush;
  return pow(clamp((db - ${FULL_DB.toFixed(1)}) / 30. + 1., 0., 1.), 1.4) * smoothstep(0., .5, (reveal - col) / RATE);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
vec3 dye(float i){ return i < 48. ? mix(LAC, LEAF, smoothstep(40., 52., i)) : mix(LEAF, DEEP, smoothstep(92., 104., i)); }
bool stave(float i){ int s = int(mod(i - 28., 48.)); return s == 0 || s == 4 || s == 8 || s == 14 || s == 18 || s == 24 || s == 28 || s == 32 || s == 38 || s == 42; }
void main(){
  vec2 px = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr;
  // the cloth turns over a beam at each side
  float edge = min(64., size.x * .06), side = px.x < edge ? -1. : px.x > size.x - edge ? 1. : 0., turn = 1., x = px.x;
  if (side != 0.) { float u = side < 0. ? (edge - px.x) / edge : (px.x - size.x + edge) / edge; u = min(u, .995); turn = sqrt(1. - u * u); x = (side < 0. ? edge : size.x - edge) + side * edge * asin(u); }
  float t = scroll + x / pps, col = t * RATE, near = exp(-pow((x - head) / (size.x < 760. ? 19. : 30.), 2.)) * step(-50., head);
  float th = (base - px.y) / pitch, i = floor(th);
  // ground: a plain weave, lit from the upper left, with slow folds that move with the tape
  vec2 w = vec2((scroll * pps + x) / 3.2, px.y / 3.2);
  float over = mod(floor(w.x) + floor(w.y), 2.), fx = abs(fract(w.x) - .5), fy = abs(fract(w.y) - .5);
  float grain = mix(fx, fy, over);
  float fold = sin(t * 1.1 + px.y * .0032) * .5 + sin(t * .43 - px.y * .0051 + 2.) * .5;
  vec3 c = GROUND * (1.02 - .10 * grain + .022 * fold + .02 * (hash(floor(w)) - .5));
  c *= mix(vec3(1.03), vec3(.97,.93,.80), smoothstep(.1, 1., px.y / size.y));
  float n = near * shake;
  if (live < .5) hush = ${HUSH_DB.toFixed(1)} * texelFetch(tape, ivec3(int(max(col,0.)) % ${W}, ${THREADS}, clamp(int(col) / ${W}, 0, int(layers) - 1)), 0).r;
  if (th > -1. && th < THREADS + 1.) {
    float a = loud(i, col);
    float dy = fract(th) - .5;
    if (n > .01 && a > .02) dy += .34 * n * a * sin(x * .11 + i * 2.4) * sin(clock * (38. + mod(i * 7., 13.)));
    if (stave(i) && a < .3) c *= 1. - .085 * smoothstep(.5, 0., abs(dy) * pitch);
    float up = loud(i + 1., col - .018 * RATE);                               // shadow of the thread above
    float sh = up * smoothstep(1., .35, (1. - fract(th)) + (1. - up) * .7) + a * .55 * smoothstep(.5, .0, abs(dy + .2));
    c *= 1. - .30 * clamp(sh, 0., 1.) * step(.05, up + a);
    float h = .5 * min(1.04 * a, 1.), cover = clamp((h - abs(dy)) * pitch * dpr + .5, 0., 1.) * smoothstep(.015, .07, a);
    float q = clamp(dy / max(h, .05), -1., 1.);
    float twist = .5 + .5 * sin(((scroll * pps + x) * .9 + q * 2.6) * 1.55);
    vec3 d = dye(i);
    d = d * (.80 + .20 * twist) + vec3(.20,.19,.14) * pow(max(0., 1. - abs(q - .38) * 1.9), 2.) * (.55 + .45 * twist);
    d = mix(d, NOW * (.85 + .3 * twist), clamp(near * 1.5 * a, 0., 1.));
    c = mix(c, d, cover);
  }
  float line = head > -40. ? smoothstep(.9 , .4, abs(x - head)) * step(px.y, base + 8.) * step(base - THREADS * pitch - 8., px.y) : 0.;
  c = mix(c, DEEP, line * .75);
  c *= mix(vec3(.62,.40,.22), vec3(1.), pow(turn, .75));
  o = vec4(c, 1.);
}`;

export class Cloth {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
    if (!gl) throw new Error("no webgl2");
    this.canvas = canvas; this.scale = 1;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(p, "p"), 2, gl.FLOAT, false, 0, 0);
    this.u = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(p, k) });
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  }
  tape(seconds) {                                             // room for the whole track
    const gl = this.gl, layers = Math.ceil(seconds * RATE / W), tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8, W, ROWS, layers);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.NEAREST);
    return { tex, layers };
  }
  write(tape, column, cols, data) {                           // data is column-major, the texture is row-major
    const gl = this.gl, t = new Uint8Array(cols * ROWS);
    for (let c = 0; c < cols; c++) { let peak = 0; for (let k = 0; k < THREADS; k++) peak = Math.max(peak, t[k * cols + c] = data[c * THREADS + k]); t[THREADS * cols + c] = 255 * Math.min(1, Math.max(0, (FULL_DB - 35 - FLOOR_DB - peak / 255 * (TOP_DB - FLOOR_DB)) / 7)); }
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tape.tex);
    const layer = Math.floor(column / W) % tape.layers;
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, column % W, 0, layer, cols, ROWS, 1, gl.RED, gl.UNSIGNED_BYTE, t);
  }
  draw(tape, v) {
    const { gl, u, canvas } = this, dpr = v.dpr * this.scale, w = Math.round(v.w * dpr), h = Math.round(v.h * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tape.tex);
    gl.uniform2f(u.size, v.w, v.h); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.layers, tape.layers); gl.uniform1f(u.live, v.live ? 1 : 0);
    for (const k of ["scroll", "pps", "base", "pitch", "head", "clock", "shake", "reveal"]) gl.uniform1f(u[k], v[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
