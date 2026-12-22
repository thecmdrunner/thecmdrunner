// Turns words into a picture 17 threads tall. Time runs along the grid of sixteenth notes:
// a wide letter lasts two or three sixteenths, an i or an l lasts one.
// compose.py uses the pictures this file exports. The page uses it live for the clock,
// the day count and whatever a visitor writes.
export const ROWS = 17, COLS_PER_16TH = 16;
export const FONT = '700 {}px "Sofia Sans Extra Condensed", "Barlow Condensed", "Arial Narrow", sans-serif';
const NARROW = "iIl.,:;'’!|", WIDE = "mwMW@", BASE = 4, CAP = 12.4;

export const sixteenths = ch => ch === " " ? 1 : WIDE.includes(ch) ? 3 : NARROW.includes(ch) ? 1 : 2;
export const wordLength = text => [...text].reduce((n, c) => n + sixteenths(c), 0);

const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

// returns {cols, rows, data} with row 0 at the bottom, values 0..255
export function wordPicture(text, font = FONT) {
  const S = 12, up = 8, n = wordLength(text), cols = n * COLS_PER_16TH;
  const big = canvas(cols * up, ROWS * S), g = big.getContext("2d", { willReadFrequently: true });
  const probe = 200; g.font = font.replace("{}", probe);
  const capPx = g.measureText("H").actualBoundingBoxAscent / probe;
  const size = CAP * S / capPx;
  g.font = font.replace("{}", size); g.fillStyle = "#fff"; g.textBaseline = "alphabetic";
  let x = 0;
  for (const ch of text) {
    const w16 = sixteenths(ch), cell = w16 * COLS_PER_16TH * up;
    if (ch !== " ") {
      const m = g.measureText(ch), l = -m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, inkW = r - l;
      const target = Math.min(cell * (w16 === 1 ? .5 : .78), inkW * 2.2), sx = target / inkW;
      g.save(); g.translate(x + (w16 === 1 ? cell * .2 : cell * .08), (ROWS - BASE) * S); g.scale(sx, 1);
      g.fillText(ch, -l, 0); g.restore();
    }
    x += cell;
  }
  return reduce(big, cols, ROWS);
}

// one tall letter per beat, for the name
export function tallPicture(text, rows, font = FONT) {
  const S = 6, up = 4, cols = text.length * 4 * COLS_PER_16TH, big = canvas(cols * up, rows * S), g = big.getContext("2d");
  const cell = 4 * COLS_PER_16TH * up;
  g.font = font.replace("{}", 400);
  [...text].forEach((ch, i) => {
    const m = g.measureText(ch), l = -m.actualBoundingBoxLeft, w = m.actualBoundingBoxRight - l;
    g.save(); g.translate(i * cell + cell * .04, big.height); g.scale(cell * .84 / w, big.height / m.actualBoundingBoxAscent);
    g.fillText(ch, -l, 0); g.restore();
  });
  return reduce(big, cols, rows);
}

export function reduce(src, cols, rows) {
  const g = src.getContext("2d", { willReadFrequently: true }), px = g.getImageData(0, 0, src.width, src.height).data;
  const kx = src.width / cols, ky = src.height / rows, data = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let sum = 0, n = 0;
    for (let y = Math.floor(r * ky); y < (r + 1) * ky; y += 2) for (let x = Math.floor(c * kx); x < (c + 1) * kx; x++) { sum += px[(y * src.width + x) * 4 + 3]; n++; }
    data[(rows - 1 - r) * cols + c] = sum / n;
  }
  return { cols, rows, data };
}
