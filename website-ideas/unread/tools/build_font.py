"""letters.py -> unread.woff2 (and a still copy, unread-script.woff2), one variable font with 36 axes. Axis EEEE carries
only e and E, from Latin (0) to the script (1). Every frame of the morph is in the file."""
import sys, os, json
from fontTools.fontBuilder import FontBuilder
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphCoordinates
from fontTools.ttLib.tables import ttProgram
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from array import array
from pen import *; import letters as L
CAPS = 1.17                     # a capital is the same letter, written larger
STEPS = 9
EM = 2                          # font units per drawing unit, so a letter 900px tall still has smooth edges
TAG = lambda c: c.upper() * 4 if c.isalpha() else 'D' + c * 3
LOW = 'abcdefghijklmnopqrstuvwxyz'; FIG = '0123456789'

def strokes(spec, k=1.0):
    sk = []
    for s in spec.split(';'):
        s = s.strip()
        if s[0] == '@':
            j, u = s[1:].split(':'); P, a, w = sk[int(j)]; i = int(float(u) * (N - 1))
            t = np.linspace(-1, 1, N)[:, None] * 3
            sk.append((P[i] + t * [math.cos(a[i]), math.sin(a[i])], np.full(N, a[i]), np.full(N, w[i] * .85)))
        else:
            P, a, w = skeleton(s); sk.append((P * k, a, w * (1 + (k - 1) * .35)))
    return sk
ink = lambda sk: [sweep(*s) for s in sk]

def bearings(sk, lo, hi, target):
    """space by the white between letters, not by their extremes"""
    polys = ink(sk); a = np.concatenate(polys); x0, x1 = a[:, 0].min(), a[:, 0].max()
    ys = np.linspace(lo, hi, 26); l, r = [], []
    dense = np.concatenate([np.linspace(p, np.roll(p, -1, 0), 8).reshape(-1, 2) for p in polys])
    for y in ys:
        m = dense[np.abs(dense[:, 1] - y) < 14]
        l.append(min((m[:, 0].min() - x0) if len(m) else 150, 150)); r.append(min((x1 - m[:, 0].max()) if len(m) else 150, 150))
    f = lambda d: max(target - .55 * float(np.mean(d)), 6)
    return x0 - f(l), x1 + f(r)

def place(sk, lo, hi, target, fixed=None):
    a, b = bearings(sk, lo, hi, target)
    if fixed: m = (a + b) / 2; a, b = m - fixed / 2, m + fixed / 2
    return [(P - [a, 0], t, w) for P, t, w in sk], b - a

def ease(t): t = min(max(t, 0), 1); return t * t * t * (t * (t * 6 - 15) + 10)
def frame(A, B, t):
    n = len(A); lag = .14 if n > 1 else 0; span = 1 - lag * (n - 1)
    return [blend(a, b, ease((t - lag * i) / span)) for i, (a, b) in enumerate(zip(A, B))]
def contour(p):
    m = (p[-1:] + p[:1]) / 2                    # one real point, the rest implied
    return np.r_[m, p], [1] + [0] * len(p)
def points(sk):
    c = [contour(p) for p in ink(sk)]; return np.concatenate([a for a, _ in c]) * EM,sum((f for _, f in c), []), [len(a) for a, _ in c]
def glyph(pts, flags, sizes):
    g = Glyph(); g.numberOfContours = len(sizes); g.coordinates = GlyphCoordinates([tuple(p) for p in pts.round().astype(int).tolist()])
    g.flags = array('B', flags); g.flags[0] |= 0x40
    g.endPtsOfContours = [int(e) for e in np.cumsum(sizes) - 1]; g.program = ttProgram.Program(); g.program.fromBytecode(b''); return g

