// The New Year procession (akitu, day 8 of the month Nisannu).
// Known from ritual texts and royal inscriptions: the statues of Marduk, his son
// Nabu and other gods left by the Ishtar Gate for the festival house outside the
// walls, on richly decorated wagons and boats, with the king at Marduk's hand.
// Invented: the order of march, the look of the wagons and statues, the crowd.
import * as THREE from 'three'
import { batches, shade } from './build'
import { MATS } from './materials'
import { clamp } from './plan'

export const HEAD_FROM = -764, HEAD_AGAIN = -560, HEAD_TO = -1190, SPEED = 0.8
export const WAGONS = [{ back: 38, s: 1 }, { back: 57, s: 0.8 }]

const GOLD = '#D2A24A', LAPIS = '#22406E', RED = '#8A2F2A'

// one boat on wheels: hull, deck, canopy, throne and the seated god. Front is -z.
export function wagonGeometry() {
  const b = batches('gold', 'plain', 'cloth', 'wood')
  const L = 7.2, sec = 16, half = (t) => 1.12 * Math.pow(Math.sin(Math.PI * clamp(t * 0.9 + 0.05, 0, 1)), 0.6), rise = (t) => 1.9 * Math.pow(Math.abs(t - 0.5) * 2, 3.2), Z = (t) => (t - 0.5) * L, y0 = 0.72
  for (let i = 0; i < sec; i++) for (const s of [-1, 1]) {
    const t0 = i / sec, t1 = (i + 1) / sec
    const ring = (t) => [[0, y0 + rise(t), Z(t)], [s * half(t) * 0.72, y0 + 0.16 + rise(t), Z(t)], [s * half(t) * 0.96, y0 + 0.5 + rise(t), Z(t)], [s * half(t), y0 + 0.86 + rise(t), Z(t)]]
    const A = ring(t0), B = ring(t1)
    for (let k = 0; k < 3; k++) {
      const q = s > 0 ? [A[k], A[k + 1], B[k + 1], B[k]] : [A[k], B[k], B[k + 1], A[k + 1]], bat = k === 1 ? b.plain : b.gold, col = k === 1 ? (i % 2 ? LAPIS : shade(LAPIS, 1.25)) : GOLD
      bat.quad(...q, col); bat.quad(...q.slice().reverse(), shade(col, 0.6))
    }
  }
  b.wood.cbox(0, y0 + 0.62, 0, 1.9, 0.06, 4.6, '#7A4F2B')
  // wheels: solid discs, as on Babylonian carts
  const wheel = (x, z, r) => { const n = 18; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, c = ((i + 1) / n) * 6.2832, P = (q, w, dx) => [x + dx, r + Math.sin(q) * w, z + Math.cos(q) * w]; for (const s of [-1, 1]) { const e = s * 0.07; b.wood.tri(...(s > 0 ? [P(0, 0, e), P(c, r, e), P(a, r, e)] : [P(0, 0, e), P(a, r, e), P(c, r, e)]), '#6A4526'); b.gold.quad(...(s > 0 ? [P(a, r * 0.42, e * 1.2), P(a, r * 0.3, e * 1.2), P(c, r * 0.3, e * 1.2), P(c, r * 0.42, e * 1.2)] : [P(a, r * 0.3, e * 1.2), P(a, r * 0.42, e * 1.2), P(c, r * 0.42, e * 1.2), P(c, r * 0.3, e * 1.2)]), GOLD) } b.gold.quad(P(a, r, 0.07), P(c, r, 0.07), P(c, r, -0.07), P(a, r, -0.07), shade(GOLD, 0.8)); b.gold.quad(P(a, r, -0.07), P(c, r, -0.07), P(c, r, 0.07), P(a, r, 0.07), shade(GOLD, 0.8)) } }
  for (const z of [-1.7, 1.7]) { for (const x of [-1.02, 1.02]) wheel(x, z, 0.52); b.wood.cbox(0, 0.45, z, 2.0, 0.14, 0.14, '#5A3B22') }
  b.wood.cbox(0, 0.62, 0, 0.9, 0.14, 4.4, '#5A3B22')
  // canopy: four gilded posts, a red cloth with a fringe
  const cy = y0 + 0.68
  for (const x of [-0.82, 0.82]) for (const z of [-1.35, 1.35]) b.gold.cyl(x, cy, z, 0.05, 0.05, 2.7, GOLD, 8)
  for (let i = 0; i < 6; i++) { const a = -1.6 + i * 0.533, c = a + 0.533, h = (q) => cy + 2.7 + 0.24 * Math.cos((q / 1.6) * 1.4); for (const f of [0, 1]) { const q = [[-1.02, h(a), a], [-1.02, h(c), c], [1.02, h(c), c], [1.02, h(a), a]]; b.cloth.quad(...(f ? q.reverse() : q), i % 2 ? RED : shade(RED, 1.2)) } for (const x of [-1.02, 1.02]) b.cloth.cbox(x, Math.min(h(a), h(c)) - 0.24, (a + c) / 2, 0.02, 0.26, 0.5, i % 2 ? '#D9CDB2' : '#D2A24A') }
  // the god on his throne, facing forward (-z)
  b.gold.cbox(0, cy, 0.45, 1.0, 0.62, 0.9, GOLD); b.gold.cbox(0, cy + 0.62, 0.86, 1.0, 1.1, 0.1, GOLD); b.plain.cbox(0, cy, -0.3, 0.8, 0.2, 0.5, LAPIS)
  b.gold.lathe(0, cy + 0.2, 0.02, [[0.36, 0], [0.33, 0.45], [0.36, 0.6]], shade(GOLD, 1.05), 14); b.gold.lathe(0, cy + 0.6, 0.36, [[0.36, 0], [0.28, 0.2], [0.3, 0.62], [0.12, 0.76], [0.09, 0.84]], shade(GOLD, 1.08), 14)
  b.gold.lathe(0, cy + 1.42, 0.35, [[0.05, 0], [0.13, 0.08], [0.145, 0.2], [0.13, 0.3]], '#E0B565', 12); b.plain.lathe(0, cy + 1.2, 0.24, [[0.03, 0], [0.09, 0.16], [0.1, 0.3]], '#1E1A2A', 9); b.plain.lathe(0, cy + 1.68, 0.35, [[0.15, 0], [0.16, 0.12], [0.17, 0.34]], LAPIS, 12); b.gold.lathe(0, cy + 1.96, 0.35, [[0.18, 0], [0.18, 0.07], [0.05, 0.1]], GOLD, 12)
  for (const s of [-1, 1]) { b.gold.cbox(s * 0.34, cy + 1.02, 0.12, 0.13, 0.13, 0.5, GOLD); b.gold.cbox(s * 0.34, cy + 1.02, 0.34, 0.15, 0.36, 0.16, GOLD) }
  b.gold.cyl(0.34, cy + 0.7, -0.14, 0.025, 0.025, 1.0, GOLD, 6)
  // Marduk's spade at the prow
  b.gold.cyl(0, y0 + 2.2, -L / 2 + 0.15, 0.05, 0.04, 1.2, GOLD, 7); for (const f of [1, -1]) { const P = [[-0.32, y0 + 3.4, -L / 2 + 0.15 + f * 0.03], [0.32, y0 + 3.4, -L / 2 + 0.15 + f * 0.03], [0, y0 + 4.3, -L / 2 + 0.15]]; b.gold.tri(...(f > 0 ? P : [P[1], P[0], P[2]]), '#E0B565') }
  // hauling ropes
  for (const x of [-0.5, 0.5]) b.plain.cbox(x, 0.95, -L / 2 - 4.4, 0.035, 0.035, 9.2, '#CDB98C')
  return Object.entries(b).filter(([, v]) => v.n).map(([k, v]) => [v.geometry(), MATS[k]])
}
export function wagonGroup() {
  const g = new THREE.Group()
  for (const [geo, m] of wagonGeometry()) { const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; g.add(q) }
  return g
}

