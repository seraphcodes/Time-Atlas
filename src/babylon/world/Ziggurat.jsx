// Etemenanki, "the house that is the foundation of heaven and earth", its
// court, Esagila and the temples along the Processional Way.
// Confirmed: base 91.5 m square, baked mantle, the south stair starting 51.6 m
// out, the two side stairs, court over 400 m wide, temple plans and white walls
// with black bitumen panels. From the Esagila Tablet (a copy of 229 BC): seven
// stages, about 90 m high. Inferred: everything above the first few metres.
import { useMemo } from 'react'
import { batches, shade } from './build'
import { MATS, bands } from './materials'
import { ESAGILA, PRECINCT, SUMMER, TEMPLES, addSolid, heightAt } from './plan'
import { BAKED, BLUE, MUD, STREET_BLUE, Strips } from './Gate'
import { block, cover, door, doorTowers } from './mass'
import { ghosts } from './ghosts'

const ROOF = '#AD9068', WHITE = '#E6DBC4', BLACK = '#2B2622'
export const ZY = 2.6 // level of the court
// stage sizes and heights in metres after the Esagila Tablet (stage 6 is
// missing from the tablet and is restored)
export const STAGES = [[91.5, 33], [78, 18], [60, 6], [51, 6], [42, 6], [33, 6]]
export const TERRACE = ZY + 33