order, cmap, glyf, hmtx, gvar, info = ['.notdef', 'space'], {32: 'space', 0xa0: 'space'}, {}, {'.notdef': (400 * EM, 0), 'space': (235 * EM, 0)}, {}, {}
still = {}; empty = Glyph(); empty.numberOfContours = 0; glyf['.notdef'] = empty; glyf['space'] = empty
def add(ch, name, A, wa, B=None, wb=None):
    order.append(name); cmap[ord(ch)] = name
    p0, fl, sz = points(A); base = p0.round(); glyf[name] = glyph(p0, fl, sz); hmtx[name] = (round(wa) * EM, int(base[:, 0].min()))
    if B is None: info[ch] = (round(wa), round(wa)); return
    var = []; tag = TAG(ch)
    for k in range(1, STEPS + 1):
        t = k / STEPS; p, _, _ = points(frame(A, B, t)); d = (p - base).round().astype(int)
        w = round((round(wb) - round(wa)) * EM * ease(t))
        r = ((k - 1) / STEPS, t, 1.0 if k == STEPS else (k + 1) / STEPS)
        var.append(TupleVariation({tag: r}, [tuple(x) for x in d.tolist()] + [(0, 0), (w, 0), (0, 0), (0, 0)]))
    gvar[name] = var; info[ch] = (round(wa), round(wb))
    q, fl, sz = points(B); still[name] = (glyph(q, fl, sz), round(wb) * EM, int(q[:, 0].round().min()))
for c in LOW + LOW.upper():
    up = c.isupper(); A, B = strokes(L.LATIN[c]), strokes(L.SCRIPT[c.lower()], CAPS if up else 1)
    n = max(len(A), len(B))
    for spec, S in ((L.LATIN[c], A), (L.SCRIPT[c.lower()], B)):
        while len(S) < n: S.append(strokes(spec + ' ; @0:.5')[-1])
    A, wa = place(A, 0, 690 if up else 500, 92 if up else 86); B, wb = place(B, 0, 500 * (CAPS if up else 1), 88)
    add(c, c if not up else c, A, wa, B, wb)
for c in FIG:                                   # figures share one width and one middle
    A, wa = place(strokes(L.LATIN[c]), 0, 690, 0, 540)
    B = [(P + [76, 0], a, w) for P, a, w in strokes(L.SCRIPT[c])]; add(c, 'fig' + c, A, wa, B, 566)
for i, (c, s) in enumerate(L.PUNCT.items()):
    A, wa = place(strokes(s), -120, 700, 70)
    if c in ',;': A = [(P + [26, 0], a, w) for P, a, w in A]; wa += 26
    add(c, 'p%d' % i, A, wa)
cmap[0x27] = cmap[0x2019]; cmap[0x2018] = cmap[0x2019]
info[' '] = info['\u00a0'] = (235, 235)
def font(path, family, script):
    fb = FontBuilder(1000 * EM, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap)
    fb.setupGlyf({**glyf, **{n: g for n, (g, _, _) in still.items()}} if script else glyf)
    fb.setupHorizontalMetrics({**hmtx, **{n: (w, l) for n, (_, w, l) in still.items()}} if script else hmtx)
    fb.setupHorizontalHeader(ascent=930 * EM, descent=-290 * EM); fb.setupNameTable(dict(familyName=family, styleName='Regular'))
    fb.setupOS2(sTypoAscender=930 * EM, sTypoDescender=-290 * EM, sTypoLineGap=0, usWinAscent=1000 * EM, usWinDescent=330 * EM, sxHeight=500 * EM, sCapHeight=690 * EM, fsType=0); fb.setupPost()
    if not script: fb.setupFvar([(TAG(c), 0, 0, 1, c) for c in LOW + FIG], []); fb.setupGvar(gvar)
    fb.font.flavor = 'woff2'; fb.save(path); print(path, os.path.getsize(path), 'bytes', len(order), 'glyphs')
if __name__ == '__main__':
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
    font(os.path.join(here, 'unread.woff2'), 'Unread', False); font(os.path.join(here, 'unread-script.woff2'), 'Unread Script', True)
    open(os.path.join(here, 'metrics.js'), 'w').write('// advance widths per letter, [Latin, script], from tools/build_font.py\nwindow.UNREAD_WIDTHS = ' + json.dumps(info, ensure_ascii=False, separators=(',', ':')) + ';\n')
