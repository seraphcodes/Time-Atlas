// The fortifications: the double inner wall (Imgur-Enlil and Nemet-Enlil), the
// moat quays, the river wall, the citadel's forts, the bridge, and far out the
// long wall of Nebuchadnezzar. Thicknesses, tower sizes, moat width and bridge
// piers are from excavation; heights are inferred.
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Batch, batches, fillInstances, shade } from './build'
import { MATS } from './materials'
import { BRIDGE, CANALS, CITY, EFORT, HEGALLA, LITE, MOAT, NPALACE, OUTER, RIVER, WATER_Y, WFORT, addSolid, heightAt, lerp, riverHalf } from './plan'
import { BAKED, MUD, STREET_BLUE } from './Gate'
import { block } from './mass'

const ROOF = '#AD9068'
const M = LITE ? { w: 2.4, h: 1.5, d: 0.7, gap: 1.8, steps: 1 } : { w: 1.9, h: 1.6, d: 0.7, gap: 1.3 }

// One side of the inner double wall. `out` = +1/-1 the way it faces.
function side(b, axis, a0, a1, c, out, gates) {
  const P = (u0, u1, v0, v1, y0, y1, col, o) => (axis === 'x' ? b.mud.box(u0, Math.min(v0, v1), u1, Math.max(v0, v1), y0, y1, col, o) : b.mud.box(Math.min(v0, v1), u0, Math.max(v0, v1), u1, y0, y1, col, o))
  const row = (u0, u1, v, y, o) => (axis === 'x' ? b.mud.merlons(u0, v, u1, v, y, MUD, o) : b.mud.merlons(v, u0, v, u1, y, MUD, o))
  const cuts = gates.slice().sort((p, q) => p - q), spans = []
  let s = a0
  for (const g of cuts) { spans.push([s, g - 9]); s = g + 9 }
  spans.push([s, a1])
  for (const [p, q] of spans) {
    if (q - p < 4) continue
    P(p, q, c, c + out * 6.5, 0, 15, MUD, { top: ROOF }) // main wall
    P(p, q, c + out * 13.7, c + out * 17.4, 0, 9.5, MUD, { top: ROOF }) // front wall
    row(p, q, c + out * 6.1, 15, M); row(p, q, c + out * 17, 9.5, { ...M, h: 1.4 })
    const n = Math.max(1, Math.round((q - p) / 25)), st = (q - p) / n
    for (let i = 0; i < n; i++) {
      const m = p + (i + 0.5) * st, big = i % 2 === 0
      const [w, d] = big ? [11.4, 17.7] : [9.4, 8]
      const v0 = c + out * (3.25 - Math.min(d / 2, 5.4)), v1 = c + out * (3.25 + Math.min(d / 2, 7.2))
      P(m - w / 2, m + w / 2, v0, v1, 0, big ? 20.5 : 18.5, MUD, { top: ROOF })
      const y = big ? 20.5 : 18.5
      if (axis === 'x') b.mud.crown(m - w / 2, Math.min(v0, v1), m + w / 2, Math.max(v0, v1), y, MUD, { ...M, w: 1.8 })
      else b.mud.crown(Math.min(v0, v1), m - w / 2, Math.max(v0, v1), m + w / 2, y, MUD, { ...M, w: 1.8 })
      P(m - 2.8, m + 2.8, c + out * 13, c + out * 18.8, 0, 12.5, MUD, { top: ROOF }) // small tower of the front wall
      row(m - 2.8, m + 2.8, c + out * 18.5, 12.5, { ...M, w: 1.4, gap: 0.7 })
    }
  }
  // gates: towers and an arched passage through both walls
  for (const g of cuts) {
    for (const k of [-1, 1]) {
      const u0 = g + k * 9, u1 = g + k * 2.4
      P(Math.min(u0, u1), Math.max(u0, u1), c - out * 4, c + out * 9, 0, 22, MUD, { top: ROOF })
      P(Math.min(u0, u1), Math.max(u0, u1), c + out * 12, c + out * 20, 0, 15.5, MUD, { top: ROOF })
      const cr = (v0, v1, y) => (axis === 'x' ? b.glaze.crown(Math.min(u0, u1), Math.min(v0, v1), Math.max(u0, u1), Math.max(v0, v1), y, STREET_BLUE, M) : b.glaze.crown(Math.min(v0, v1), Math.min(u0, u1), Math.max(v0, v1), Math.max(u0, u1), y, STREET_BLUE, M))
      cr(c - out * 4, c + out * 9, 22); cr(c + out * 12, c + out * 20, 15.5)
    }
    const yg = heightAt(axis === 'x' ? g : c, axis === 'x' ? c : g)
    for (const [v0, v1, top] of [[c - out * 1.5, c + out * 6.5, 17], [c + out * 13.7, c + out * 18, 11.5]])
      b.mud.archWall(axis, g - 2.4, g + 2.4, Math.min(v0, v1), Math.max(v0, v1), yg, top, g, 4.4, top === 17 ? 8 : 6.5, MUD, { top: ROOF, seg: 12 })
    // the causeway over the moat
    const mv = c + out * 18, mw = c + out * (MOAT.gap + MOAT.w + 6)
    P(g - 5, g + 5, mv, mw, -8, 1.85, BAKED)
    for (const k of [-1, 1]) P(g + k * 5 - 0.3, g + k * 5 + 0.3, mv, mw, 1.8, 2.75, BAKED)
  }
  // baked-brick quay along the inside of the moat
}

