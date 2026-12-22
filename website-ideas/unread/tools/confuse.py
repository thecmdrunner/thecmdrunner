"""Which two shapes in the script look most alike, and does any look like a Latin letter?
Blurred bitmaps, slid over each other, best overlap wins. 1 = identical."""
import sys, os, itertools, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
from build_font import *
def bmp(sk):
    P = np.concatenate(ink(sk)); cx = (P[:, 0].min() + P[:, 0].max()) / 2
    im = Image.new('L', (100, 120))
    for poly in ink(sk):
        t = Image.new('L', im.size); ImageDraw.Draw(t).polygon([((x - cx) * .1 + 50, 90 - y * .1) for x, y in poly], fill=255); im.paste(255, mask=t)
    a = gaussian_filter(np.asarray(im, float), 2.6); return a / np.linalg.norm(a)
def sim(a, b): return max(float((np.roll(np.roll(a, dx, 1), dy, 0) * b).sum()) for dx in range(-9, 10, 3) for dy in (-6, -3, 0, 3, 6))
new = {c: bmp(strokes(L.SCRIPT[c])) for c in LOW + FIG}; lat = {c: bmp(strokes(L.LATIN[c])) for c in LOW + LOW.upper() + FIG}
if __name__ == '__main__':
    top = lambda r, k: ' '.join('%s%s=%.2f' % (a, b, s) for s, a, b in sorted(r, reverse=True)[:k])
    print('script/script', top([(sim(new[a], new[b]), a, b) for a, b in itertools.combinations(LOW, 2)], 14))
    print('figures      ', top([(sim(new[a], new[b]), a, b) for a, b in itertools.combinations(FIG, 2)], 6))
    print('fig/letter   ', top([(sim(new[a], new[b]), a, b) for a in FIG for b in LOW], 6))
    print('script/Latin ', top([(sim(new[a], lat[b]), a, b) for a in LOW + FIG for b in lat], 16))
    print('Latin/Latin  ', top([(sim(lat[a], lat[b]), a, b) for a, b in itertools.combinations(LOW, 2)], 12))