function ziggurat(b, s) {
  let y = ZY
  STAGES.forEach(([w, h], i) => {
    const r = w / 2, col = shade(BAKED, [1, 1.02, 0.98, 1.03, 0.98, 1.02][i])
    const bt = i ? y : y - 7
    b.baked.box(-r, -r, r, r, bt, y + h, col, { top: '#B09470' })
    const o = i === 0 ? { pitch: 7.6, w: 4.4, d: 0.9, rib: 0.35 } : i === 1 ? { pitch: 6, w: 3.4, d: 0.7, rib: 0.28 } : { pitch: 4.2, w: 2.3, d: 0.4, rib: 0.16 }
    for (const sd of ['n', 's', 'e', 'w']) b.baked.pilasters(sd, sd === 'n' || sd === 'w' ? -r : r, -r + 1, r - 1, i ? y : y - 1, y + h - (i < 2 ? 1.2 : 0.6), col, o)
    // a projecting course and a low parapet close each stage
    const e = o.d + (o.rib || 0) + 0.15, t = y + h
    for (const [x0, z0, x1, z1] of [[-r - e, -r - e, r + e, -r + 0.3], [-r - e, r - 0.3, r + e, r + e], [-r - e, -r, -r + 0.3, r], [r - 0.3, -r, r + e, r]]) {
      const gap = i === 0 && z0 === r - 0.3 // the stairs arrive in the middle of the south side
      if (gap) {
        b.baked.box(x0, z0, -10.5, z1, t - 1.2, t + 1.1, col); b.baked.box(10.5, z0, x1, z1, t - 1.2, t + 1.1, col); b.baked.box(-10.5, z0, 10.5, z1, t - 1.2, t, col, { solid: false })
      } else b.baked.box(x0, z0, x1, z1, t - (i < 2 ? 1.2 : 0.6), t + 1.1, col)
    }
    y += h
  })
  const top = y
  // the shrine: blue-glazed by Nebuchadnezzar's own account
  b.glaze.box(-12, -11.25, 12, 11.25, top, top + 15, BLUE, { top: ROOF })
  b.glaze.crown(-12, -11.25, 12, 11.25, top + 15, BLUE, { w: 1.9, h: 1.8, d: 0.6, gap: 0.9, steps: 3 })
  for (const sd of ['n', 's', 'e', 'w']) {
    const c = { n: -11.25, s: 11.25, w: -12, e: 12 }[sd], a = sd === 'n' || sd === 's' ? 12 : 11.25
    b.glaze.pilasters(sd, c, -a + 0.4, a - 0.4, top, top + 13, BLUE, { pitch: 3.8, w: 2, d: 0.4, rib: 0.15 })
    const n = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[sd], q = c + (n[0] + n[1]) * 0.6
    if (sd === 'n') s.add(a, q, -a, q, top + 13.4, n, 'rosette', 0.9); if (sd === 's') s.add(-a, q, a, q, top + 13.4, n, 'rosette', 0.9)
    if (sd === 'e') s.add(q, a, q, -a, top + 13.4, n, 'rosette', 0.9); if (sd === 'w') s.add(q, -a, q, a, top + 13.4, n, 'rosette', 0.9)
  }
  door(b.wood, 'e', 12.6, 0, top, 2.6, 6, '#1E150E'); door(b.wood, 's', 11.9, 0, top, 2.6, 6, '#1E150E')
  // ---------- the three stairs ----------
  const R = 45.75, zF = R + 51.6, T = TERRACE
  b.baked.stairs(-4.7, R, 4.7, zF, ZY, T, 'z', -1, '#C0A27A', { base: ZY - 3, n: 104 })
  // sloping parapets of the great stair
  for (const k of [-1, 1]) {
    const xi = k * 4.7, xo = k * 6.1, lo = [ZY + 1.3, zF + 0.6], hi = [T + 1.3, R]
    const p = (x, q, y0) => [x, y0 ?? q[0], q[1]]
    const A = p(xi, lo), B = p(xo, lo), C = p(xo, hi), D = p(xi, hi), g = ZY - 3
    const face = (a, c, d, e) => (k > 0 ? b.baked.quad(a, c, d, e, BAKED) : b.baked.quad(c, a, e, d, BAKED))
    face(B, C, D, A); b.baked.quad(...(k > 0 ? [[xo, g, lo[1]], [xo, g, hi[1]], C, B] : [[xo, g, hi[1]], [xo, g, lo[1]], B, C]), BAKED)
    b.baked.quad(...(k > 0 ? [[xi, g, hi[1]], [xi, g, lo[1]], A, D] : [[xi, g, lo[1]], [xi, g, hi[1]], D, A]), BAKED)
    b.baked.quad(...(k > 0 ? [[xi, g, lo[1]], [xo, g, lo[1]], B, A] : [[xo, g, lo[1]], [xi, g, lo[1]], A, B]), BAKED)
    addSolid(xi, R, xo, zF + 0.6, g, T + 1.3, ['z', T + 1.3, ZY + 1.3])
    // side stair, hugging the south face from the corner to the middle
    const x0 = k * 47.6, x1 = k * 9.5
    b.baked.stairs(Math.min(x0, x1), R + 0.2, Math.max(x0, x1), R + 8.3, ZY, T, 'x', -k, '#BC9D75', { base: ZY - 3, n: 96 })
    b.baked.box(Math.min(k * 9.5, k * 6.1), R, Math.max(k * 9.5, k * 6.1), R + 8.3, ZY - 3, T, BAKED)
    const sA = [x0 + k * 0.6, ZY + 1.3], sB = [x1, T + 1.3], z0 = R + 8.3, z1 = R + 9.3
    const Q = (z, n) => { const q = [[sA[0], g, z], [sB[0], g, z], [sB[0], sB[1], z], [sA[0], sA[1], z]]; return (n > 0) === (k < 0) ? q : [q[1], q[0], q[3], q[2]] }
    b.baked.quad(...Q(z1, 1), BAKED); b.baked.quad(...Q(z0, -1), BAKED)
    const cap = [[sA[0], sA[1], z1], [sB[0], sB[1], z1], [sB[0], sB[1], z0], [sA[0], sA[1], z0]]
    b.baked.quad(...(k < 0 ? cap : [cap[1], cap[0], cap[3], cap[2]]), BAKED)
    b.baked.quad(...(k > 0 ? [[sA[0], g, z1], [sA[0], g, z0], [sA[0], sA[1], z0], [sA[0], sA[1], z1]] : [[sA[0], g, z0], [sA[0], g, z1], [sA[0], sA[1], z1], [sA[0], sA[1], z0]]), BAKED)
    addSolid(sA[0], z0, sB[0], z1, g, T + 1.3, ['x', k > 0 ? T + 1.3 : ZY + 1.3, k > 0 ? ZY + 1.3 : T + 1.3])
  }
  // the doorway to the hidden upper stairs
  b.baked.box(-6, 39, -2.2, 41.2, T, T + 9.5, BAKED); b.baked.box(2.2, 39, 6, 41.2, T, T + 9.5, BAKED); b.baked.box(-2.2, 39, 2.2, 41.2, T + 6.5, T + 9.5, BAKED)
  b.baked.merlons(-6, 40.8, 6, 40.8, T + 9.5, BAKED, { w: 1.2, h: 1.1, d: 0.5, gap: 0.6 })
  door(b.wood, 's', 39, 0, T, 4.2, 6.4, '#1B130C')
}

