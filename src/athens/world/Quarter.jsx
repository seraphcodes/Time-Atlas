// Everyday Athens: one family house to walk into, a sculptors' yard, a bronze
// foundry and a wine shop in the hollow between the Areopagus and the Pnyx,
// and a potters' workshop inside the Dipylon Gate. The plans follow excavated
// houses of the fifth century (Agora houses C and D, the street of the marble
// workers); furniture and people are invented from vase paintings.
import { useMemo } from 'react'
import { inFrame, shade } from './build'
import { FOUNDRY, HOUSE, KERAMEIKOS, LITE, SCULPTOR, TAVERN, addSolid, rng } from './plan'
import { BLUE, PENTELIC, PENTELIC2, POROS, RED, pile, placeStatue } from './greek'
import { MATS } from './materials'
import { bronzeStatue, paintedStatue, stoneStatue } from './figures'
import { Statues } from './Statues'
import { TILE, TILE2, pot } from './Agora'

const WALL = '#D8C8A8', IN = '#E4DAC4', WOODC = '#6B4426', DARK = '#4E3220', REDW = '#8E4432'
// a wall along an axis with door openings: gaps [[from, to, lintel height, sill]]
function wall(q, axis, c, a0, a1, h, gaps = [], o = {}) {
  const t = (o.t ?? 0.45) / 2, B = (b, u0, u1, y0, y1, col, e = 0, op = {}) => (axis === 'x' ? b.box(u0, c - t - e, u1, c + t + e, y0, y1, col, op) : b.box(c - t - e, u0, c + t + e, u1, y0, y1, col, op))
  let u = a0
  for (const [g0, g1, head = 2.15, sill = 0] of [...gaps, [a1, a1]]) {
    if (g0 > u) { B(q.plaster, u, g0, 0, h, o.col || WALL, 0, { faces: 'nsewt' }); if (o.socle !== false) B(q.lime, u - (u === a0 ? 0.02 : -0.0), g0, -0.6, 0.62, '#B8A885', 0.035, { solid: false, faces: 'nsewt' }) }
    if (g1 > g0) { if (head < h) B(q.plaster, g0, g1, head, h, o.col || WALL, 0, { faces: 'nsewtb', solid: true }); B(q.wood, g0 - 0.12, g1 + 0.12, head - 0.1, head + 0.06, WOODC, 0.03, { faces: 'nsewtb', solid: false }); for (const e of [g0, g1]) B(q.wood, e - 0.05, e + 0.05, sill, head, WOODC, 0.02, { faces: 'nsewtb', solid: false }); if (sill) { B(q.plaster, g0, g1, 0, sill, o.col || WALL); if (o.socle !== false) B(q.lime, g0, g1, -0.6, 0.62, '#B8A885', 0.035, { solid: false }) } }
    u = Math.max(u, g1)
  }
}
const door = (q, x, z, w, h, open, axis = 'x') => { const c = Math.cos(open), s = Math.sin(open), P = axis === 'x' ? (a, y) => [x + a * c, y, z - a * s] : (a, y) => [x + a * s, y, z + a * c]; const n = axis === 'x' ? [s, 0, c] : [c, 0, -s]; for (const e of [1, -1]) q.wood.two(P(0, 0.05), P(w, 0.05), P(w, h), P(0, h), '#7A4E2C', n.map((v) => v * e)) }
const couch = (q, x, z, l, w, col, turn = 0) => { const X = turn ? w : l, Z = turn ? l : w; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) q.wood.cyl(x + a * (X / 2 - 0.07), 0, z + b * (Z / 2 - 0.07), 0.05, 0.06, 0.62, WOODC, 6); q.wood.box(x - X / 2, z - Z / 2, x + X / 2, z + Z / 2, 0.44, 0.54, WOODC, { faces: 'nsewtb' }); q.cloth.box(x - X / 2 + 0.03, z - Z / 2 + 0.03, x + X / 2 - 0.03, z + Z / 2 - 0.03, 0.54, 0.64, col, { solid: false }); q.cloth.box(x - X / 2 + 0.02, z - Z / 2 - 0.012, x + X / 2 - 0.02, z + Z / 2 + 0.012, 0.36, 0.55, shade(col, 0.85), { solid: false, faces: 'nsew' }); if (turn) q.cloth.cyl(x - X * 0.36, 0.72, z - Z / 2 + 0.22, 0.14, 0.14, 0.02, '#D9CDB4', 8); q.cloth.cbox(x + (turn ? 0 : X / 2 - 0.22), 0.62, z + (turn ? Z / 2 - 0.22 : 0), turn ? X * 0.8 : 0.34, 0.2, turn ? 0.34 : Z * 0.8, '#C9B48A') }
const tableLow = (q, x, z, w, d, h = 0.42) => { q.wood.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h, h + 0.05, '#8A6238', { faces: 'nsewtb', solid: false }); for (const [a, b] of [[-1, -1], [1, -1], [0, 1]]) q.wood.cbox(x + a * (w / 2 - 0.06), 0, z + b * (d / 2 - 0.06), 0.05, h, 0.05, WOODC) }
// an upright loom with hanging clay weights and half a cloth on it
function loom(q, x, z, axis = 'x') {
  const P = (a, y, b) => (axis === 'x' ? [x + a, y, z + b] : [x + b, y, z + a])
  for (const s of [-1, 1]) q.wood.beam(P(s * 0.85, 0, 0.32), P(s * 0.85, 2.05, 0), 0.08, 0.08, WOODC); q.wood.beam(P(-1.0, 2.0, 0.02), P(1.0, 2.0, 0.02), 0.1, 0.1, WOODC); q.wood.beam(P(-0.9, 1.05, 0.2), P(0.9, 1.05, 0.2), 0.05, 0.05, WOODC)
  const N = axis === 'x' ? [0, 0.15, 1] : [1, 0.15, 0]; for (const s of [1, -1]) for (let i = 0; i < 6; i++) q.cloth.two(P(-0.75, 1.9 - i * 0.13, 0.06 + i * 0.02), P(0.75, 1.9 - i * 0.13, 0.06 + i * 0.02), P(0.75, 1.9 - (i + 1) * 0.13, 0.06 + (i + 1) * 0.02), P(-0.75, 1.9 - (i + 1) * 0.13, 0.06 + (i + 1) * 0.02), i === 1 || i === 4 ? '#8A3B2E' : i === 2 ? '#C9A650' : '#D9CDB4', N.map((v) => v * s))
  for (let i = 0; i < 19; i++) { const a = -0.74 + i * 0.082; q.cloth.beam(P(a, 1.14, 0.18), P(a, 0.42, 0.24), 0.008, 0.008, '#D9CDB4', { ends: false }); const w = P(a, 0.3, 0.24); q.plain.cyl(w[0], w[1], w[2], 0.038, 0.018, 0.12, i % 3 ? '#A86B4A' : '#8E5A40', 5) }
}