// a wall that follows a line of points: thickness to the left of the line
function along(b, pts, t, y0, y1, col, o = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / l) * t, nz = ((bx - ax) / l) * t
    const A = [ax, az], B = [bx, bz], C = [bx + nx, bz + nz], D = [ax + nx, az + nz]
    const q = (p, r, k) => b.quad([p[0], y0, p[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [p[0], y1, p[1]], k)
    q(B, A, col); q(D, C, col)
    b.quad([A[0], y1, A[1]], [B[0], y1, B[1]], [C[0], y1, C[1]], [D[0], y1, D[1]], o.top || col, [0, 1, 0])
    if (o.ends) { q(A, D, col); q(C, B, col) }
    if (o.solid) addSolid(Math.min(ax, bx, C[0], D[0]), Math.min(az, bz), Math.max(ax, bx, C[0], D[0]), Math.max(az, bz), y0, y1)
  }
}
const riverX = (z, s) => {
  let i = 0
  while (i < RIVER.length - 2 && z > RIVER[i + 1][1]) i++
  const [a, b] = [RIVER[i], RIVER[i + 1]]
  const slope = (b[0] - a[0]) / (b[1] - a[1])
  return lerp(a[0], b[0], (z - a[1]) / (b[1] - a[1])) + s * riverHalf(z) * Math.sqrt(1 + slope * slope)
}