// a white temple: towers at the door, grooved walls, black bitumen panels
export function temple(b, s, { x, z, w, d }, o = {}) {
  const WHITE = o.color || '#E6DBC4'
  const y = o.y ?? heightAt(x, z) + 0.6, h = o.h ?? 9, R = [x - w / 2, z - d / 2, x + w / 2, z + d / 2]
  const side = o.side || 'w', cw = o.court?.[0] ?? w * 0.36, cd = o.court?.[1] ?? d * 0.4, cx = x + (o.court?.[2] ?? 0), cz = z + (o.court?.[3] ?? 0)
  const court = [cx - cw / 2, cz - cd / 2, cx + cw / 2, cz + cd / 2]
  const P = side === 'w' ? [R[0], cz - 1.5, court[0], cz + 1.5] : side === 'e' ? [court[2], cz - 1.5, R[2], cz + 1.5] : side === 'n' ? [cx - 1.5, R[1], cx + 1.5, court[1]] : [cx - 1.5, court[3], cx + 1.5, R[3]]
  block(b.plaster, R, { y, h, base: y - 5, color: WHITE, roof: ROOF, holes: [court, [...P, 1]], floor: '#8E7352', floorBatch: b.baked })
  cover(b.plaster, P, y, 4.6, y + h, WHITE, ROOF)
  const c = { w: R[0], e: R[2], n: R[1], s: R[3] }
  const crown = (a, b0, c1, d1, yy) => b.plaster.crown(a, b0, c1, d1, yy, WHITE, { w: 1.2, h: 1.1, d: 0.45, gap: 0.6 })
  for (const sd of ['n', 's', 'e', 'w']) {
    const [a0, a1] = sd === 'n' || sd === 's' ? [R[0], R[2]] : [R[1], R[3]], m = sd === side ? (sd === 'n' || sd === 's' ? cx : cz) : (a0 + a1) / 2
    if (sd === side) {
      doorTowers(b.plaster, sd, c[sd], m, y, h + 2.2, WHITE, { gap: 3.6, w: 4.2, d: 1.5, crown })
      b.plaster.pilasters(sd, c[sd], a0 + 0.5, m - 6.4, y - 1, y + h - 0.6, WHITE, { pitch: 4.4, w: 2.2, d: 0.5, rib: 0.18 }); b.plaster.pilasters(sd, c[sd], m + 6.4, a1 - 0.5, y - 1, y + h - 0.6, WHITE, { pitch: 4.4, w: 2.2, d: 0.5, rib: 0.18 })
    } else b.plaster.pilasters(sd, c[sd], a0 + 0.5, a1 - 0.5, y - 1, y + h - 0.6, WHITE, { pitch: 4.4, w: 2.2, d: 0.5, rib: 0.18 })
    // a bitumen dado against the damp
    const e = 0.06, k = sd === 'n' || sd === 'w' ? -1 : 1
    const dado = (p, q) => o.dado !== false && q - p > 3 && b.plaster.pilasters(sd, c[sd], p, q, y - 1, y + 0.9, BLACK, { pitch: 4.4, w: 2.26, d: 0.54, rib: 0.2 })
    if (sd === side) { dado(a0 + 0.5, m - 6.4); dado(m + 6.4, a1 - 0.5) } else dado(a0 + 0.5, a1 - 0.5)
    if (o.dado === false) continue
    if (sd === 'n' || sd === 's') b.plaster.box(R[0], c[sd], R[2], c[sd] + k * e, y - 1, y + 0.9, BLACK, { solid: false, faces: sd })
    else b.plaster.box(c[sd], R[1], c[sd] + k * e, R[3], y - 1, y + 0.9, BLACK, { solid: false, faces: sd })
  }
  crown(...R, y + h)
  // the wall in front of the shrine is black, with the god's door in it
  const far = { w: 'e', e: 'w', n: 's', s: 'n' }[side], fc = { w: court[2], e: court[0], n: court[3], s: court[1] }[side]
  const inward = { w: 'w', e: 'e', n: 'n', s: 's' }[side], im = side === 'w' || side === 'e' ? cz : cx, il = side === 'w' || side === 'e' ? cd : cw
  door(b.plaster, inward, fc, im, y, il * 0.62, h - 2.2, BLACK)
  door(b.plaster, inward, fc - (inward === 'n' || inward === 'w' ? 0.1 : -0.1), im, y, 3.4, 5.2, WHITE); door(b.wood, inward, fc - (inward === 'n' || inward === 'w' ? 0.2 : -0.2), im, y, 2.4, 4.4, '#1E150E')
  // the altar before the door
  const ax = side === 'w' ? R[0] - 6 : side === 'e' ? R[2] + 6 : cx, az = side === 'n' ? R[1] - 6 : side === 's' ? R[3] + 6 : cz
  if (!o.noAltar) { const g = heightAt(ax, az); b.baked.box(ax - 1.1, az - 1.1, ax + 1.1, az + 1.1, g - 1, g + 1.1, BAKED); b.baked.cbox(ax, g + 1.1, az, 1.5, 0.3, 1.5, BLACK) }
  return y
}

