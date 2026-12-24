"""The Parthenon frieze as low relief: riders, people of the procession, oxen,
seated gods.  Our own composition on the known theme; carved from the same
bodies as the statues, pressed flat to about 5 cm, blue ground behind."""
import sys, numpy as np, cv2
from sculpt import *
import people as pp
from statues import horse, rot, RX, RY, RZ, STATUES, pose, NUDE
from people import CLOTH, SKIN, HAIR, TRIM, WHITE, BRONZE, WOOD

W, H, PX = 2048, 341, 0.0030   # one row: 6.15 m by 1.02 m
side = lambda pr, s=1: rot(pr, RY(np.pi / 2 * s))
def rider(seed):
    r = np.random.default_rng(seed); g = r.uniform(.5, 1.0); rear = r.uniform(.05, .32)
    h = side(horse(g, rear)); lean = r.uniform(-.05, .18)
    b = NUDE() if seed % 3 == 0 else pp.torso() + pp.exomis()
    b = b + pp.head(dict(beard=0, hair=['short', 'petasos', 'fillet'][seed % 3], seed=seed)) + pp.arm(-1, (-.19, 1.40, 0), (-.27, 1.15, .10), (-.12, 1.10, .36), grip=True) + pp.arm(1, (.19, 1.40, 0), (.27, 1.14, .06), (.12, 1.10, .34), grip=True)
    b += [q for s in (-1, 1) for q in (cone((s * .10, .90, 0), (s * .20, .66, .34), .092, .060, SKIN, .04), cone((s * .20, .66, .34), (s * .19, .26, .18), .056, .036, SKIN, .02), cone((s * .19, .24, .18), (s * .19, .18, .32), .036, .030, SKIN, .02, flat=.7))]
    if seed % 2: b += [sheet((-.10, 1.45, -.06), (.14, 1.45, -.08), (.20, 1.02, -.62), (-.10, .92, -.58), .018, TRIM, .02, (3, .03))]
    b = rot(rot(b, RX(lean), (0, .9, 0)), RY(np.pi / 2), t=(-.22 - rear * .4, .42 + rear * .10, 0)); return h, b
def flat(parts, w, res=.0062):
    """front view of a group as (height 0..1, role)"""
    hh = np.zeros((H, int(w / PX)), np.float32); rr = np.full(hh.shape, 255, np.uint8)
    for pr, sc, ox, oy, z0, dep in parts:
        lo = np.min([p[0] for p in pr if p[5] == 'add'], 0); hi = np.max([p[1] for p in pr if p[5] == 'add'], 0); F = Field(lo, hi, res / sc)
        for p in pr: F.add(p)
        ins = F.D < 0; any_ = ins.any(2); top = F.n[2] - 1 - np.argmax(ins[:, :, ::-1], 2); z = (F.lo[2] + top * F.res); zz = np.where(any_, z, np.nan)
        # sub-cell depth for a smooth surface
        i, j = np.indices(any_.shape); t2 = np.minimum(top + 1, F.n[2] - 1); a, b = F.D[i, j, top], F.D[i, j, t2]; zz = zz + F.res * np.clip(a / (a - b - 1e-9), 0, 1)
        n0, n1 = np.nanmin(zz), np.nanmax(zz); hv = np.where(any_, (zz - n0) / (n1 - n0 + 1e-6), 0); role = F.L[i, j, top]
        # to pixels
        M = np.float32([[F.res * sc / PX, 0, (ox + F.lo[0] * sc) / PX], [0, -F.res * sc / PX, H - (oy + F.lo[1] * sc) / PX]]); sz = (hh.shape[1], H)
        A = cv2.warpAffine(hv.T.astype(np.float32), M, sz, flags=cv2.INTER_LINEAR, borderValue=0); K = cv2.warpAffine(any_.T.astype(np.float32), M, sz, flags=cv2.INTER_LINEAR, borderValue=0) > .5; Rr = cv2.warpAffine(role.T, M, sz, flags=cv2.INTER_NEAREST, borderValue=255)
        v = z0 + dep * A; m = K & (v > hh); hh[m] = v[m]; rr[m] = Rr[m]
    return hh, rr
