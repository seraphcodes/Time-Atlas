// A small shape builder. Shapes are given in the axes of the building being
// built (see inFrame in plan.js) and collected per material, then become one
// mesh each.
// Walls register themselves as solid (see plan.js), so what you see is what
// stops you.
import * as THREE from 'three'
import { LITE, addSolid, currentFrame, inFrame } from './plan'

export { inFrame }

const cache = new Map()
const tmp = new THREE.Color()
export function rgb(hex) {
  let c = cache.get(hex)
  if (!c) {
    tmp.set(hex)
    cache.set(hex, (c = [tmp.r, tmp.g, tmp.b]))
  }
  return c
}
export const shade = (hex, k) => {
  const [r, g, b] = Array.isArray(hex) ? hex : rgb(hex)
  return [r * k, g * k, b * k]
}

export class Batch {
  constructor() {
    this.n = 0
    this.pos = new Float32Array(9 * 4096)
    this.nrm = new Float32Array(9 * 4096)
    this.col = new Float32Array(9 * 4096)
    this.rot = new Float32Array(3 * 4096) // the way the building stands, for floors
    this.bend = null // a gentle curve given to a whole building
  }
  grow() {
    for (const k of ['pos', 'nrm', 'col']) {
      const a = new Float32Array(this[k].length * 2)
      a.set(this[k])
      this[k] = a
    }
    const r = new Float32Array(this.rot.length * 2)
    r.set(this.rot)
    this.rot = r
  }
  vert(p, n, c) {
    if ((this.n + 1) * 3 > this.pos.length) this.grow()
    const i = this.n * 3, f = currentFrame()
    if (this.bend) p = [p[0], p[1] + this.bend(p[0], p[2]), p[2]]
    this.rot[this.n] = f ? (f.a * Math.PI) / 180 : 0
    if (f) {
      this.pos[i] = f.x + p[0] * f.c - p[2] * f.s; this.pos[i + 1] = f.y + p[1]; this.pos[i + 2] = f.z + p[0] * f.s + p[2] * f.c
      this.nrm[i] = n[0] * f.c - n[2] * f.s; this.nrm[i + 1] = n[1]; this.nrm[i + 2] = n[0] * f.s + n[2] * f.c
    } else {
      this.pos[i] = p[0]; this.pos[i + 1] = p[1]; this.pos[i + 2] = p[2]
      this.nrm[i] = n[0]; this.nrm[i + 1] = n[1]; this.nrm[i + 2] = n[2]
    }
    this.col[i] = c[0]; this.col[i + 1] = c[1]; this.col[i + 2] = c[2]
    this.n++
  }
  tri(a, b, c, col, n) {
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1
      n = [x / l, y / l, z / l]
    }
    const k = Array.isArray(col) ? col : rgb(col)
    this.vert(a, n, k); this.vert(b, n, k); this.vert(c, n, k)
  }
  // a, b, c, d counter-clockwise seen from outside; lo = darker foot (a, b)
  quad(a, b, c, d, col, n, foot = 1) {
    const k = Array.isArray(col) ? col : rgb(col)
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1
      n = [x / l, y / l, z / l]
    }
    const f = foot === 1 ? k : [k[0] * foot, k[1] * foot, k[2] * foot]
    this.vert(a, n, f); this.vert(b, n, f); this.vert(c, n, k)
    this.vert(a, n, f); this.vert(c, n, k); this.vert(d, n, k)
  }
  // An upright box. o.top: colour of the top; o.faces: which sides to draw
  // (n, s, e, w, t, b); o.solid: false to walk through; o.foot: shade at the foot.
  box(x0, z0, x1, z1, y0, y1, col, o = {}) {
    if (x0 > x1) [x0, x1] = [x1, x0]
    if (z0 > z1) [z0, z1] = [z1, z0]
    const f = o.faces || 'nsewt', foot = o.foot ?? 1
    if (f.includes('s')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, [0, 0, 1], foot)
    if (f.includes('n')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, [0, 0, -1], foot)
    if (f.includes('e')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, [1, 0, 0], foot)
    if (f.includes('w')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, [-1, 0, 0], foot)
    if (f.includes('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.top || col, [0, 1, 0])
    if (f.includes('b')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, [0, -1, 0])
    if (o.solid !== false && y1 - y0 > 0.12) addSolid(x0, z0, x1, z1, y0, y1)
    return this
  }
  // centred box, for furniture and small things
  cbox(x, y, z, w, h, d, col, o = {}) {
    return this.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y, y + h, col, { solid: false, faces: 'nsewtb', ...o })
  }
  // A round thing: radius r0 at the foot to r1 at the top. squash: z-scale.
  cyl(x, y, z, r0, r1, h, col, seg = 8, o = {}) {
    const k = Array.isArray(col) ? col : rgb(col)
    const sl = (r0 - r1) / (Math.hypot(h, r0 - r1) || 1)
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b)
      const A = [x + ca * r0, y, z + sa * r0], B = [x + cb * r0, y, z + sb * r0], C = [x + cb * r1, y + h, z + sb * r1], D = [x + ca * r1, y + h, z + sa * r1]
      const na = [ca, sl, sa], nb = [cb, sl, sb]
      this.vert(B, nb, k); this.vert(A, na, k); this.vert(D, na, k)
      this.vert(B, nb, k); this.vert(D, na, k); this.vert(C, nb, k)
      if (r1 > 0.001 && o.cap !== false) this.tri([x, y + h, z], C, D, o.top || k, [0, 1, 0])
    }
    if (o.solid) addSolid(x - r0 * 0.8, z - r0 * 0.8, x + r0 * 0.8, z + r0 * 0.8, y, y + h)
    return this
  }
  // a turned shape: profile [[radius, height], ...], for jars
  lathe(x, y, z, prof, col, seg = 8, s = 1, top = '#2A1C12') {
    for (let i = 0; i < prof.length - 1; i++) this.cyl(x, y + prof[i][1] * s, z, prof[i][0] * s, prof[i + 1][0] * s, (prof[i + 1][1] - prof[i][1]) * s, col, seg, { cap: i === prof.length - 2, top })
    return this
  }
  // Steps rising along an axis from y0 to y1. dir +1: up towards the high side.
  stairs(x0, z0, x1, z1, y0, y1, axis, dir, col, o = {}) {
    const len = axis === 'x' ? x1 - x0 : z1 - z0
    const n = o.n || Math.max(2, Math.round((y1 - y0) / 0.3))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * len, b = ((i + 1) / n) * len
      const ya = y0 + ((dir > 0 ? i + 1 : n - i) / n) * (y1 - y0)
      const base = o.base ?? y0
      const c = i % 2 ? col : shade(col, 0.95)
      if (axis === 'x') this.box(x0 + a, z0, x0 + b, z1, base, ya, c, { solid: false, faces: dir > 0 ? 'nswt' : 'nset' })
      else this.box(x0, z0 + a, x1, z0 + b, base, ya, c, { solid: false, faces: dir > 0 ? 'newt' : 'sewt' })
    }
    addSolid(x0, z0, x1, z1, o.base ?? y0, y1, [axis, dir > 0 ? y0 : y1, dir > 0 ? y1 : y0])
    return this
  }
  // Stepped battlements in a row from (x0, z0) to (x1, z1).
  merlons(x0, z0, x1, z1, y, col, o = {}) {
    const { w = 1.5, h = 1.5, d = 0.6, gap = 0.9, steps = 2 } = o
    const len = Math.hypot(x1 - x0, z1 - z0), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0)
    const n = Math.max(1, Math.floor((len + gap) / (w + gap))), pitch = len / n
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * pitch, cx = x0 + ((x1 - x0) * s) / len, cz = z0 + ((z1 - z0) * s) / len
      for (let k = 0; k < steps; k++) {
        const ww = (w * (steps - k)) / steps, a = y + (h * k) / steps, b = y + (h * (k + 1)) / steps
        if (alongX) this.box(cx - ww / 2, cz - d / 2, cx + ww / 2, cz + d / 2, a, b, col, { solid: false })
        else this.box(cx - d / 2, cz - ww / 2, cx + d / 2, cz + ww / 2, a, b, col, { solid: false })
      }
    }
    return this
  }
  // merlons round the edge of a roof
  crown(x0, z0, x1, z1, y, col, o = {}) {
    const e = (o.d ?? 0.6) / 2
    this.merlons(x0, z0 + e, x1, z0 + e, y, col, o); this.merlons(x0, z1 - e, x1, z1 - e, y, col, o)
    this.merlons(x0 + e, z0, x0 + e, z1, y, col, o); this.merlons(x1 - e, z0, x1 - e, z1, y, col, o)
    return this
  }
  // A wall with a round-arched opening. The wall runs along `axis` from a0 to
  // a1, and is thick from t0 to t1 across it. Opening: centre c, width w, height h.
  archWall(axis, a0, a1, t0, t1, y0, y1, c, w, h, col, o = {}) {
    const r = w / 2, ys = y0 + h - r, jamb = o.jamb || col
    const P = axis === 'x' ? (a, y, t) => [a, y, t] : (a, y, t) => [t, y, a]
    const seg = o.seg || 10
    const pier = (a, b) => (axis === 'x' ? this.box(a, t0, b, t1, y0, y1, col, { ...o, top: o.top }) : this.box(t0, a, t1, b, y0, y1, col, { ...o, top: o.top }))
    pier(a0, c - r)
    pier(c + r, a1)
    const n0 = axis === 'x' ? [0, 0, -1] : [-1, 0, 0], n1 = axis === 'x' ? [0, 0, 1] : [1, 0, 0]
    const flip = axis !== 'x'
    const Q = (A, B, C, D, k, n) => (flip ? this.quad(B, A, D, C, k, n) : this.quad(A, B, C, D, k, n))
    // jambs of the piers in another colour
    if (o.jamb) {
      const na = axis === 'x' ? [1, 0, 0] : [0, 0, 1], nb = na.map((v) => -v), e = 0.01
      Q(P(c - r + e, y0, t1), P(c - r + e, y0, t0), P(c - r + e, ys, t0), P(c - r + e, ys, t1), jamb, na)
      Q(P(c + r - e, y0, t0), P(c + r - e, y0, t1), P(c + r - e, ys, t1), P(c + r - e, ys, t0), jamb, nb)
    }
    for (let i = 0; i < seg; i++) {
      const u = Math.PI - (i / seg) * Math.PI, v = Math.PI - ((i + 1) / seg) * Math.PI
      const xa = c + r * Math.cos(u), ya = ys + r * Math.sin(u), xb = c + r * Math.cos(v), yb = ys + r * Math.sin(v)
      Q(P(xa, ya, t1), P(xb, yb, t1), P(xb, y1, t1), P(xa, y1, t1), col, n1)
      Q(P(xb, yb, t0), P(xa, ya, t0), P(xa, y1, t0), P(xb, y1, t0), col, n0)
      const m = (u + v) / 2, nn = axis === 'x' ? [-Math.cos(m), -Math.sin(m), 0] : [0, -Math.sin(m), -Math.cos(m)]
      Q(P(xa, ya, t0), P(xb, yb, t0), P(xb, yb, t1), P(xa, ya, t1), jamb, nn)
    }
    const [ax, az] = axis === 'x' ? [[c - r, c + r], [t0, t1]] : [[t0, t1], [c - r, c + r]]
    this.quad([ax[0], y1, az[1]], [ax[1], y1, az[1]], [ax[1], y1, az[0]], [ax[0], y1, az[0]], o.top || col, [0, 1, 0])
    addSolid(ax[0], az[0], ax[1], az[1], ys, y1)
    return this
  }
  // A beam or plank between two points, square in section.
  beam(a, b, w, h, col, o = {}) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, k = d.map((v) => v / L)
    let r = [k[2], 0, -k[0]], l = Math.hypot(r[0], r[2])
    r = l < 0.01 ? [1, 0, 0] : [r[0] / l, 0, r[2] / l]
    const u = [k[1] * r[2] - k[2] * r[1], k[2] * r[0] - k[0] * r[2], k[0] * r[1] - k[1] * r[0]]
    const P = (e, i, j) => [0, 1, 2].map((q) => e[q] + r[q] * i * w * 0.5 + u[q] * j * h * 0.5)
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (let i = 0; i < 4; i++) { const [p, q] = c[i], [s, t] = c[(i + 1) % 4]; const n = [0, 1, 2].map((m) => (r[m] * (p + s) + u[m] * (q + t)) / 2); this.two(P(a, p, q), P(a, s, t), P(b, s, t), P(b, p, q), col, n) }
    if (o.ends !== false) { this.two(...c.map(([i, j]) => P(a, i, j)), col, k.map((v) => -v)); this.two(...c.map(([i, j]) => P(b, i, j)), col, k) }
    return this
  }
  // a quad turned so it faces the way n points
  two(a, b, c, d, col, n) {
    const x = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), y = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), z = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])
    return x * n[0] + y * n[1] + z * n[2] >= 0 ? this.quad(a, b, c, d, col, n) : this.quad(d, c, b, a, col, n)
  }
  // Pitched roof over a rectangle, ridge along `axis`. y = eaves, rise = height of
  // the ridge. o.thick: drawn edge; gable: colour of the end walls (or null).
  gable(x0, z0, x1, z1, y, rise, axis, col, o = {}) {
    const t = o.thick ?? 0.16, under = o.under || shade(col, 0.5), g = o.gable, i = o.in ?? 0.5
    const P = axis === 'x' ? (a, h, b) => [a, h, b] : (a, h, b) => [b, h, a]
    const [a0, a1, b0, b1] = axis === 'x' ? [x0, x1, z0, z1] : [z0, z1, x0, x1], m = (b0 + b1) / 2, l = Math.hypot(rise, m - b0), up = (m - b0) / l, out = rise / l
    const N = (s) => (axis === 'x' ? [0, up, s * out] : [s * out, up, 0])
    this.two(P(a0, y, b0), P(a1, y, b0), P(a1, y + rise, m), P(a0, y + rise, m), col, N(-1)); this.two(P(a0, y, b1), P(a1, y, b1), P(a1, y + rise, m), P(a0, y + rise, m), col, N(1))
    this.two(P(a0, y - t, b0), P(a1, y - t, b0), P(a1, y + rise - t, m), P(a0, y + rise - t, m), under, N(-1).map((v) => -v)); this.two(P(a0, y - t, b1), P(a1, y - t, b1), P(a1, y + rise - t, m), P(a0, y + rise - t, m), under, N(1).map((v) => -v))
    const nb = (s) => (axis === 'x' ? [0, 0, s] : [s, 0, 0]), na = (s) => (axis === 'x' ? [s, 0, 0] : [0, 0, s])
    this.two(P(a0, y - t, b0), P(a1, y - t, b0), P(a1, y, b0), P(a0, y, b0), col, nb(-1)); this.two(P(a0, y - t, b1), P(a1, y - t, b1), P(a1, y, b1), P(a0, y, b1), col, nb(1))
    for (const [a, s] of [[a0, -1], [a1, 1]]) {
      this.two(P(a, y - t, b0), P(a, y, b0), P(a, y + rise, m), P(a, y + rise - t, m), col, na(s)); this.two(P(a, y - t, b1), P(a, y, b1), P(a, y + rise, m), P(a, y + rise - t, m), col, na(s))
      if (g) { const q = a - s * i, n = na(s), A = P(q, y - t, b0), B = P(q, y - t, b1), C = P(q, y + rise - t, m); (o.gableTo || this).wedge(A, B, C, g, n) }
    }
    if (o.solid) addSolid(x0, z0, x1, z1, y - t, y + rise * 0.5)
    return this
  }
  wedge(A, B, C, col, n) {
    const x = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), y = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), z = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])
    if (x * n[0] + y * n[1] + z * n[2] >= 0) this.tri(A, B, C, col, n); else this.tri(A, C, B, col, n)
    return this
  }
  // lean-to roof: high on side `hi` ('n','s','e','w')
  shed(x0, z0, x1, z1, yLow, yHigh, hi, col, o = {}) {
    const t = o.thick ?? 0.14, Y = (x, z) => { const k = hi === 'n' ? (z1 - z) / (z1 - z0) : hi === 's' ? (z - z0) / (z1 - z0) : hi === 'w' ? (x1 - x) / (x1 - x0) : (x - x0) / (x1 - x0); return yLow + (yHigh - yLow) * k }
    const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], T = c.map(([x, z]) => [x, Y(x, z), z]), B = c.map(([x, z]) => [x, Y(x, z) - t, z]), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
    const dx = hi === 'e' ? -1 : hi === 'w' ? 1 : 0, dz = hi === 's' ? -1 : hi === 'n' ? 1 : 0, w = dx ? x1 - x0 : z1 - z0, r = yHigh - yLow, l = Math.hypot(w, r), n = [(dx * r) / l, w / l, (dz * r) / l]
    this.two(...T, col, n); this.two(...B, o.under || shade(col, 0.5), n.map((v) => -v))
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, mx = (c[i][0] + c[j][0]) / 2 - cx, mz = (c[i][1] + c[j][1]) / 2 - cz, q = Math.hypot(mx, mz); this.two(B[i], B[j], T[j], T[i], col, [mx / q, 0, mz / q]) }
    return this
  }
  // a wall between two points on the ground, thickness w, from y0 to y1 (functions allowed)
  wall(ax, az, bx, bz, w, y0, y1, col, o = {}) {
    const L = Math.hypot(bx - ax, bz - az), a = (Math.atan2(bz - az, bx - ax) * 180) / Math.PI
    inFrame({ x: (ax + bx) / 2, z: (az + bz) / 2, y: 0, a, c: (bx - ax) / L, s: (bz - az) / L }, () => this.box(-L / 2 - (o.over || 0), -w / 2, L / 2 + (o.over || 0), w / 2, y0, y1, col, o))
    return this
  }
  // The same triangles sorted into tiles, so what is off screen is skipped.
  chunks(size = 420) {
    const bins = new Map(), P = this.pos
    for (let t = 0; t < this.n; t += 3) {
      const i = t * 3, k = Math.floor((P[i] + P[i + 3] + P[i + 6]) / 3 / size) * 4096 + Math.floor((P[i + 2] + P[i + 5] + P[i + 8]) / 3 / size)
      const b = bins.get(k)
      if (b) b.push(t)
      else bins.set(k, [t])
    }
    return [...bins.values()].map((list) => {
      const b = { n: list.length * 3, pos: new Float32Array(list.length * 9), nrm: new Float32Array(list.length * 9), col: new Float32Array(list.length * 9), rot: new Float32Array(list.length * 3) }
      list.forEach((t, j) => { b.rot.set(this.rot.subarray(t, t + 3), j * 3); for (const a of ['pos', 'nrm', 'col']) b[a].set(this[a].subarray(t * 3, t * 3 + 9), j * 9) })
      return Batch.prototype.geometry.call(b)
    })
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.n * 3
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n), 3))
    g.setAttribute('normal', new THREE.BufferAttribute(this.nrm.slice(0, n), 3))
    g.setAttribute('color', new THREE.BufferAttribute(this.col.slice(0, n), 3))
    g.setAttribute('aRot', new THREE.BufferAttribute(this.rot.slice(0, this.n), 1))
    g.computeBoundingSphere()
    return g
  }
}

