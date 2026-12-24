// Pieces shared by the marble and limestone buildings: Doric beams with
// triglyphs and metopes, steps, column rows, palmettes. Local axes, metres.
import { Batch, columnGeometry, shade } from './build'
import { addSolid, currentFrame, toWorld } from './plan'

export const PENTELIC = '#E0D5BE', PENTELIC2 = '#D9CCB2', POROS = '#CDBB98', BLUE = '#3A5A88', RED = '#8E4432', GOLD = '#D9A441', DEEP = '#1B2A4A'

// all the piles of triangles for one building, one per material
export const pile = (...names) => Object.fromEntries(names.map((n) => [n, new Batch()]))

// steps round a rectangle (hx, hz = half size of the top); returns the top height
export function steps(b, hx, hz, risers, tread, col, o = {}) {
  let y = o.y0 || 0
  const n = risers.length, segs = o.segs || 1
  risers.forEach((r, i) => {
    const e = tread * (n - 1 - i), X = hx + e, Z = hz + e, last = i === n - 1, inner = last ? 0 : 1
    for (let k = 0; k < segs; k++) {
      const a = -X + (2 * X * k) / segs, c = -X + (2 * X * (k + 1)) / segs, f = (k ? '' : 'w') + (k === segs - 1 ? 'e' : '')
      if (inner && !o.full) { b.box(a, Z - tread - 0.05, c, Z, y, y + r, col, { faces: 'st' + f, solid: false }); b.box(a, -Z, c, -Z + tread + 0.05, y, y + r, col, { faces: 'nt' + f, solid: false }) }
      else b.box(a, -Z, c, Z, y, y + r, col, { faces: 'nst' + f, solid: false })
    }
    if (inner && !o.full) { b.box(X - tread - 0.05, -Z, X, Z, y, y + r, col, { faces: 'et', solid: false }); b.box(-X, -Z, -X + tread + 0.05, Z, y, y + r, col, { faces: 'wt', solid: false }) }
    addSolid(-X, -Z, X, Z, (o.y0 || 0) - 3, y + r)
    y += r
  })
  return y
}