function build() {
  const b = batches('mud', 'baked', 'glaze', 'wood', 'plaster')
  const { x0, x1, z0, z1 } = CITY
  // north side, east of the citadel and west of the river
  side(b, 'x', 360, x1, z0, -1, [])
  side(b, 'x', x0, riverX(z0, -1) - 6, z0, -1, [-960, -420])
  side(b, 'x', riverX(z1, 1) + 6, x1, z1, 1, [372])
  side(b, 'x', x0, riverX(z1, -1) - 6, z1, 1, [-720])
  side(b, 'z', z0 - 6, z1 + 6, x1, 1, [-230, 500])
  side(b, 'z', z0 - 6, z1 + 6, x0, -1, [212])
  // the river wall and quay, with openings at the bridge and the landing place
  for (const s of [1, -1]) {
    const runs = s > 0 ? [[-575, 196], [420, 1080]] : [[-700, 202], [222, 1080]]
    const quay = []
    for (let z = s > 0 ? -575 : -700; z <= 1080; z += 25) quay.push([riverX(z, s) + s * 1, z])
    along(b.baked, s > 0 ? quay.slice().reverse() : quay, 4.5, -8, 2.5, BAKED, { solid: true })
    for (const [p, q] of runs) {
      const w = []
      for (let z = p; z <= q + 1; z += (q - p) / Math.round((q - p) / 25)) w.push([riverX(z, s) + s * 9, z])
      along(b.mud, s > 0 ? w.slice().reverse() : w, 3, 0, 7.5, MUD, { top: ROOF, solid: true, ends: true })
      for (let i = 1; i < w.length - 1; i += 2) { const [wx, wz] = w[i]; b.mud.box(wx - (s > 0 ? 1.2 : 4.2), wz - 3, wx + (s > 0 ? 4.2 : 1.2), wz + 3, 0, 10, MUD, { top: ROOF }) }
    }
  }
  // ---------- the bridge: boat-shaped piers 21 x 9 m, 9 m apart, a timber deck
  const Bz = BRIDGE.z, piers = 6, span = BRIDGE.x1 - BRIDGE.x0
  for (let i = 0; i < piers; i++) {
    const cx = BRIDGE.x0 + ((i + 0.5) * (span + 2)) / piers + 0
    b.baked.box(cx - 4.5, Bz - 7, cx + 4.5, Bz + 10.5, -9, 1.9, BAKED, { faces: 'sewt' })
    // the bow points upstream (north)
    const y0 = -9, y1 = 1.9, bow = [cx, Bz - 14.5], L = [cx - 4.5, Bz - 7], R = [cx + 4.5, Bz - 7]
    for (let k = 0; k < 4; k++) {
      const c1 = (t) => { const e = Math.sin((t * Math.PI) / 2); return [[lerp(L[0], bow[0], t), lerp(L[1], bow[1], e)], [lerp(R[0], bow[0], t), lerp(R[1], bow[1], e)]] }
      const [p0, q0] = c1(k / 4), [p1, q1] = c1((k + 1) / 4)
      b.baked.quad([p1[0], y0, p1[1]], [p0[0], y0, p0[1]], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]], BAKED)
      b.baked.quad([q0[0], y0, q0[1]], [q1[0], y0, q1[1]], [q1[0], y1, q1[1]], [q0[0], y1, q0[1]], BAKED)
      b.baked.quad([p0[0], y1, p0[1]], [q0[0], y1, q0[1]], [q1[0], y1, q1[1]], [p1[0], y1, p1[1]], BAKED, [0, 1, 0])
    }
    b.baked.box(cx - 3.6, Bz - 3.2, cx + 3.6, Bz + 3.2, 1.9, 2.75, '#C9B490') // stone course under the beams
  }
  const dy = BRIDGE.y
  for (const k of [-2, -0.7, 0.7, 2]) b.wood.box(BRIDGE.x0 - 3, Bz + k - 0.2, BRIDGE.x1 + 3, Bz + k + 0.2, dy - 0.65, dy - 0.15, '#6B4A2C', { solid: false, faces: 'nsewtb' })
  for (let x = BRIDGE.x0 - 3; x < BRIDGE.x1 + 3; x += LITE ? 1.2 : 0.62) b.wood.box(x, Bz - 2.7, x + (LITE ? 1.1 : 0.55), Bz + 2.7, dy - 0.15, dy, shade('#8A6540', 0.85 + ((x * 7.3) % 1 + 1) % 1 * 0.3), { solid: false, faces: 'nsewtb' })
  addSolid(BRIDGE.x0 - 3, Bz - 2.6, BRIDGE.x1 + 3, Bz + 2.6, dy - 0.5, dy)
  for (const k of [-1, 1]) {
    b.wood.box(BRIDGE.x0 - 3, Bz + k * 2.6 - 0.05, BRIDGE.x1 + 3, Bz + k * 2.6 + 0.05, dy + 0.95, dy + 1.05, '#6B4A2C', { solid: false, faces: 'nsewtb' })
    for (let x = BRIDGE.x0; x < BRIDGE.x1; x += 3) b.wood.box(x - 0.06, Bz + k * 2.6 - 0.06, x + 0.06, Bz + k * 2.6 + 0.06, dy, dy + 1, '#6B4A2C', { solid: false })
    addSolid(BRIDGE.x0 - 3, Bz + k * 2.6 - 0.1, BRIDGE.x1 + 3, Bz + k * 2.6 + 0.1, dy, dy + 1.05)
  }
  b.baked.box(BRIDGE.x1 + 2, Bz - 6, BRIDGE.x1 + 18, Bz + 6, -6, 2.62, BAKED); b.baked.stairs(BRIDGE.x1 + 3, Bz - 2.7, BRIDGE.x1 + 9, Bz + 2.7, 2.6, dy, 'x', -1, BAKED, { base: 0 })
  b.baked.box(BRIDGE.x0 - 18, Bz - 6, BRIDGE.x0 - 2, Bz + 6, -6, 2.62, BAKED); b.baked.stairs(BRIDGE.x0 - 9, Bz - 2.7, BRIDGE.x0 - 3, Bz + 2.7, 2.6, dy, 'x', 1, BAKED, { base: 0 })

  // ---------- the citadel ----------
  // West Fortification in the river: baked-brick walls up to 20 m thick
  const W = [WFORT.x0, WFORT.z0, WFORT.x1, WFORT.z1]
  block(b.baked, W, { y: 4, h: 11, base: -8, color: BAKED, roof: ROOF, holes: [[W[0] + 20, W[1] + 22, W[2] - 17, W[1] + 130], [W[0] + 20, W[1] + 150, W[2] - 17, W[3] - 22]] })
  for (let z = W[1] + 8; z < W[3]; z += 26) for (const [x, d] of [[W[0], -3.5], [W[2], 3]]) { b.baked.box(x, z - 5, x + d, z + 5, -8, 17.5, BAKED, { top: ROOF }); b.baked.crown(Math.min(x, x + d) - (d < 0 ? 0 : 5), z - 5, Math.max(x, x + d) + (d < 0 ? 5 : 0), z + 5, 17.5, BAKED, M) }
  b.baked.crown(W[0], W[1], W[2], W[3], 16, BAKED, M)
  // North Palace: a high terrace with a second palace on it, beside the street
  const N = [NPALACE.x0, NPALACE.z0, NPALACE.x1, NPALACE.z1]
  b.baked.box(...N, -4, 15, BAKED, { top: '#A88862' })
  b.baked.pilasters('n', N[1], N[0] + 4, N[2] - 4, 0, 15, BAKED, { pitch: 14, w: 7.5, d: 1.6, rib: 0.3 }); b.baked.pilasters('w', N[0], N[1] + 4, N[3] - 4, 0, 15, BAKED, { pitch: 14, w: 7.5, d: 1.6, rib: 0.3 })
  b.glaze.crown(...N, 15, STREET_BLUE, { ...M, w: 2.2, h: 1.9 })
  const np = [150, -905, 284, -775]
  block(b.plaster, np, { y: 15, h: 10, base: 14, color: '#D9C6A4', roof: ROOF, floorBatch: b.baked, holes: [[236, -868, 270, -831], [170, -865, 203, -830], [215, -800, 224, -790], [165, -802, 174, -792], [240, -806, 252, -796], [210, -890, 219, -880]] })
  b.glaze.crown(...np, 26, STREET_BLUE, { ...M, w: 1.8 })
  b.plaster.box(232, -826, 266, -812, 25, 30, '#D9C6A4', { top: ROOF }); b.plaster.box(168, -826, 206, -814, 25, 29, '#D9C6A4', { top: ROOF })
  for (const s of ['n', 'w', 's', 'e']) { const c = { n: np[1], s: np[3], w: np[0], e: np[2] }[s], a = s === 'n' || s === 's' ? [np[0], np[2]] : [np[1], np[3]]; b.plaster.pilasters(s, c, a[0] + 3, a[1] - 3, 15, 25, '#D9C6A4', { pitch: 6.5, w: 3, d: 0.6, rib: 0.2 }) }
  // East Fortification: thick walls round a wide yard with stores and barracks
  const E = [EFORT.x0, EFORT.z0, EFORT.x1, EFORT.z1]
  block(b.mud, E, { y: 5, h: 13, base: 0, color: MUD, roof: ROOF, holes: [[E[0] + 14, E[1] + 16, E[2] - 14, E[3] - 14]] })
  b.mud.crown(...E, 18, MUD, M)
  for (let x = E[0] + 20; x < E[2]; x += 34) { b.mud.box(x - 5.5, E[1] - 4, x + 5.5, E[1] + 9, 0, 22, MUD, { top: ROOF }); b.mud.crown(x - 5.5, E[1] - 4, x + 5.5, E[1] + 9, 22, MUD, M) }
  for (let z = E[1] + 20; z < E[3]; z += 34) { b.mud.box(E[2] - 9, z - 5.5, E[2] + 4, z + 5.5, 0, 22, MUD, { top: ROOF }); b.mud.crown(E[2] - 9, z - 5.5, E[2] + 4, z + 5.5, 22, MUD, M) }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
    const x = E[0] + 34 + i * 46, z = E[1] + 34 + j * 84
    block(b.mud, [x, z, x + 34, z + 52], { y: 5, h: 5.5, base: 4, color: shade(MUD, 0.95 + 0.05 * ((i + j) % 3)), roof: ROOF, holes: [[x + 7, z + 9, x + 27, z + 43]] })
  }
  // walls joining the gate to the citadel and the city wall
  b.mud.box(351, -742, 372, -690, 0, 26, MUD, { top: ROOF }); b.glaze.crown(351, -742, 372, -690, 26, STREET_BLUE, M)
  b.mud.box(302, -752, 323, -712, 0, 26, MUD, { top: ROOF }); b.glaze.crown(302, -752, 323, -712, 26, STREET_BLUE, M)
  b.mud.box(300, -742, 327, -729, 0, 25.5, MUD, { top: ROOF }); b.mud.box(347, -742, 372, -729, 0, 25.5, MUD, { top: ROOF })
  // moat quays: a baked-brick face where the city meets the water
  const g = MOAT.gap - 1
  b.baked.box(700, z0 - g - 3, x1 + g + 3, z0 - g, -8, 2.5, BAKED); b.baked.box(x1 + g, z0 - g - 3, x1 + g + 3, z1 + g + 3, -8, 2.5, BAKED); b.baked.box(riverX(z1 + g, 1) - 2, z1 + g, x1 + g + 3, z1 + g + 3, -8, 2.5, BAKED)
  b.baked.box(x0 - g - 3, z0 - g - 3, riverX(z0 - g, -1) + 2, z0 - g, -8, 2.5, BAKED); b.baked.box(x0 - g - 3, z0 - g - 3, x0 - g, z1 + g + 3, -8, 2.5, BAKED); b.baked.box(x0 - g - 3, z1 + g, riverX(z1 + g, -1) + 2, z1 + g + 3, -8, 2.5, BAKED)
  // the Libil-hegalla canal: a narrow brick channel south of the palace
  const H = HEGALLA
  for (const k of [-1, 1]) b.baked.box(H.x0, H.z + k * (H.w / 2 + 0.6) - 0.6, H.x1, H.z + k * (H.w / 2 + 0.6) + 0.6, -5, 4.1, BAKED, { faces: 'nst', solid: true })
  b.baked.box(325, H.z - 3.2, 349, H.z + 3.2, 4, 9.75, BAKED)
  return b
}