function familyHouse(q, put) {
  inFrame(HOUSE, () => {
    const h = 3.0, r = rng(20)
    q.lime.box(-10.3, -8.8, 10.3, 8.8, -4, 0.0, '#B8A88A', { solid: true }); q.earth.box(-10, -8.5, 10, 8.5, 0, 0.02, '#A89474', { solid: false, faces: 't' })
    q.lime.box(-4, 0, 4.9, 6.9, 0.0, 0.035, '#A89C84', { solid: false, faces: 't' }) // paved court
    // outer walls; the street is towards +z
    wall(q, 'x', 8.3, -10, 10, h, [[-1.7, -0.3, 2.2]]); wall(q, 'x', -8.3, -10, 10, 5.7); wall(q, 'z', -9.8, -8.3, 8.3, 5.7 - 2.7); wall(q, 'z', 9.8, -8.3, 8.3, h); q.plaster.box(-10.02, -8.5, -9.58, -2.6, 3, 5.7, WALL, { faces: 'nsewt' }); q.plaster.box(9.58, -8.5, 10.02, -2.6, 3, 5.7, WALL, { faces: 'nsewt' })
    // north range: loom room, hearth room, bath and kitchen; bedrooms above
    wall(q, 'x', -2.8, -9.8, 9.8, 5.7, [[-6.9, -5.9], [-3.6, -2.9, 2.0, 1.2], [0.0, 1.2], [6.2, 7.1]], { col: IN }); for (const x of [-3.2, 4.2]) wall(q, 'z', x, -8.3, -2.8, 2.75, x > 0 ? [[-4.4, -3.5]] : [[-7.4, -6.5]], { t: 0.3, col: IN, socle: false })
    q.wood.box(-9.8, -8.3, 9.8, -2.8, 2.75, 2.95, '#6B4A2E', { faces: 'tb' }); for (let x = -9.2; x < 9.6; x += 1.15) q.wood.box(x, -8.2, x + 0.16, -2.9, 2.58, 2.75, WOODC, { solid: false, faces: 'nsewb' })
    q.tiles.gable(-10.5, -9.0, 10.5, -2.2, 5.7, 1.35, 'x', TILE, { gable: WALL, gableTo: q.plaster, in: 0.5 }); for (const x of [-7, -2, 3.2, 7.6]) q.plain.box(x - 0.35, -2.57, x + 0.35, -2.55, 3.9, 4.7, '#241A12', { solid: false, faces: 's' })
    // porch in front of it, wooden posts, a gallery above reached by a stair
    for (const x of [-9.0, -4.0, 0.2, 4.6, 9.0]) { q.wood.cyl(x, 0.03, 0.0, 0.13, 0.11, 2.6, WOODC, 8, { solid: true }); q.lime.cbox(x, 0, 0, 0.4, 0.12, 0.4, POROS); q.wood.cbox(x, 2.55, 0, 0.6, 0.12, 0.2, WOODC) } q.wood.box(-9.6, -0.12, 9.6, 0.12, 2.65, 2.88, WOODC, { solid: false, faces: 'nsewtb' })
    q.tiles.shed(-9.7, -2.6, 9.7, 0.5, 2.9, 3.6, 'n', TILE2)
    // west: storeroom and stable; east: the men's dining room with its lobby
    wall(q, 'z', -4.2, 0, 8.3, h, [[1.2, 2.2], [5.2, 6.4]]); wall(q, 'x', 3.6, -9.8, -4.2, h, [], { t: 0.3, col: IN }); wall(q, 'z', 5.1, 0.9, 8.3, h, [[1.5, 2.5, 2.2]], { col: IN }); wall(q, 'x', 0.9, 5.1, 9.8, h, [], { col: IN }); wall(q, 'x', 3.0, 5.1, 9.8, h, [[6.4, 7.35, 2.2]], { t: 0.3, col: IN })
    q.tiles.shed(-10.4, 0.45, -3.9, 8.9, 2.95, 4.1, 'w', TILE); q.tiles.shed(4.8, 0.45, 10.4, 8.9, 2.95, 4.1, 'e', TILE); q.wood.box(5.2, 1, 9.7, 8.2, 2.86, 2.94, '#5F4028', { solid: false, faces: 'b' }); q.tiles.gable(-2.2, 7.3, 0.2, 9.1, 2.95, 0.5, 'z', TILE2)
    // the dining room: seven couches along the walls, red-painted plaster, a mixing bowl
    q.paint.box(5.33, 3.16, 9.57, 8.08, 0.02, 0.06, '#9C5A44', { solid: false, faces: 't' }); for (const [a, b, c, d] of [[5.33, 3.16, 5.34, 8.07], [9.56, 3.16, 9.57, 8.07], [5.33, 8.05, 9.57, 8.07]]) { q.paint.box(a, b, c, d, 0.06, 1.35, REDW, { solid: false, faces: 'nsew' }); q.paint.box(a - 0.01, b, c + 0.01, d, 1.35, 1.44, '#2E2A26', { solid: false, faces: 'nsew' }) }
    const K = ['#7A3B2C', '#3F5878', '#8B7440', '#5F3B52', '#4C6048', '#8A5A34', '#6F2F2A']; couch(q, 6.5, 7.55, 1.75, 0.8, K[0]); couch(q, 8.35, 7.55, 1.75, 0.8, K[1]); couch(q, 9.12, 6.15, 1.7, 0.76, K[2], 1); couch(q, 9.12, 4.3, 1.7, 0.76, K[3], 1); couch(q, 5.78, 5.9, 1.7, 0.76, K[4], 1); couch(q, 5.78, 4.15, 1.6, 0.76, K[5], 1)
    for (const [x, z] of [[6.5, 6.75], [8.35, 6.75], [8.4, 5.3]]) { tableLow(q, x, z, 0.8, 0.45); pot(q.plain, x - 0.2, 0.47, z, 'cup', 1, 0); q.plain.lathe(x + 0.18, 0.47, z, [[0.05, 0], [0.12, 0.04], [0.13, 0.05]], '#17130F', 9); for (let i = 0; i < 5; i++) q.plain.cyl(x + 0.13 + r() * 0.1, 0.51, z - 0.05 + r() * 0.1, 0.025, 0.02, 0.03, ['#5E6A2E', '#6E2F2C'][i % 2], 5) } pot(q.plain, 7.3, 0.06, 5.2, 'krater', 1.25, 0); q.bronze.cyl(7.0, 0, 3.4, 0.14, 0.03, 0.05, '#8E6A3C', 8); q.bronze.cyl(7.0, 0.05, 3.4, 0.02, 0.02, 1.35, '#8E6A3C', 6); lampAt(q, 7.0, 1.42, 3.4)
    // court: well, altar of Zeus of the Court, washing, a stair, potted herbs
    q.lime.cyl(-2.6, 0, 5.4, 0.62, 0.55, 0.75, POROS, 14, { solid: true, top: '#1C1712' }); for (const s of [-1, 1]) q.wood.beam([-2.6 + s * 0.75, 0, 5.4], [-2.6 + s * 0.6, 2.0, 5.4], 0.1, 0.1, WOODC); q.wood.beam([-3.3, 1.95, 5.4], [-1.9, 1.95, 5.4], 0.1, 0.1, WOODC); q.wood.beam([-2.6, 1.9, 5.4], [-2.6, 1.05, 5.4], 0.02, 0.02, '#B59A6A'); q.plain.lathe(-2.6, 0.8, 5.4, [[0.1, 0], [0.15, 0.2], [0.13, 0.28]], '#8A6A44', 8); pot(q.plain, -1.6, 0.03, 5.6, 'hydria', 0.9, 3); pot(q.plain, -3.3, 0.03, 4.5, 'amphora', 0.95, 3)
    q.lime.box(0.6, 3.0, 1.5, 3.8, 0, 0.72, '#CDBB95'); q.marble.box(0.52, 2.92, 1.58, 3.88, 0.72, 0.82, PENTELIC2, { solid: false }); q.plain.cyl(1.05, 0.82, 3.4, 0.22, 0.2, 0.03, '#3A342D', 10)
    for (let i = 0; i < 9; i++) q.wood.box(2.9 + i * 0.0 - 0.0, 0.7 + i * 0.0, 2.9, 0.7, 0, 0, WOODC, { solid: false }); for (let i = 0; i < 10; i++) q.wood.box(-3.7 + i * 0.27, 0.35, -3.45 + i * 0.27, 1.05, 0.26 + i * 0.28, 0.31 + i * 0.28, '#7A4E2C', { solid: false, faces: 'nsewtb' }); q.wood.beam([-3.7, 0.15, 0.35], [-1.1, 3.0, 0.35], 0.08, 0.18, WOODC); q.wood.beam([-3.7, 0.15, 1.05], [-1.1, 3.0, 1.05], 0.08, 0.18, WOODC)
    for (const [x, z, s] of [[4.5, 6.2, 0.9], [4.4, 5.3, 0.7], [3.9, 6.5, 0.8]]) { q.plain.lathe(x, 0.03, z, [[0.12, 0], [0.2, 0.25], [0.22, 0.28]], '#A86B4A', 9, s); for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = r() * 0.2; q.plain.beam([x, 0.25 * s, z], [x + Math.cos(a) * d, 0.5 + r() * 0.25, z + Math.sin(a) * d], 0.03, 0.05, ['#5E7340', '#6E8450', '#4F6236'][i % 3], { ends: false }) } }
    // the loom room
    loom(q, -8.6, -7.4); loom(q, -5.4, -7.3); for (const [x, z] of [[-8.9, -4.2], [-7.6, -3.6], [-4.2, -4.4]]) { q.plain.lathe(x, 0, z, [[0.16, 0], [0.2, 0.05], [0.13, 0.28], [0.24, 0.52]], '#B08C52', 10); for (let i = 0; i < 5; i++) q.cloth.cbox(x - 0.08 + r() * 0.16, 0.46, z - 0.08 + r() * 0.16, 0.13, 0.12, 0.13, '#DDD3BE') } stool(q, -8.2, -5.4); stool(q, -6.5, -4.9); q.wood.box(-9.5, -3.6, -8.6, -3.1, 0, 0.55, '#7A4E2C'); q.wood.box(-9.55, -3.65, -8.55, -3.05, 0.55, 0.62, WOODC, { solid: false })
    // hearth room, bath with a clay hip-bath, kitchen
    q.lime.box(-0.1, -6.2, 1.3, -4.8, 0, 0.14, POROS); q.plain.box(0.05, -6.05, 1.15, -4.95, 0.14, 0.17, '#37312B', { solid: false }); for (let i = 0; i < 5; i++) q.wood.beam([0.2 + r() * 0.7, 0.2, -5.9 + r() * 0.8], [0.2 + r() * 0.7, 0.3, -5.9 + r() * 0.8], 0.08, 0.08, '#2A211B'); q.plain.lathe(0.6, 0.36, -5.5, [[0.1, 0], [0.24, 0.14], [0.22, 0.28], [0.16, 0.33]], '#5A4636', 10); for (let i = 0; i < 3; i++) q.bronze.beam([0.6 + Math.cos(i * 2.1) * 0.26, 0.14, -5.5 + Math.sin(i * 2.1) * 0.26], [0.6 + Math.cos(i * 2.1) * 0.2, 0.4, -5.5 + Math.sin(i * 2.1) * 0.2], 0.03, 0.03, '#5F4A32'); stool(q, -1.2, -5.2); stool(q, 2.4, -5.6); q.wood.box(-2.9, -8.0, 1.6, -7.6, 1.5, 1.55, WOODC, { solid: false, faces: 'nsewtb' }); for (let i = 0; i < 9; i++) pot(q.plain, -2.7 + i * 0.5, 1.55, -7.8, ['jug', 'cup', 'oil', 'cup'][i % 4], 0.85, i % 3 ? 2 : 3); for (const [x, s] of [[-2.4, 0.75], [-1.5, 0.6], [3.4, 0.7]]) pot(q.plain, x, 0, -7.7, 'pithos', s, 3)
    q.plain.lathe(8.4, 0, -7.0, [[0.4, 0], [0.55, 0.1], [0.62, 0.55], [0.66, 0.6]], '#B07C58', 16); q.plain.cyl(8.4, 0.12, -7.0, 0.54, 0.54, 0.01, '#5D6E70', 16); q.lime.box(4.6, -8.0, 7.2, -7.3, 0, 0.72, '#C2B08A'); q.plain.lathe(5.2, 0.72, -7.65, [[0.12, 0], [0.26, 0.08], [0.28, 0.1]], '#B07C58', 10); q.lime.box(6.0, -5.2, 6.7, -4.6, 0, 0.35, '#8E877A'); q.lime.beam([6.15, 0.42, -4.9], [6.55, 0.42, -4.9], 0.16, 0.12, '#9A9384')
    // storeroom: great jars sunk in the floor, oil, grain; a stall for the donkey
    for (let i = 0; i < 5; i++) pot(q.plain, -9.1 + i * 1.0, -0.35, 1.0 + (i % 2) * 0.35, 'pithos', 0.95, 3); for (let i = 0; i < 7; i++) pot(q.plain, -9.3 + i * 0.52, 0, 3.15, 'store', 0.95, 3); q.wood.box(-9.5, 7.4, -6, 7.9, 0.5, 0.8, '#7A4E2C'); for (let i = 0; i < 30; i++) q.plain.beam([-9.3 + r() * 4.5, 0.03 + r() * 0.05, 4.2 + r() * 3.4], [-9.3 + r() * 4.5, 0.05, 4.2 + r() * 3.4], 0.02, 0.02, '#B59A5A', { ends: false })
    // the herm by the street door and the door itself, standing open
    door(q, -1.7, 8.1, 1.35, 2.1, 1.35); put('herm', 'stone', placeStatue(0.35, 0.05, 9.0, 0.72, 0)); q.lime.box(0.1, 8.75, 0.6, 9.25, -1, 0.06, POROS)
  })
}
const stool = (q, x, z) => { q.wood.cbox(x, 0.40, z, 0.42, 0.05, 0.36, '#8A6238'); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.wood.beam([x + a * 0.2, 0, z + b * 0.17], [x + a * 0.17, 0.4, z + b * 0.14], 0.035, 0.035, WOODC) }
export const LAMPS = []
const lampAt = (q, x, y, z) => { q.plain.lathe(x, y, z, [[0.04, 0], [0.07, 0.02], [0.065, 0.045]], '#17130F', 9); q.gold.cyl(x + 0.07, y + 0.04, z, 0.012, 0.002, 0.05, '#FFD27A', 5) }

