// The people, animals and boats. Everyone here is invented; who does what, and
// where, follows what is known (see HISTORICAL_SOURCES.md). Walkers follow
// paths at their own pace, with their own dress, size and side of the street.
// Only those near the camera are moved and drawn.
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Batch, shade } from './build'
import { plain } from './materials'
import { BEASTS, KINDS, figureMaterial, makeFigure } from './figures'
import { FARM, LITE, RIVER, STREETS, WATER_Y, floorAt, heightAt, lerp, riverHalf, rng, wayY, clamp, world } from './plan'
import { KILNS, street } from './Street'
import { THRONE } from './Palace'
import { TERRACE, ZY } from './Ziggurat'
import { HEAD_AGAIN, HEAD_FROM, HEAD_TO, SPEED, WAGONS, order, wagonGroup, watchers } from './procession'
import { getState } from '../state'

const ROBES = ['#CFC3AA', '#C4B493', '#DAD0BA', '#AE9A7A', '#8E6A54', '#7A4A3A', '#626E7C', '#465872', '#857650', '#6B6C54', '#A38658', '#6F5140', '#C4B090', '#54465A', '#B59F7C', '#DDD4C2']
const TRIMS = ['#74332B', '#32506E', '#9A7A40', '#C9BEA6', '#5E372E', '#4C5A3A', '#80582F', '#2A4058']
const rgbOf = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b] }
const R16 = ROBES.map(rgbOf), T8 = TRIMS.map(rgbOf)