function precinct(b) {
  const { x0, z0, x1, z1 } = PRECINCT, y = ZY, h = 8.5
  const wall = '#CDB48E'
  // enclosure with inside and outside niches; gates on the east, south and north
  const seg = (a0, b0, a1, b1) => b.mud.box(a0, b0, a1, b1, y - 3, y + h, wall, { top: ROOF })
  const gE = [-22, 10], gS = [-9, 9], gN = [120, 134]
  seg(x0, z0, gN[0], z0 + 5); seg(gN[1], z0, x1, z0 + 5)
  seg(x0, z0, x0 + 5, z1)
  seg(x0, z1 - 5, gS[0], z1); seg(gS[1], z1 - 5, x1, z1)
  seg(x1 - 5, z0, x1, gE[0]); seg(x1 - 5, gE[1], x1, z1)
  const pil = { pitch: 6.2, w: 3, d: 0.55, rib: 0.2 }
  b.mud.pilasters('e', x1, z0 + 2, gE[0] - 14, y - 1, y + h - 0.8, wall, pil); b.mud.pilasters('e', x1, gE[1] + 14, z1 - 2, y - 1, y + h - 0.8, wall, pil)
  b.mud.pilasters('s', z1, x0 + 2, gS[0] - 9, y - 1, y + h - 0.8, wall, pil); b.mud.pilasters('s', z1, gS[1] + 9, x1 - 2, y - 1, y + h - 0.8, wall, pil)
  b.mud.pilasters('n', z0, x0 + 2, gN[0] - 6, y - 1, y + h - 0.8, wall, pil); b.mud.pilasters('w', x0, z0 + 2, z1 - 2, y - 1, y + h - 0.8, wall, pil)
  b.mud.pilasters('s', z0 + 5, x0 + 6, x1 - 100, y - 1, y + h - 0.8, wall, pil); b.mud.pilasters('e', x0 + 5, z0 + 6, z1 - 60, y - 1, y + h - 0.8, wall, pil)
  const cr = { w: 1.6, h: 1.4, d: 0.6, gap: 1 }
  b.mud.merlons(x0, z0 + 0.4, x1, z0 + 0.4, y + h, wall, cr); b.mud.merlons(x0 + 0.4, z0, x0 + 0.4, z1, y + h, wall, cr); b.mud.merlons(x0, z1 - 0.4, x1, z1 - 0.4, y + h, wall, cr); b.mud.merlons(x1 - 0.4, z0, x1 - 0.4, z1, y + h, wall, cr)
  // the great east gate, a wide opening between towers and store buildings
  for (const [a, c] of [[gE[0] - 13, gE[0]], [gE[1], gE[1] + 13]]) {
    b.baked.box(x1 - 24, a, x1 + 2, c, y - 3, y + 17, BAKED, { top: ROOF }); b.glaze.crown(x1 - 24, a, x1 + 2, c, y + 17, STREET_BLUE, { ...cr, w: 1.9, h: 1.7 })
    b.baked.pilasters('e', x1 + 2, a + 0.5, c - 0.5, y, y + 15.6, BAKED, { pitch: 4, w: 2, d: 0.4, rib: 0.15 }); b.baked.pilasters('w', x1 - 24, a + 0.5, c - 0.5, y, y + 15.6, BAKED, { pitch: 4, w: 2, d: 0.4, rib: 0.15 })
  }
  b.baked.archWall('z', gE[0], gE[1], x1 - 16, x1 - 6, y, y + 14.5, (gE[0] + gE[1]) / 2, 9, 11, BAKED, { top: ROOF, seg: 16 })
  b.glaze.merlons(x1 - 6.4, gE[0], x1 - 6.4, gE[1], y + 14.5, STREET_BLUE, cr); b.glaze.merlons(x1 - 15.6, gE[0], x1 - 15.6, gE[1], y + 14.5, STREET_BLUE, cr)
  // south gate, facing Esagila
  for (const [a, c] of [[gS[0] - 8, gS[0] + 5], [gS[1] - 5, gS[1] + 8]]) { b.baked.box(a, z1 - 14, c, z1 + 1.5, y - 3, y + 14, BAKED, { top: ROOF }); b.glaze.crown(a, z1 - 14, c, z1 + 1.5, y + 14, STREET_BLUE, cr) }
  b.baked.archWall('x', gS[0] + 5, gS[1] - 5, z1 - 10, z1 - 2, y, y + 11.5, 0, 4.8, 8, BAKED, { top: ROOF, seg: 14 })
  b.mud.archWall('x', gN[0], gN[1], z0, z0 + 5, y, y + h, (gN[0] + gN[1]) / 2, 4, 6.4, wall, { top: ROOF, seg: 12 })
  // long store buildings on the east side; houses of the priests on the south
  const tone = ['#D3BC96', '#CBB38D', '#D8C4A0']
  block(b.mud, [222, -214, 300, -40], { y, h: 7, base: y - 3, color: tone[0], roof: ROOF, holes: [[246, -196, 276, -60], [222, -132, 246, -128.5, 1]] }); cover(b.mud, [222, -132, 246, -128.5], y, 4, y + 7, tone[0], ROOF)
  block(b.mud, [222, 30, 300, 176], { y, h: 7, base: y - 3, color: tone[1], roof: ROOF, holes: [[246, 48, 276, 158], [222, 100, 246, 103.5, 1]] }); cover(b.mud, [222, 100, 246, 103.5], y, 4, y + 7, tone[1], ROOF)
  for (const bx of [222]) { b.mud.pilasters('w', bx, -212, -134, y, y + 6.4, tone[0], pil); b.mud.pilasters('w', bx, -126, -42, y, y + 6.4, tone[0], pil); b.mud.pilasters('w', bx, 32, 98, y, y + 6.4, tone[1], pil); b.mud.pilasters('w', bx, 106, 174, y, y + 6.4, tone[1], pil) }
  ;[[-82, 122, -26], [30, 122, 84], [90, 118, 146], [152, 122, 208]].forEach(([a, c, e], i) => {
    const m = (a + e) / 2, k = tone[i % 3]
    block(b.mud, [a, c, e, z1 - 7], { y, h: 6, base: y - 3, color: k, roof: ROOF, holes: [[m - 10, c + 18, m + 10, c + 40], [m - 1.4, c, m + 1.4, c + 18, 1], [a + 6, c + 30, a + 13, c + 38], [e - 13, c + 30, e - 6, c + 38]] })
    cover(b.mud, [m - 1.4, c, m + 1.4, c + 18], y, 3.4, y + 6, k, ROOF); b.mud.pilasters('n', c, a + 0.6, m - 4, y, y + 5.4, k, { ...pil, pitch: 4.6, w: 2.3 }); b.mud.pilasters('n', c, m + 4, e - 0.6, y, y + 5.4, k, { ...pil, pitch: 4.6, w: 2.3 })
    b.mud.box(m - 4, c + 2, m + 4, c + 9, y + 6, y + 8.6, k, { top: ROOF, solid: false })
  })
  // altars in the court
  for (const [x, z, r] of [[150, -6, 3.2], [0, 112, 2.2], [-60, -120, 1.8]]) { b.baked.box(x - r, z - r, x + r, z + r, y - 1, y + 0.45, BAKED); b.baked.box(x - r * 0.62, z - r * 0.62, x + r * 0.62, z + r * 0.62, y + 0.45, y + 1.7, BAKED); b.baked.crown(x - r * 0.62, z - r * 0.62, x + r * 0.62, z + r * 0.62, y + 1.7, BAKED, { w: 0.6, h: 0.35, d: 0.2, gap: 0.3 }) }
}