// ---------- the potters' yard ----------
export const KILNS = [[-11.2, -9.4], [-6.4, -10.2]], WHEELS = [[1.2, -4.2], [4.6, -4.6]]
function kiln(q, x, z, s, open) {
  const R = 1.35 * s, N = 16, C = '#A5714E'
  q.lime.cyl(x, 0, z, R + 0.35, R + 0.2, 0.8, '#8E7455', N, { solid: true })
  for (let k = 0; k < 7; k++) for (let i = 0; i < N; i++) { const p = (t, u) => { const a = (t / N) * 6.2832, e = (u / 7) * 1.42, w = 1 + 0.03 * Math.sin(t * 3.7 + u); return [x + Math.cos(a) * Math.cos(e) * R * w, 0.75 + Math.sin(e) * R * 1.12, z + Math.sin(a) * Math.cos(e) * R * w] }, m = ((i + 0.5) / N) * 6.2832; if (open && k < 4 && Math.abs(m - 1.57) < 0.42) continue; const A = p(i, k), B = p(i + 1, k), D = p(i, k + 1), E = p(i + 1, k + 1); q.plaster.quad(B, A, D, E, shade(C, 0.75 + 0.05 * ((i * 7 + k * 5) % 6)), [Math.cos(m) * 0.8, 0.5, Math.sin(m) * 0.8]); if (open) q.plaster.quad(A, B, E, D, '#4A2E22', [-Math.cos(m), 0, -Math.sin(m)]) }
  q.plain.cyl(x, 0.75 + R * 1.08, z, 0.3, 0.24, 0.4, '#7A5238', 10, { cap: false }); q.plain.cyl(x, 0.75 + R * 1.16, z, 0.2, 0.2, 0.02, '#1A1310', 10)
  // stoking tunnel towards the south
  for (const e of [-1, 1]) q.lime.box(x + e * 0.35, z + R, x + e * 0.75, z + R + 1.5, 0, 0.7, '#8E7455'); q.lime.box(x - 0.75, z + R, x + 0.75, z + R + 1.4, 0.7, 0.95, '#8E7455', { faces: 'nsewtb' }); q.plain.box(x - 0.35, z + R + 0.2, x + 0.35, z + R + 0.22, 0.02, 0.7, '#120D0A', { solid: false, faces: 's' }); if (!open) { q.gold.box(x - 0.28, z + R + 0.4, x + 0.28, z + R + 0.9, 0.03, 0.12, '#FF8A35', { solid: false }); q.glow.box(x - 0.3, z + R + 0.25, x + 0.3, z + R + 0.27, 0.05, 0.6, '#FF7A28', { solid: false, faces: 's' }) }
  if (open) { q.plain.cyl(x, 0.76, z, R * 0.92, R * 0.92, 0.04, '#8E5A40', 14); for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.25 + (i % 5) * 0.19; pot(q.plain, x + Math.cos(a) * d * s, 0.8, z + Math.sin(a) * d * s, ['amphora', 'cup', 'oil', 'jug'][i % 4], 0.8, i % 3) } }
}
function pottery(q) {
  inFrame(KERAMEIKOS, () => {
    const r = rng(31), h = 3.1
    q.lime.box(-17, -14.5, 17, 14.5, -3, 0, '#A89474', { solid: true }); q.earth.box(-16.8, -14.3, 16.8, 14.3, 0, 0.02, '#A08765', { solid: false, faces: 't' })
    wall(q, 'x', -14, -16.6, 16.6, 2.4); wall(q, 'z', -16.4, -14, 14, 2.4); wall(q, 'z', 16.4, -14, 14, h); wall(q, 'x', 14, -16.6, 2.2, 2.4, [[-8, -5.6, 2.3]]); wall(q, 'x', 14, 2.2, 16.6, h, [[4.2, 7.6, 2.3, 0.85], [9.0, 10.0, 2.2], [11.4, 14.8, 2.3, 0.85]])
    // 1 clay: heap, soaking tanks, settling basins
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() ** 0.7 * 2.1; q.plain.cbox(-13.4 + Math.cos(a) * d, 0, 9.8 + Math.sin(a) * d * 0.8, 0.5 + r() * 0.5, Math.max(0.12, 1.15 - d * 0.5) * (0.6 + r() * 0.6), 0.5 + r() * 0.5, shade('#A9623E', 0.8 + r() * 0.4)) } addSolid(-15, 8.6, -11.9, 11, 0, 1)
    for (const [x0, z0, x1, z1, y, k] of [[-15.6, 1.2, -11.6, 4.2, 0.55, '#8A5A3C'], [-15.6, 4.7, -11.6, 7.2, 0.35, '#9C6A48'], [-11, 1.2, -7.6, 4.2, 0.35, '#A8744E']]) { for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.25], [x0, z1 - 0.25, x1, z1], [x0, z0, x0 + 0.25, z1], [x1 - 0.25, z0, x1, z1]]) q.plaster.box(a, b, c, d, 0, y + 0.12, '#C2AD88'); q.water.box(x0 + 0.25, z0 + 0.25, x1 - 0.25, z1 - 0.25, y - 0.1, y - 0.02, k, { solid: false, faces: 't' }) }
    // 2 the covered working hall: posts, tiled roof, two wheels
    for (const x of [-1.5, 2.8, 7.1, 11.4, 15.6]) for (const z of [-7.8, -1.6]) q.wood.cyl(x, 0, z, 0.14, 0.12, 3.0, WOODC, 8, { solid: true }); for (const z of [-7.8, -1.6]) q.wood.box(-1.8, z - 0.12, 16.2, z + 0.12, 3.0, 3.22, WOODC, { solid: false, faces: 'nsewtb' }); q.tiles.gable(-2.2, -8.5, 16.6, -0.9, 3.2, 1.35, 'x', TILE, { thick: 0.12 }); for (let x = -1.5; x < 16.2; x += 1.45) q.wood.beam([x, 3.2, -4.7], [x, 4.4, -4.7], 0.08, 0.08, WOODC)
    for (const [x, z] of WHEELS) { q.lime.cyl(x, 0, z, 0.16, 0.12, 0.45, '#8E877A', 8); stool(q, x, z - 0.95); q.wood.cbox(x + 1.2, 0, z, 0.5, 0.42, 0.5, '#7A4E2C'); q.plain.cbox(x + 1.2, 0.42, z, 0.36, 0.24, 0.32, '#A9623E'); q.plain.lathe(x - 0.85, 0, z - 0.1, [[0.12, 0], [0.18, 0.2], [0.17, 0.24]], '#8A6A44', 8) }
    // 3 drying racks; 4 the painters' bench by the light
    for (const [x, z] of [[-0.2, -7.2], [2.6, -7.2], [5.4, -7.2]]) for (let k = 0; k < 4; k++) { q.wood.box(x - 1.25, z - 0.3, x + 1.25, z + 0.3, 0.25 + k * 0.62, 0.3 + k * 0.62, '#8A6238', { solid: false, faces: 'nsewtb' }); if (!k) { for (const s of [-1.2, 1.2]) for (const d of [-0.26, 0.26]) q.wood.cbox(x + s, 0, z + d, 0.07, 2.3, 0.07, WOODC); addSolid(x - 1.25, z - 0.3, x + 1.25, z + 0.3, 0, 2.2) } for (let i = 0; i < 6; i++) pot(q.plain, x - 1.0 + i * 0.4, 0.3 + k * 0.62, z, ['amphora', 'jug', 'cup', 'oil', 'hydria'][(i + k) % 5], 0.85, k < 2 ? 4 : i % 2 ? 4 : 1) }
    q.wood.box(9.6, -4.4, 14.6, -3.6, 0.6, 0.67, '#8A6238', { faces: 'nsewtb' }); for (const x of [9.8, 12.1, 14.4]) q.wood.cbox(x, 0, -4, 0.09, 0.6, 0.6, WOODC); for (const x of [10.4, 12.0, 13.6]) stool(q, x, -5.0); for (let i = 0; i < 6; i++) pot(q.plain, 10.0 + i * 0.78, 0.67, -3.9, ['krater', 'amphora', 'cup', 'hydria', 'amphora', 'cup'][i], 1, [0, 0, 0, 1, 0, 4][i]); for (let i = 0; i < 8; i++) { q.plain.lathe(9.9 + i * 0.58, 0.67, -4.25, [[0.03, 0], [0.055, 0.035]], ['#17130F', '#8E4432', '#D9CDB4'][i % 3], 7); q.wood.beam([10.0 + i * 0.58, 0.68, -4.28], [10.06 + i * 0.58, 0.7, -4.08], 0.008, 0.008, WOODC, { ends: false }) }
    // 5 kilns, brushwood and charcoal
    kiln(q, KILNS[0][0], KILNS[0][1], 1.15, false); kiln(q, KILNS[1][0], KILNS[1][1], 0.95, true)
    for (let i = 0; i < 90; i++) { const x = -15.4 + r() * 2.2, z = -5.5 + r() * 4; q.wood.beam([x, 0.05 + r() * 1.0, z - 0.8], [x + (r() - 0.5) * 0.4, 0.05 + r() * 1.0, z + 0.8], 0.04, 0.04, ['#5F4A32', '#7A6242', '#4A3A28'][i % 3], { ends: false }) } addSolid(-15.6, -6, -13, -1.2, 0, 1)
    // 6 broken pots, then the shop on the street
    for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = r() ** 0.6 * 1.5; q.plain.cbox(-2.2 + Math.cos(a) * d, 0.02 + Math.max(0, 0.35 - d * 0.25) * r(), -11.8 + Math.sin(a) * d * 0.7, 0.08 + r() * 0.12, 0.03, 0.06 + r() * 0.1, ['#B3603A', '#17130F', '#9C5236', '#B07C58'][i % 4]) }
    wall(q, 'x', 8.2, 2.2, 16.6, h, [[8.6, 9.7]], { col: IN }); wall(q, 'z', 2.4, 8.2, 14, h, [], { col: IN }); q.tiles.shed(1.9, 7.8, 17, 14.6, 3.05, 4.4, 'n', TILE)
    for (const x of [5.9, 13.1]) { q.wood.box(x - 1.7, 13.5, x + 1.7, 14.4, 0.85, 0.92, '#8A6238', { solid: false, faces: 'nsewtb' }); for (let i = 0; i < 8; i++) pot(q.plain, x - 1.5 + i * 0.42, 0.92, 13.95 - (i % 2) * 0.2, ['cup', 'jug', 'amphora', 'oil', 'cup', 'hydria', 'cup', 'krater'][i], 0.85, i % 3) }
    for (let k = 0; k < 3; k++) { q.wood.box(3.0, 8.5, 8.2, 8.9, 0.7 + k * 0.7, 0.75 + k * 0.7, '#8A6238', { solid: false, faces: 'nsewtb' }); q.wood.box(10.2, 8.5, 16, 8.9, 0.7 + k * 0.7, 0.75 + k * 0.7, '#8A6238', { solid: false, faces: 'nsewtb' }); for (let i = 0; i < 20; i++) pot(q.plain, (i < 10 ? 3.25 + i * 0.53 : 10.5 + (i - 10) * 0.58), 0.75 + k * 0.7, 8.7, ['amphora', 'cup', 'krater', 'oil', 'jug', 'hydria'][(i * 5 + k) % 6], 0.9, (i + k) % 3) }
    for (let i = 0; i < 9; i++) pot(q.plain, 3.0 + i * 0.5, 0, 12.9, 'store', 1, 3); q.lime.box(-3.2, 6, -2.2, 7, 0, 0.8, '#CDBB95'); // small altar of Hephaistos and Athena
  })
}