// A Doric beam. axis: 'x' or 'z'; from a0 to a1 along it; c = centre line across;
// out = +1 or -1, the side the ornament faces; tri = centres of the triglyphs.
export function doric(q, axis, a0, a1, c, out, y, tri, o = {}) {
  const { arch = 1.35, fr = 1.345, gei = 0.6, half = 0.885, tw = 0.845, proj = 0.72, col = PENTELIC, plain = false, metope = RED, blue = BLUE, inner = true, mutules = true } = o
  const m = q.big || q.marble || q.lime, small = q.marble || q.lime, p = q.paint, f = c + out * half, i = c - out * half
  const B = (b, u0, u1, v0, v1, h0, h1, k, s = false) => (axis === 'x' ? b.box(u0, v0, u1, v1, h0, h1, k, { solid: s, faces: 'nsewtb' }) : b.box(v0, u0, v1, u1, h0, h1, k, { solid: s, faces: 'nsewtb' }))
  // architrave, bay by bay so the curve of the temple can run through it
  const cuts = [a0, ...tri.filter((_, k) => k % 2 === 0 && k > 0 && k < tri.length - 1), a1]
  for (let k = 0; k < cuts.length - 1; k++) {
    B(m, cuts[k], cuts[k + 1], i, f, y, y + arch, col)
    B(p, cuts[k], cuts[k + 1], f - out * 0.02, f + out * 0.05, y + arch - 0.12, y + arch, plain ? col : metope) // taenia
    if (inner) B(m, cuts[k], cuts[k + 1], i, f - out * 0.16, y + arch, y + arch + fr, col)
    else B(m, cuts[k], cuts[k + 1], c, f - out * 0.16, y + arch, y + arch + fr, col)
    // cornice: a sloping soffit is simplified to a flat one with mutules
    B(small, cuts[k] - (k ? 0 : proj), cuts[k + 1] + (k === cuts.length - 2 ? proj : 0), i, f + out * proj, y + arch + fr, y + arch + fr + gei * 0.72, col)
    B(small, cuts[k] - (k ? 0 : proj + 0.06), cuts[k + 1] + (k === cuts.length - 2 ? proj + 0.06 : 0), i, f + out * (proj + 0.06), y + arch + fr + gei * 0.72, y + arch + fr + gei, col)
  }
  const y1 = y + arch
  tri.forEach((t, k) => {
    B(p, t - tw / 2, t + tw / 2, f - out * 0.17, f, y1, y1 + fr - 0.12, plain ? col : shade(blue, 0.62))
    for (const e of [-1, 0, 1]) B(p, t + (e - 0.32) * tw * 0.36, t + (e + 0.32) * tw * 0.36, f - out * 0.02, f + out * 0.045, y1, y1 + fr - 0.13, plain ? col : blue)
    B(p, t - tw / 2 - 0.02, t + tw / 2 + 0.02, f - out * 0.05, f + out * 0.07, y1 + fr - 0.13, y1 + fr, plain ? col : blue)
    B(p, t - tw / 2, t + tw / 2, f - out * 0.02, f + out * 0.06, y1 - 0.20, y1 - 0.12, plain ? col : blue)
    if (!o.lite) for (let g = 0; g < 6; g++) small.cyl(...(axis === 'x' ? [t + (g - 2.5) * tw * 0.165, y1 - 0.26, f + out * 0.03] : [f + out * 0.03, y1 - 0.26, t + (g - 2.5) * tw * 0.165]), 0.035, 0.024, 0.06, col, 5, { cap: false })
    if (mutules) for (const e of k < tri.length - 1 ? [0, 0.5] : [0]) { const u = t + (e ? (tri[k + 1] - t) / 2 : 0); B(p, u - tw / 2, u + tw / 2, f + out * 0.08, f + out * (proj - 0.08), y1 + fr - 0.045, y1 + fr + 0.01, plain ? col : blue) }
    if (k < tri.length - 1) B(p, t + tw / 2, tri[k + 1] - tw / 2, f - out * 0.17, f - out * 0.12, y1, y1 + fr, plain ? shade(col, 0.96) : metope) // metope slab
  })
  return y + arch + fr + gei
}
// centres for the triglyphs over a row of column axes, with corner ones pushed out
export function triglyphs(axes, half, tw) {
  const t = []
  axes.forEach((a, i) => { t.push(a); if (i < axes.length - 1) t.push((a + axes[i + 1]) / 2) })
  if (half) { const e = half - tw / 2, d0 = t[0] + 0, d1 = t[t.length - 1]; const s = -e - d0, r = e - d1; t[0] += s; t[1] += s * 0.45; t[t.length - 1] += r; t[t.length - 2] += r * 0.45 }
  return t
}
// a palmette standing upright (roof edge, stele, akroterion)
export function palmette(b, x, y, z, s, axis, col, core) {
  const P = (u, v, w = 0) => (axis === 'x' ? [x + u * s, y + v * s, z + w * s] : [x + w * s, y + v * s, z + u * s]), n = axis === 'x' ? [0, 0, 1] : [1, 0, 0], N = n.map((v) => -v)
  for (let i = -3; i <= 3; i++) { const a = i * 0.36, L = 1 - Math.abs(i) * 0.09, wx = 0.12, dx = Math.sin(a), dy = Math.cos(a); const A = P(0, 0.12), B = P(dx * L * 0.6 + dy * wx, 0.12 + dy * L * 0.6 - dx * wx, 0), C = P(dx * L, 0.12 + dy * L), D = P(dx * L * 0.6 - dy * wx, 0.12 + dy * L * 0.6 + dx * wx, 0), k = i % 2 ? col : core
    for (const [o, m] of [[0.05, n], [-0.05, N]]) { const q = (p) => (axis === 'x' ? [p[0], p[1], p[2] + o * s] : [p[0] + o * s, p[1], p[2]]); b.two(q(A), q(B), q(C), q(D), k, m) } }
  if (axis === 'x') b.box(x - 0.3 * s, z - 0.09 * s, x + 0.3 * s, z + 0.09 * s, y - 0.02, y + 0.2 * s, col, { solid: false }); else b.box(x - 0.09 * s, z - 0.3 * s, x + 0.09 * s, z + 0.3 * s, y - 0.02, y + 0.2 * s, col, { solid: false })
}
// Collects columns (local position) as instances for <Many>, and makes them solid.
export function columns(list, kind, x, y, z, o = {}) {
  const f = currentFrame(), [wx, wz] = f ? toWorld(f, x, z) : [x, z], r = o.r || 0.9, s = o.s || 1, sy = o.sy || 1
  list.push([wx, y + (f ? f.y : 0), wz, s, sy, s, -((f ? f.a : 0) + (o.turn || 0)) * (Math.PI / 180), o.col || PENTELIC, kind])
  if (o.solid !== false) addSolid(x - r * 0.75, z - r * 0.75, x + r * 0.75, z + r * 0.75, y, y + 5)
}
export const colKind = (o) => ({ near: columnGeometry(o), far: columnGeometry({ ...o, lite: true, rings: 3 }) })
// statues: [name, x, y, z, scale, yaw degrees, sx?] in local axes → world instance
export const placeStatue = (x, y, z, s, yaw = 0, flat = 1) => { const f = currentFrame(), [wx, wz] = f ? toWorld(f, x, z) : [x, z]; return { p: [wx, y + (f ? f.y : 0), wz], s, r: ((yaw - (f ? f.a : 0)) * Math.PI) / 180, flat } }