function esagila(b, s) {
  const { x, z, w, d } = ESAGILA, y = 2.9, h = 15
  const R = [x - w / 2, z - d / 2, x + w / 2, z + d / 2], C = [x - 15.5, z - 14, x + 15.5, z + 22]
  const pE = [C[2], z + 2.4, R[2], z + 6], pN = [x - 1.8, R[1], x + 1.8, C[1]]
  block(b.plaster, R, { y, h, base: y - 5, color: WHITE, roof: ROOF, floorBatch: b.baked, floor: '#A88862', holes: [C, [...pE, 1], [...pN, 1], [R[0] + 9, R[1] + 10, R[0] + 17, R[1] + 20], [R[2] - 17, R[3] - 20, R[2] - 9, R[3] - 10], [R[0] + 9, R[3] - 20, R[0] + 17, R[3] - 10]] })
  cover(b.plaster, pE, y, 7, y + h, WHITE, ROOF); cover(b.plaster, pN, y, 7, y + h, WHITE, ROOF)
  const crown = (a, p, q, r, yy) => b.glaze.crown(a, p, q, r, yy, STREET_BLUE, { w: 1.7, h: 1.6, d: 0.55, gap: 0.8, steps: 3 })
  const mids = { n: x, s: x, e: z + 4.2, w: z }, c = { w: R[0], e: R[2], n: R[1], s: R[3] }
  for (const sd of ['n', 's', 'e', 'w']) {
    const [a0, a1] = sd === 'n' || sd === 's' ? [R[0], R[2]] : [R[1], R[3]], m = mids[sd], pil = { pitch: 6, w: 3.1, d: 0.8, rib: 0.3 }
    doorTowers(b.plaster, sd, c[sd], m, y, h + 4, WHITE, { gap: 4.6, w: 7, d: 2.6, crown })
    b.plaster.pilasters(sd, c[sd], a0 + 0.6, m - 10, y - 1, y + h - 0.8, WHITE, pil); b.plaster.pilasters(sd, c[sd], m + 10, a1 - 0.6, y - 1, y + h - 0.8, WHITE, pil)
    const k = sd === 'n' || sd === 'w' ? -1 : 1
    if (sd === 'n' || sd === 's') b.baked.box(R[0] - 1, c[sd], R[2] + 1, c[sd] + k * 1.0, y - 3, y + 1.3, BAKED, { solid: false }); else b.baked.box(c[sd], R[1] - 1, c[sd] + k * 1.0, R[3] + 1, y - 3, y + 1.3, BAKED, { solid: false })
    if (sd === 's' || sd === 'w') door(b.wood, sd, c[sd] + k * 1.05, m, y, 3, 6.5, '#1E150E')
  }
  crown(...R, y + h)
  // Marduk's door on the west side of the court, between towers, gold above it
  doorTowers(b.plaster, 'e', C[0], z + 4, y, h + 3, WHITE, { gap: 4.4, w: 4.6, d: 1.4, crown })
  door(b.gold, 'e', C[0], z + 4, y, 3.8, 9, '#C99A45'); door(b.wood, 'e', C[0] + 0.12, z + 4, y, 3, 8, '#22160D')
  s.add(C[0] + 0.02, z + 6.2, C[0] + 0.02, z + 1.8, y + 9.6, [1, 0], 'rosette', 0.9)
  door(b.plaster, 's', C[1], x + 9, y, 2.4, 4.6, '#1E150E', BLACK); door(b.plaster, 'n', C[3], x - 8, y, 2.4, 4.6, '#1E150E', BLACK); door(b.plaster, 'n', C[3], x + 8, y, 2.4, 4.6, '#1E150E', BLACK)
  // the court at work. Known: a paved court, white plaster, black panels, gold by
  // the king's own word; the spade was Marduk's sign. Invented: how it all stood.
  const zc = z + 4, wall = { pitch: 4.6, w: 2.4, d: 0.5, rib: 0.18 }
  b.plaster.pilasters('e', C[0], C[1] + 0.6, zc - 7.6, y, y + h - 1, WHITE, wall); b.plaster.pilasters('e', C[0], zc + 7.6, C[3] - 0.6, y, y + h - 1, WHITE, wall)
  for (const [sd, at] of [['s', C[1]], ['n', C[3]]]) b.plaster.pilasters(sd, at, C[0] + 0.6, C[2] - 0.6, y + 5.4, y + h - 1, WHITE, wall)
  for (const [p, q] of [[C[1], zc - 7.2], [zc + 7.2, C[3]]]) { b.plaster.pilasters('e', C[0], p + 0.6, q - 0.4, y, y + 1.5, BLACK, { ...wall, w: 2.46, d: 0.54 }); b.plaster.box(C[0], p, C[0] + 0.06, q, y, y + 1.5, BLACK, { solid: false, faces: 'e' }) }
  const ax = x - 3
  b.baked.box(ax - 1.5, zc - 1.5, ax + 1.5, zc + 1.5, y, y + 0.3, BAKED); b.baked.box(ax - 0.75, zc - 0.75, ax + 0.75, zc + 0.75, y + 0.3, y + 1.15, BAKED); for (const [p, q] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) b.baked.cbox(ax + p, y + 1.15, zc + q, 0.22, 0.24, 0.22, BAKED)
  // a great bronze basin, offering tables with bread, jugs and fruit
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; b.gold.cyl(ax + 5 + Math.cos(a) * 1.0, y, zc - 8 + Math.sin(a) * 1.0, 0.12, 0.09, 0.8, '#9A6B34', 7) }
  b.gold.lathe(ax + 5, y + 0.75, zc - 8, [[0.6, 0], [1.25, 0.2], [1.45, 0.7], [1.5, 0.95], [1.38, 0.95]], '#A9743A', 22); b.plaster.cyl(ax + 5, y + 1.58, zc - 8, 1.38, 1.38, 0.02, '#4E6E78', 22)
  for (const k of [-1, 1]) {
    const tx = C[0] + 7.5, tz = zc + k * 5.2
    b.wood.cbox(tx, y + 0.72, tz, 1.1, 0.09, 2.8, '#6A4526', { solid: true }); for (const [p, q] of [[-0.45, -1.25], [0.45, -1.25], [-0.45, 1.25], [0.45, 1.25]]) b.wood.cbox(tx + p, y, tz + q, 0.1, 0.72, 0.1, '#5A3B22')
    for (let i = 0; i < 8; i++) b.plaster.cyl(tx - 0.25 + (i % 2) * 0.42, y + 0.81, tz - 1.1 + Math.floor(i / 2) * 0.36, 0.16, 0.13, 0.08, '#C08A4A', 9)
    for (let i = 0; i < 3; i++) b.gold.lathe(tx, y + 0.81, tz + 0.45 + i * 0.36, [[0.07, 0], [0.14, 0.12], [0.11, 0.26], [0.05, 0.33], [0.08, 0.38]], '#C99A45', 9)
    // Marduk's spade on a pole, either side of his door
    const px = C[0] + 2.2, pz = zc + k * 5.4
    b.baked.box(px - 0.6, pz - 0.6, px + 0.6, pz + 0.6, y, y + 0.7, BAKED); b.gold.cyl(px, y + 0.7, pz, 0.09, 0.07, 5.2, '#B98A3E', 8)
    for (const f of [1, -1]) { const P = [[px + f * 0.05, y + 5.9, pz - 0.55], [px + f * 0.05, y + 5.9, pz + 0.55], [px + f * 0.05, y + 7.5, pz]]; b.gold.tri(...(f > 0 ? [P[1], P[0], P[2]] : P), '#D2A64E') }
    b.gold.cbox(px, y + 5.8, pz, 0.14, 0.14, 1.3, '#D2A64E')
  }
  // the annex to the east: two great courts
  const A = [R[2] + 1, z - 46, R[2] + 90, z + 44], m = z + 4.2
  block(b.plaster, A, { y, h: 9, base: y - 5, color: '#DCCDB0', roof: ROOF, floorBatch: b.baked, holes: [[A[0], m - 26, A[0] + 32, m + 30], [A[0] + 46, m - 32, A[2] - 14, m + 28], [A[0] + 32, m - 1.8, A[0] + 46, m + 1.8, 1], [A[2] - 14, m - 1.8, A[2], m + 1.8, 1]] })
  cover(b.plaster, [A[0] + 32, m - 1.8, A[0] + 46, m + 1.8], y, 5.4, y + 9, '#DCCDB0', ROOF); cover(b.plaster, [A[2] - 14, m - 1.8, A[2], m + 1.8], y, 5.4, y + 9, '#DCCDB0', ROOF)
  doorTowers(b.plaster, 'e', A[2], m, y, 12, '#DCCDB0', { gap: 4.4, w: 5.4, d: 2, crown })
  b.plaster.pilasters('e', A[2], A[1] + 0.6, m - 8.4, y - 1, y + 8.4, '#DCCDB0', { pitch: 5, w: 2.5, d: 0.6, rib: 0.2 }); b.plaster.pilasters('e', A[2], m + 8.4, A[3] - 0.6, y - 1, y + 8.4, '#DCCDB0', { pitch: 5, w: 2.5, d: 0.6, rib: 0.2 }); b.plaster.pilasters('n', A[1], A[0] + 1, A[2] - 1, y - 1, y + 8.4, '#DCCDB0', { pitch: 5, w: 2.5, d: 0.6, rib: 0.2 }); b.plaster.pilasters('s', A[3], A[0] + 1, A[2] - 1, y - 1, y + 8.4, '#DCCDB0', { pitch: 5, w: 2.5, d: 0.6, rib: 0.2 })
  b.plaster.crown(...A, y + 9, '#DCCDB0', { w: 1.3, h: 1.2, d: 0.5, gap: 0.7 })
}