function yards(q, put) {
  inFrame(SCULPTOR, () => { // marble workers
    const r = rng(12); q.lime.box(-9.8, -8.8, 9.8, 8.8, -4, 0, '#A89474', { solid: true }); q.earth.box(-9.6, -8.6, 9.6, 8.6, 0, 0.02, '#C2B79F', { solid: false, faces: 't' })
    wall(q, 'x', -8.4, -9.6, 9.6, 3.2); wall(q, 'z', -9.4, -8.4, 8.4, 3.0); wall(q, 'z', 9.4, -8.4, 8.4, 3.0); wall(q, 'x', 8.4, -9.6, 9.6, 2.6, [[-3.4, 3.4, 3]]); for (const x of [-6, 0, 6]) q.wood.cyl(x, 0, -2.6, 0.14, 0.12, 3.0, WOODC, 8, { solid: true }); q.tiles.shed(-9.9, -8.9, 9.9, -2.0, 3.0, 4.4, 'n', TILE)
    const wk = (n, x, z, s, y, m = 'stone') => { q.wood.box(x - 0.6, z - 0.5, x + 0.6, z + 0.5, 0, y, '#7A4E2C'); put(n, m, placeStatue(x, y, z, s, 0)) }
    wk('stand_f', -6.6, -5.6, 1.15, 0.45); wk('fight_m', -2.6, -5.8, 1.1, 0.4); wk('sit_f', 1.8, -5.4, 1.15, 0.35); wk('stride_f', 6.4, -5.8, 1.05, 0.4, 'paint'); q.marble.box(3.6, 2.2, 5.0, 3.4, 0, 2.1, '#E2D6BF'); put('stand_f', 'stone', { ...placeStatue(4.3, 1.45, 2.95, 1.0, 0) }); wk('horsehead', -7.4, 2.6, 1.5, 0.3)
    for (const [x, z] of [[4.3, 1.7], [-6.6, -4.6]]) { for (const s of [-0.9, 0.9]) q.wood.beam([x + s, 0, z], [x + s, 2.6, z - 0.1], 0.08, 0.08, WOODC); q.wood.box(x - 1.1, z - 0.25, x + 1.1, z + 0.25, 1.2, 1.26, '#8A6238', { solid: false, faces: 'nsewtb' }) }
    for (let i = 0; i < 130; i++) { const a = r() * 6.28, d = r() ** 0.6 * 3; q.marble.cbox(3.6 + Math.cos(a) * d, 0.0, 3.2 + Math.sin(a) * d, 0.04 + r() * 0.14, 0.03 + r() * 0.05, 0.04 + r() * 0.12, PENTELIC) } for (let i = 0; i < 7; i++) q.marble.cbox(-6 + i * 1.3, 0, 6.6 + (i % 2) * 0.5, 0.9, 0.4 + r() * 0.5, 0.6, '#E2D6BF', { solid: true }); q.wood.box(-3.4, -8.0, 0.4, -7.5, 0.8, 0.86, '#8A6238', { solid: false, faces: 'nsewtb' }); for (let i = 0; i < 12; i++) q.bronze.beam([-3.2 + i * 0.29, 0.88, -7.95], [-3.18 + i * 0.29, 0.88, -7.65], 0.03, 0.03, ['#6A6258', '#8E6A3C'][i % 2])
  })
  inFrame(FOUNDRY, () => { // bronze casters
    const r = rng(14); q.lime.box(-9.8, -8.8, 9.8, 8.8, -4, 0, '#8E7B60', { solid: true }); q.earth.box(-9.6, -8.6, 9.6, 8.6, 0, 0.02, '#7D6A50', { solid: false, faces: 't' })
    wall(q, 'x', -8.4, -9.6, 9.6, 3.2); wall(q, 'z', -9.4, -8.4, 8.4, 3.0); wall(q, 'z', 9.4, -8.4, 8.4, 3.0); wall(q, 'x', 8.4, -9.6, 9.6, 2.6, [[1, 7, 3]]); for (const x of [-6, 0, 6]) q.wood.cyl(x, 0, -1.6, 0.14, 0.12, 3.3, WOODC, 8, { solid: true }); q.tiles.shed(-9.9, -8.9, 9.9, -1.0, 3.2, 4.6, 'n', TILE2)
    // shaft furnace with bellows, casting pit with a leg mould, finished pieces
    q.plaster.cyl(-4.5, 0, -5.6, 0.85, 0.55, 2.2, '#8E5A40', 14, { solid: true, top: '#120D0A' }); q.glow.box(-4.78, -4.86, -4.22, -4.8, 0.1, 0.62, '#FF7A28', { solid: false, faces: 's' }); for (const s of [-1, 1]) { q.cloth.cyl(-4.5 + s * 1.25, 0.12, -6.2, 0.32, 0.26, 0.5, '#6B4426', 10); q.wood.beam([-4.5 + s * 1.25, 0.3, -6.1], [-4.5 + s * 0.5, 0.3, -5.8], 0.1, 0.1, '#8E5A40') }
    q.lime.box(1.6, -6.4, 4.8, -6.2, 0, 0.3, '#A89474'); q.lime.box(1.6, -3.2, 4.8, -3.0, 0, 0.3, '#A89474'); q.lime.box(1.6, -6.4, 1.8, -3, 0, 0.3, '#A89474'); q.lime.box(4.6, -6.4, 4.8, -3, 0, 0.3, '#A89474'); q.plain.box(1.8, -6.2, 4.6, -3.2, 0.02, 0.04, '#2B2119', { solid: false, faces: 't' }); q.plaster.cyl(3.2, 0.04, -4.7, 0.5, 0.35, 1.3, '#A5714E', 10, { solid: true })
    const st = (n, x, z, s) => { q.lime.box(x - 0.55, z - 0.5, x + 0.55, z + 0.5, 0, 0.25, POROS); put(n, 'bronze', placeStatue(x, 0.25, z, s, 0)) }; st('poseidon', 7.4, -5.2, 1.1); st('fight_m', -7.4, 3.6, 1.05); st('stand_f', 5.6, 3.2, 1.0); put('horsehead', 'bronze', placeStatue(-2.6, 0.0, 4.4, 1.0, 40))
    q.lime.box(-1.0, 1.2, 0.0, 1.9, 0, 0.55, '#8E877A'); q.bronze.cbox(-0.5, 0.55, 1.55, 0.3, 0.14, 0.24, '#6A6258'); for (let i = 0; i < 40; i++) q.plain.cbox(-8.6 + r() * 2, 0, -3.4 + r() * 2, 0.12, 0.05 + r() * 0.5, 0.12, '#1E1A16'); for (let i = 0; i < 6; i++) q.bronze.cyl(7.4 + (i % 2) * 0.7, 0.02 + (i >> 1) * 0.05, 1 + (i >> 1) * 0.1, 0.45, 0.42, 0.04, '#B9853B', 16)
  })
  inFrame(TAVERN, () => { // a wine shop
    const r = rng(15); q.lime.box(-7.8, -7.8, 7.8, 7.8, -4, 0, '#A89474', { solid: true }); q.earth.box(-7.6, -7.6, 7.6, 7.6, 0, 0.02, '#A89474', { solid: false, faces: 't' })
    wall(q, 'x', -7.4, -7.6, 7.6, 3.0); wall(q, 'z', -7.4, -7.4, 7.4, 3.0); wall(q, 'z', 7.4, -7.4, 7.4, 3.0); wall(q, 'x', 0.2, -7.6, 7.6, 3.0, [[-6, -2.2, 2.3, 0.9], [-1.2, 0, 2.15], [2, 5.6, 2.3, 0.9]], { col: IN }); q.tiles.gable(-8, -8, 8, 0.7, 3.0, 1.4, 'x', TILE, { gable: WALL, gableTo: q.plaster }); wall(q, 'x', 7.4, -7.6, -3, 1.2); wall(q, 'x', 7.4, 3, 7.6, 1.2)
    for (let i = 0; i < 24; i++) pot(q.plain, -6.8 + (i % 12) * 0.56, 0, -6.8 + Math.floor(i / 12) * 0.55, 'store', 1.05, 3); for (const x of [-4.1, 3.8]) { q.wood.box(x - 1.9, -0.2, x + 1.9, 0.75, 0.9, 0.97, '#7A4E2C', { solid: false, faces: 'nsewtb' }); for (let i = 0; i < 5; i++) pot(q.plain, x - 1.4 + i * 0.7, 0.97, 0.45, ['jug', 'cup', 'cup', 'jug', 'krater'][i], 0.95, 2) }
    for (const [x, z] of [[-4.4, 3.8], [0.6, 4.6], [4.8, 3.6]]) { tableLow(q, x, z, 1.2, 0.7, 0.6); addSolid(x - 0.6, z - 0.35, x + 0.6, z + 0.35, 0, 0.65); pot(q.plain, x - 0.3, 0.65, z, 'jug', 0.9, 2); pot(q.plain, x + 0.25, 0.65, z + 0.1, 'cup', 0.9, 2); for (const s of [-1, 1]) q.wood.box(x - 0.7, z + s * 0.85 - 0.16, x + 0.7, z + s * 0.85 + 0.16, 0.38, 0.44, '#8A6238', { solid: false, faces: 'nsewtb' }) }
    for (let i = 0; i < 4; i++) q.wood.cyl(-6 + i * 4, 0, 6.4, 0.08, 0.07, 2.6, WOODC, 6); q.wood.beam([-6.4, 2.6, 6.4], [6.4, 2.6, 6.4], 0.1, 0.1, WOODC); for (let i = 0; i < 15; i++) q.wood.beam([-6.2 + i * 0.9, 2.65, 0.4], [-6.2 + i * 0.9, 2.65, 6.8], 0.06, 0.06, WOODC); for (let i = 0; i < (LITE ? 120 : 420); i++) { const x = -6.4 + r() * 13, z = 0.6 + r() * 6.2, a = r() * 6.28, s = 0.1 + r() * 0.12; q.sway.quad([x - s * Math.cos(a), 2.7 + r() * 0.12, z - s * Math.sin(a)], [x + s * Math.sin(a), 2.68, z - s * Math.cos(a)], [x + s * Math.cos(a), 2.74, z + s * Math.sin(a)], [x - s * Math.sin(a), 2.7, z + s * Math.cos(a)], ['#5E7340', '#6E8450', '#7E8F55'][i % 3], [0, 1, 0]) }
  })
}
export function Quarter() {
  const d = useMemo(() => {
    const q = pile('marble', 'paint', 'tiles', 'wood', 'gold', 'bronze', 'plain', 'lime', 'plaster', 'cloth', 'sway', 'water', 'glow', 'earth'), st = {}
    const put = (name, mat, a) => { const k = name + mat; (st[k] ||= { name, material: { paint: paintedStatue, bronze: bronzeStatue, stone: stoneStatue }[mat], at: [], range: 160 }).at.push(a) }
    familyHouse(q, put); pottery(q); yards(q, put)
    return { geo: Object.entries(q).filter(([, b]) => b.n).flatMap(([k, b]) => b.chunks(300).map((g) => [k, g])), groups: Object.values(st) }
  }, [])
  return (
    <group>
      {d.geo.map(([k, g], i) => <mesh key={i} geometry={g} material={MATS[k]} castShadow={k !== 'water' && k !== 'glow'} receiveShadow />)}
      <Statues groups={d.groups} />
    </group>
  )
}
