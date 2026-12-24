"""Glazed ornament: rosette and stripe bands, and the throne-room front
(columns with volutes, palmettes, rosette bands), drawn with cairo after the
excavators' description: dark blue ground, yellow columns, light-blue capitals,
white and yellow palmettes. Colour only; brick joints are added in the shader."""
import cairocffi as c, math, sys, numpy as np, cv2
OUT = sys.argv[1]
BLUE, LIGHT, WHITE, YEL, DK, GRN = '#1F4B7C', '#5E93AE', '#EDE4CF', '#D69A2E', '#1A1D22', '#3E7A6E'
def rgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
def surf(w, h, bg):
    s = c.ImageSurface(c.FORMAT_RGB24, w, h); x = c.Context(s); x.set_source_rgb(*rgb(bg)); x.paint(); return s, x
def fill(x, col): x.set_source_rgb(*rgb(col)); x.fill()
def rosette(x, cx, cy, r, n=16):
    x.arc(cx, cy, r, 0, 7); fill(x, DK)
    for i in range(n):
        x.save(); x.translate(cx, cy); x.rotate(i / n * 2 * math.pi)
        x.move_to(r * .22, 0); x.curve_to(r * .5, -r * .19, r * .9, -r * .2, r * .94, 0); x.curve_to(r * .9, r * .2, r * .5, r * .19, r * .22, 0); fill(x, WHITE); x.restore()
    x.arc(cx, cy, r * .30, 0, 7); fill(x, YEL); x.arc(cx, cy, r * .30, 0, 7); x.set_source_rgb(*rgb(DK)); x.set_line_width(r * .05); x.stroke()
def stripes(x, w, y, hs):
    for h, col in hs: x.rectangle(0, y, w, h + .5); fill(x, col); y += h
    return y
def triangles(x, w, y, h, n, a, b):
    x.rectangle(0, y, w, h); fill(x, a); t = w / n
    for i in range(n): x.move_to(i * t, y + h); x.line_to((i + .5) * t, y); x.line_to((i + 1) * t, y + h); fill(x, b)
def rosette_band(x, w, y, H, n):
    e = H * .07
    y1 = stripes(x, w, y, [(e, YEL), (e, DK), (e, WHITE)])
    x.rectangle(0, y1, w, H - 6 * e); fill(x, BLUE)
    for i in range(n): rosette(x, (i + .5) * w / n, y + H / 2, (H - 6 * e) * .47)
    stripes(x, w, y + H - 3 * e, [(e, WHITE), (e, DK), (e, YEL)])
def palmette(x, cx, y, r, up=1, col=WHITE):
    x.save(); x.translate(cx, y); x.scale(1, up)
    for i in range(9):
        a = math.radians(-172 + i * 20.5); L = r * (1.0 if i in (3, 4, 5) else .92 if i in (2, 6) else .8)
        x.save(); x.rotate(a); x.move_to(r * .15, 0); x.curve_to(L * .5, -r * .11, L * .85, -r * .15, L, 0); x.curve_to(L * .85, r * .15, L * .5, r * .11, r * .15, 0)
        fill(x, col if i % 2 == 0 else LIGHT); x.restore()
    x.arc(0, 0, r * .24, 0, 7); fill(x, YEL); x.restore()
def volute(x, cx, y, s, d, col, lw):
    x.set_line_width(lw); x.set_source_rgb(*rgb(col)); x.new_path()
    for i in range(60):
        t = i / 59; a = t * 3.4 * math.pi; r = s * (1 - t * .86)
        px, py = cx + d * (s * .2 + s - r * math.cos(a)), y - s * .55 * 0 + r * math.sin(a) * .95
        (x.move_to if i == 0 else x.line_to)(px, py)
    x.stroke()
# --- bands: 2.0 m x 0.5 m rosettes, 2.0 x 0.25 stripes, 2.0 x 0.25 triangles
s, x = surf(1024, 512, BLUE)
rosette_band(x, 1024, 0, 256, 5)
stripes(x, 1024, 256, [(22, YEL), (12, DK), (20, WHITE), (20, BLUE), (20, WHITE), (12, DK), (22, YEL)])
triangles(x, 1024, 384, 100, 12, DK, WHITE); stripes(x, 1024, 484, [(28, YEL)])
s.write_to_png('/tmp/bands.png')
# --- throne-room front: one period, 2.3 m wide, 9.2 m high
W, H = 512, 2048; m = W / 2.3
s, x = surf(W, H, BLUE)
Y = lambda v: H - v * m
# foot bands; the lions walk between 0.75 and 1.95 (relief panels are laid over)
rosette_band(x, W, Y(.72), .42 * m, 5); rosette_band(x, W, Y(2.45), .42 * m, 5)
# column
cx, cw = W / 2, .42 * m
x.rectangle(cx - cw / 2, Y(6.3), cw, 3.85 * m); fill(x, YEL)
for v in np.arange(2.5, 6.25, .20):
    x.move_to(cx - cw / 2, Y(v)); x.line_to(cx, Y(v + .1)); x.line_to(cx + cw / 2, Y(v)); x.set_source_rgb(*rgb(WHITE)); x.set_line_width(4); x.stroke()
x.rectangle(cx - cw / 2, Y(6.3), 5, 3.85 * m); x.rectangle(cx + cw / 2 - 5, Y(6.3), 5, 3.85 * m); fill(x, DK)
# three pairs of volutes in light blue, white edged
for k, v in enumerate((6.25, 6.62, 6.99)):
    s_ = (.27 - .03 * k) * m
    for d in (-1, 1): volute(x, cx, Y(v), s_, d, WHITE, 17); volute(x, cx, Y(v), s_, d, LIGHT, 10)
    x.rectangle(cx - .16 * m, Y(v + .08), .32 * m, .1 * m); fill(x, YEL)
palmette(x, cx, Y(7.16), .30 * m)
# lotus chain between the columns
for off in (0, W):
    x.save(); x.translate(off, 0); x.set_line_width(7); x.set_source_rgb(*rgb(YEL)); x.move_to(0, Y(2.5)); x.line_to(0, Y(5.6)); x.stroke()
    for v in (3.3, 4.4, 5.5): palmette(x, 0, Y(v), .24 * m, 1, YEL if v == 4.4 else WHITE)
    x.restore()
# garland of double palmettes above
rosette_band(x, W, Y(7.95), .42 * m, 5)
for i in range(4):
    px = (i + .5) * W / 4; palmette(x, px, Y(8.32), .22 * m); palmette(x, px, Y(8.28), .16 * m, -1, YEL)
rosette_band(x, W, Y(9.18), .5 * m, 5)
s.write_to_png('/tmp/throne.png')
for a, b in (('/tmp/bands.png', 'bands'), ('/tmp/throne.png', 'throne')):
    im = cv2.imread(a).astype(np.float32); r = np.random.default_rng(3)
    n = cv2.resize(r.random((im.shape[0] // 9, im.shape[1] // 9)).astype(np.float32), im.shape[1::-1], interpolation=cv2.INTER_CUBIC)
    im *= (.9 + .18 * n)[..., None]
    cv2.imwrite(f'{OUT}/{b}.webp', np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
