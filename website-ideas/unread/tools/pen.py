"""The pen: Hobby splines for skeletons, a broad nib swept along them, and
stroke blending that bends a stroke instead of shrinking it.

A stroke is written as points: "x,y>dir*pressure/" where >dir (degrees),
*pressure and a trailing / (corner) are optional."""
import numpy as np, re, math

N = 30          # samples per stroke
NIB = dict(a=56, b=22, phi=33, q=1.5)

def parse(s):
    out = []
    for tok in s.split():
        m = re.fullmatch(r'(-?[\d.]+),(-?[\d.]+)(?:>(-?[\d.]+))?(?:\*([\d.]+))?(/)?', tok)
        assert m, tok
        x, y, d, w, c = m.groups()
        out.append((float(x), float(y), None if d is None else math.radians(float(d)), 1.0 if w is None else float(w), bool(c)))
    return out

def _hobby(P, d0, d1):
    """Bezier segments through P with optional end directions."""
    n = len(P) - 1
    P = np.array(P, float); D = np.diff(P, axis=0)
    d = np.hypot(*D.T); th = np.arctan2(D[:, 1], D[:, 0])
    wrap = lambda a: (a + math.pi) % (2 * math.pi) - math.pi
    psi = np.zeros(n + 1)
    for i in range(1, n): psi[i] = wrap(th[i] - th[i - 1])
    A = np.zeros((n + 1, n + 1)); b = np.zeros(n + 1)
    if d0 is not None: A[0, 0] = 1; b[0] = wrap(d0 - th[0])
    else: A[0, 0] = 1; A[0, 1] = 1; b[0] = -psi[1] if n > 1 else 0
    for i in range(1, n):
        A[i, i - 1] = 1 / d[i - 1]; A[i, i] = 2 / d[i - 1] + 2 / d[i]; A[i, i + 1] = 1 / d[i]
        b[i] = -(2 * psi[i] / d[i - 1] + (psi[i + 1] / d[i] if i + 1 < n else 0))
    if d1 is not None: A[n, n] = 1; b[n] = wrap(d1 - th[n - 1])
    else: A[n, n] = 1; A[n, n - 1] = 1
    if n == 1 and d0 is None and d1 is None: t = np.zeros(2)
    else: t = np.linalg.solve(A, b)
    segs = []
    f = lambda a, c: (2 + math.sqrt(2) * (math.sin(a) - math.sin(c) / 16) * (math.sin(c) - math.sin(a) / 16) * (math.cos(a) - math.cos(c))) / (3 * (1 + .5 * (math.sqrt(5) - 1) * math.cos(a) + .5 * (3 - math.sqrt(5)) * math.cos(c)))
    for i in range(n):
        a = t[i]; c = -(psi[i + 1] + t[i + 1]) if i + 1 < n else -t[n]
        r, s = f(a, c), f(c, a)
        p0, p1 = P[i], P[i + 1]
        segs.append((p0, p0 + r * d[i] * np.array([math.cos(th[i] + a), math.sin(th[i] + a)]),
                     p1 - s * d[i] * np.array([math.cos(th[i] - c), math.sin(th[i] - c)]), p1))
    return segs

def skeleton(s, n=N):
    """-> (n,2) points evenly spaced by length, (n,) tangent angles, (n,) pressure"""
    K = parse(s); dense = []; prs = []
    i = 0
    while i < len(K) - 1:
        j = i + 1
        while j < len(K) - 1 and K[j][2] is None and not K[j][4]: j += 1
        run = K[i:j + 1]
        d0 = None if (run[0][4] and i) else run[0][2]
        d1 = None if run[-1][4] else run[-1][2]
        for k, (p0, c0, c1, p1) in enumerate(_hobby([(q[0], q[1]) for q in run], d0, d1)):
            for u in np.linspace(0, 1, 60, endpoint=False):
                v = 1 - u
                dense.append(v**3 * p0 + 3 * v * v * u * c0 + 3 * v * u * u * c1 + u**3 * p1)
                prs.append(run[k][3] * v + run[k + 1][3] * u)
        i = j
    dense.append(np.array(K[-1][:2])); prs.append(K[-1][3])
    X = np.array(dense); W = np.array(prs)
    L = np.r_[0, np.cumsum(np.hypot(*np.diff(X, axis=0).T))]
    u = np.linspace(0, L[-1], n)
    P = np.c_[np.interp(u, L, X[:, 0]), np.interp(u, L, X[:, 1])]
    e = L[-1] / n * .22
    A = np.c_[np.interp(u - e, L, X[:, 0]), np.interp(u - e, L, X[:, 1])]
    B = np.c_[np.interp(u + e, L, X[:, 0]), np.interp(u + e, L, X[:, 1])]
    T = B - A
    return P, np.unwrap(np.arctan2(T[:, 1], T[:, 0])), np.interp(u, L, W)

def nib_support(nx, ny, nib):
    c, s = math.cos(math.radians(nib['phi'])), math.sin(math.radians(nib['phi']))
    a, b, q = nib['a'], nib['b'], nib['q']
    u, v = c * nx + s * ny, -s * nx + c * ny
    A, B = np.abs(a * u) + 1e-9, np.abs(b * v) + 1e-9
    h = (A**q + B**q)**(1 / q - 1)
    gu, gv = h * A**(q - 1) * a * np.sign(u), h * B**(q - 1) * b * np.sign(v)
    return c * gu - s * gv, s * gu + c * gv

CAP = 6
def sweep(P, th, W, nib=NIB):
    """closed outline (always the same winding) of the nib dragged along P"""
    def side(p, a, w):
        x, y = nib_support(np.cos(a), np.sin(a), nib)
        return np.c_[p[:, 0] + x * w, p[:, 1] + y * w]
    h = math.pi / 2
    k = np.arange(1, CAP + 1) / (CAP + 1)
    left = side(P, th + h, W)
    end = side(np.repeat(P[-1:], CAP, 0), th[-1] + h - k * math.pi, W[-1])
    right = side(P[::-1], th[::-1] - h, W[::-1])
    start = side(np.repeat(P[:1], CAP, 0), th[0] - h - k * math.pi, W[0])
    return np.r_[left, end, right, start]

def blend(A, B, t):
    """bend stroke A into B: angles, length and centre each travel on their own"""
    (P, a, w), (Q, b, v) = A, B
    b = b + 2 * math.pi * np.round((a.mean() - b.mean()) / (2 * math.pi))
    lp, lq = np.hypot(*np.diff(P, axis=0).T), np.hypot(*np.diff(Q, axis=0).T)
    cp, cq = np.diff(P, axis=0), np.diff(Q, axis=0)
    ap, aq = np.unwrap(np.arctan2(cp[:, 1], cp[:, 0])), np.unwrap(np.arctan2(cq[:, 1], cq[:, 0]))
    aq = aq + 2 * math.pi * np.round((ap.mean() - aq.mean()) / (2 * math.pi))
    g, l = ap + (aq - ap) * t, lp + (lq - lp) * t
    X = np.r_[[[0, 0]], np.cumsum(np.c_[l * np.cos(g), l * np.sin(g)], 0)]
    c = P.mean(0) + (Q.mean(0) - P.mean(0)) * t
    return X - X.mean(0) + c, a + (b - a) * t, w + (v - w) * t