// the narrow places on the Processional Way
const squeeze = (z) => {
  const n = (a, b, e = 7) => clamp(Math.max(a - z, z - b) / e, 0, 1)
  return Math.min(n(-746, -688), n(-946, -916))
}
class Path {
  constructor(pts, width, o = {}) {
    this.pts = pts; this.w = width; Object.assign(this, o)
    this.len = [0]
    for (let i = 1; i < pts.length; i++) this.len.push(this.len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    this.total = this.len[this.len.length - 1]
  }
  at(s, off, out) {
    let i = 0
    while (i < this.pts.length - 2 && s > this.len[i + 1]) i++
    const [ax, az] = this.pts[i], [bx, bz] = this.pts[i + 1], L = this.len[i + 1] - this.len[i], t = (s - this.len[i]) / L, dx = (bx - ax) / L, dz = (bz - az) / L
    let z = lerp(az, bz, t), o = off
    if (this.way) o = off * lerp(this.way, 1, squeeze(z))
    out.x = lerp(ax, bx, t) - dz * o; out.z = z + dx * o; out.dx = dx; out.dz = dz
    return out
  }
}

function cast() {
  const r = rng(604), pick = (a) => a[Math.floor(r() * a.length)], actors = []
  const look = () => ({ robe: pick(R16).map((v) => v * (0.74 + r() * 0.26)), trim: pick(T8), v: [r(), 0, r(), r() < 0.14 ? 0.5 + r() * 0.5 : r() * 0.08], size: 0.93 + r() * 0.13 })
  const crowd = ['man', 'man', 'woman', 'woman', 'worker', 'worker', 'staff', 'porter', 'jarwoman', 'child']
  const add = (kind, o) => { const l = look(), child = kind === 'child'; const a = { kind: child ? 'worker' : kind, ...l, y: null, ...o }; if (child) { a.size *= 0.66; a.v = [a.v[0], a.v[1], a.v[2], 0] } if (kind === 'priest') a.robe = [0.80, 0.76, 0.68]; if (kind === 'guard') a.robe = pick([[0.42, 0.16, 0.12], [0.16, 0.24, 0.36]]); if (kind === 'donkey') { a.robe = pick([[0.30, 0.26, 0.22], [0.36, 0.29, 0.22], [0.22, 0.18, 0.15]]); a.v[3] = 0 } if (kind === 'sheep') a.robe = pick([[0.62, 0.55, 0.44], [0.52, 0.45, 0.35], [0.25, 0.18, 0.13]]); if (kind === 'ox') { a.robe = pick([[0.36, 0.22, 0.13], [0.52, 0.40, 0.27]]); a.v[3] = 0 } actors.push(a); return a }
  const walk = (path, kinds, n, o = {}) => {
    n = Math.round(n * (LITE ? 0.45 : 1))
    for (let i = 0; i < n; i++) {
      const kind = pick(kinds), dir = r() < 0.5 ? 1 : -1, slow = BEASTS.includes(kind) ? 0.85 : 1
      const off = path.oneway ? (r() - 0.5) * path.w * 2 : dir * (0.12 + r() * 0.88) * path.w
      const a = add(kind, { path, s: r() * path.total, dir: path.oneway || dir, off, speed: (0.85 + r() * 0.5) * slow * (kind === 'child' ? 1.5 : 1), ...o })
      a.v[1] = a.speed > 0 ? 0.8 + r() * 0.3 : 0
      if (kind === 'donkey') add(pick(['worker', 'man']), { path, s: clamp(a.s + a.dir * 1.9, 0, path.total), dir: a.dir, off: off + 0.55, speed: a.speed, v: [r(), 0.9, r(), 0] })
      else if (r() < 0.24 && !path.solo) add(pick(['man', 'woman', 'staff', 'woman']), { path, s: clamp(a.s + 0.25, 0, path.total), dir: a.dir, off: off + 0.75, speed: a.speed, v: [r(), 0.9, r(), 0] })
    }
  }
  const stand = (kind, x, z, yaw, o = {}) => add(kind, { x, z, yaw, ...o })
  // the Processional Way
  walk(new Path([[337, -1080], [337, 196]], 8, { way: 0.2 }), [...crowd, 'donkey'], 175)
  walk(new Path([[337, 200], [330, 212], [-160, 212]], 6), [...crowd, 'donkey', 'donkey'], 40)
  walk(new Path([[-150, 212], [-326, 212]], 1.7), [...crowd, 'donkey'], 17)
  // the market and the lanes of Merkes
  walk(new Path([[366, -192], [558, -192]], 6.2), [...crowd, 'woman', 'donkey'], 80)
  walk(new Path([[454.2, -194], [454.2, -284]], 1), crowd, 9); walk(new Path([[432, -190], [432, -99]], 1.6), crowd, 11); walk(new Path([[504.5, -190], [504.5, -99]], 1.3), crowd, 9); walk(new Path([[350, -192], [350, -290]], 4), crowd, 8)
  // palace: officials and servants from court to court
  walk(new Path([[334, -617], [286, -617], [243, -617], [224, -616], [206, -612.8], [178, -612.8], [152.5, -600], [152.5, -572]], 1.4, { solo: true }), ['man', 'staff', 'worker', 'porter', 'jarwoman', 'staff'], 20)
  walk(new Path([[130, -618], [174, -618], [174, -572], [131, -572], [130, -618]], 1.6, { solo: true }), ['staff', 'man', 'worker'], 9)
  // the ziggurat court; priests on the great stair
  walk(new Path([[316, -6], [230, -6], [120, 40], [0, 108], [-60, 70], [-66, -60], [0, -150], [150, -120], [200, -30]], 5), ['priest', 'priest', 'man', 'woman', 'staff'], 34)
  walk(new Path([[0, 118], [0, 98], [0, 47]], 3.2, { solo: true }), ['priest'], 15)
  walk(new Path([[-40, 40.6], [40, 40.6]], 0.6, { solo: true }), ['priest'], 4)
  walk(new Path([[0, 196], [-6, 244], [30, 262], [108, 262]], 5), ['priest', 'man', 'woman', 'woman'], 18)
  // the quay: loads between boats and stores
  for (const z of [250, 269, 290, 318, 348, 372, 396]) walk(new Path([[-166, z], [-119, z + 3]], 1.4, { solo: true }), ['porter', 'worker', 'porter', 'donkey', 'man'], 5)
  walk(new Path([[-126, 232], [-124, 416]], 5), crowd, 16)
  // main streets of the east city, the roads outside
  for (const s of STREETS.slice(0, 7)) walk(new Path(s.pts, s.w * 0.36), [...crowd, 'donkey'], 22)
  walk(new Path(STREETS[11].pts.slice().reverse(), 3), ['donkey', 'donkey', 'worker', 'man', 'porter'], 36)
  walk(new Path([[602, -148], [620, -140], [648, -146], [670, -160], [640, -174], [610, -168]], 2.5, { solo: true }), ['worker', 'porter', 'worker'], 9)

  // sellers behind their goods, buyers in front
  for (const [x, z, f] of street().stalls) {
    stand(pick(['seated', 'woman', 'matron']), x + (r() - 0.5) * 1.6, z - f * 0.95, f > 0 ? 0 : Math.PI, { size: 0.98 })
    if (r() < 0.45) stand('seated', x + 1.1, z - f * 0.8, f > 0 ? 0.3 : Math.PI - 0.3)
    const n = Math.floor(r() * (LITE ? 2 : 3.6))
    for (let i = 0; i < n; i++) stand(pick(['man', 'woman', 'staff', 'woman', 'worker', 'child']), x - 1.3 + i * 0.95 + r() * 0.3, z + f * (1.95 + r() * 0.7), (f > 0 ? Math.PI : 0) + (r() - 0.5) * 0.9)
  }
  const chat = (x, z, n = 2 + Math.floor(r() * 2.5), kinds = ['man', 'staff', 'woman', 'man']) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r(); stand(pick(kinds), x + Math.cos(a) * 0.75, z + Math.sin(a) * 0.75, Math.atan2(-Math.cos(a), -Math.sin(a))) } }
  for (const [x, z] of [[392, -192], [416, -189], [447, -195], [478, -188], [496, -196], [522, -190], [470, -197], [343, -230], [331, -420], [345, -560], [330, -800], [344, -860], [331, -900], [150, 30], [60, 118], [-30, 116], [230, -14], [284, -600], [290, -632], [226, -632], [140, -590], [168, -604], [-138, 262], [-128, 330], [-140, 388], [90, 262], [60, 250], [340, 60], [334, 150], [-120, 214], [440, -180]]) chat(x, z)
  // guards
  for (const [x, z, a] of [[330.6, -746, Math.PI], [343.4, -746, Math.PI], [330.2, -688.6, 0], [343.8, -688.6, 0], [330.6, -950, Math.PI], [343.4, -950, Math.PI], [326, -612, 1.57], [326, -622, 1.57], [148.6, -565.6, Math.PI], [156.4, -565.6, Math.PI], [134, -565.6, Math.PI], [171, -565.6, Math.PI], [147.2, -542.8, Math.PI], [157.8, -542.8, Math.PI], [327.5, -18, 1.57], [327.5, 6, 1.57], [-3, 40.3, 0], [3, 40.3, 0], [266, -612.6, -1.57], [266, -621.4, -1.57]]) stand('guard', x, z, a)
  // the throne room: the king, his officials, people waiting with gifts
  const T = THRONE, mid = (T.x0 + T.x1) / 2
  const king = stand('staff', mid, T.z1 - 0.95, Math.PI, { size: 1.04, king: true }); king.robe = [0.50, 0.13, 0.12]; king.trim = [0.78, 0.55, 0.20]; king.v = [0.2, 0, 0.3, 0.1]
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) stand(pick(['man', 'staff', 'man', 'priest']), mid + s * (3.6 + r() * 0.5), T.z1 - 4 - i * 2.3, -s * 1.57)
  for (let i = 0; i < 4; i++) stand(pick(['porter', 'man', 'jarwoman']), mid - 1.4 + (i % 2) * 2.6, T.z0 + 2 + Math.floor(i / 2) * 2, 0)
  // worshippers, animals for the altars and carriers on the paved way
  walk(new Path([[322, -4], [16, 126]], 5), ['man', 'woman', 'woman', 'staff', 'porter', 'jarwoman', 'priest'], 46)
  walk(new Path([[4, 232], [4, 130]], 6), ['priest', 'man', 'woman', 'porter'], 22)
  for (const [x, z] of [[238, 22], [204, 48], [176, 30], [142, 70], [120, 56], [92, 100], [58, 92], [36, 146], [-26, 142], [-44, 108], [20, 176], [-18, 190], [262, -22], [298, 14], [180, -40], [96, -30]]) chat(x, z, 3 + Math.floor(r() * (LITE ? 1 : 4)), ['man', 'woman', 'staff', 'woman', 'priest', 'child'])
  for (let i = 0; i < 12; i++) stand('sheep', 156 + r() * 9, 8 + r() * 6, r() * 6.28); stand('worker', 153.5, 10, 1.4); stand('ox', 162, 17, 2.8); stand('ox', 164.5, 18, 2.6); stand('worker', 160, 19.5, 2.2)
  // priests at the altars
  for (const [x, z] of [[150, -6], [0, 112], [-60, -120]]) for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4, q = 4.9; stand('priest', x + Math.cos(a) * q, z + Math.sin(a) * q, Math.atan2(-Math.cos(a), -Math.sin(a))) }
  // Esagila: the daily meal of the god
  for (const [k, x, z, a] of [['priest', -58.6, 319.6, 0.8], ['priest', -58.4, 322.6, 2.3], ['priest', -61.2, 317.2, 3.6], ['priest', -61.4, 325.6, 0.6], ['porter', -48.5, 324.6, -1.57], ['porter', -46.6, 326.2, -1.57], ['jarwoman', -50.4, 315.6, 3.4], ['priest', -53.6, 312.4, -0.9], ['priest', -65.4, 319, 1.57], ['priest', -65.4, 323, 1.57], ['staff', -52, 330, 2.8], ['man', -51, 331, -2.4], ['priest', -47, 309, 0.6]]) stand(k, x, z, a)
  // the house: grinding barley, weaving, resting, children
  stand('matron', 476, -225.9, 0); stand('woman', 482.6, -224.5, Math.PI); stand('man', 480.4, -228.4, 0.5); stand('matron', 493.2, -224, 1.57); stand('woman', 470.4, -210.8, -2.3); stand('seated', 476.6, -236.6, 0.7); stand('matron', 479.8, -236.4, -0.6); stand('jarwoman', 473.4, -227.4, 2.4)
  walk(new Path([[474, -228], [482, -228], [483, -221], [475, -220], [474, -228]], 0.4, { solo: true, oneway: 1 }), ['child'], LITE ? 4 : 3)
  // potters at the wheel and the kilns, moulders of bricks
  stand('seated', 620.4, -155.4, 0); stand('worker', 617.2, -156.6, Math.PI); stand('porter', 623.4, -158.4, 2.4); stand('worker', 611.2, -153, 1.2)
  // the scribe on the quay and the merchant who disagrees with him
  stand('seated', -149.2, 254.4, Math.PI); stand('man', -147.9, 252.6, -0.6); stand('staff', -150.6, 252.4, 0.5); stand('donkey', -152.6, 256.8, 1.5); stand('worker', -145.2, 256.2, Math.PI); stand('porter', -152.6, 251.9, 0.3)
  stand('seated', 634, -141.8, 0); stand('seated', 641, -139.8, 0)
  for (const [kx, , kz] of KILNS) stand('worker', kx + 3.3, kz + 0.2, -1.57)
  for (let i = 0; i < 6; i++) stand(i % 2 ? 'seated' : 'worker', 641 + i * 2.1, -169.4 + (i % 3) * 0.5, r() * 6)
  // the farm: reapers in the barley, water lifters, oxen, a herd
  const F = FARM
  for (let i = 0; i < 26; i++) { const x = F.x0 + 12 + r() * 190, z = F.z0 + 12 + r() * 200; stand(pick(['worker', 'worker', 'seated', 'woman', 'porter']), x, z, r() * 6.28) }
  for (const [x, z, a] of [[-488.5, -1538, 2.4], [-486, -1534.5, 2.6], [-492, -1532.5, 2.2]]) stand('worker', x, z, a)
  for (const [x, z] of [[-470, -1567.8], [-440, -1563.6], [-505, -1575.6]]) stand('worker', x + 0.6, z, 0.2)
  for (const [x, z] of [[-452, -1476], [-450.4, -1476]]) stand('ox', x, z, 1.4); stand('worker', -455, -1476, 1.4)
  for (let i = 0; i < 22; i++) stand('sheep', -380 + r() * 26, -1350 + r() * 22, r() * 6.28)
  for (let i = 0; i < 9; i++) stand('sheep', 533.4 + r() * 9, -195 + r() * 5, r() * 6.28)
  for (const [x, z, a] of [[452, -199, 1.2], [528, -186.4, 2.2], [530, -198, 0.5], [-131, 258, 1], [-134, 342, 2.6], [345.6, -640, 3], [402, -188, 0.4]]) stand('donkey', x, z, a)
  for (const a of actors) a.street = a.path ? !!a.path.way : Math.abs(a.x - 337) < 10 && a.z < -755 && a.z > -1060 && a.kind !== 'guard'
  // the New Year procession and those who watch it (shown only on request)
  const all = actors.slice(), take = (fn) => { const from = actors.length; fn(); return actors.splice(from) }
  const rp = rng(88)
  const march = take(() => { for (const [k, back, off, o = {}] of order(rp, LITE)) { const a = add(k === 'king' ? 'staff' : k, { back, off, ...o }); a.v = [rp(), 0.82, rp(), a.v[3]]; if (o.pull) a.robe = [0.66, 0.60, 0.48]; if (k === 'king') { a.robe = [0.50, 0.13, 0.12]; a.trim = [0.78, 0.55, 0.20]; a.size = 1.06; a.v[3] = 0.1 } } })
  const crowdLine = take(() => { for (const [k, x, z, s] of watchers(rp, LITE)) { const a = add(k, { x, z, yaw: -s * (1.57 + (rp() - 0.5) * 0.7) }); a.v = [rp(), 0, rp(), a.v[3]] } })
  return { actors: all, march, crowdLine }
}

