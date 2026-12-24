// Babylonian buildings are thick blocks of rooms with open courts cut into
// them. These helpers fill a rectangle with building, leave the courts and the
// halls open, and dress the walls.
import { addSolid } from './plan'
import { shade } from './build'

// [x0, z0, x1, z1] minus a list of holes, as a set of boxes
export function minus(rect, holes) {
  const zs = [...new Set([rect[1], rect[3], ...holes.flatMap((h) => [h[1], h[3]])])].filter((z) => z >= rect[1] && z <= rect[3]).sort((a, b) => a - b)
  const out = []
  for (let i = 0; i < zs.length - 1; i++) {
    const a = zs[i], b = zs[i + 1], m = (a + b) / 2
    let xs = [[rect[0], rect[2]]]
    for (const h of holes) {
      if (m < h[1] || m > h[3]) continue
      xs = xs.flatMap(([p, q]) => (h[2] <= p || h[0] >= q ? [[p, q]] : [[p, Math.max(p, h[0])], [Math.min(q, h[2]), q]].filter(([u, v]) => v - u > 0.01)))
    }
    for (const [p, q] of xs) {
      const last = out.find((o) => o[0] === p && o[2] === q && o[3] === a)
      if (last) last[3] = b
      else out.push([p, a, q, b])
    }
  }
  return out
}

// A block of rooms round courts. o: y (floor), h (roof above floor), base
// (bottom), holes (courts, halls and passages), color, roof.
export function block(b, rect, o) {
  const { y, h, base = y - 5, holes = [], color, roof = '#A98A64', floor = '#A88862', parapet = 1.0, floorBatch = b } = o
  for (const r of minus(rect, holes)) {
    b.box(r[0], r[1], r[2], r[3], base, y + h, color, { top: roof })
  }
  for (const c of holes) {
    // the paved court; its walls belong to the blocks around it
    floorBatch.box(c[0], c[1], c[2], c[3], base, y, floor, { faces: 't' })
    // a low parapet round the court
    if (parapet && c[2] - c[0] > 5 && c[3] - c[1] > 5 && !c[4]) ring(b, c, y + h, parapet, 0.45, color, -1)
  }
  if (parapet) ring(b, rect, y + h, parapet, 0.5, color, 1)
  return b
}
// a thin wall round a rectangle: inside (side 1) or outside (side -1) its edge
export function ring(b, [x0, z0, x1, z1], y, h, t, col, side = 1) {
  const o = side > 0 ? 0 : -t, i = side > 0 ? t : 0, s = { solid: false }
  b.box(x0 + o, z0 + o, x1 - o, z0 + i, y, y + h, col, s); b.box(x0 + o, z1 - i, x1 - o, z1 - o, y, y + h, col, s)
  b.box(x0 + o, z0 + i, x0 + i, z1 - i, y, y + h, col, s); b.box(x1 - i, z0 + i, x1 - o, z1 - i, y, y + h, col, s)
}
// A covered passage or hall cut through a block: floor to `clear` is open, the
// roof closes above it. Ends get a round or flat opening from archWall.
export function cover(b, [x0, z0, x1, z1], y, clear, top, col, roof) {
  b.box(x0, z0, x1, z1, y + clear, top, col, { faces: 'nsewtb', top: roof || col, solid: false })
  addSolid(x0, z0, x1, z1, y + clear, top)
}
// Two flat towers beside a door, as at every temple and palace entrance.
// side: the way the wall faces, c its position, m the middle of the door.
export function doorTowers(b, side, c, m, y, h, col, o = {}) {
  const { gap = 5, w = 5, d = 1.8, crown = null, base = y - 4 } = o
  const s = side === 'n' || side === 'w' ? -1 : 1
  for (const k of [-1, 1]) {
    const a = m + k * (gap / 2 + w / 2)
    const r = side === 'n' || side === 's' ? [a - w / 2, Math.min(c, c + s * d), a + w / 2, Math.max(c, c + s * d)] : [Math.min(c, c + s * d), a - w / 2, Math.max(c, c + s * d), a + w / 2]
    b.box(...r, base, y + h, col)
    // stepped grooves down the front of the tower
    const f = c + s * d
    for (const g of [-0.28, 0, 0.28]) {
      const gm = a + g * w, gw = w * 0.07
      if (side === 'n' || side === 's') b.box(gm - gw, f, gm + gw, f + s * 0.04, y + 0.6, y + h - 1, shade(col, 0.6), { solid: false })
      else b.box(f, gm - gw, f + s * 0.04, gm + gw, y + 0.6, y + h - 1, shade(col, 0.6), { solid: false })
    }
    if (crown) crown(...r, y + h)
  }
}
// a dark doorway drawn on a wall, with a frame
export function door(b, side, c, m, y, w, h, col = '#241A12', frame = null) {
  const s = side === 'n' || side === 'w' ? -1 : 1
  const put = (a0, a1, y0, y1, e, k) => (side === 'n' || side === 's' ? b.box(a0, c, a1, c + s * e, y0, y1, k, { solid: false }) : b.box(c, a0, c + s * e, a1, y0, y1, k, { solid: false }))
  if (frame) { put(m - w / 2 - 0.3, m + w / 2 + 0.3, y, y + h + 0.35, 0.06, frame) }
  put(m - w / 2, m + w / 2, y, y + h, 0.09, col)
}