// The Summer Palace on its terrace (Tell Babil): foundations known, the rest a guess.
function summerPalace(b) {
  const { x, z, w, d } = SUMMER, y = 16, R = [x - w / 2, z - d / 2, x + w / 2, z + d / 2], C = '#C9B08A'
  b.baked.box(...R, -2, y, C, { top: ROOF })
  for (const sd of ['n', 's', 'e', 'w']) b.baked.pilasters(sd, { n: R[1], s: R[3], w: R[0], e: R[2] }[sd], (sd === 'n' || sd === 's' ? R[0] : R[1]) + 4, (sd === 'n' || sd === 's' ? R[2] : R[3]) - 4, 0, y, C, { pitch: 11, w: 6, d: 1.3, rib: 0.3 })
  b.baked.crown(...R, y, C, { w: 2, h: 1.6, d: 0.7, gap: 1.2 })
  const I = [R[0] + 16, R[1] + 14, R[2] - 16, R[3] - 14]
  block(b.plaster, I, { y, h: 9, base: y - 1, color: '#D9C6A4', roof: ROOF, floorBatch: b.baked, holes: [[I[0] + 22, I[1] + 26, I[0] + 58, I[3] - 26], [I[2] - 52, I[1] + 24, I[2] - 20, I[1] + 58], [I[2] - 50, I[3] - 40, I[2] - 28, I[3] - 20]] })
  b.glaze.crown(...I, y + 10, STREET_BLUE, { w: 1.7, h: 1.5, d: 0.6, gap: 1.1 })
  for (let i = 0; i < 6; i++) b.plaster.box(I[0] + 8 + i * 22, I[1] + 4, I[0] + 14 + i * 22, I[1] + 9, y + 9, y + 15, '#D9C6A4', { top: ROOF, solid: false })
}