// ---------- the outer wall: repeated lengths, turned to follow the line ----------
function outerPiece() {
  const b = new Batch(), o = { solid: false }
  b.box(-13, -3.5, 13, 3.5, 0, 12, '#ffffff', { ...o, top: '#EADFCB' })
  b.box(-4.5, -5, 4.5, 6.5, 0, 15, '#ffffff', { ...o, top: '#EADFCB' })
  b.merlons(-13, 3.1, 13, 3.1, 12, '#ffffff', { ...M, w: 2.4, gap: 1.6 })
  b.merlons(-4.5, 6.1, 4.5, 6.1, 15, '#ffffff', { ...M, w: 2, gap: 1.2 })
  b.box(-13, 12, 13, 15, -1, 6, '#ffffff', o)
  return b.geometry()
}
function OuterWall() {
  const ref = useRef()
  const geo = useMemo(outerPiece, [])
  const items = useMemo(() => {
    const out = []
    for (let i = 0; i < OUTER.length - 1; i++) {
      const [ax, az] = OUTER[i], [bx, bz] = OUTER[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 26)), ang = -Math.atan2(bz - az, bx - ax)
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = lerp(ax, bx, t), z = lerp(az, bz, t)
        out.push([x, heightAt(x, z) - 0.5, z, l / n / 26, 1, 1, ang + Math.PI, shade(MUD, 0.94 + ((k * 7) % 5) * 0.03)])
      }
    }
    return out
  }, [])
  useLayoutEffect(() => fillInstances(ref.current, items), [items])
  return <instancedMesh ref={ref} args={[geo, MATS.mud, items.length]} castShadow={!LITE} receiveShadow />
}

