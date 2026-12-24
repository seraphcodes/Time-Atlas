"""Four panels for the Painted Stoa, made from our own frieze relief: the lost
pictures cannot be copied, so these only show the kind of thing (rows of small
figures on a light ground, four earthy colours).  python3 paintings.py <img dir>"""
import sys, cv2, numpy as np
D = sys.argv[1]; s = cv2.imread(D + '/frieze-color.webp').astype(np.float32); n = cv2.imread(D + '/frieze-normal.webp').astype(np.float32); r = np.random.default_rng(3)
b, g, rr = cv2.split(s); mask = cv2.GaussianBlur(((b > rr + 14) & (b > g + 4)).astype(np.float32), (0, 0), .8)
H = 341; W = 1024; out = np.zeros((H * 2, W * 2, 3), np.float32)
def noise(h, w, k): return cv2.resize(r.random((max(2, h // k), max(2, w // k))).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
rows = [[0, 1, 0], [1, 0, 1], [0, 0, 1], [2, 1, 0]]
for p in range(4):
    P = np.zeros((H, W, 3), np.float32); top, bot = np.array([[150, 186, 206], [140, 176, 200], [146, 180, 196], [168, 186, 190]][p], np.float32), np.array([[96, 138, 170], [90, 128, 164], [100, 140, 166], [120, 138, 140]][p], np.float32)
    t = np.linspace(0, 1, H)[:, None, None]; P[:] = top * (1 - t) + bot * t; P *= (.9 + .2 * noise(H, W, 40))[..., None]
    for k in range(3):  # hills behind
        x = np.arange(W); y = (H * (.32 + .2 * k) + 26 * np.sin(x / (70 + 30 * k) + p * 2 + k) + 12 * np.sin(x / 31 + k)).astype(int); m = (np.arange(H)[:, None] > y[None]).astype(np.float32)[..., None]; P = P * (1 - m * .22) + np.array([70, 112, 146], np.float32) * m * .22
    for k, row in enumerate(rows[p]):
        h = 128 + 14 * k; w = int(2048 * h / 341); off = int(r.integers(0, w)); y0 = [12, 98, 190][k]; f = cv2.resize(s[row * 341:(row + 1) * 341 - 2], (w, h), interpolation=cv2.INTER_AREA); a = 1 - cv2.resize(mask[row * 341:(row + 1) * 341 - 2], (w, h), interpolation=cv2.INTER_AREA)
        if (p + k) % 2: f, a = f[:, ::-1], a[:, ::-1]
        f = np.roll(np.tile(f, (1, 2 + W // w, 1)), off, 1)[:, :W]; a = np.roll(np.tile(a, (1, 2 + W // w)), off, 1)[:, :W]; a = a * (np.clip(np.sin(np.arange(W) / 97 + k * 2 + p) * 3 + 2, 0, 1))[None]
        a[:4] = 0; a[-5:] = 0; e = cv2.dilate(a, np.ones((3, 3))) - a; f = f * np.array([.62, .80, 1.0]) * .86; hh = min(h, H - y0); A = a[:hh, :, None]; E = np.clip(e[:hh, :, None], 0, 1); Q = P[y0:y0 + hh]; Q[:] = Q * (1 - A) + f[:hh] * A; Q[:] = Q * (1 - E * .75) + np.array([24, 28, 40], np.float32) * E * .75
    P *= (.88 + .2 * noise(H, W, 9))[..., None]; y, x = divmod(p, 2); out[y * H:(y + 1) * H, x * W:(x + 1) * W] = P
cv2.imwrite(D + '/paintings.webp', np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 74]); cv2.imwrite('/tmp/b/paintings.jpg', out)
