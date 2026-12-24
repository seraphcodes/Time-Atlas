// Everyday Babylon: a market on the wide open place of the Merkes quarter, a
// house you can walk into, a potters' yard, the river quay and a farm plot.
// Confirmed: the house type, its court, drain and oven, the open place 17 to
// 27 m wide, pots, date and barley farming. Invented: these exact stalls,
// workshops and fields and what lies in them.
import { useMemo } from 'react'
import { batches, shade } from './build'
import { MATS } from './materials'
import { FARM, LITE, MERKES, POTTERS, QUAY, WATER_Y, addSolid, heightAt, rng } from './plan'
import { door, minus } from './mass'
import { tuft, palm, plantMaterial } from './City'
import { Many } from './many'

export const HOUSE = { x0: 460, z0: -241, x1: 496, z1: -206, y: 6.1 }
export const KILNS = [[604, 5, -176], [612, 5, -172], [606, 5, -163]]
export const OVENS = [[468.6, 6.1, -209.6], [409, 6, -185]]
const JAR = [[0.1, 0], [0.24, 0.18], [0.3, 0.42], [0.22, 0.66], [0.12, 0.74], [0.16, 0.82]]
const BIG = [[0.12, 0], [0.42, 0.3], [0.5, 0.75], [0.4, 1.15], [0.24, 1.3], [0.3, 1.42]]
const BOWL = [[0.07, 0], [0.2, 0.1], [0.24, 0.16]]
const BASKET = [[0.24, 0], [0.33, 0.2], [0.36, 0.38]]
const CLAY = ['#A98262', '#B8967A', '#96705A', '#C2A586', '#A47C62']