export function Sacred() {
  const { geos, strips, zig } = useMemo(() => {
    const b = batches('baked', 'mud', 'plaster', 'glaze', 'wood', 'gold'), s = new Strips(), zb = batches('baked', 'glaze', 'wood')
    ziggurat(zb, s)
    summerPalace(b)
    precinct(b)
    esagila(b, s)
    temple(b, s, TEMPLES.nabu, { side: 'e', court: [13.5, 9, 3, 3], y: 5.2 })
    temple(b, s, TEMPLES.ishtar, { side: 's', court: [12, 12, 0, 1], y: 6.4 })
    temple(b, s, TEMPLES.ninmah, { side: 'w', court: [20.4, 14, -4, 0], y: 12.6, h: 9.5 })
    temple(b, s, TEMPLES.ninurta, { side: 'e', court: [14, 24, 0, 0], h: 10 })
    temple(b, s, TEMPLES.ishhara, { side: 'n', court: [13.4, 11.2, 0, 0] })
    const zig = Object.entries(zb).map(([k, v]) => [k, v.geometry()])
    if (!ghosts.zig) { ghosts.zig = true; ghosts.push(zig[0][1], zig[1][1]) }
    return { geos: Object.entries(b).map(([k, v]) => [k, v.geometry()]), strips: s.geometry(), zig }
  }, [])
  return (
    <group>
      {zig.map(([k, g]) => <mesh key={'z' + k} geometry={g} material={MATS[k]} castShadow receiveShadow />)}
      {geos.map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow receiveShadow />)}
      <mesh geometry={strips} material={bands} receiveShadow />
    </group>
  )
}