// ---------- boats ----------
function boatShapes() {
  const q = new Batch(), n = 16, prof = [[0.2, 0.06], [1.15, 0.0], [1.75, 0.45], [1.95, 0.95], [1.86, 1.08]]
  // quffa: a round basket boat, hides over willow (Herodotus 1.194)
  q.lathe(0, -0.45, 0, prof, '#3A2B1F', n)
  for (let i = 0; i < prof.length - 1; i++) for (let s = 0; s < n; s++) { const a = (s / n) * 6.2832, b = ((s + 1) / n) * 6.2832, p = (r, y, t) => [Math.cos(t) * (r - 0.06), y - 0.4, Math.sin(t) * (r - 0.06)]; q.quad(p(prof[i][0], prof[i][1], a), p(prof[i][0], prof[i][1], b), p(prof[i + 1][0], prof[i + 1][1], b), p(prof[i + 1][0], prof[i + 1][1], a), s % 2 ? '#8E6E46' : '#7A5C3A') }
  for (const [x, z] of [[0.7, 0.5], [-0.6, 0.8], [0.1, -0.9], [0.85, -0.35], [-0.95, -0.1]]) q.lathe(x, -0.3, z, [[0.12, 0], [0.34, 0.24], [0.38, 0.6], [0.2, 0.95], [0.24, 1.02]], '#A47C62', 8)
  // a long river boat with raised ends
  const l = new Batch(), sec = 12, half = (t) => 1.15 * Math.pow(Math.sin(Math.PI * clamp(t * 0.92 + 0.04, 0, 1)), 0.55), rise = (t) => 1.5 * Math.pow(Math.abs(t - 0.5) * 2, 3)
  for (let i = 0; i < sec; i++) for (const s of [-1, 1]) {
    const t0 = i / sec, t1 = (i + 1) / sec, Z = (t) => (t - 0.5) * 10.5, A = [0, -0.5 + rise(t0), Z(t0)], B = [0, -0.5 + rise(t1), Z(t1)], C = [s * half(t1) * 0.8, -0.25 + rise(t1), Z(t1)], D = [s * half(t0) * 0.8, -0.25 + rise(t0), Z(t0)], E = [s * half(t1), 0.55 + rise(t1), Z(t1)], F = [s * half(t0), 0.55 + rise(t0), Z(t0)]
    const o = (a, b, c, d, k) => { l.quad(a, b, c, d, k); l.quad(d, c, b, a, shade(k, 0.8)) }
    o(A, B, C, D, '#5E4329'); o(D, C, E, F, i % 2 ? '#7A5836' : '#73522F')
  }
  l.box(-0.85, -3.2, 0.85, 3.2, -0.1, 0.0, '#8A6540', { solid: false }); for (let i = 0; i < 10; i++) l.cbox(-0.35 + (i % 2) * 0.7, 0 + Math.floor(i / 8) * 0.4, -2 + Math.floor((i % 8) / 2) * 0.75, 0.62, 0.42, 0.66, shade(['#C5B28C', '#B7A070', '#A9925A'][i % 3], 0.95)); l.cyl(1.15, 0.1, -4.2, 0.05, 0.05, 1.6, '#6E5032', 5)
  // the sailing boat: the same hull with a mast and a square sail
  const w = new Batch()
  w.cyl(0, 0, 0.6, 0.09, 0.06, 6.4, '#6E5032', 6); w.box(-2.3, 0.55, 2.3, 0.65, 5.9, 6.0, '#6E5032', { solid: false, faces: 'nsewtb' })
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const X = (a) => -2.2 + (a / 6) * 4.4, Yy = (b) => 1.7 + (b / 5) * 4.2, Zz = (a, b) => 0.7 + Math.sin((a / 6) * Math.PI) * Math.sin((b / 5) * Math.PI * 0.9 + 0.2) * 0.75, k = j === 2 ? '#B9826A' : '#D9CDB2'; const P = [[X(i), Yy(j), Zz(i, j)], [X(i + 1), Yy(j), Zz(i + 1, j)], [X(i + 1), Yy(j + 1), Zz(i + 1, j + 1)], [X(i), Yy(j + 1), Zz(i, j + 1)]]; w.quad(...P, k); w.quad(P[3], P[2], P[1], P[0], k) }
  return { quffa: q.geometry(), long: l.geometry(), sail: w.geometry() }
}
const riverLine = (z) => { let i = 0; while (i < RIVER.length - 2 && z > RIVER[i + 1][1]) i++; const a = RIVER[i], b = RIVER[i + 1], t = (z - a[1]) / (b[1] - a[1]); return [lerp(a[0], b[0], t), Math.atan2(b[0] - a[0], b[1] - a[1])] }

