"""Decides which letter changes where, from the copy in index.html.

The reader model: a letter seen n times in its new form is recalled with
probability 1 - 0.65^n, and always while it is still in the same line.
Whatever is not recalled is a blank, and a blank is guessed from every English word that fits, weighted by how common it is. The
reader solves the easiest word in the line first, and that teaches the letter
for the rest. A line scores as its hardest forced leap. Names are never
guessable, so they need recall alone. The model ignores sentence sense, the
morph itself and the touch-to-peek help, so real reading is easier than this.

  curriculum.py            score what the page says now
  curriculum.py --solve    search for a better order and write it to the page"""
import re, sys, os, math, random, html, functools, itertools
from collections import defaultdict, Counter
HERE = os.path.dirname(os.path.abspath(__file__)); PAGE = os.path.join(HERE, '..', 'index.html')
WORDS = os.environ.get('WORDS', 'count_1w.txt')          # norvig.com/ngrams/count_1w.txt
NAMES = set('pranav bengaluru chatgpt slidesgpt claude gpt namma mirzapur emvie copverse mma smarties remotion proxmox hetzner fedora raspberry vcpu gb ram pc mau ai s3 pi macbook iphone ipad youtube sovereign'.split()) - {'raspberry', 'youtube', 'claude'}
CONTR = {"it's": 4e8, "i've": 2e8, "i'm": 4e8, "i'd": 1e8, "hasn't": 3e7, "haven't": 5e7}
MOODS = ["so I’m either asleep or shouldn’t be awake.", "probably starting the day with coffee.", "probably at my desk shipping something.", "winding down or still at the keyboard."]

def beats():
    src = open(PAGE).read(); out = []
    for m in re.finditer(r'<(p|h1|h2|h3) class="line b"([^>]*)>(.*?)</\1>', src, re.S):
        t = html.unescape(re.sub(r'<[^>]+>', '', m[3])).replace('’', "'")
        learn = re.search(r'data-learn="(\w+)"', m[2]); out.append((t, learn[1] if learn else ''))
    return src, out
tok = lambda t: [w.strip("'").lower() for w in re.findall(r"[A-Za-z']+", t) if w.strip("'")]

def vocab():
    ok = {w.strip().lower() for w in open('/usr/share/dict/american-english') if "'" not in w}
    V = defaultdict(list)
    for l in open(WORDS):
        w, n = l.split('\t')
        if (w in ok and len(w) > 1) or w in 'ai': V[len(w)].append((w, float(n)))
        if len(V[8]) > 9000: break
    for w, n in CONTR.items(): V[len(w)].append((w, n))
    return V
V = None
@functools.lru_cache(None)
def guess(w, blank):
    """chance of reading w when the letters in `blank` are unknown shapes"""
    if not blank: return 1.0
    if w in NAMES: return 0.0
    tot = hit = 0.0
    for c, n in V[len(w)]:
        m = {}
        for a, b in zip(w, c):
            if a in blank:
                if m.setdefault(a, b) != b: break
            elif a != b: break
        else:
            if len(set(m.values())) == len(m): tot += n; hit += n if c == w else 0
    if w not in {c for c, _ in V[len(w)]}: tot += 1e6; hit = 1e6
    return hit / tot if tot else 0.0
def read(w, seen, script, here=()):
    weak = [(l, 1 - .65 ** seen[l]) for l in set(w) if l in script and seen[l] < 8 and l not in here]
    if not weak: return 1.0
    p = 0.0
    for mask in itertools.product((0, 1), repeat=len(weak)):
        q = 1.0; bl = []
        for (l, r), k in zip(weak, mask): q *= r if k else 1 - r; bl += [] if k else [l]
        if q > 1e-4: p += q * guess(w, frozenset(bl))
    return p
def score(B, learn):
    seen, script, out = Counter(), set(), []
    for words, new in zip(B, learn):
        script |= set(new); todo = list(words); leaps = []; here = set()
        while todo:
            ps = [(read(w, seen, script, here), w) for w in todo]; p, w = max(ps, key=lambda t: t[0])
            if p < 1: leaps.append((p, w))
            here |= set(w) & script; todo.remove(w)
        for w in words:
            for l in set(w) & script: seen[l] += 1
        out.append(min(leaps) if leaps else (1.0, ''))
    return out, script, seen