def row(kind):
    P, w = [], W * PX
    if kind == 'riders':
        for i, x in enumerate(np.arange(-.1, w + .5, .56)):
            h, b = rider(i + 2); s = .415; y = .025; P += [(h, s, x, y, .30 - .10 * (i % 2), .45), (b, s, x, y, .42 - .10 * (i % 2), .50)]
    elif kind == 'people':
        ks = ['woman', 'matron', 'woman', 'matron', 'youth', 'aulos', 'elder', 'citizen', 'elder', 'youth', 'woman', 'priest', 'citizen']
        x = .16
        for i, k in enumerate(ks):
            if i in (4, 9):
                from statues import beast
                P.append((side(beast('ox')[0][0]), .47, x + .52, .02, .12, .55)); P.append((sum([p[1] for p in pp.person('youth')], []) if False else rot([q for p in pp.person('youth') for q in p[1]], RY(1.1)), .50, x + .40, .02, .45, .5)); x += .98; continue
            P.append((rot([q for p in pp.person(k) for q in p[1]], RY(.9 + .25 * np.sin(i * 2.1))), .475 if k == 'hydria' else .525, x, .02, .25 + .08 * (i % 2), .60)); x += .345 if k != 'aulos' else .40
    else:
        for i, k in enumerate(['sit_f', 'sit_m', 'zeus', 'sit_f', 'stand_f', 'stand_f', 'elder', 'sit_m', 'sit_f', 'sit_m', 'sit_f']):
            pr = [q for p in pp.person('elder') for q in p[1]] if k == 'elder' else [q for g in pose(k) for q in g[0]]
            if k == 'zeus': pr = [q for q in pr if q[1][1] < 1.6]
            P.append((rot(pr, RY(1.05 if i < 6 else -1.05)), .74 if k in ('sit_f', 'sit_m') else .66 if k == 'zeus' else .53, .30 + i * .555, .02, .22, .62))
    return flat(P, w)
if __name__ == '__main__':
    rows = [row(k) for k in ('riders', 'people', 'gods')]
    PAINT = {0: (.86, .80, .68), 1: (.84, .72, .58), 2: (.40, .26, .17), 3: (.58, .24, .18), 4: (.6, .5, .4), 5: (.80, .62, .28), 6: (.48, .32, .2), 7: (.62, .3, .2), 8: (.90, .87, .80), 255: (.20, .30, .47)}
    col, nrm = [], []
    for h, r in rows:
        r2 = cv2.medianBlur(r, 5); C = np.zeros((*r.shape, 3), np.float32)
        for k, c in PAINT.items(): C[r2 == k] = c
        hs = cv2.GaussianBlur(h, (0, 0), .9); depth = .055 / PX; gx = cv2.Sobel(hs, cv2.CV_32F, 1, 0, ksize=3) / 8 * depth; gy = cv2.Sobel(hs, cv2.CV_32F, 0, 1, ksize=3) / 8 * depth
        n = np.dstack([-gx, gy, np.ones_like(hs)]); n /= np.linalg.norm(n, axis=2, keepdims=True); nrm.append(n)
        occ = np.clip(1 - 2.2 * np.clip(cv2.GaussianBlur(h, (0, 0), 7) - h, 0, 1), .42, 1); edge = np.clip(1 - .9 * np.clip(cv2.GaussianBlur(h, (0, 0), 2) - h, 0, 1), .6, 1)
        rng = np.random.default_rng(3); worn = cv2.resize(rng.random((26, 128)).astype(np.float32), (r.shape[1], r.shape[0]), interpolation=cv2.INTER_CUBIC); C = C * (.88 + .2 * worn[..., None]); col.append(cv2.GaussianBlur(C, (0, 0), .7) * (occ * edge)[..., None])
    pad = lambda a, v: np.vstack([a, np.full((1024 - a.shape[0], a.shape[1], 3), v, np.float32)])
    C = pad(np.vstack(col), 0.5); N = pad(np.vstack(nrm), 0); O = sys.argv[1]
    cv2.imwrite(O + '/frieze-color.webp', cv2.cvtColor((np.clip(C, 0, 1) * 255).astype(np.uint8), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(O + '/frieze-normal.webp', cv2.cvtColor(((N * .5 + .5) * 255).astype(np.uint8), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, 86])
    L = np.array([-.5, .5, .7]); L /= np.linalg.norm(L); sh = np.clip(N @ L, 0, 1)[..., None] * 1.0 + .25; cv2.imwrite('/tmp/b/frieze.jpg', cv2.cvtColor((np.clip(C * sh, 0, 1) * 255).astype(np.uint8), cv2.COLOR_RGB2BGR)[:1023])
