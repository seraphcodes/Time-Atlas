"""A small sculpting tool: bodies, drapery and statues as solid distance fields,
turned into light meshes with carved normals and baked hollows (ambient shade).
Everything here is modelled by us from published measurements and descriptions;
no scan, photo or outside model is used.  Units: metres, y up, z forward."""
import numpy as np, pyfqmr
from skimage import measure

V = lambda *a: np.array(a, dtype=np.float32)
def norm(v): v = np.asarray(v, np.float32); return v / (np.linalg.norm(v) + 1e-9)
def frame(axis, side=(1, 0, 0)):
    y = norm(axis); x = np.asarray(side, np.float32); x = x - y * x.dot(y)
    if np.linalg.norm(x) < 1e-3: x = V(0, 0, 1) - y * y[2]
    x = norm(x); return np.stack([x, y, np.cross(x, y)])

def hashn(i): return np.modf(np.abs(np.sin(i * 127.1 + 3.7) * 43758.5453))[0]
def wave(t):  # folds: broad hollows, narrow ridges
    s = 0.5 + 0.5 * np.cos(t); return s ** 1.7

class Field:
    """prims are functions on a sub-box of the grid; each carries a role."""
    def __init__(self, lo, hi, res):
        self.lo = np.asarray(lo, np.float32) - 3 * res; self.res = res
        self.n = np.ceil((np.asarray(hi, np.float32) + 3 * res - self.lo) / res).astype(int) + 1
        self.D = np.full(self.n, 9.0, np.float32); self.H = np.full(self.n, 9.0, np.float32); self.L = np.zeros(self.n, np.uint8)
    def add(self, prim):
        lo, hi, fn, k, role, op = prim
        m = max(k, 0.0) + 3.5 * self.res
        a = np.clip(np.floor((lo - m - self.lo) / self.res).astype(int), 0, self.n); b = np.clip(np.ceil((hi + m - self.lo) / self.res).astype(int) + 1, 0, self.n)
        if (b <= a).any(): return
        s = tuple(slice(a[i], b[i]) for i in range(3))
        x, y, z = [self.lo[i] + self.res * np.arange(a[i], b[i], dtype=np.float32) for i in range(3)]
        X, Y, Z = np.meshgrid(x, y, z, indexing='ij', sparse=False)
        d = fn(X, Y, Z).astype(np.float32); D = self.D[s]
        if op == 'cut':
            if k > 0: h = np.clip(0.5 - 0.5 * (D + d) / k, 0, 1); self.D[s] = D * (1 - h) - d * h + k * h * (1 - h)
            else: self.D[s] = np.maximum(D, -d)
            return
        if k > 0: h = np.clip(0.5 + 0.5 * (D - d) / k, 0, 1); self.D[s] = D * (1 - h) + d * h - k * h * (1 - h)
        else: self.D[s] = np.minimum(D, d)
        w = d < self.H[s]; self.H[s] = np.where(w, d, self.H[s]); self.L[s] = np.where(w, role, self.L[s])
    def sample(self, A, P):
        q = np.clip((P - self.lo) / self.res, 0, self.n - 1.001); i = q.astype(int); f = q - i; o = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
                    o = o + w * A[i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz]
        return o
    def mesh(self, verts):
        v, f, _, _ = measure.marching_cubes(self.D, 0.0)
        v = v * self.res + self.lo
        s = pyfqmr.Simplify(); s.setMesh(v, f)
        s.simplify_mesh(target_count=int(verts * 2), aggressiveness=4 if verts > 140 else 8, preserve_border=False, verbose=0)
        v, f, _ = s.getMesh(); v = v.astype(np.float32)
        e = self.res * 1.2; g = np.stack([self.sample(self.D, v + d) - self.sample(self.D, v - d) for d in np.eye(3, dtype=np.float32) * e], 1)
        nrm = g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)
        # consistent winding with the normals
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); flip = (fn * nrm[f].mean(1)).sum(1) < 0; f[flip] = f[flip][:, ::-1]
        ao = np.ones(len(v))
        for h, w in ((0.02, .35), (0.05, .4), (0.11, .45)):
            ao -= w * np.clip(1 - np.clip(self.sample(self.D, v + nrm * h), 0, 1) / h, 0, 1)
        q = np.clip(np.round((v - self.lo) / self.res).astype(int), 0, self.n - 1)
        return dict(p=v, n=nrm, f=f, role=self.L[q[:, 0], q[:, 1], q[:, 2]], ao=np.clip(ao, 0.15, 1))