function fleet() {
  const r = rng(77), boats = []
  for (let i = 0; i < 26; i++) boats.push({ type: ['quffa', 'long', 'quffa', 'sail', 'long'][i % 5], z: -1900 + (i / 26) * 3300 + r() * 60, off: (r() - 0.5) * 1.35, v: i % 5 === 3 ? -0.9 : 0.55 + r() * 0.5, ph: r() * 6, spin: r() * 6 })
  for (const [z, type] of [[246, 'long'], [268, 'quffa'], [283, 'quffa'], [300, 'sail'], [318, 'long'], [336, 'quffa'], [349, 'quffa'], [366, 'long'], [384, 'quffa'], [400, 'long']]) boats.push({ type, z, moored: true, ph: r() * 6, spin: r() * 6 })
  return boats
}

const CAP = LITE ? 150 : 330
export function Life() {
  const d = useMemo(() => {
    const kinds = [...KINDS, ...BEASTS], mat = figureMaterial(), group = new THREE.Group(), meshes = {}
    for (const name of kinds.flatMap((k) => [k, k + '~'])) {
      const k = name, g = makeFigure(name.replace('~', ''), name.endsWith('~')), im = new THREE.InstancedMesh(g, mat, CAP)
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3)
      g.setAttribute('aVar', new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4)); g.setAttribute('aTrim', new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3))
      for (const a of [im.instanceMatrix, im.instanceColor, g.attributes.aVar, g.attributes.aTrim]) a.setUsage(THREE.DynamicDrawUsage)
      im.count = 0; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true
      meshes[k] = im; group.add(im)
    }
    const shapes = boatShapes(), boats = fleet(), bm = {}
    for (const k of ['quffa', 'long', 'sail']) { const im = new THREE.InstancedMesh(shapes[k], plain, boats.length); im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = true; bm[k] = im; group.add(im) }
    const { actors, march, crowdLine } = cast()
    const wagons = WAGONS.map((w) => { const g = wagonGroup(); g.scale.setScalar(w.s); g.visible = false; group.add(g); return g })
    if (typeof window !== 'undefined') { window.__actors = actors.length; window.__crowd = actors }
    // crews
    const r = rng(5)
    for (const b of boats) { const n = b.type === 'quffa' ? 2 : 3; b.crew = Array.from({ length: n }, (_, i) => ({ kind: b.moored ? (i ? 'worker' : 'seated') : 'boat', robe: R16[Math.floor(r() * 16)], trim: T8[Math.floor(r() * 8)], v: [r(), 0, r(), 0], size: 1, l: b.type === 'quffa' ? [[-1.05, 0.62], [0.95, -0.75]][i] : [[0.1, -3.9], [-0.1, 3.7], [0.2, 2.7]][i], a: b.type === 'quffa' ? [-0.8, 2.3][i] : [0, 0, 3][i] })) }
    return { meshes, group, actors, march, crowdLine, wagons, head: HEAD_FROM, on: false, boats, bm, t: 0 }
  }, [])
  if (typeof window !== 'undefined') window.__procession = (m) => (d.head = HEAD_FROM - m) // for tests: set how far it has come
  useFrame(({ camera }, dt0) => {
    if (world.now) return
    const dt = Math.min(dt0, 0.1), cp = camera.position, o = { x: 0, z: 0, dx: 0, dz: 0 }, m = tmp.m, far = LITE ? 170 : 330, dir = camera.getWorldDirection(tmp.d)
    d.t += dt
    for (const k in d.meshes) d.meshes[k].count = 0
    const push = (a, x, y, z, yaw) => {
      const close = (x - cp.x) ** 2 + (z - cp.z) ** 2 < (LITE ? 200 : 1300)
      const im = d.meshes[close ? a.kind : a.kind + '~'], i = im.count
      if (i >= CAP) return
      im.count++
      const s = a.size, c = Math.cos(yaw) * s, sn = Math.sin(yaw) * s, A = im.instanceMatrix.array, j = i * 16
      A[j] = c; A[j + 1] = 0; A[j + 2] = -sn; A[j + 3] = 0; A[j + 4] = 0; A[j + 5] = s; A[j + 6] = 0; A[j + 7] = 0; A[j + 8] = sn; A[j + 9] = 0; A[j + 10] = c; A[j + 11] = 0; A[j + 12] = x; A[j + 13] = y; A[j + 14] = z; A[j + 15] = 1
      im.instanceColor.array.set(a.robe, i * 3); im.geometry.attributes.aVar.array.set(a.v, i * 4); im.geometry.attributes.aTrim.array.set(a.trim, i * 3)
    }
    const show = getState().procession
    if (show !== d.on) { d.on = show; d.head = HEAD_FROM; d.wagons.forEach((g) => (g.visible = show)) }
    if (show) {
      d.head -= SPEED * dt
      if (d.head < HEAD_TO) d.head = HEAD_AGAIN
      const lane = (z, off) => 337 + off * lerp(0.62, 1, squeeze(z))
      for (const a of d.march) { const z = d.head + a.back, x = lane(z, a.off); a.x = x; a.z = z; if ((x - cp.x) ** 2 + (z - cp.z) ** 2 < far * far) push(a, x, wayY(z) + 0.05, z, Math.PI) }
      for (const a of d.crowdLine) if ((a.x - cp.x) ** 2 + (a.z - cp.z) ** 2 < far * far && (a.x - cp.x) ** 2 + (a.z - cp.z) ** 2 > 7) push(a, a.x, wayY(a.z) + 0.04, a.z, a.yaw + clamp((d.head + 30 - a.z) * 0.02, -0.8, 0.8) * Math.sign(337 - a.x) * -1)
      d.wagons.forEach((g, i) => { const z = d.head + WAGONS[i].back; g.position.set(337, wayY(z) + 0.04, z); g.rotation.x = Math.atan2(wayY(z - 2) - wayY(z + 2), 4) })
    }
    if (cp.y < 420) for (const a of d.actors) {
      if (show && a.street) continue
      if (a.path) {
        a.s += a.dir * a.speed * dt
        if (a.s > a.path.total) { if (a.path.oneway) a.s -= a.path.total; else { a.s = a.path.total; a.dir = -1; a.off = -a.off } } else if (a.s < 0) { a.s = 0; a.dir = 1; a.off = -a.off }
        a.path.at(a.s, a.off, o)
        a.x = o.x; a.z = o.z
        const want = Math.atan2(o.dx * a.dir, o.dz * a.dir)
        if (a.yaw === undefined) a.yaw = want
        let q = want - a.yaw
        q -= Math.round(q / 6.28318) * 6.28318
        a.yaw += q * Math.min(1, dt * 5)
      }
      const dx = a.x - cp.x, dz = a.z - cp.z, dd = dx * dx + dz * dz
      if (dd > far * far || (dd > 900 && dx * dir.x + dz * dir.z < 0)) { if (dd > far * far) { a.y = null; a.set = false } continue }
      if (a.y === null) a.y = a.path?.way ? wayY(a.z) + 0.3 : a.z > 39 && a.z < 46 && Math.abs(a.x) < 46 ? TERRACE : a.z > 45 && a.z < 98 && Math.abs(a.x) < 4 ? lerp(TERRACE, ZY, (a.z - 45) / 53) : Math.max(heightAt(a.x, a.z), a.z < -500 && a.z > -720 && a.x < 322 ? 12.4 : 0) + 0.8
      if (a.path || !a.set) { a.y = a.path?.way ? wayY(a.z) + 0.04 : floorAt(a.x, a.z, a.y); a.set = true }
      // nobody stands in the visitor's face: people right in front step aside
      let px = a.x, pz = a.z
      if (dd < 24 && Math.abs(a.y - cp.y) < 3) {
        const fl = Math.hypot(dir.x, dir.z) || 1, fx = dir.x / fl, fz = dir.z / fl
        const ahead = dx * fx + dz * fz, side = dx * -fz + dz * fx
        if (ahead > -0.6) {
          const need = 1.7 * (1 - THREE.MathUtils.smoothstep(ahead, 2.2, 4.8)), lack = need - Math.abs(side)
          if (lack > 0) { const q = side < 0 ? -lack : lack; px += -fz * q; pz += fx * q }
        }
      }
      push(a, px, a.y + 0.02, pz, a.yaw)
    }
    for (const k in d.bm) d.bm[k].count = 0
    for (const b of d.boats) {
      if (!b.moored) { b.z += b.v * dt; if (b.z > 1700) b.z = -2100; if (b.z < -2100) b.z = 1700 }
      const [rx, ra] = riverLine(b.z), hw = riverHalf(b.z), x = b.moored ? rx + hw - (b.type === 'quffa' ? 3.2 : 2.6) : rx + b.off * hw * 0.62
      // keep clear of the bridge piers: through the open spans
      const nb = b.moored ? 0 : Math.exp(-(((b.z - 212) / 60) ** 2)), gap = b.moored ? x : lerp(x, -301 + (Math.round((x + 301) / 21.3) || 1) * 21.33, nb)
      const y = WATER_Y + 0.12 + Math.sin(d.t * 1.1 + b.ph) * 0.05, yaw = b.type === 'quffa' ? b.spin + Math.sin(d.t * 0.13 + b.ph) * 0.8 : ra + (b.v < 0 ? Math.PI : 0) + Math.sin(d.t * 0.3 + b.ph) * 0.03
      if ((gap - cp.x) ** 2 + (b.z - cp.z) ** 2 > 1700 * 1700) continue
      tmp.e.set(Math.sin(d.t * 0.9 + b.ph) * 0.02, yaw, Math.sin(d.t * 0.7 + b.ph * 2) * 0.03, 'YXZ')
      m.compose(tmp.p.set(gap, y, b.z), tmp.q.setFromEuler(tmp.e), tmp.s.set(1, 1, 1))
      for (const t of b.type === 'sail' ? ['long', 'sail'] : [b.type]) { const im = d.bm[t]; im.setMatrixAt(im.count++, m) }
      if ((gap - cp.x) ** 2 + (b.z - cp.z) ** 2 < 420 * 420) for (const c of b.crew) { tmp.p.set(c.l[0], b.type === 'quffa' ? -0.32 : Math.abs(c.l[1]) > 3 ? 0.28 : 0.02, c.l[1]).applyMatrix4(m); push(c, tmp.p.x, tmp.p.y, tmp.p.z, yaw + c.a) }
    }
    for (const k in d.bm) d.bm[k].instanceMatrix.needsUpdate = true
    for (const k in d.meshes) {
      const im = d.meshes[k], n = im.count
      im.visible = n > 0
      for (const [a, s] of [[im.instanceMatrix, 16], [im.instanceColor, 3], [im.geometry.attributes.aVar, 4], [im.geometry.attributes.aTrim, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * s); a.needsUpdate = true }
    }
  })
  return <primitive object={d.group} />
}
const tmp = { m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), e: new THREE.Euler(), d: new THREE.Vector3() }