// Farm canals run between raised banks, higher than the fields they water.
function canalGeometry() {
  const bank = new Batch(), water = []
  for (const c of CANALS) {
    const pts = []
    for (let i = 0; i < c.pts.length - 1; i++) {
      const [ax, az] = c.pts[i], [bx, bz] = c.pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 60)
      for (let k = 0; k < n; k++) pts.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)])
    }
    pts.push(c.pts[c.pts.length - 1])
    const N = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] })
    const at = (i, off, y) => [pts[i][0] + N[i][0] * off, (y === null ? heightAt(pts[i][0], pts[i][1]) - 0.4 : y), pts[i][1] + N[i][1] * off]
    const h = c.w / 2
    for (let i = 0; i < pts.length - 1; i++) {
      for (const s of [-1, 1]) {
        const prof = [[h - 0.5, 1.2], [h + 1.4, 3.1], [h + 3.2, 3.1], [h + 8, null]]
        for (let k = 0; k < 3; k++) {
          const A = at(i, s * prof[k][0], prof[k][1]), B = at(i + 1, s * prof[k][0], prof[k][1]), C = at(i + 1, s * prof[k + 1][0], prof[k + 1][1]), D = at(i, s * prof[k + 1][0], prof[k + 1][1])
          const col = ['#5E5434', '#8E7A52', '#6E7040'][k]
          s > 0 ? bank.quad(A, D, C, B, col) : bank.quad(A, B, C, D, col)
        }
      }
      const a = at(i, -h, 1.9), b2 = at(i, h, 1.9), c2 = at(i + 1, h, 1.9), d = at(i + 1, -h, 1.9)
      water.push(...a, ...b2, ...c2, ...a, ...c2, ...d)
    }
  }
  const H = HEGALLA
  const q = [[H.x0, 1, H.z - H.w / 2], [H.x0, 1, H.z + H.w / 2], [H.x1, 1, H.z + H.w / 2], [H.x1, 1, H.z - H.w / 2]]
  water.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3])
  const w = new THREE.BufferGeometry()
  w.setAttribute('position', new THREE.Float32BufferAttribute(water, 3))
  return { bank: bank.geometry(), water: w }
}

export function Walls({ water }) {
  const geos = useMemo(() => Object.entries(build()).filter(([, v]) => v.n).flatMap(([k, v]) => v.chunks().map((g, i) => [k, g, k + i])), [])
  const canals = useMemo(canalGeometry, [])
  return (
    <group>
      {geos.map(([k, g, id]) => <mesh key={id} geometry={g} material={MATS[k]} castShadow receiveShadow />)}
      <OuterWall />
      <mesh geometry={canals.bank} material={MATS.plain} receiveShadow />
      <mesh geometry={canals.water} material={water} />
    </group>
  )
}