export function buildStreet() {
  const b = batches('mud', 'plain', 'wood', 'cloth', 'baked', 'plaster')
  const r = rng(2024), pick = (a) => a[Math.floor(r() * a.length)], N = { solid: false }
  const plants = []
  const jar = (x, y, z, s = 1, prof = JAR) => b.plain.lathe(x, y, z, prof, shade(pick(CLAY), 0.9 + r() * 0.2), LITE ? 6 : 9, s)
  const heap = (x, y, z, R, h, col) => { b.plain.cyl(x, y, z, R, R * 0.55, h * 0.6, col, 8, { cap: false }); b.plain.cyl(x, y + h * 0.6, z, R * 0.55, 0, h * 0.4, shade(col, 1.05), 8) }
  const basket = (x, y, z, s, col) => { b.plain.lathe(x, y, z, BASKET, shade('#B08D55', 0.85 + r() * 0.3), 9, s); heap(x, y + 0.34 * s, z, 0.33 * s, 0.16 * s, col) }
  const mat = (x, y, z, w, d, col = '#C2A56C') => { b.cloth.cbox(x, y, z, w, 0.03, d, shade(col, 0.9 + r() * 0.15)); for (let i = 1; i < 4; i++) b.cloth.cbox(x - w / 2 + (i * w) / 4, y + 0.005, z, 0.05, 0.03, d, shade(col, 0.72)) }
  // a reed-mat awning on four poles, sagging a little
  const awning = (x, y, z, w, d, h, col) => {
    for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.wood.cbox(x + (a * w) / 2, y, z + (c * d) / 2, 0.09, h + (c < 0 ? 0.25 : 0), 0.09, '#7A5C3A')
    const n = 5
    for (let i = 0; i < n; i++) {
      const a = i / n, c = (i + 1) / n, s1 = Math.sin(a * Math.PI) * 0.16, s2 = Math.sin(c * Math.PI) * 0.16, X0 = x - w / 2 - 0.25 + a * (w + 0.5), X1 = x - w / 2 - 0.25 + c * (w + 0.5)
      b.cloth.quad([X0, y + h - s1, z + d / 2 + 0.3], [X1, y + h - s2, z + d / 2 + 0.3], [X1, y + h + 0.25 - s2, z - d / 2 - 0.3], [X0, y + h + 0.25 - s1, z - d / 2 - 0.3], i % 2 ? col : shade(col, 0.88))
    }
    for (const c of [-1, 1]) addSolid(x + (c * w) / 2 - 0.1, z - d / 2, x + (c * w) / 2 + 0.1, z + d / 2, y, y + 2)
  }
  const cloths = ['#7C2F2A', '#2F4C6E', '#C9A35A', '#D8CBB0', '#5E6B3C', '#8A4B2C', '#4A2E48']
  // ---------- the market place: x 372..558, z -204..-180 ----------
  const y = MERKES ? 6.02 : 6, goods = [
    ['dates', ['#5B2F16', '#7A421C']], ['barley', ['#CDA65C', '#D9B873']], ['onions', ['#C9A48A', '#8C4A56']], ['pulses', ['#6E7A3A', '#A98A4A']], ['pots'], ['cloth'], ['baskets'], ['fish', ['#A9A9A0', '#8F9490']], ['pomegranates', ['#A33A28', '#B9502E']], ['pots'], ['cloth'], ['dates', ['#5B2F16', '#8A5524']],
  ]
  const stalls = []
  for (let i = 0; i < 24; i++) {
    const north = i % 2 === 0, x = 380 + Math.floor(i / 2) * 15 + r() * 4, z = north ? -201 + r() * 1.2 : -183.5 - r() * 1.2
    if (north && Math.abs(x - 490) < 5) continue // keep the house door free
    const [kind, cols] = goods[i % goods.length], w = 3.4 + r() * 1.4, d = 2.6
    awning(x, y, z, w, d, 2.35 + r() * 0.3, pick(['#CBB079', '#BFA36C', '#D2BC8C', '#8A3A30', '#3C5876', '#D9CDB2']))
    mat(x, y, z, w - 0.4, d - 0.3)
    const f = north ? 1 : -1 // customers stand on this side
    stalls.push([x, z, f, kind])
    if (kind === 'pots') for (let k = 0; k < 13; k++) jar(x - w / 2 + 0.5 + r() * (w - 1), y + 0.03, z + f * (r() * 1.6 - 0.7), 0.5 + r() * 0.55, r() < 0.3 ? BOWL : JAR)
    else if (kind === 'cloth') { for (let k = 0; k < 9; k++) b.cloth.cbox(x - w / 2 + 0.7 + (k % 5) * ((w - 1.4) / 4), y + 0.03 + Math.floor(k / 5) * 0.17, z + f * 0.3, 0.55, 0.16, 0.8, shade(pick(cloths), 0.9 + r() * 0.2)); for (let k = 0; k < 3; k++) b.cloth.cbox(x - w / 2 + 0.6 + k * (w / 3), y + 0.95, z - f * (d / 2 - 0.05), 0.95, 1.35, 0.03, pick(cloths)) }
    else if (kind === 'baskets') for (let k = 0; k < 8; k++) b.plain.lathe(x - w / 2 + 0.6 + (k % 4) * ((w - 1.2) / 3), y + 0.03 + (k > 3 ? 0.36 : 0), z + f * 0.3, BASKET, shade('#B08D55', 0.8 + r() * 0.35), 9, 0.95)
    else if (kind === 'fish') for (let k = 0; k < 16; k++) b.plain.cbox(x - w / 2 + 0.6 + (k % 8) * ((w - 1.2) / 7), y + 0.05, z + f * (0.1 + Math.floor(k / 8) * 0.55), 0.12, 0.07, 0.42, pick(cols))
    else { for (let k = 0; k < 4; k++) basket(x - w / 2 + 0.7 + k * ((w - 1.4) / 3), y + 0.03, z + f * 0.55, 0.9, pick(cols)); for (let k = 0; k < 2; k++) heap(x - 0.8 + k * 1.6, y + 0.04, z - f * 0.35, 0.5, 0.42, pick(cols)) }
  }
  addSolid(374, -203.4, 376, -201, y, y + 1)
  // a well with a rope frame, sheep pen, reed bundles, a bread oven
  b.baked.cyl(470, 5.6, -192, 1.35, 1.3, 1.25, '#A98A66', 14, { solid: true, top: '#20180F' }); for (const k of [-1, 1]) b.wood.cbox(470 + k * 1.2, 6, -192, 0.14, 2.6, 0.14, '#6E5032'); b.wood.cbox(470, 8.45, -192, 2.7, 0.14, 0.14, '#6E5032'); b.plain.cbox(470, 7.4, -192, 0.03, 1.05, 0.03, '#CDB98C')
  for (const [x0, z0, x1, z1] of [[532, -196, 544, -189]]) { for (let k = 0; k <= 12; k++) for (const z of [z0, z1]) b.wood.cbox(x0 + k, y - 0.1, z, 0.07, 1.15, 0.07, '#7A5C3A'); for (let k = 0; k <= 7; k++) for (const x of [x0, x1]) b.wood.cbox(x, y - 0.1, z0 + k, 0.07, 1.15, 0.07, '#7A5C3A'); for (const h of [0.45, 0.9]) { for (const z of [z0, z1]) b.plain.cbox((x0 + x1) / 2, y + h, z, x1 - x0, 0.07, 0.07, '#A08455'); for (const x of [x0, x1]) b.plain.cbox(x, y + h, (z0 + z1) / 2, 0.07, 0.07, z1 - z0, '#A08455') } addSolid(x0, z0, x1, z0 + 0.1, y, y + 1.1); addSolid(x0, z1 - 0.1, x1, z1, y, y + 1.1); addSolid(x0, z0, x0 + 0.1, z1, y, y + 1.1); addSolid(x1 - 0.1, z0, x1, z1, y, y + 1.1) }
  const oven = ([x, oy, z]) => { b.mud.lathe(x, oy, z, [[0.62, 0], [0.66, 0.45], [0.5, 0.85], [0.3, 1.0]], '#9C7A58', 11); addSolid(x - 0.6, z - 0.6, x + 0.6, z + 0.6, oy, oy + 1) }
  OVENS.forEach(oven)
  for (let i = 0; i < 14; i++) { const x = 398 + r() * 8, z = -182 + r() * 1.6; b.plain.cyl(x, y, z, 0.16, 0.2, 2.2 + r() * 0.5, '#B79F62', 6) }
  // clutter along the lanes
  for (let i = 0; i < 90; i++) { const lane = pick([[453, 455.5, -284, -206], [430, 434.5, -178, -98], [503, 506, -178, -98], [370, 371.4, -284, -100]]); const x = r() < 0.5 ? lane[0] + 0.3 : lane[1] - 0.3; jar(x, y, lane[2] + r() * (lane[3] - lane[2]), 0.7 + r() * 0.6, pick([JAR, BIG, JAR])) }
  // mats strung across the lanes for shade
  for (const [x0, x1, z] of [[451, 457, -216], [451, 457, -236], [451, 457, -262], [428, 436, -168], [428, 436, -142], [501, 508, -165], [501, 508, -138]]) { const c = pick(['#C2A56C', '#B7995E', '#8A3A30', '#D9CDB2']); for (let k = 0; k < 4; k++) { const a = x0 + ((x1 - x0) * k) / 4, e = x0 + ((x1 - x0) * (k + 1)) / 4, h1 = 4.9 - Math.sin((k / 4) * 3.14) * 0.5, h2 = 4.9 - Math.sin(((k + 1) / 4) * 3.14) * 0.5; b.cloth.quad([a, 6 + h1, z + 1.7], [e, 6 + h2, z + 1.7], [e, 6 + h2, z - 1.7], [a, 6 + h1, z - 1.7], k % 2 ? c : shade(c, 0.9)) } }

  // ---------- the house you can enter ----------
  const H = HOUSE, W = '#C9B595', IN = shade('#DCCBAE', 0.86), h = 4.6, T = 1.0, hy = H.y
  // walls with doors: axis, position across, from, to, [door centres], colour
  const wall = (axis, c, a0, a1, doors = [], t = T, top = hy + h + 0.4) => {
    let q = a0
    const put = (p0, p1, y0) => (axis === 'x' ? b.mud.box(p0, c - t / 2, p1, c + t / 2, y0, top, W, { faces: 'nsewtb', solid: true }) : b.mud.box(c - t / 2, p0, c + t / 2, p1, y0, top, W, { faces: 'nsewtb' }))
    for (const [m, w, dh = 2.5] of doors.map((d) => (Array.isArray(d) ? d : [d, 1.5]))) { put(q, m - w / 2, hy - 1); put(m - w / 2, m + w / 2, hy + dh); q = m + w / 2 }
    put(q, a1, hy - 1)
  }
  const { x0, x1, z0, z1 } = H, c0 = 471, c1 = 485, e0 = -230, e1 = -217 // the court
  b.baked.box(x0, z0, x1, z1, 5, hy, '#B0906C', { faces: 't' })
  wall('x', z0 + T / 2, x0, x1); wall('z', x0 + T / 2, z0, z1); wall('z', x1 - T / 2, z0, z1)
  wall('x', z1 - T / 2, x0, x1, [[490, 1.5]]) // the street door, at the end of the front: no view inside
  wall('x', e0 - T / 2, c0 - 6, c1 + 6, [[478, 2.2, 3]]); wall('x', e1 + T / 2, x0, x1, [[474, 1.5], [483.5, 1.6]])
  wall('z', c0 - T / 2, z0, e1, [[-223.5, 1.5]]); wall('z', c1 + T / 2, z0, e1, [[-223.5, 1.5]]); wall('z', 480, e1, z1, [])
  wall('z', c1 + T / 2, e1, z1, [[-210, 1.5]])
  // saw-tooth front
  for (let i = 0; i < 7; i++) { const a = x0 + ((x1 - x0) * i) / 7, c = x0 + ((x1 - x0) * (i + 1)) / 7; if (a < 491 && c > 489) continue; b.mud.quad([a, hy - 1, z1 + 0.02], [c, hy - 1, z1 + 0.45], [c, hy + h + 0.4, z1 + 0.45], [a, hy + h + 0.4, z1 + 0.02], W); b.mud.quad([c, hy - 1, z1 + 0.45], [c, hy - 1, z1], [c, hy + h + 0.4, z1], [c, hy + h + 0.4, z1 + 0.45], W); b.mud.tri([a, hy + h + 0.4, z1], [c, hy + h + 0.4, z1 + 0.45], [c, hy + h + 0.4, z1], W) }
  // roofs of palm beams, matting and mud, open over the court
  const HATCH = [461.8, -240, 463.6, -231.6] // the stair comes out here
  for (const [a, p, c, q] of [[x0, z0, x1, e0], [x0, e1, x1, z1], [x0, e0, c0, e1], [c1, e0, x1, e1]]) {
    for (const s of minus([a, p, c, q], [HATCH])) { b.mud.box(...s, hy + h - 0.28, hy + h, '#CDB998', { top: '#C9B38E', faces: 'nsewt' }) }
    for (const s of minus([a, p, c, q], [HATCH])) b.plain.box(...s, hy + h - 0.34, hy + h - 0.28, shade('#A88C5C', 0.6), { solid: false, faces: 'b' })
    const long = c - a > q - p
    for (let k = (long ? a : p) + 0.8; k < (long ? c : q) - 0.5; k += 0.85) if (long && p === z0 && k < 464) continue; else long ? b.wood.box(k - 0.09, p + 0.2, k + 0.09, q - 0.2, hy + h - 0.54, hy + h - 0.34, shade('#6B4B2C', 0.7), { solid: false, faces: 'bew' }) : b.wood.box(a + 0.2, k - 0.09, c - 0.2, k + 0.09, hy + h - 0.54, hy + h - 0.34, shade('#6B4B2C', 0.7), { solid: false, faces: 'bns' })
  }
  // the street door: a wooden leaf standing open; lintel painted red against evil
  b.wood.box(489.2, z1 - 1.2, 489.3, z1 - 2.6, hy, hy + 2.4, '#5A3B22', { faces: 'nsewt' }); b.plain.cbox(490, hy + 2.5, z1 + 0.03, 1.9, 0.22, 0.1, '#7C2F2A')
  // court: drain, jars, a pomegranate tree in a square of earth, grinding stone
  b.baked.box(477.7, -221.8, 478.3, -221.2, hy, hy + 0.02, '#6B5238', { solid: false }); for (let k = 0; k < 4; k++) b.plain.cbox(477.86 + (k % 2) * 0.28, hy + 0.01, -221.64 + Math.floor(k / 2) * 0.28, 0.12, 0.02, 0.12, '#1C130C')
  // lime wash and a red line on the north wall, a mud bench with water jars
  for (const [a, c] of [[c0, 476.8], [479.2, c1]]) { b.plaster.box(a, e0 - 0.02, c, e0 + 0.03, hy, hy + 1.5, '#E6DAC2', { solid: false, faces: 's' }); b.plaster.box(a, e0 - 0.02, c, e0 + 0.045, hy + 1.5, hy + 1.6, '#8A3A2C', { solid: false, faces: 's' }) }
  b.mud.box(479.6, e0, 484.6, e0 + 0.6, hy, hy + 0.45, '#C9B492'); for (let k = 0; k < 7; k++) jar(480 + k * 0.68, hy + 0.45, e0 + 0.3, 0.55 + r() * 0.3, k % 3 === 1 ? BOWL : JAR)
  // dyed wool drying on a line, a basket of it below
  for (const px of [479.9, 484.6]) b.wood.cbox(px, hy, -225.2, 0.09, 2.35, 0.09, '#6E5032'); b.plain.cbox(482.25, hy + 2.22, -225.2, 4.7, 0.03, 0.03, '#CDB98C')
  for (let k = 0; k < 11; k++) { const c = ['#7C2F2A', '#2F4C6E', '#C9A35A', '#E2D6BC', '#8A4B2C', '#4A2E48'][k % 6]; b.cloth.cbox(480.2 + k * 0.41, hy + 1.35 - (k % 3) * 0.12, -225.2, 0.2, 0.88 + (k % 3) * 0.12, 0.09, shade(c, 0.9 + r() * 0.2)) }
  basket(480.9, hy, -224.3, 0.95, '#8A3A30'); basket(481.8, hy, -224.5, 0.85, '#E2D6BC')
  // the grinding place in the shade: a slab, a hand stone, barley and flour
  mat(476, hy, -225.3, 1.9, 1.5); b.plain.cbox(476, hy + 0.03, -225.1, 0.42, 0.2, 0.75, '#77716A'); b.plain.cbox(476, hy + 0.23, -225.2, 0.4, 0.09, 0.15, '#8B857C'); basket(475.2, hy + 0.03, -225.0, 0.7, '#D9B873'); b.plain.lathe(476.75, hy + 0.03, -224.9, BOWL, '#A8744C', 9, 1.2); heap(476.75, hy + 0.12, -224.9, 0.2, 0.14, '#EADFC8')
  for (let k = 0; k < 7; k++) jar(471.6 + (k % 4) * 0.62, hy, -229.3 + Math.floor(k / 4) * 0.7, 0.8 + r() * 0.35, k < 3 ? BIG : JAR)
  for (let k = 0; k < 3; k++) jar(484.3, hy, -219 - k * 0.7, 0.9, JAR)
  b.plain.cbox(482, hy, -219.2, 0.45, 0.22, 0.8, '#77716A'); b.plain.cbox(482, hy + 0.22, -219.3, 0.4, 0.09, 0.16, '#8B857C'); heap(482.9, hy, -219.1, 0.3, 0.2, '#D9B873'); mat(480.6, hy, -219.0, 1.5, 1.1)
  // kitchen in the south-west: hearth, bowls, water jar; stores of jars
  for (let k = 0; k < 6; k++) jar(462 + k * 0.62, hy, -216 + 0.55, 0.6 + r() * 0.5, pick([JAR, BIG])); for (let k = 0; k < 5; k++) jar(476.5 + (k % 3) * 0.4, hy, -207.8 + Math.floor(k / 3) * 0.4, 0.5, BOWL); mat(472, hy, -211.5, 2.6, 1.8)
  // weaving room on the east: an upright loom with cloth on it, baskets of wool
  for (const k of [-1, 1]) b.wood.cbox(494.4, hy, -224 + k * 1.15, 0.12, 2.3, 0.12, '#6E5032'); for (const v of [0.35, 2.15]) b.wood.cbox(494.4, hy + v, -224, 0.12, 0.12, 2.5, '#6E5032')
  b.cloth.cbox(494.4, hy + 0.45, -224, 0.03, 0.95, 2.0, '#8A3A30'); for (let k = 0; k < 5; k++) b.cloth.cbox(494.38, hy + 0.55 + k * 0.18, -224, 0.035, 0.05, 2.0, k % 2 ? '#C9A35A' : '#2F4C6E'); for (let k = 0; k < 28; k++) b.plain.cbox(494.4, hy + 1.4, -224.97 + k * 0.072, 0.012, 0.78, 0.012, '#E2D6BC')
  for (let k = 0; k < 4; k++) basket(488 + k * 0.85, hy, -229, 0.85, pick(['#E2D6BC', '#8A3A30', '#C9BFA6', '#2F4C6E'])); mat(491.6, hy, -224, 2.2, 1.6)
  // main room on the north, cool all day: mats, cushions, stool, lamp, chest
  mat(478, hy, -236, 6.5, 3.6, '#B99B60'); b.cloth.cbox(478, hy + 0.03, -236.2, 3.6, 0.03, 2, '#7C2F2A'); b.cloth.cbox(478, hy + 0.05, -236.2, 3.1, 0.02, 1.5, '#2F4C6E'); for (const [dx, dz, c] of [[-2.4, -1, '#8A4B2C'], [2.4, -1, '#5E6B3C'], [-0.8, -1.6, '#C9A35A'], [1, -1.6, '#7C2F2A']]) b.cloth.cbox(478 + dx, hy + 0.04, -236 + dz, 0.7, 0.18, 0.5, c)
  b.wood.cbox(469.5, hy, -239.2, 1.5, 0.62, 0.7, '#6A4526', { solid: true }); b.plain.lathe(484, hy, -239, [[0.14, 0], [0.05, 0.1], [0.05, 0.8], [0.15, 0.86], [0.16, 0.92]], '#B98258', 8)
  b.wood.cbox(488.5, hy + 0.42, -238.4, 1.0, 0.1, 2.1, '#6A4526'); for (const [a, c] of [[-0.45, -0.95], [0.45, -0.95], [-0.45, 0.95], [0.45, 0.95]]) b.wood.cbox(488.5 + a, hy, -238.4 + c, 0.08, 0.5, 0.08, '#6A4526'); b.cloth.cbox(488.5, hy + 0.52, -238.4, 0.95, 0.12, 2.0, '#D8CBB0'); b.cloth.cbox(488.5, hy + 0.64, -239.2, 0.7, 0.12, 0.35, '#8A4B2C')
  // steps to the roof
  b.mud.stairs(462, z0 + 1.2, 463.4, z0 + 9.2, hy, hy + h, 'z', -1, '#C2AC8A', { n: 18, base: hy - 0.5 })

  // ---------- the potters' yard ----------
  const P = POTTERS, py = 5.05
  for (const [kx, , kz] of KILNS) { b.mud.lathe(kx, py - 0.4, kz, [[2.1, 0], [2.05, 1.4], [1.8, 2.1], [1.2, 2.75], [0.45, 3.1]], '#A67F5C', LITE ? 9 : 16); addSolid(kx - 1.8, kz - 1.8, kx + 1.8, kz + 1.8, py - 1, py + 3); b.plain.box(kx + 1.75, kz - 0.5, kx + 2.35, kz + 0.5, py - 0.2, py + 0.95, '#8C6A4C', N); b.plain.box(kx + 2.33, kz - 0.32, kx + 2.38, kz + 0.32, py - 0.1, py + 0.72, '#1C0F08', N) }
  // the open shed with rows of drying pots
  for (let k = 0; k < 7; k++) for (const z of [-128, -120]) { b.wood.cbox(622 + k * 5, py, z, 0.16, 3.1, 0.16, '#7A5C3A', { solid: true }) }
  b.cloth.box(620.6, -129, 653.4, -119, py + 3.1, py + 3.24, '#BFA36C', { solid: false, faces: 'nsewtb', top: '#C8AE78' }); for (let k = 0; k < 22; k++) b.wood.cbox(621.5 + k * 1.5, py + 3.0, -124, 0.1, 0.1, 10, '#6E5032')
  for (let row = 0; row < 3; row++) { b.wood.box(622, -127.4 + row * 3, 652, -126.7 + row * 3, py + 0.35, py + 0.42, '#7A5C3A', N); for (let k = 0; k < (LITE ? 26 : 52); k++) b.plain.lathe(622.5 + k * (LITE ? 1.13 : 0.565), py + 0.42, -127.05 + row * 3, row === 1 ? BOWL : JAR, shade('#A9947A', 0.9 + r() * 0.2), 7, 0.62) }
  for (let k = 0; k < 70; k++) jar(616 + r() * 14, py, -152 + r() * 12, 0.6 + r() * 0.8, pick([JAR, JAR, BIG, BOWL]))
  for (const [x, z] of [[634, -141], [641, -139]]) { b.wood.cyl(x, py, z, 0.12, 0.1, 0.42, '#5A3B22', 7); b.wood.cyl(x, py + 0.42, z, 0.42, 0.42, 0.07, '#7A5C3A', 14); b.plain.lathe(x, py + 0.49, z, [[0.1, 0], [0.2, 0.14], [0.17, 0.3], [0.1, 0.36]], '#8E7A60', 10); heap(x + 1.3, py, z - 0.5, 0.45, 0.4, '#83705A'); b.plain.lathe(x - 0.8, py, z + 0.4, BOWL, '#A8744C', 8, 1.3) }
  b.plain.box(660, -178, 672, -168, py - 0.5, py + 0.05, '#77634C', N); heap(666, py - 0.1, -173, 3.4, 1.7, '#8A7459'); addSolid(664, -175, 668, -171, py, py + 1.2); for (let k = 0; k < 26; k++) heap(596 + r() * 5, py, -138 + r() * 7, 0.6 + r(), 0.25 + r() * 0.3, pick(CLAY))
  // a potter working in the open, planks of fresh pots, a stack of fired ones
  b.wood.cyl(620.4, py, -154.6, 0.12, 0.1, 0.42, '#5A3B22', 7); b.wood.cyl(620.4, py + 0.42, -154.6, 0.42, 0.42, 0.07, '#7A5C3A', 14); b.plain.lathe(620.4, py + 0.49, -154.6, [[0.1, 0], [0.21, 0.14], [0.18, 0.32], [0.11, 0.4]], '#8E7A60', 12); heap(621.6, py, -155.4, 0.5, 0.42, '#83705A'); b.plain.lathe(619.6, py, -153.9, BOWL, '#A8744C', 8, 1.3); mat(620.2, py, -155.6, 1.5, 1.3)
  for (let q = 0; q < 4; q++) { const qz = -157.6 - q * 1.15; b.wood.box(614.6, qz, 621.4, qz + 0.5, py + 0.12, py + 0.18, '#7A5C3A', N); for (let k = 0; k < 10; k++) b.plain.lathe(615 + k * 0.67, py + 0.18, qz + 0.25, [JAR, BOWL, JAR, BIG][q], shade(q < 2 ? '#8E7A60' : '#B07A52', 0.9 + r() * 0.2), 8, q === 3 ? 0.4 : 0.6) }
  for (let k = 0; k < 34; k++) { const lv = k < 16 ? 0 : k < 28 ? 1 : 2; b.plain.cbox(611.6 + (k % 4) * 0.4 + lv * 0.1, py + lv * 0.13 + Math.floor((k % 16) / 8) * 0, -152 + Math.floor((k % 16) / 4) * 0.4, 0.36, 0.12, 0.36, shade('#A86F4A', 0.85 + r() * 0.3)) }
  addSolid(614.6, -161.2, 621.4, -157.4, py, py + 0.95)
  // moulded bricks drying in rows, stacks of fuel
  for (let i = 0; i < (LITE ? 60 : 190); i++) b.plain.cbox(640 + (i % 19) * 0.75, py, -168 + Math.floor(i / 19) * 1.0, 0.34, 0.12, 0.34, shade('#A08664', 0.9 + r() * 0.2)); for (let k = 0; k < 30; k++) b.plain.cyl(599 + r() * 2.5, py, -157 + r() * 6, 0.14, 0.2, 1.7 + r() * 0.5, '#9C8450', 5)
  // walls of the yard and the sheds along them
  b.mud.box(P.x0, P.z0, P.x1, P.z0 + 0.8, 3, py + 2.6, '#BCA688'); b.mud.box(P.x1 - 0.8, P.z0, P.x1, P.z1, 3, py + 2.6, '#BCA688'); b.mud.box(P.x0, P.z0, P.x0 + 0.8, -152, 3, py + 2.6, '#BCA688'); b.mud.box(P.x0, -144, P.x0 + 0.8, P.z1, 3, py + 2.6, '#BCA688'); b.mud.box(P.x0, P.z1 - 0.8, P.x1, P.z1, 3, py + 2.6, '#BCA688')
  for (const [sx0, sz0, sx1, sz1] of [[674, -188, 688, -150], [620, -188, 656, -178]]) { b.mud.box(sx0, sz0, sx1, sz1, 3, py + 3.8, '#C2AC8E', { top: '#CDB998' }); door(b.wood, sx1 - sx0 > sz1 - sz0 ? 's' : 'w', sx1 - sx0 > sz1 - sz0 ? sz1 : sx0, (sx1 - sx0 > sz1 - sz0 ? sx0 + sx1 : sz0 + sz1) / 2, py, 1.6, 2.6, '#2E2014') }

  // ---------- the quay by the bridge ----------
  const Q = QUAY, qy = 2.5
  b.baked.box(-176, Q.z0 - 10, -118, Q.z1 - 4, 0.5, qy, '#B0906C', { faces: 'newts' })
  b.baked.stairs(-176, 262, -166, 276, WATER_Y - 0.5, qy, 'x', 1, '#A98A66', { base: -8, n: 16 }); b.baked.stairs(-178, 340, -168, 356, WATER_Y - 0.5, qy, 'x', 1, '#A98A66', { base: -8, n: 16 })
  const pile = (x, z) => { if (z > 246 && z < 264) return; const k = Math.floor(r() * 5); if (k === 0) for (let i = 0; i < 14; i++) jar(x + (i % 5) * 0.75, qy, z + Math.floor(i / 5) * 0.75, 1, BIG); else if (k === 1) for (let i = 0; i < 9; i++) basket(x + (i % 3) * 0.9, qy + (i > 5 ? 0.3 : 0), z + (Math.floor(i / 3) % 2) * 0.9, 1.1, pick(['#5B2F16', '#D9B873', '#CDA65C'])); else if (k === 2) for (let i = 0; i < 10; i++) b.wood.box(x, z + (i % 4) * 0.5, x + 6, z + (i % 4) * 0.5 + 0.42, qy + Math.floor(i / 4) * 0.42, qy + Math.floor(i / 4) * 0.42 + 0.4, shade('#7F5B38', 0.85 + r() * 0.3), N); else if (k === 3) for (let i = 0; i < 12; i++) b.cloth.cbox(x + (i % 4) * 0.85, qy + Math.floor(i / 8) * 0.45, z + (Math.floor(i / 4) % 2) * 0.7, 0.78, 0.46, 0.6, shade('#C5B28C', 0.85 + r() * 0.25)); else for (let i = 0; i < 16; i++) b.plain.cbox(x + (i % 4) * 0.9, qy + Math.floor(i / 8) * 0.35, z + (Math.floor(i / 4) % 2) * 1.9, 0.8, 0.34, 1.8, shade('#A9925A', 0.85 + r() * 0.3)); addSolid(x - 0.4, z - 0.4, x + 3.2, z + 1.6, qy, qy + 1) }
  for (let i = 0; i < 17; i++) { pile(-160 + r() * 8, 236 + i * 10.4); pile(-146 + r() * 12, 240 + i * 10.4) }
  // cargo just landed: jars, date baskets, a coil of rope, the scribe's mat
  for (let i = 0; i < 12; i++) jar(-146.4 + (i % 4) * 0.72, qy, 253 + Math.floor(i / 4) * 0.74, 0.95, BIG); addSolid(-146.8, 252.6, -143.8, 255, qy, qy + 1.3)
  for (let i = 0; i < 8; i++) basket(-156 + (i % 4) * 0.82, qy + (i > 5 ? 0.32 : 0), 254 + (Math.floor(i / 4) % 2) * 0.85, 1.05, i % 3 ? '#6A3819' : '#D9B873'); addSolid(-156.4, 253.6, -153, 255.4, qy, qy + 0.9)
  mat(-149.4, qy, 253.8, 1.8, 1.3); b.wood.cbox(-149.9, qy + 0.03, 253.3, 0.5, 0.16, 0.3, '#6A4526'); for (let k = 0; k < 4; k++) b.plain.cbox(-150 + k * 0.17, qy + 0.19, 253.3, 0.12, 0.05, 0.17, '#A98262')
  for (let k = 0; k < 3; k++) b.plain.lathe(-155.2, qy + k * 0.08, 251.6, [[0.36, 0], [0.42, 0.04], [0.36, 0.08]], '#B79F62', 12)
  for (let i = 0; i < 9; i++) { const lv = i < 5 ? 0 : i < 8 ? 1 : 2; b.wood.box(-157.5, 258 + (i % 5) * 0.5 + lv * 0.25, -150.8, 258.42 + (i % 5) * 0.5 + lv * 0.25, qy + lv * 0.42, qy + lv * 0.42 + 0.4, shade('#7F5B38', 0.85 + r() * 0.3), N) } addSolid(-157.5, 258, -150.8, 260.5, qy, qy + 1.3)
  for (let i = 0; i < 9; i++) awning(-128 - r() * 4, qy, 240 + i * 19, 5, 3.2, 2.5, pick(['#CBB079', '#BFA36C', '#D2BC8C']))
  for (let z = 236; z < 414; z += 11) b.wood.cyl(-174.6, qy - 0.4, z, 0.16, 0.14, 1.2, '#5A3B22', 7)
  // stores behind the quay
  for (let i = 0; i < 6; i++) { const z = 236 + i * 30; b.mud.box(-116, z, -98, z + 24, 0, qy + 5.4 + (i % 3) * 0.5, shade('#C2AC8E', 0.94 + 0.05 * (i % 3)), { top: '#CDB998' }); for (const dz of [5, 12, 19]) door(b.wood, 'w', -116, z + dz, qy, 2, 3, '#2E2014', '#8E6A48') }

  // ---------- a farm plot by a canal ----------
  const F = FARM, fy = (x, z) => heightAt(x, z)
  const g = rng(8)
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) {
    const px = F.x0 + 6 + i * 21, pz = F.z0 + 8 + j * 72, kind = (i * 3 + j * 5) % 4
    for (const [a, c, q, e] of [[px - 1, pz - 1, px + 20, pz - 0.2], [px - 1, pz - 1, px - 0.2, pz + 69]]) b.plain.box(a, c, q, e, 0, fy(px, pz) + 0.35, '#6A5C46', N)
    if (kind === 0) continue
    const n = LITE ? 90 : 430
    for (let k = 0; k < n; k++) { const x = px + 1 + g() * 17, z = pz + 1 + g() * 65; plants.push([x, fy(x, z) - 0.03, z, 0.85 + g() * 0.5, (kind === 2 ? 0.7 : 1) * (0.8 + g() * 0.4), 0.85 + g() * 0.5, g() * 3, kind === 1 ? [0.95, 0.93, 0.85] : kind === 2 ? [0.60, 0.74, 0.52] : [0.92, 0.85, 0.72], 0]) }
  }
  // full, ripe barley right beside the visitor
  for (let k = 0; k < (LITE ? 300 : 700); k++) { const x = -497 + g() * 21, z = -1544.5 + g() * 22; if (Math.abs(((x - F.x0 - 5) % 21 + 21) % 21) < 1 || (x < -494.5 && z < -1542)) continue; plants.push([x, fy(x, z) - 0.03, z, 0.95 + g() * 0.45, 0.85 + g() * 0.4, 0.95 + g() * 0.4, g() * 3, [0.95, 0.89, 0.76], 0]) }
  // shadufs: a pole on a post with a bucket and a mud counterweight
  for (const [x, z] of [[-470, -1564], [-440, -1560], [-505, -1572]]) { const gy = fy(x, z); b.mud.cyl(x, gy - 0.3, z, 0.35, 0.28, 2.2, '#A08664', 7); const A = [x, gy + 1.95, z]; for (let k = 0; k < 14; k++) { const t = k / 13 - 0.32; b.wood.cbox(A[0], A[1] + t * 2.4, A[2] - t * 5.2, 0.1, 0.12, 0.45, '#7A5C3A') } b.mud.cbox(x, A[1] - 0.95, A[2] + 1.75, 0.6, 0.5, 0.6, '#8A7459'); b.plain.cbox(x, A[1] + 0.1, A[2] - 3.5, 0.03, 1.5, 0.03, '#CDB98C'); b.plain.lathe(x, A[1] - 0.3, A[2] - 3.5, BOWL, '#7F5B38', 7, 1.5) }
  // reed hut and stacks of barley
  for (const [x, z] of [[-350, -1400], [-548, -1440]]) { const gy = fy(x, z); for (let k = 0; k < 6; k++) { const a = -3 + k * 1.2; for (let q = 0; q < 8; q++) { const t0 = (q / 8) * Math.PI, t1 = ((q + 1) / 8) * Math.PI; b.cloth.quad([x + a, gy + Math.sin(t0) * 2.7, z + Math.cos(t0) * 2.1], [x + a + 1.2, gy + Math.sin(t0) * 2.7, z + Math.cos(t0) * 2.1], [x + a + 1.2, gy + Math.sin(t1) * 2.7, z + Math.cos(t1) * 2.1], [x + a, gy + Math.sin(t1) * 2.7, z + Math.cos(t1) * 2.1], shade('#B79F62', 0.82 + 0.08 * (k % 3))) } } addSolid(x - 3, z - 2, x + 4.2, z + 2, gy, gy + 2.6) }
  for (let k = 0; k < 60; k++) { const x = -520 + g() * 160, z = -1540 + g() * 190; b.plain.cyl(x, fy(x, z), z, 0.2, 0.42, 0.9, '#CDA65C', 7) }
  return { b, plants, stalls }
}

let shared
export const street = () => (shared ||= buildStreet())

export function Street() {
  const d = useMemo(street, [])
  const geos = useMemo(() => Object.entries(d.b).filter(([, v]) => v.n).map(([k, v]) => [k, v.geometry()]), [d])
  const kinds = useMemo(() => [{ near: tuft('barley', 1.0, 1.5), far: tuft('barley', 1.0, 1.5) }], [])
  const tree = useMemo(() => palm(77, true), [])
  return (
    <group>
      {geos.map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow receiveShadow />)}
      <Many kinds={kinds} items={d.plants} material={plantMaterial} cast={false} near={60} max={420} radius={3} />
      <mesh geometry={tree} material={plantMaterial} position={[474.5, 6, -226.5]} scale={0.82} castShadow />
    </group>
  )
}