# ---------- shapes ----------
def P(lo, hi, fn, role=0, k=0.02, op='add'): return (np.asarray(lo, np.float32), np.asarray(hi, np.float32), fn, k, role, op)
def cone(a, b, ra, rb, role=1, k=0.02, flat=1.0, side=(1, 0, 0), op='add', fold=None):
    """a limb from a to b; flat < 1 squeezes it across `side`'s normal"""
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32); R = max(ra, rb); F = frame(b - a, side); L = float(np.linalg.norm(b - a))
    def fn(X, Y, Z):
        x, y, z = X - a[0], Y - a[1], Z - a[2]
        u = x * F[0, 0] + y * F[0, 1] + z * F[0, 2]; v = x * F[1, 0] + y * F[1, 1] + z * F[1, 2]; w = (x * F[2, 0] + y * F[2, 1] + z * F[2, 2]) / flat
        t = np.clip(v / max(L, 1e-6), 0, 1); r = ra + (rb - ra) * t; dv = v - t * L
        q = np.sqrt(u * u + w * w)
        if fold: q = q * (1 - fold[1] * wave(np.arctan2(w, u) * fold[0] + fold[2] * v))
        return (np.sqrt(q * q + dv * dv) - r) * min(1, 0.55 + 0.45 * flat)
    return P(np.minimum(a, b) - R, np.maximum(a, b) + R, fn, role, k, op)
def ell(c, r, role=1, k=0.02, R=None, op='add'):
    c, r = np.asarray(c, np.float32), np.asarray(r, np.float32); m = r.max() if R is not None else r
    def fn(X, Y, Z):
        q = np.stack([X - c[0], Y - c[1], Z - c[2]])
        if R is not None: q = np.tensordot(np.asarray(R, np.float32), q, 1)
        s = np.sqrt((q[0] / r[0]) ** 2 + (q[1] / r[1]) ** 2 + (q[2] / r[2]) ** 2); g = np.sqrt((q[0] / r[0] ** 2) ** 2 + (q[1] / r[1] ** 2) ** 2 + (q[2] / r[2] ** 2) ** 2)
        return s * (s - 1) / (g + 1e-6)
    return P(c - m, c + m, fn, role, k, op)
def box(c, h, role=4, k=0.0, R=None, rd=0.004, op='add'):
    c, h = np.asarray(c, np.float32), np.asarray(h, np.float32); m = np.linalg.norm(h) if R is not None else h
    def fn(X, Y, Z):
        q = np.stack([X - c[0], Y - c[1], Z - c[2]])
        if R is not None: q = np.tensordot(np.asarray(R, np.float32), q, 1)
        q = np.abs(q) - (h[:, None, None, None] - rd)
        return np.sqrt((np.maximum(q, 0) ** 2).sum(0)) + np.minimum(q.max(0), 0) - rd
    return P(c - m, c + m, fn, role, k, op)
def ring(c, R0, r, axis=(0, 1, 0), role=4, k=0.0):
    c = np.asarray(c, np.float32); F = frame(axis)
    def fn(X, Y, Z):
        x, y, z = X - c[0], Y - c[1], Z - c[2]; v = x * F[1, 0] + y * F[1, 1] + z * F[1, 2]
        q = np.sqrt(np.maximum(x * x + y * y + z * z - v * v, 0)) - R0
        return np.sqrt(q * q + v * v) - r
    return P(c - R0 - r, c + R0 + r, fn, role, k)
def loft(rings, role=0, k=0.02, folds=None, clip=None, thick=None, seed=0, op='add'):
    """An upright garment or body: rings [y, cx, cz, rx, rz] from bottom to top.
    folds = (count, depth at bottom, depth at top, slant). clip = [(point, normal)]
    keeps the side the normal points away from. thick: hollow cloth."""
    A = np.asarray(rings, np.float32); ys = A[:, 0]; lo = V((A[:, 1] - A[:, 3]).min(), ys[0], (A[:, 2] - A[:, 4]).min()); hi = V((A[:, 1] + A[:, 3]).max(), ys[-1], (A[:, 2] + A[:, 4]).max())
    def fn(X, Y, Z):
        g = (Y[0, :, 0:1] == Y[-1, :, -1:]).all(); y1 = Y[0, :, 0] if g else Y; I = lambda j: np.interp(y1, ys, A[:, j]).astype(np.float32)[None, :, None] if g else np.interp(Y, ys, A[:, j]).astype(np.float32)
        rx, rz = I(3), I(4); dx, dz = X - I(1), Z - I(2)
        rho = np.sqrt((dx / rx) ** 2 + (dz / rz) ** 2) + 1e-6
        if folds:
            n, f0, f1, sl = folds; t = np.clip((Y - ys[0]) / (ys[-1] - ys[0]), 0, 1); th = np.arctan2(dx / rx, dz / rz)
            w = wave(th * n + sl * Y + 1.3 * np.sin(th * 2 + seed) + 0.7 * np.sin(Y * 5 + th * 3 + seed)) * (0.75 + 0.25 * np.sin(th * 5 + seed * 2))
            rho = rho / (1 - (f0 + (f1 - f0) * t) * w)
        d = (rho - 1) * np.minimum(rx, rz) * 0.92
        if thick: d = np.abs(d) - thick
        d = np.maximum(d, np.maximum(ys[0] - Y, Y - ys[-1]))
        for p, m in clip or []:
            m = norm(m); d = np.maximum(d, (X - p[0]) * m[0] + (Y - p[1]) * m[1] + (Z - p[2]) * m[2])
        return d
    return P(lo, hi, fn, role, k, op)