def share(B, learn):
    s, r = set(), []
    for w, n in zip(B, learn): s |= set(n); t = ''.join(w); r.append(sum(c in s for c in t) / max(len(t), 1))
    return r

def solve(B, still, now, ends, rounds=9000, seed=1):
    """still: the words of each line that never vary. Line `now` is
    the clock, which ends four ways depending on the hour; all of `ends` must be readable"""
    rnd = random.Random(seed); ps = next(i for i, w in enumerate(B) if w[0] == 'prod')
    where = {l: [i for i in range(1, ps) if any(l in w for w in still[i])] for l in 'abcdefghijklmnopqrstuvwyz'}
    where['x'] = [i for i, w in enumerate(B) if i > ps and 'next' in w]          # the last letter to arrive
    at = {l: rnd.choice(w) for l, w in where.items()}
    want = [min(1, 1 - max(0, 1 - i / (ps - 5)) ** 1.6) if i else 0 for i in range(len(B))]
    def cost(at):
        L = [''] * len(B)
        for l, i in at.items(): L[i] += l
        sc, _, seen = score(B, L); s = [p for p, _ in sc] + [score(B[:now] + [e], L)[0][-1][0] for e in ends]; lo = sorted(s)[:8]
        crowd = sum(max(0, len(x) - 2) ** 2 for x in L)
        thin = sum(.75 ** seen[l] for l in at if l not in 'xqjz')                # letters nobody got to practise
        drift = sum((a - b) ** 2 for a, b in zip(share(B, L), want)) / len(B)
        return -8 * min(lo[0], .75) - 3 * sum(min(x, .9) for x in lo) / 8 + 4 * crowd + .5 * thin + 14 * drift, L
    c, L = cost(at); best = (c, L)
    for k in range(rounds):
        T = .6 * (1 - k / rounds) ** 2 + .002; n = dict(at); l = rnd.choice(list(at)); n[l] = rnd.choice(where[l])
        if rnd.random() < .3: m = rnd.choice(list(at)); n[m] = rnd.choice(where[m])
        d, M = cost(n)
        if d < c or rnd.random() < math.exp((c - d) / T): at, c = n, d
        if d < best[0]: best = (d, M)
    return best
def write(L):
    src = open(PAGE).read(); it = iter(L)          # the page may have moved on while we searched
    def f(m):
        a = re.sub(r' data-learn="\w+"', '', m[2]); n = next(it)
        return f'<{m[1]} class="line b"{a}' + (f' data-learn="{n}"' if n else '') + '>'
    open(PAGE, 'w').write(re.sub(r'<(p|h1|h2|h3) class="line b"([^>]*)>', f, src))

if __name__ == '__main__':
    V = vocab(); src, raw = beats(); B = [tok(t) for t, _ in raw]; L = [n for _, n in raw]
    if '--solve' in sys.argv:
        from multiprocessing import Pool
        now = next(i for i, (t, _) in enumerate(raw) if 'right now' in t)
        ends = [tok(raw[now][0].split('right now,')[0] + 'right now ' + m.replace('’', "'")) for m in MOODS]
        with Pool(6) as p: still = [tok(t.split('right now,')[0]) for t, _ in raw]; r = p.starmap(solve, [(B, still, now, ends, 9000, s) for s in range(6)])
        print('costs', ' '.join('%.3f' % c for c, _ in r)); L = min(r)[1]; write(L)
    sc, script, seen = score(B, L); sh = share(B, L)
    for (t, _), n, (p, w), h in zip(raw, L, sc, sh): print('%4.2f %-10s %-3s %3d%%  %s' % (p, w, n, h * 100, t[:74]))
    print('seen by the end:', ' '.join(f'{l}{n}' for l, n in sorted(seen.items(), key=lambda t: t[1])))
    print('floor %.2f' % min(p for p, _ in sc), '| words', sum(map(len, B)), '| not taught:', ''.join(sorted(set('abcdefghijklmnopqrstuvwxyz') - script)) or 'none')
    base = next(i for i, (t, _) in enumerate(raw) if 'right now' in t)
    for m in MOODS:
        X = list(B); X[base] = tok(re.sub(r'right now,.*', 'right now, ' + m.replace('’', "'"), raw[base][0])); s, _, _ = score(X, L)
        print('  mood floor %.2f  line %.2f %s  %s' % (min(p for p, _ in s), *s[base], m))
