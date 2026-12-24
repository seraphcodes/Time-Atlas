"""Draws the glazed relief animals of Babylon from measurements, as height fields.
Each animal is a set of tapered limbs blended smoothly (a signed distance field),
so the relief is rounded like the moulded bricks. Output: one colour atlas, one
normal atlas and a small height grid for real displacement.
Sizes: lion 2.0 x 0.9 m; bull 1.42 x 1.08 m; dragon 1.60 x 1.09 m (see HISTORICAL_SOURCES.md)."""
import numpy as np, cv2, json, sys, os
OUT = sys.argv[1]
PX = 443  # pixels per metre
BW, BH = 0.33, 0.10  # brick, with its joint
rng = np.random.default_rng(575)
hexc = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], np.float32) / 255

def noise(shape, s, seed):
    r = np.random.default_rng(seed)
    g = r.random((max(2, int(shape[0] / s) + 2), max(2, int(shape[1] / s) + 2))).astype(np.float32)
    return cv2.resize(g, (shape[1], shape[0]), interpolation=cv2.INTER_CUBIC)

class Panel:
    def __init__(s, w, h, seed):
        s.w, s.h, s.seed = w, h, seed
        s.W, s.H = int(round(w * PX)), int(round(h * PX))
        x = (np.arange(s.W) + .5) / PX; y = h - (np.arange(s.H) + .5) / PX
        s.X, s.Y = np.meshgrid(x.astype(np.float32), y.astype(np.float32))
        s.height = np.zeros((s.H, s.W), np.float32)
        s.mask = np.zeros((s.H, s.W), np.float32)
        s.col = np.zeros((s.H, s.W, 3), np.float32)
        s.cut = np.zeros((s.H, s.W), np.float32)
    def cap(s, a, b, ra, rb):
        """signed distance to a tapered capsule"""
        px, py = s.X - a[0], s.Y - a[1]; bx, by = b[0] - a[0], b[1] - a[1]
        t = np.clip((px * bx + py * by) / (bx * bx + by * by + 1e-9), 0, 1)
        return np.hypot(px - bx * t, py - by * t) - (ra + (rb - ra) * t)
    def chain(s, pts, k=0.03):
        d = None
        for p, q in zip(pts[:-1], pts[1:]):
            c = s.cap(p, q, p[2], q[2])
            d = c if d is None else s.smin(d, c, k)
        return d
    @staticmethod
    def smin(a, b, k):
        h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
        return b * (1 - h) + a * h - k * h * (1 - h)
    def union(s, ds, k=0.04):
        d = ds[0]
        for e in ds[1:]: d = s.smin(d, e, k)
        return d
    def poly(s, pts, smooth=0.006):
        """signed distance to a filled polygon (Catmull-Rom smoothed outline)"""
        P = np.array(pts, np.float32); n = len(P); out = []
        for i in range(n):
            p0, p1, p2, p3 = P[i - 1], P[i], P[(i + 1) % n], P[(i + 2) % n]
            for t in np.linspace(0, 1, 9)[:-1]:
                out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
        q = np.array([[p[0] * PX, (s.h - p[1]) * PX] for p in out])
        m = np.zeros((s.H, s.W), np.uint8)
        cv2.fillPoly(m, [np.round(q * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        b = (m > 127).astype(np.uint8)
        return ((cv2.distanceTransform(1 - b, cv2.DIST_L2, 5) - cv2.distanceTransform(b, cv2.DIST_L2, 5)) / PX).astype(np.float32)
    def add(s, d, color, top, base=0.0, round_=0.07, edge=0.0, color2=None, mix=None):
        """lay a part over what is there: `top` = relief height in metres"""
        a = np.clip(.5 - d * PX / 1.4, 0, 1)
        t = np.clip(-d / round_, 0, 1); prof = np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))
        h = base + top * prof
        s.height = np.where(d < 0, np.maximum(h, s.height * .0 + h), s.height) if base >= 0 else s.height
        c = np.broadcast_to(hexc(color), s.col.shape).copy()
        if color2 is not None: c = c * (1 - mix[..., None]) + hexc(color2) * mix[..., None]
        s.col = s.col * (1 - a[..., None]) + c * a[..., None]
        s.mask = np.maximum(s.mask, a)
    def line(s, pts, w, depth, color=None, amt=.6):
        """a groove along a smooth line"""
        P = np.array(pts, np.float32); out = []
        P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
        for i in range(1, len(P) - 2):
            p0, p1, p2, p3 = P[i - 1:i + 3]
            for t in np.linspace(0, 1, 10): out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
        q = np.array([[p[0] * PX, (s.h - p[1]) * PX] for p in out])
        m = np.zeros((s.H, s.W), np.uint8)
        cv2.polylines(m, [np.round(q * 16).astype(np.int32)], False, 255, max(1, int(round(w * PX))), cv2.LINE_AA, 4)
        m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), max(.6, w * PX * .25)) * (s.mask > .5)
        s.height -= depth * m
        if color: s.col = s.col * (1 - m[..., None] * amt) + hexc(color) * m[..., None] * amt
    def scales(s, d, size, depth, color=None, amt=.5, squash=1.0, inset=0.004, turn=0):
        """overlapping rounded tufts or scales inside region d"""
        c, n = np.cos(turn), np.sin(turn)
        U = (s.X * c + s.Y * n) / size; V = (-s.X * n + s.Y * c) / (size * squash)
        best = np.zeros_like(U)
        r = np.floor(V); u = U + .5 * (np.mod(r, 2))
        fu = u - np.floor(u) - .5; fv = V - r
        arc = np.hypot(fu * 1.15, (fv) * .9)  # hanging tongue
        ring = np.exp(-((arc - .58) / .11) ** 2)
        m = ring * np.clip((-d - inset) * PX / 3, 0, 1)
        s.height -= depth * m
        if color: s.col = s.col * (1 - m[..., None] * amt) + hexc(color) * m[..., None] * amt
    def finish(s, ground):
        H, W = s.H, s.W
        # bricks: joints, small steps between bricks, a slightly different glaze on each
        gx, gy = s.X / BW, s.Y / BH
        row = np.floor(gy); gx = gx + .5 * np.mod(row, 2)
        col = np.floor(gx)
        fx, fy = (gx - col) * BW, (gy - row) * BH
        e = np.minimum(np.minimum(fx, BW - fx), np.minimum(fy, BH - fy))
        joint = np.clip(1 - e / .0045, 0, 1)
        R = np.random.default_rng(s.seed); tab = R.random((64, 64, 3)).astype(np.float32)
        ti = tab[(row.astype(int) % 64), (col.astype(int) % 64)]
        g = hexc(ground)[None, None] * (0.72 + 0.56 * ti[..., :1]) * np.array([1, 1, 1], np.float32)
        g = g + (ti[..., 1:2] - .5) * np.array([-.02, .055, .05], np.float32)
        c = g * (1 - s.mask[..., None]) + s.col * s.mask[..., None] * (0.9 + .16 * ti[..., 1:2])
        n1, n2, n3 = noise((H, W), 26, s.seed + 1), noise((H, W), 7, s.seed + 2), noise((H, W), 90, s.seed + 3)
        c *= (0.86 + .2 * n1 + .1 * n2)[..., None]
        worn = np.clip((n2 * .6 + n1 * .7 - .92) * 6, 0, 1)[..., None] * .35  # chips in the glaze show the clay
        c = c * (1 - worn) + hexc('#A98660') * worn
        c = c * (1 - joint[..., None] * .62) + hexc('#4A4032') * joint[..., None] * .62
        h = cv2.GaussianBlur(s.height, (0, 0), 1.6)
        h = h + .0022 * (ti[..., 2] - .5) - .006 * joint + .0012 * n2 + .003 * (n1 - .5)
        h = cv2.GaussianBlur(h.astype(np.float32), (0, 0), .7)
        k = 1.0
        dx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) / 8 * PX * k
        dy = -cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) / 8 * PX * k
        n = np.dstack([-dx, -dy, np.ones_like(dx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
        # gentle occlusion where the animal meets the wall
        ao = cv2.GaussianBlur(h, (0, 0), 12) - h
        c *= np.clip(1 - np.clip(ao, 0, .05) * 9, .55, 1)[..., None]
        return np.clip(c, 0, 1), n * .5 + .5, cv2.GaussianBlur(s.height, (0, 0), 4)

def lion(raised=False):
    """raised: the throne-room lions, which carry their tails up"""
    p = Panel(2.31, 1.2, 51 if raised else 11); o = lambda x, y, r: (x + .17, y + .1, r)
    body, mane, dark = '#E8DDC4', '#D69A2E', '#8A6420'
    # far legs first, flatter
    far = [p.chain([o(1.36, .50, .10), o(1.27, .32, .062), o(1.17, .15, .046), o(1.14, .06, .042), o(1.23, .042, .036)]),
           p.chain([o(.50, .54, .14), o(.44, .37, .08), o(.29, .23, .046), o(.21, .09, .038), o(.31, .042, .036)])]
    for d in far: p.add(d, body, .030, round_=.05)
    if raised:
        p.add(p.chain([o(.42, .70, .038), o(.28, .70, .032), o(.17, .75, .028), o(.10, .85, .025), o(.10, .96, .023), o(.17, 1.01, .022)]), body, .035, round_=.03)
        p.add(p.union([p.cap(o(.17, 1.01, 0), o(.24, .995, 0), .028, .044), p.cap(o(.24, .995, 0), o(.32, .95, 0), .044, .010)]), mane, .04, round_=.03)
    else:
        p.add(p.chain([o(.40, .70, .036), o(.24, .69, .030), o(.12, .58, .026), o(.07, .42, .024), o(.075, .28, .024)]), body, .035, round_=.03)
        p.add(p.union([p.cap(o(.075, .28, 0), o(.05, .16, 0), .03, .046), p.cap(o(.05, .16, 0), o(.055, .09, 0), .046, .01)]), mane, .04, round_=.03)
    trunk = p.union([p.chain([o(1.42, .60, .195), o(1.12, .585, .150), o(.86, .60, .132), o(.56, .62, .168)], .08),
        p.chain([o(1.45, .50, .115), o(1.52, .33, .068), o(1.62, .17, .048), o(1.68, .065, .044), o(1.79, .042, .038)]),
        p.chain([o(.62, .52, .155), o(.76, .36, .085), o(.68, .20, .048), o(.72, .07, .042), o(.83, .042, .038)])], .05)
    p.add(trunk, body, .070, round_=.11)
    # muscles and ribs
    for q in ([o(.74, .72, 0), o(.80, .58, 0), o(.80, .42, 0), o(.72, .30, 0)], [o(.60, .30, 0), o(.66, .22, 0), o(.66, .12, 0)],
              [o(1.36, .42, 0), o(1.45, .30, 0), o(1.55, .20, 0)], [o(1.0, .70, 0), o(.98, .58, 0), o(1.02, .48, 0)], [o(1.09, .70, 0), o(1.07, .58, 0), o(1.11, .47, 0)], [o(1.18, .70, 0), o(1.16, .58, 0), o(1.2, .47, 0)]):
        p.line([a[:2] for a in q], .012, .010, '#B49A6C', .5)
    for cx, cy in ((1.79, .042), (.83, .042), (1.23, .042), (.31, .042)):
        for i in range(3): p.line([o(cx - .012 + i * .017, cy + .03, 0)[:2], o(cx + .004 + i * .017, cy - .03, 0)[:2]], .006, .007, dark, .7)
    # mane: shoulders, neck and a fringe along the belly
    fringe = p.chain([o(1.30, .43, .035), o(1.05, .425, .03), o(.82, .455, .022), o(.72, .47, .008)], .02)
    m = p.union([p.chain([o(1.40, .66, .20), o(1.56, .72, .215), o(1.68, .79, .165)], .06), p.cap(o(1.52, .55, 0), o(1.62, .60, 0), .14, .11), fringe], .04)
    p.add(m, mane, .085, round_=.09); p.scales(m, .062, .013, dark, .75, .95, turn=-.35)
    # head
    head = p.union([p.cap(o(1.72, .82, 0), o(1.79, .815, 0), .108, .098), p.cap(o(1.80, .80, 0), o(1.925, .765, 0), .082, .058)], .03)
    jaw = p.chain([o(1.76, .73, .055), o(1.86, .675, .034), o(1.915, .672, .026)], .02)
    p.add(jaw, body, .070, round_=.04)
    p.add(p.poly([o(1.80, .75, 0)[:2], o(1.95, .735, 0)[:2], o(1.93, .695, 0)[:2], o(1.84, .70, 0)[:2]]), '#7E3B26', .03, round_=.02)
    p.add(head, body, .098, round_=.07)
    p.add(p.poly([o(1.655, .90, 0)[:2], o(1.70, .985, 0)[:2], o(1.745, .90, 0)[:2]]), mane, .10, round_=.025)
    p.add(p.cap(o(1.835, .85, 0), o(1.865, .845, 0), .019, .012), '#F6F0E0', .108, round_=.012)
    p.add(p.cap(o(1.850, .847, 0), o(1.852, .847, 0), .009, .009), '#1C1712', .112, round_=.008)
    p.line([o(1.80, .895, 0)[:2], o(1.85, .885, 0)[:2], o(1.90, .85, 0)[:2]], .010, .010, dark, .7)
    p.add(p.cap(o(1.965, .80, 0), o(1.975, .79, 0), .02, .016), '#2A2018', .10, round_=.015)
    for i in range(3): p.line([o(1.86 + i * .03, .79, 0)[:2], o(1.85 + i * .034, .755, 0)[:2]], .007, .008, '#A98B58', .6)
    for x in (1.885, 1.925): p.add(p.poly([o(x - .011, .728, 0)[:2], o(x + .011, .728, 0)[:2], o(x, .698, 0)[:2]], 0), '#F6F0E0', .08, round_=.01)
    return p

def bull():
    p = Panel(1.98, 1.3, 23); o = lambda x, y, r: (x + .24, y + .1, r)
    c, hair, horn = '#D7A23C', '#1F4C78', '#E9E1CB'
    def hoof(d): p.add(d, '#3E6E72', .055, round_=.03)
    far = [p.chain([o(1.03, .52, .085), o(.98, .33, .046), o(.93, .19, .033), o(.93, .085, .030)]), p.chain([o(.30, .58, .12), o(.27, .40, .06), o(.18, .26, .034), o(.13, .10, .030)])]
    for d in far: p.add(d, c, .030, round_=.045)
    for a in ((.94, .035), (.145, .035)): hoof(p.cap(o(a[0], a[1] + .02, 0), o(a[0] + .03, a[1], 0), .034, .034))
    p.add(p.chain([o(.18, .78, .026), o(.10, .70, .022), o(.075, .52, .019), o(.08, .36, .018)]), c, .035, round_=.025)
    p.add(p.union([p.cap(o(.08, .36, 0), o(.075, .27, 0), .024, .036), p.cap(o(.075, .27, 0), o(.085, .20, 0), .036, .008)]), hair, .04, round_=.03)
    trunk = p.union([p.chain([o(1.06, .68, .205), o(.80, .67, .175), o(.52, .665, .165), o(.32, .68, .165)], .08),
        p.chain([o(1.10, .55, .12), o(1.17, .37, .056), o(1.19, .21, .036), o(1.23, .085, .032)]),
        p.chain([o(.36, .58, .14), o(.44, .41, .068), o(.39, .25, .036), o(.41, .085, .032)]),
        p.chain([o(1.10, .74, .185), o(1.23, .84, .13), o(1.30, .90, .09)], .06)], .05)
    p.add(trunk, c, .072, round_=.11)
    for a in ((1.235, .035), (.415, .035)): hoof(p.cap(o(a[0], a[1] + .02, 0), o(a[0] + .035, a[1], 0), .036, .036))
    for q in ([o(.50, .80, 0), o(.55, .66, 0), o(.52, .50, 0), o(.46, .40, 0)], [o(1.0, .55, 0), o(1.09, .44, 0), o(1.14, .33, 0)], [o(.92, .84, 0), o(.88, .68, 0), o(.93, .54, 0)]):
        p.line([a[:2] for a in q], .013, .010, '#9A6E22', .6)
    # curled hair: along the back, the throat, the belly and the haunch
    def curls(pts, r):
        for x, y in pts:
            q = o(x, y, 0); p.add(p.cap(q, (q[0] + .002, q[1]), r, r), hair, .084, round_=r)
            p.line([(q[0] - r * .45, q[1]), (q[0], q[1] + r * .4), (q[0] + r * .4, q[1]), (q[0], q[1] - r * .2)], .005, .006, '#0E2740', .6)
    curls([(.27 + i * .072, .845 + .012 * np.sin(i * .5) + (.02 if i > 9 else 0)) for i in range(12)], .030)
    curls([(1.30 - i * .035, .77 - i * .062) for i in range(6)], .034); curls([(1.24 - i * .03, .72 - i * .06) for i in range(5)], .028)
    curls([(.55 + i * .07, .50) for i in range(6)], .024)
    # head
    p.add(p.poly([o(1.30, 1.00, 0)[:2], o(1.225, 1.02, 0)[:2], o(1.17, .985, 0)[:2], o(1.235, .955, 0)[:2]]), c, .085, round_=.03)
    head = p.union([p.cap(o(1.32, .92, 0), o(1.37, .87, 0), .085, .072), p.cap(o(1.37, .87, 0), o(1.445, .755, 0), .070, .050)], .03)
    p.add(head, c, .098, round_=.06)
    p.add(p.cap(o(1.445, .75, 0), o(1.462, .728, 0), .050, .040), '#CE9834', .10, round_=.04)
    p.add(p.poly([o(1.312,.975,0)[:2],o(1.335,1.02,0)[:2],o(1.385,1.055,0)[:2],o(1.44,1.075,0)[:2],o(1.475,1.11,0)[:2],o(1.487,1.165,0)[:2],o(1.503,1.115,0)[:2],o(1.485,1.06,0)[:2],o(1.44,1.03,0)[:2],o(1.39,1.01,0)[:2],o(1.358,.965,0)[:2]]), horn, .10, round_=.02)
    curls([(1.30, .965), (1.345, .955), (1.325, .915)], .024)
    p.add(p.cap(o(1.385, .885, 0), o(1.405, .87, 0), .017, .012), '#F6F0E0', .108, round_=.012); p.add(p.cap(o(1.395, .878, 0), o(1.397, .877, 0), .008, .008), '#1C1712', .112, round_=.008)
    p.line([o(1.49, .725, 0)[:2], o(1.45, .705, 0)[:2]], .007, .009, '#6E4A18', .8); p.add(p.cap(o(1.485, .752, 0), o(1.488, .75, 0), .008, .008), '#5A3A14', .10, round_=.01)
    return p

def dragon():
    p = Panel(1.98, 1.3, 37); o = lambda x, y, r: (x + .17, y + .1, r)
    c, acc, dk = '#E9DFC8', '#D69A2E', '#9A8458'
    far = [p.chain([o(1.05, .50, .070), o(1.00, .32, .042), o(.95, .15, .033), o(.94, .06, .032), o(1.02, .038, .029)]), p.chain([o(.40, .52, .10), o(.37, .36, .052), o(.27, .22, .027), o(.20, .09, .023), o(.27, .034, .020)])]
    for d in far: p.add(d, c, .030, round_=.04)
    p.add(p.cap(o(.20, .08, 0), o(.13, .045, 0), .018, .008), acc, .03, round_=.02)
    tail = p.chain([o(.34, .62, .060), o(.20, .60, .040), o(.10, .66, .029), o(.055, .78, .023), o(.07, .92, .019), o(.05, 1.02, .015), o(.0, 1.08, .008)], .03)
    p.add(tail, c, .045, round_=.035); p.scales(tail, .034, .006, dk, .5)
    trunk = p.union([p.chain([o(1.10, .60, .120), o(.86, .565, .098), o(.62, .565, .088), o(.44, .59, .108)], .06),
        p.chain([o(1.13, .52, .085), o(1.19, .34, .050), o(1.27, .16, .036), o(1.31, .06, .034), o(1.40, .038, .031)]),
        p.chain([o(.46, .54, .110), o(.56, .38, .058), o(.50, .22, .028), o(.52, .09, .024), o(.61, .034, .021)]),
        p.chain([o(1.14, .66, .105), o(1.26, .78, .074), o(1.32, .92, .058), o(1.37, 1.00, .050)], .05)], .04)
    p.add(trunk, c, .068, round_=.08); p.scales(p.union([trunk, trunk]), .044, .007, dk, .55, turn=.15)
    # lion forepaw claws, eagle hind talons
    for cx in (1.40, 1.02):
        for i in range(3): p.line([o(cx - .012 + i * .014, .062, 0)[:2], o(cx + i * .014, .014, 0)[:2]], .005, .007, dk, .8)
    for cx in (.61, .27):
        for dx, dy in ((.055, -.006), (.038, -.016), (-.10, .0)): p.add(p.cap(o(cx, .034, 0), o(cx + dx, .034 + dy, 0), .014, .005), acc, .05, round_=.015)
    # a band of curls down the neck and along the belly line
    p.line([o(1.03, .50, 0)[:2], o(.80, .478, 0)[:2], o(.56, .49, 0)[:2]], .012, .010, acc, .9)
    for i in range(6):
        q = o(1.17 + i * .030 - (.0 if i < 3 else (i - 2) * .010), .775 + i * .048, 0); p.add(p.cap(q, (q[0], q[1] + .001), .020, .020), acc, .075, round_=.02)
    # snake head: long flat muzzle, straight horn, crest curl, forked tongue
    p.add(p.chain([o(1.545, .965, .010), o(1.60, .945, .008), o(1.635, .965, .005)], .004), acc, .035, round_=.01); p.add(p.chain([o(1.60, .945, .007), o(1.64, .925, .004)], .004), acc, .035, round_=.01)
    head = p.union([p.cap(o(1.375, 1.015, 0), o(1.43, 1.01, 0), .062, .055), p.cap(o(1.43, 1.01, 0), o(1.545, .975, 0), .048, .028)], .025)
    p.add(head, c, .092, round_=.05)
    p.add(p.chain([o(1.375, 1.055, .020), o(1.385, 1.12, .015), o(1.40, 1.175, .006)], .01), acc, .09, round_=.018)
    p.add(p.chain([o(1.33, 1.05, .018), o(1.285, 1.085, .015), o(1.27, 1.045, .012), o(1.295, 1.02, .008)], .008), acc, .085, round_=.015)
    p.line([o(1.565, .968, 0)[:2], o(1.49, .972, 0)[:2], o(1.44, .985, 0)[:2]], .006, .010, '#7A4A20', .8)
    p.add(p.cap(o(1.425, 1.032, 0), o(1.442, 1.028, 0), .013, .009), '#F8F2E2', .10, round_=.01); p.add(p.cap(o(1.434, 1.030, 0), o(1.435, 1.030, 0), .0065, .0065), '#1C1712', .104, round_=.006)
    return p

W = 1024
cols, nrms, meta, y = [], [], {}, 0
for name, fn, ground in (('lion', lion, '#255A82'), ('bull', bull, '#22547E'), ('dragon', dragon, '#22547E'), ('lionT', lambda: lion(True), '#255A82')):
    p = fn(); c, n, h = p.finish(ground)
    hh = int(round(W * p.h / p.w))
    c = cv2.resize(c, (W, hh), interpolation=cv2.INTER_AREA); n = cv2.resize(n, (W, hh), interpolation=cv2.INTER_AREA)
    gw, gh = 40, int(round(40 * p.h / p.w))
    grid = cv2.resize(h, (gw + 1, gh + 1), interpolation=cv2.INTER_AREA)
    grid[0] = grid[-1] = 0; grid[:, 0] = grid[:, -1] = 0
    meta[name] = dict(w=p.w, h=p.h, y0=y, y1=y + hh, gw=gw, gh=gh, z=[int(round(v * 1000)) for v in grid.ravel()])
    cols.append(c); nrms.append(n); y += hh
SIDE = 2560
pad = SIDE - y
c = np.vstack(cols); n = np.vstack(nrms)
c = np.vstack([c, np.repeat(c[-1:], pad, 0)]); n = np.vstack([n, np.repeat(n[-1:], pad, 0)])
for m in meta.values(): m['v1'] = round(1 - m.pop('y0') / SIDE, 5); m['v0'] = round(1 - m.pop('y1') / SIDE, 5)
to8 = lambda a: np.clip(a * 255 + .5, 0, 255).astype(np.uint8)[..., ::-1]
cv2.imwrite(OUT + '/relief-color.webp', to8(c), [cv2.IMWRITE_WEBP_QUALITY, 82])
cv2.imwrite(OUT + '/relief-normal.webp', to8(n), [cv2.IMWRITE_WEBP_QUALITY, 84])
json.dump(meta, open(OUT + '/reliefs.json', 'w'), separators=(',', ':'))
# a lit preview, sun raking from the left
if len(sys.argv) > 2:
    N = n * 2 - 1; L = np.array([-.72, .38, .58]); L /= np.linalg.norm(L)
    lit = c * (.38 + 1.05 * np.clip((N * L).sum(2), 0, 1))[..., None]
    cv2.imwrite(sys.argv[2], to8(np.clip(lit, 0, 1) ** (1 / 1.0))[:y])
