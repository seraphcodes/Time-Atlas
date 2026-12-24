"""Palm frond, reed clump, barley and a plain patch in one small atlas (256 x 256, alpha)."""
import cairocffi as c, math, random, sys
random.seed(4)
s = c.ImageSurface(c.FORMAT_ARGB32, 512, 512); x = c.Context(s)
def leaf(x0, y0, x1, y1, w, col):
    x.move_to(x0, y0); mx, my = (x0 + x1) / 2, (y0 + y1) / 2; dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1; nx, ny = -dy / L * w, dx / L * w
    x.curve_to(x0 + dx * .3 + nx, y0 + dy * .3 + ny, mx + nx, my + ny, x1, y1); x.curve_to(mx - nx, my - ny, x0 + dx * .3 - nx, y0 + dy * .3 - ny, x0, y0); x.set_source_rgba(*col, 1); x.fill()
# frond: 0..512 x 0..160 (top strip); stem along the middle, leaflets swept forward
for i in range(64):
    t = i / 63; X = 14 + t * 478; ln = 74 * math.sin(math.pi * (t * .86 + .10)) ** .7 + 5
    for k in (-1, 1):
        g = .82 + random.random() * .32; col = (.62 * g, .74 * g, .40 * g)
        leaf(X, 80, X + ln * .52 + 6, 80 + k * ln * (.86 + random.random() * .12), 4.2, col)
x.set_line_width(6); x.set_source_rgba(.80, .74, .46, 1); x.move_to(0, 80); x.line_to(500, 80); x.stroke()
# reeds: 0..256 x 168..424
for i in range(46):
    X = 18 + random.random() * 220; top = 176 + random.random() * 120; lean = (X - 128) * .35 + (random.random() - .5) * 40; g = .75 + random.random() * .4
    leaf(X * .7 + 40, 424, X + lean * .5, top, 3.4, (.60 * g, .64 * g, .34 * g))
    if random.random() < .3: x.arc(X + lean * .5, top + 6, 4, 0, 7); x.save(); x.set_source_rgba(.62, .47, .30, 1); x.fill(); x.restore()
# barley: 256..512 x 168..424
for i in range(90):
    X = 262 + random.random() * 244; top = 270 + random.random() * 60; g = .85 + random.random() * .3
    leaf(X, 424, X + (random.random() - .5) * 26, top, 2.2, (.86 * g, .72 * g, .42 * g)); leaf(X + (random.random() - .5) * 10, top + 24, X + (random.random() - .5) * 26, top - 14, 4, (.92 * g, .78 * g, .46 * g))
# plain white patch for trunks: 0..512 x 440..512
x.rectangle(0, 440, 512, 72); x.set_source_rgba(1, 1, 1, 1); x.fill()
s.write_to_png('/tmp/plants.png')
import cv2, numpy as np
im = cv2.imread('/tmp/plants.png', cv2.IMREAD_UNCHANGED)
a = im[..., 3:] > 40
# bleed leaf colour into the transparent pixels, so small mips do not go dark
rgb = im[..., :3].astype(np.float32); w = a.astype(np.float32); acc, ww = rgb * w, w.copy()
for k in (3, 7, 15, 31, 63):
    b, bw = cv2.blur(acc, (k, k)), cv2.blur(ww, (k, k))[..., None]
    fill = (ww[..., 0] == 0) & (bw[..., 0] > 0); acc[fill] = (b / np.maximum(bw, 1e-6))[fill]; ww[fill] = 1
out = np.dstack([acc.clip(0, 255), im[..., 3]]).astype(np.uint8)
cv2.imwrite(sys.argv[1] + '/plants.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 88])