def sheet(a, b, c, d, t=0.012, role=0, k=0.012, ridges=(5, 0.018), sag=0.0):
    """hanging cloth: a-b along the top, d-c along the bottom"""
    pts = np.asarray([a, b, c, d], np.float32); n, amp = ridges; U = norm((pts[1] - pts[0]) + (pts[2] - pts[3])); W = norm((pts[3] - pts[0]) + (pts[2] - pts[1])); N = np.cross(U, W); o = pts[0]
    wt, wb = np.linalg.norm(pts[1] - pts[0]), np.linalg.norm(pts[2] - pts[3]); L = np.linalg.norm((pts[3] + pts[2] - pts[0] - pts[1]) / 2)
    ot = (pts[0] - o).dot(U); ob = (pts[3] - o).dot(U)
    def fn(X, Y, Z):
        q = np.stack([X - o[0], Y - o[1], Z - o[2]]); u = np.tensordot(U, q, 1); w = np.tensordot(W, q, 1); m = np.tensordot(N, q, 1); s = np.clip(w / L, 0, 1)
        W0 = wt + (wb - wt) * s; u = u - ot - (ob - ot) * s; e = u / np.maximum(W0, 1e-3)
        off = amp * (0.35 + 0.65 * s) * np.sin(e * n * 6.283) + sag * np.sin(np.pi * s)
        dm = np.abs(m - off) * 0.7 - t
        return np.maximum(dm, np.maximum(np.maximum(-u, u - W0), np.maximum(-w, w - L)))
    R = amp + t + abs(sag); return P(pts.min(0) - R, pts.max(0) + R, fn, role, k)
def cut(p): return p[:5] + ('cut',)
def minus(p, *cs, k=0.0):
    """p without the shapes cs (only p is cut, not what lies under it)"""
    f = p[2]
    def fn(X, Y, Z):
        d = f(X, Y, Z)
        for c in cs:
            e = -c[2](X, Y, Z)
            if k > 0: h = np.clip(0.5 - 0.5 * (e - d) / k, 0, 1); d = e * (1 - h) + d * h + k * h * (1 - h)
            else: d = np.maximum(d, e)
        return d
    return (p[0], p[1], fn) + p[3:]

def carve(prims, res, verts):
    lo = np.min([p[0] for p in prims if p[5] == 'add'], 0); hi = np.max([p[1] for p in prims if p[5] == 'add'], 0)
    F = Field(lo, hi, res)
    for p in prims: F.add(p)
    return F.mesh(verts)

def merge(ms):
    o = dict(p=[], n=[], f=[], role=[], ao=[], limb=[]); b = 0
    for m, limb in ms:
        for k in ('p', 'n', 'role', 'ao'): o[k].append(m[k])
        o['f'].append(m['f'] + b); o['limb'].append(np.full(len(m['p']), limb, np.uint8)); b += len(m['p'])
    return {k: np.concatenate(v) for k, v in o.items()}

# ---------- quick look: a painter's picture of a mesh ----------
def shot(m, w=300, h=600, yaw=0.5, cols=None, pitch=0.08, light=(-0.5, 0.7, 0.6)):
    import cv2
    p = m['p'] - (m['p'].min(0) + m['p'].max(0)) / 2; c, s = np.cos(yaw), np.sin(yaw); R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]); cp, sp = np.cos(pitch), np.sin(pitch); R = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]) @ R
    q = p @ R.T; n = m['n'] @ R.T; k = 0.94 * min(w / (np.ptp(q[:, 0]) + 1e-6), h / (np.ptp(q[:, 1]) + 1e-6))
    S = np.stack([w / 2 + q[:, 0] * k, h / 2 - q[:, 1] * k], 1); f = m['f']; e1, e2 = S[f[:, 1]] - S[f[:, 0]], S[f[:, 2]] - S[f[:, 0]]; f = f[e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0] < 0]
    L = norm(light); sh = (0.28 + 0.8 * np.clip(n @ L, 0, 1)) * (0.35 + 0.65 * m['ao']); C = np.ones((len(p), 3)) * 0.85 if cols is None else np.asarray(cols, float)[m['role']]
    im = np.full((h * 2, w * 2, 3), 60, np.uint8); f = f[np.argsort(q[f][:, :, 2].mean(1))]
    col = np.clip((C * sh[:, None])[f].mean(1) * 255, 0, 255)
    for t, cc in zip((S[f] * 2 * 16).astype(np.int32), col): cv2.fillConvexPoly(im, t, cc[::-1].tolist(), cv2.LINE_AA, 4)
    return cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA)