// One batch per material: b.mud, b.baked, b.white, b.glaze, b.wood ...
export function batches(...names) {
  const o = {}
  for (const n of names) o[n] = new Batch()
  return o
}

// A Greek column as one shape: shaft with real flutes, swelling (entasis) and a
// capital, 1 unit = 1 m. o: { h, r0, r1, flutes, order: 'doric'|'ionic', cap, seg, base }
export function columnGeometry(o) {
  const { h, r0, r1, flutes = 20, seg = 3, rings: R0 = 7, cap = 0.86, order = 'doric', abacus = 2, lite = false } = o
  const rings = LITE && !lite ? Math.min(4, R0) : R0, b = new Batch(), white = [1, 1, 1], paint = o.paint || null, F = lite ? 10 : flutes * seg, hs = h - cap
  const R = (t) => r0 + (r1 - r0) * t + (r0 - r1) * 0.06 * Math.sin(Math.PI * t) // the swelling, slightly stronger than life so it reads
  const y0 = o.base || 0, sharp = order === 'doric'
  const ringAt = (k) => { const t = k / rings, y = y0 + (hs - y0) * t, r = R(t), out = []
    for (let i = 0; i <= F; i++) {
      const a = (i / F) * Math.PI * 2, u = lite ? 0 : (i % seg) / seg, d = lite ? 0 : Math.sin(Math.PI * u) * (Math.PI * r / flutes) * (sharp ? 0.42 : 0.62)
      out.push([Math.cos(a) * (r - d), y, Math.sin(a) * (r - d), a])
    }
    return out }
  const grid = Array.from({ length: rings + 1 }, (_, k) => ringAt(k)), sl = (r0 - r1) / hs
  for (let k = 0; k < rings; k++) for (let i = 0; i < F; i++) {
    const A = grid[k][i], B = grid[k][i + 1], C = grid[k + 1][i + 1], D = grid[k + 1][i]
    const na = (p, e) => { if (lite) return [Math.cos(p[3]), sl, Math.sin(p[3])]; const u = ((i % seg) + e) / seg, tilt = Math.cos(Math.PI * u) * (sharp ? 0.95 : 1.15), a = p[3] - tilt * 0.75; return [Math.cos(a), sl, Math.sin(a)] }
    const nA = na(A, 0), nB = na(B, 1), sh = (e) => (lite ? white : (() => { const u = ((i % seg) + e) / seg, q = 1 - 0.13 * Math.sin(Math.PI * u); return [q, q, q] })())
    const sA = sh(0), sB = sh(1)
    b.vert(B, nB, sB); b.vert(A, nA, sA); b.vert(D, nA, sA); b.vert(B, nB, sB); b.vert(D, nA, sA); b.vert(C, nB, sB)
  }
  if (order === 'doric') {
    const S = lite ? 8 : o.round || (LITE ? 14 : 28), p = [[r1, 0], [r1 * 1.05, 0.02], [r1 * 1.30, cap * 0.32], [abacus * 0.485, cap * 0.55], [abacus * 0.5, cap * 0.62], [abacus * 0.47, cap * 0.66]]
    for (let i = 0; i < p.length - 1; i++) b.cyl(0, hs + p[i][1], 0, p[i][0], p[i + 1][0], p[i + 1][1] - p[i][1], paint?.echinus && i > 2 ? paint.echinus : white, S, { cap: false })
    b.box(-abacus / 2, -abacus / 2, abacus / 2, abacus / 2, hs + cap * 0.6, h, paint?.abacus || white, { solid: false, faces: 'nsewtb' })
  } else {
    // Attic base, volutes
    const S = lite ? 8 : 24
    b.cyl(0, 0, 0, r0 * 1.42, r0 * 1.42, y0 * 0.38, white, S, { cap: true }); b.cyl(0, y0 * 0.38, 0, r0 * 1.12, r0 * 1.12, y0 * 0.26, white, S, { cap: false }); b.cyl(0, y0 * 0.64, 0, r0 * 1.25, r0 * 1.08, y0 * 0.36, white, S, { cap: true })
    const vr = cap * 0.46, w = r1 * 1.12, gold = paint?.gold || white, blue = paint?.blue || white
    b.cyl(0, hs, 0, r1, r1 * 1.18, cap * 0.35, gold, S, { cap: false })
    for (const s of [-1, 1]) {
      const cx = s * r1 * 1.12, cy = hs + cap * 0.42
      // the scroll lies along z; its spiral shows on both faces
      const N = lite ? 8 : 18
      for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, c = ((i + 1) / N) * 6.2832, P = (q, z) => [cx + Math.cos(q) * vr, cy + Math.sin(q) * vr, z], n = (q) => [Math.cos(q), Math.sin(q), 0]
        const A = P(a, -w), B = P(c, -w), C = P(c, w), D = P(a, w); b.vert(A, n(a), white); b.vert(B, n(c), white); b.vert(C, n(c), white); b.vert(A, n(a), white); b.vert(C, n(c), white); b.vert(D, n(a), white)
        for (const z of [-1, 1]) { const O = [cx, cy, z * w]; b.wedge(O, P(a, z * w), P(c, z * w), blue, [0, 0, z]) } }
      if (!lite) for (const z of [-1, 1]) for (let i = 0; i < 40; i++) { const q = (e) => { const a = (e / 40) * 6.2832 * 2.25, r = vr * (1 - e / 46); return [cx + s * Math.cos(-a + 1.57) * r * -1, cy + Math.sin(-a + 1.57) * r, z * (w + 0.012)] }; b.beam(q(i), q(i + 1), 0.035 * cap + 0.012, 0.022, gold, { ends: false }) }
    }
    b.box(-r1 * 1.12, -w, r1 * 1.12, w, hs + cap * 0.46, hs + cap * 0.88, white, { solid: false, faces: 'nsewt' }); b.box(-r1 * 1.3, -w * 1.08, r1 * 1.3, w * 1.08, hs + cap * 0.86, h, paint?.abacus || white, { solid: false, faces: 'nsewtb' })
  }
  return b.geometry()
}

// Things repeated many times: [x, y, z, sx, sy, sz, rotY, colour]
export function fillInstances(mesh, items) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0)
  items.forEach((it, i) => {
    m.compose(p.set(it[0], it[1], it[2]), q.setFromAxisAngle(Y, it[6] || 0), s.set(it[3], it[4], it[5]))
    mesh.setMatrixAt(i, m)
    if (it[7]) Array.isArray(it[7]) ? mesh.setColorAt(i, c.setRGB(...it[7])) : mesh.setColorAt(i, c.set(it[7]))
  })
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  mesh.computeBoundingSphere()
}