// who walks where: [kind, metres behind the head, metres beside the middle]
export function order(r, lite) {
  const out = [], two = (kind, from, n, gap, off, o) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) out.push([kind, from + i * gap, s * off, o]) }
  two('guard', 0, 4, 2.2, 2.3)
  two('priest', 11, 5, 1.7, 1.5)
  two('worker', 24.6, 5, 1.55, 0.85, { pull: true })
  out.push(['king', 34.3, 1.75])
  two('priest', 36, 3, 1.9, 2.25)
  two('worker', 46.4, 4, 1.5, 0.75, { pull: true })
  two('priest', 55.5, 2, 2.2, 2.1)
  for (let i = 0; i < (lite ? 16 : 34); i++) out.push([['man', 'woman', 'staff', 'jarwoman', 'woman', 'porter'][i % 6], 64 + Math.floor(i / 3) * 1.7 + r() * 0.7, (i % 3 - 1) * 1.7 + (r() - 0.5) * 0.6])
  return out
}
// the people of Babylon along both walls
export function watchers(r, lite) {
  const out = [], step = lite ? 3.1 : 1.55
  for (const [z0, z1] of [[-762, -906], [-960, -1040]]) for (const s of [-1, 1]) for (let z = z0; z > z1; z -= step * (0.6 + r() * 0.8)) out.push([['man', 'woman', 'worker', 'woman', 'staff', 'jarwoman', 'child', 'man'][Math.floor(r() * 8)], 337 + s * (5.7 + r() * 1.9), z, s])
  return out
}
