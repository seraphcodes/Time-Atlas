// A small shape builder for a city that is square to its own axes. Shapes are
// given in world metres and collected per material, then become one mesh each.
// Walls register themselves as solid (see plan.js), so what you see is what
// stops you.
import * as THREE from 'three'
import { addSolid } from './plan'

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
  }
  grow() {
    for (const k of ['pos', 'nrm', 'col']) {
      const a = new Float32Array(this[k].length * 2)
      a.set(this[k])
      this[k] = a
    }
  }
  vert(p, n, c) {
    if ((this.n + 1) * 3 > this.pos.length) this.grow()
    const i = this.n * 3
    this.pos[i] = p[0]; this.pos[i + 1] = p[1]; this.pos[i + 2] = p[2]
    this.nrm[i] = n[0]; this.nrm[i + 1] = n[1]; this.nrm[i + 2] = n[2]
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
  lathe(x, y, z, prof, col, seg = 8, s = 1) {
    for (let i = 0; i < prof.length - 1; i++) this.cyl(x, y + prof[i][1] * s, z, prof[i][0] * s, prof[i + 1][0] * s, (prof[i + 1][1] - prof[i][1]) * s, col, seg, { cap: i === prof.length - 2, top: '#2A1C12' })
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
  // The rhythm of Babylonian walls: flat pilasters in front of a wall face.
  // side: 'n' | 's' | 'e' | 'w' = the way the wall faces; c = its position.
  pilasters(side, c, a0, a1, y0, y1, col, o = {}) {
    const { pitch = 5, w = 2.6, d = 0.45, rib = 0.18 } = o
    const n = Math.max(1, Math.round((a1 - a0) / pitch)), p = (a1 - a0) / n, s = side === 'n' || side === 'w' ? -1 : 1
    const f = side === 'n' ? 'newt' : side === 's' ? 'sewt' : side === 'e' ? 'nset' : 'nswt'
    for (let i = 0; i < n; i++) {
      const m = a0 + (i + 0.5) * p
      for (const [ww, dd] of rib ? [[w, d], [w * 0.5, d + rib]] : [[w, d]]) {
        if (side === 'n' || side === 's') this.box(m - ww / 2, c, m + ww / 2, c + s * dd, y0, y1, col, { faces: f, solid: false })
        else this.box(c, m - ww / 2, c + s * dd, m + ww / 2, y0, y1, col, { faces: f, solid: false })
      }
    }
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
      const b = { n: list.length * 3, pos: new Float32Array(list.length * 9), nrm: new Float32Array(list.length * 9), col: new Float32Array(list.length * 9) }
      list.forEach((t, j) => { for (const a of ['pos', 'nrm', 'col']) b[a].set(this[a].subarray(t * 3, t * 3 + 9), j * 9) })
      return Batch.prototype.geometry.call(b)
    })
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.n * 3
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n), 3))
    g.setAttribute('normal', new THREE.BufferAttribute(this.nrm.slice(0, n), 3))
    g.setAttribute('color', new THREE.BufferAttribute(this.col.slice(0, n), 3))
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
