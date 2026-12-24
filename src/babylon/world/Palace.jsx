// The South Palace of Nebuchadnezzar. Confirmed: the trapezoid plan (about
// 300 m long, sides 126 and 190 m), five main courts in a row, the throne room
// (51.9 x 17.5 m) on the south side of the main court with three doors, walls
// up to 6 m thick, and its glazed front. Inferred: heights, the beam roof, the
// smaller courts' places. Invented: throne, rugs, braziers, people.
import { useMemo } from 'react'
import * as THREE from 'three'
import { batches, shade } from './build'
import { MATS, bands, throne } from './materials'
import { LITE, PALACE, addSolid, palaceNorth, rng } from './plan'
import { BAKED, BLUE, Reliefs, STREET_BLUE, Strips } from './Gate'
import { block, cover, door, doorTowers, ring } from './mass'

const ROOF = '#AD9068', LIME = '#E2D4B8'
// courts from east to west: [x0, z0, x1, z1, floor]
export const COURTS = {
  east: [268, -648, 304, -587, 12.6],
  middle: [206, -640, 243, -603, 12.4],
  main: [125, -624, 180, -563, 12],
  west: [71, -606, 102, -573, 12],
  annex: [30, -608, 58, -573, 12],
}
export const THRONE = { x0: 126.5, x1: 178.5, z0: -557, z1: -539.5, y: 12, h: 14 }
const TOP = 25.5

export function buildPalace() {
  const b = batches('baked', 'plaster', 'mud', 'glaze', 'wood', 'gold', 'cloth', 'plain'), s = new Strips()
  const { x0, x1, zS } = PALACE, Y = 12
  const wall = '#CBB28A'
  const C = COURTS, T = THRONE
  // passages: east gate, court to court, and the three doors of the throne room
  const mE = -617, pass = [
    [C.east[2], mE - 2.6, x1, mE + 2.6], [C.middle[2], mE - 2.2, C.east[0], mE + 2.2], [C.main[2], mE + 2, C.middle[0], mE + 6.4],
    [C.west[2], -592, C.main[0], -587.6], [C.annex[2], -592, C.west[0], -587.6],
  ]
  const mid = (T.x0 + T.x1) / 2, doors = [[mid, 5.8, 9.5], [mid - 15.4, 3.8, 7], [mid + 15.4, 3.8, 7]]
  const doorHoles = doors.map(([m, w]) => [m - w / 2, C.main[3], m + w / 2, T.z0, 1])
  const hall = [T.x0, T.z0, T.x1, T.z1, 1], niche = [mid - 3, T.z1, mid + 3, T.z1 + 2.2, 1]
  // smaller courts among the 600 rooms
  const r = rng(604), small = []
  const free = (q) => ![...Object.values(C), hall, niche, ...pass].some((k) => q[2] > k[0] - 7 && q[0] < k[2] + 7 && q[3] > k[1] - 7 && q[1] < k[3] + 7) && !small.some((k) => q[2] > k[0] - 7 && q[0] < k[2] + 7 && q[3] > k[1] - 7 && q[1] < k[3] + 7)
  for (let i = 0; i < 900 && small.length < (LITE ? 26 : 44); i++) {
    const w = 5 + r() * 6, d = 5 + r() * 6, x = x0 + 9 + r() * 280, z = zS - 9 - d - r() * 175
    if (z < palaceNorth(x) + 10 || z < palaceNorth(x + w) + 10) continue
    const q = [x, z, x + w, z + d]
    if (free(q)) small.push(q)
  }
  // the block, in strips so its north side can follow the slanting wall
  const strips = 12, sw = (x1 - x0) / strips
  const all = [...Object.values(C).map((c) => c.slice(0, 4)), ...pass.map((p) => [...p, 1]), ...doorHoles, hall, niche, ...small]
  const clip = (h, a, c) => [Math.max(h[0], a), h[1], Math.min(h[2], c), h[3], h[4]]
  for (let i = 0; i < strips; i++) {
    const a = x0 + i * sw, c = a + sw, zN = palaceNorth(a + sw / 2)
    block(b.baked, [a, zN, c, zS], { y: Y, h: TOP - Y, base: -1, color: wall, roof: ROOF, parapet: 0, holes: all.filter((h) => h[2] > a && h[0] < c).map((h) => clip(h, a, c)), floor: '#B4966C' })
    b.baked.merlons(a, zN + 0.4, c, zN + 0.4, TOP, wall, { w: 1.7, h: 1.5, d: 0.6, gap: 1 })
    b.baked.pilasters('n', zN, a + 1, c - 1, 2, TOP - 1, wall, { pitch: 8, w: 4.4, d: 0.9, rib: 0.3 })
  }
  for (const q of small) ring(b.baked, q, TOP, 0.8, 0.45, wall, -1)
  b.baked.pilasters('s', zS, x0 + 1, x1 - 1, 0, TOP - 1, wall, { pitch: 8, w: 4.4, d: 0.9, rib: 0.3 })
  b.baked.pilasters('w', x0, palaceNorth(x0) + 2, zS - 1, 0, TOP - 1, wall, { pitch: 8, w: 4.4, d: 0.9, rib: 0.3 })
  b.baked.pilasters('e', x1, -704, mE - 16, 2, TOP - 1, wall, { pitch: 8, w: 4.4, d: 0.9, rib: 0.3 }); b.baked.pilasters('e', x1, mE + 16, zS - 1, 2, TOP - 1, wall, { pitch: 8, w: 4.4, d: 0.9, rib: 0.3 })
  b.glaze.merlons(x0, zS - 0.4, x1, zS - 0.4, TOP, STREET_BLUE, { w: 1.8, h: 1.6, d: 0.6, gap: 1 }); b.glaze.merlons(x1 - 0.4, -711, x1 - 0.4, zS, TOP, STREET_BLUE, { w: 1.8, h: 1.6, d: 0.6, gap: 1 }); b.baked.merlons(x0 + 0.4, palaceNorth(x0), x0 + 0.4, zS, TOP, wall, { w: 1.7, h: 1.5, d: 0.6, gap: 1 })
  // roof landscape: raised halls, stair heads, light wells with reed screens
  for (let i = 0; i < 70; i++) {
    const w = 5 + r() * 12, d = 4 + r() * 5, x = x0 + 4 + r() * 285, z = zS - 6 - d - r() * 175
    if (z < palaceNorth(x) + 4 || z < palaceNorth(x + w) + 4 || [...all].some((k) => x + w > k[0] - 1.5 && x < k[2] + 1.5 && z + d > k[1] - 1.5 && z < k[3] + 1.5)) continue
    b.baked.box(x, z, x + w, z + d, TOP, TOP + 0.6 + r() * 2.2, shade(wall, 0.94 + r() * 0.12), { top: shade(ROOF, 0.9 + r() * 0.2), solid: false })
  }
  for (const c of Object.values(C)) {
    ring(b.baked, c.slice(0, 4), TOP, 1.1, 0.5, wall, -1)
    b.baked.box(c[0], c[1], c[2], c[3], Y - 0.5, c[4], '#B4966C', { faces: 't' })
  }
  pass.forEach((p) => cover(b.plaster, p, Y, 7, TOP, shade(LIME, 0.8), ROOF))
  addSolid(...pass[0], 0, 12.7); b.baked.box(...pass[0], 11, 12.72, '#B4966C', { faces: 't', solid: false })

  // ---------- courts: lime-washed walls, towers at the doors ----------
  const crown = (a, p, q, t, y) => b.glaze.crown(a, p, q, t, y, STREET_BLUE, { w: 1.5, h: 1.4, d: 0.5, gap: 0.8, steps: 3 })
  for (const [k, c] of Object.entries(C)) {
    const y = c[4], fronts = [['s', c[1], c[0], c[2]], ['n', c[3], c[0], c[2]], ['e', c[0], c[1], c[3]], ['w', c[2], c[1], c[3]]]
    for (const [sd, at, a0, a1] of fronts) {
      if (k === 'main' && sd === 'n') continue // the throne-room front
      const vert = sd === 'e' || sd === 'w'
      const gaps = pass.filter((p) => (vert ? Math.abs((sd === 'e' ? p[2] : p[0]) - at) < 0.1 && p[1] > c[1] && p[3] < c[3] : false)).map((p) => [(p[1] + p[3]) / 2, p[3] - p[1]])
      const parts = []
      let q = a0
      for (const [m, w] of gaps.sort((u, v) => u[0] - v[0])) { parts.push([q, m - w / 2]); q = m + w / 2 }
      parts.push([q, a1])
      const e = 0.15, dir = sd === 'e' || sd === 's' ? 1 : -1
      for (const [p0, p1] of parts) {
        const o = { solid: false, faces: sd + 't' }
        const put = (y0, y1, col, ee = e) => (vert ? b.plaster.box(at, p0, at + dir * ee, p1, y0, y1, col, o) : b.plaster.box(p0, at, p1, at + dir * ee, y0, y1, col, o))
        put(y, TOP - 0.2, LIME); put(y, y + 1.2, '#7E5A3C', e + 0.03)
        if (p1 - p0 > 8) b.plaster.pilasters(sd, at + dir * e, p0 + 0.6, p1 - 0.6, y + 1.2, TOP - 1.4, LIME, { pitch: 5.4, w: 2.4, d: 0.35, rib: 0.14 })
        // plain doors of offices and stores
        for (let i = 0; i < Math.floor((p1 - p0) / 11); i++) door(b.wood, sd, at + dir * (e + 0.45), p0 + 5.5 + i * 11, y, 2, 3.8, '#2A1C11')
      }
      for (const [m, w] of gaps) { doorTowers(b.plaster, sd, at + dir * e, m, y, TOP - y + 2, LIME, { gap: w + 0.6, w: 4, d: 1.2, crown }) }
    }
  }
  // the entrance from the Processional Way: two towers and an arch
  doorTowers(b.baked, 'e', x1, mE, 12.9, TOP - 12.9 + 4, BAKED, { gap: 7, w: 8, d: 2.4, base: 4, crown })
  b.baked.archWall('z', mE - 3.5, mE + 3.5, x1 - 2, x1 + 0.6, 12.72, TOP, mE, 4.8, 8, BAKED, { top: ROOF, seg: 14 })
  s.add(x1 + 0.6, mE + 3.5, x1 + 0.6, mE - 3.5, 22.4, [1, 0], 'rosette', 0.7); for (const k of [-1, 1]) s.add(x1 + 2.4, mE + k * 7.5 + 4, x1 + 2.4, mE + k * 7.5 - 4, 26, [1, 0], 'rosette', 0.7)

  // ---------- the throne-room front ----------
  const zf = C.main[3], facade = { pos: [], nrm: [], uv: [] }, lions = [], period = 2.3, fh = 9.2
  const panel = (a, c) => {
    const n = Math.max(1, Math.round((c - a) / period)), z = zf - 0.2
    const P = [[c, Y, z], [a, Y, z], [a, Y + fh, z], [c, Y + fh, z]], U = [[0, 0], [n, 0], [n, 1], [0, 1]]
    for (const i of [0, 1, 2, 0, 2, 3]) { facade.pos.push(...P[i]); facade.nrm.push(0, 0, -1); facade.uv.push(...U[i]) }
    b.glaze.box(a, zf - 0.19, c, zf, Y, TOP, BLUE, { solid: false, faces: 'nt' })
    const k = Math.floor((c - a) / 2.45)
    for (let i = 0; i < k; i++) lions.push([a + ((i + 0.5) * (c - a)) / k, Y + 1.36, z - 0.02, Math.PI, a < mid ? 1 : 0])
  }
  const edges = [C.main[0], ...doors.slice().sort((p, q) => p[0] - q[0]).flatMap(([m, w]) => [m - w / 2 - 0.55, m + w / 2 + 0.55]), C.main[2]]
  for (let i = 0; i < edges.length; i += 2) panel(edges[i], edges[i + 1])
  for (const [m, w, h] of doors) {
    b.glaze.archWall('x', m - w / 2 - 0.55, m + w / 2 + 0.55, zf - 0.2, zf + 0.8, Y, TOP, m, w, h, BLUE, { seg: 16 })
    s.arch(m, Y + h - w / 2, w / 2, w / 2 + 0.5, zf - 0.2, -1); for (const k of [-1, 1]) s.up(m + k * (w / 2 + 0.25), zf - 0.2, Y, Y + h - w / 2, 0.5, [0, -1], 'rosette')
    cover(b.plaster, [m - w / 2, zf + 0.8, m + w / 2, T.z0], Y, h - 0.6, TOP, shade(LIME, 0.62), ROOF)
  }
  s.add(C.main[2], zf - 0.2, C.main[0], zf - 0.2, TOP - 1.4, [0, -1], 'rosette', 0.9); s.add(C.main[2], zf - 0.2, C.main[0], zf - 0.2, TOP - 0.5, [0, -1], 'triangle', 0.45)
  b.glaze.merlons(C.main[0], zf + 0.1, C.main[2], zf + 0.1, TOP, BLUE, { w: 1.8, h: 1.8, d: 0.6, gap: 0.9, steps: 3 })

  // ---------- inside the throne room ----------
  const D = 0.62 // rooms are in shade
  const yT = T.y, yC = T.y + T.h
  b.baked.box(T.x0 - 2.8, T.z0 - 5.4, T.x1 + 2.8, T.z1 + 5, yC + 1.1, yC + 3.4, wall, { top: ROOF, solid: false }); b.glaze.crown(T.x0 - 2.8, T.z0 - 5.4, T.x1 + 2.8, T.z1 + 5, yC + 3.4, STREET_BLUE, { w: 1.6, h: 1.5, d: 0.5, gap: 0.9 })
  // walls above the general roof line and the plaster skin
  const skin = (sd, at, a0, a1, y0, y1, col) => { const k = sd === 'e' || sd === 's' ? 0.05 : -0.05; return sd === 'n' || sd === 's' ? b.plaster.box(a0, at, a1, at + k, y0, y1, col, { solid: false, faces: sd }) : b.plaster.box(at, a0, at + k, a1, y0, y1, col, { solid: false, faces: sd }) }
  const LW = shade(LIME, D), DADO = shade('#7E3F2A', D)
  const splits = (list) => { const out = []; let q = T.x0; for (const [m, w] of list) { out.push([q, m - w / 2]); q = m + w / 2 } out.push([q, T.x1]); return out }
  for (const [a, c] of splits(doors.slice().sort((p, q) => p[0] - q[0]))) { skin('s', T.z0, a, c, yT, yC, LW); skin('s', T.z0 + 0.03, a, c, yT, yT + 1.5, DADO) }
  for (const [m, w, h] of doors) skin('s', T.z0, m - w / 2, m + w / 2, yT + h - 0.6, yC, LW)
  for (const [a, c] of splits([[mid, 6]])) { skin('n', T.z1, a, c, yT, yC, LW); skin('n', T.z1 - 0.03, a, c, yT, yT + 1.5, DADO) }
  skin('e', T.x0, T.z0, T.z1, yT, yC, LW); skin('w', T.x1, T.z0, T.z1, yT, yC, LW); skin('e', T.x0 + 0.03, T.z0, T.z1, yT, yT + 1.5, DADO); skin('w', T.x1 - 0.03, T.z0, T.z1, yT, yT + 1.5, DADO)
  // upper walls closing the hall where it rises above the palace roof
  b.baked.box(T.x0 - 2.8, T.z0 - 5.4, T.x1 + 2.8, T.z0, TOP, yC + 1.1, wall, { solid: false, top: ROOF }); b.baked.box(T.x0 - 2.8, T.z1, T.x1 + 2.8, T.z1 + 5, TOP, yC + 1.1, wall, { solid: false, top: ROOF }); b.baked.box(T.x0 - 2.8, T.z0, T.x0, T.z1, TOP, yC + 1.1, wall, { solid: false }); b.baked.box(T.x1, T.z0, T.x1 + 2.8, T.z1, TOP, yC + 1.1, wall, { solid: false })
  // cedar beams, 35 x 75 cm, under a boarded ceiling
  b.wood.box(T.x0, T.z0, T.x1, T.z1, yC + 0.75, yC + 1.1, shade('#6A4526', 0.55), { faces: 'b', solid: false }); addSolid(T.x0, T.z0, T.x1, T.z1, yC, yC + 1.1)
  for (let x = T.x0 + 0.5; x < T.x1; x += LITE ? 1.9 : 0.95) b.wood.box(x, T.z0, x + 0.35, T.z1, yC, yC + 0.75, shade('#7A4F2B', 0.6), { faces: 'bew', solid: false })
  // niche, throne on its dais, long rug, braziers
  for (const [dx, dz] of [[3, 0.5], [2.6, 0.9]]) for (const k of [-1, 1]) b.plaster.box(mid + k * dx, T.z1, mid + k * (dx + 0.5), T.z1 + dz, yT, yT + 8, LW, { solid: false })
  b.plaster.box(mid - 3, T.z1 + 2.15, mid + 3, T.z1 + 2.2, yT, yT + 8.4, shade(BLUE, 0.9), { solid: false, faces: 'n' }); cover(b.plaster, niche.slice(0, 4), yT, 8, TOP, LW, ROOF)
  s.add(mid + 2.6, T.z1 + 2.12, mid - 2.6, T.z1 + 2.12, yT + 6.6, [0, -1], 'rosette', 0.7)
  b.baked.box(mid - 4, T.z1 - 3, mid + 4, T.z1 + 2.2, yT - 0.2, yT + 0.35, shade('#C9B490', 0.8)); b.baked.box(mid - 2.8, T.z1 - 1.6, mid + 2.8, T.z1 + 2.2, yT + 0.35, yT + 0.7, shade('#C9B490', 0.85))
  const tz = T.z1 + 0.5, ty = yT + 0.7
  b.wood.cbox(mid, ty + 0.5, tz, 1.1, 0.14, 0.95, '#5A3218'); b.gold.cbox(mid, ty + 0.64, tz + 0.42, 1.1, 1.35, 0.1, '#C2923F'); b.cloth.cbox(mid, ty + 0.64, tz - 0.05, 0.95, 0.1, 0.8, '#7A2326')
  for (const kx of [-0.48, 0.48]) { b.gold.cbox(mid + kx, ty, tz - 0.4, 0.1, 1.0, 0.1, '#C2923F'); b.gold.cbox(mid + kx, ty, tz + 0.4, 0.1, 0.6, 0.1, '#C2923F'); b.gold.cbox(mid + kx, ty + 0.95, tz, 0.1, 0.08, 0.9, '#C2923F') }
  b.cloth.cbox(mid, ty, tz - 1.0, 0.8, 0.22, 0.5, '#5B2A1E')
  // rug with borders
  const rug = (x, z, w, d, y) => { b.cloth.cbox(x, y, z, w, 0.02, d, '#6E1F22'); b.cloth.cbox(x, y + 0.01, z, w * 0.88, 0.02, d * 0.965, '#1E3556'); b.cloth.cbox(x, y + 0.02, z, w * 0.72, 0.02, d * 0.92, '#7F2A26'); 
    // a row of diamonds and small flowers, the kind of border the palace bricks show
    const flat = (P, h, c) => b.cloth.quad(P[0].concat().toSpliced(1, 0, h), P[1].toSpliced(1, 0, h), P[2].toSpliced(1, 0, h), P[3].toSpliced(1, 0, h), c)
    const dia = (cx, cz, rx, rz, h, c) => flat([[cx - rx, cz], [cx, cz + rz], [cx + rx, cz], [cx, cz - rz]], h, c)
    const n = Math.round(d / 1.55), st = (d * 0.9) / n
    for (let i = 0; i < n; i++) {
      const cz = z - d * 0.45 + (i + 0.5) * st
      dia(x, cz, w * 0.30, st * 0.47, y + 0.036, '#C49A4A'); dia(x, cz, w * 0.24, st * 0.37, y + 0.042, '#1E3556'); dia(x, cz, w * 0.13, st * 0.2, y + 0.048, '#D9CDB2'); dia(x, cz, w * 0.07, st * 0.11, y + 0.054, '#7F2A26')
    }
    for (const s1 of [-1, 1]) for (let i = 0; i < n * 3; i++) dia(x + s1 * w * 0.40, z - d * 0.465 + ((i + 0.5) / (n * 3)) * d * 0.93, w * 0.026, st * 0.10, y + 0.036, i % 2 ? '#D9CDB2' : '#C49A4A')
  }
  rug(mid, (T.z0 + T.z1) / 2 - 1.6, 4, 12.4, yT)
  const fires = []
  for (const kx of [-1, 1]) for (const [fx, fz] of [[6.4, T.z1 - 2.4], [15, T.z1 - 2.4], [22.5, (T.z0 + T.z1) / 2]]) {
    const x = mid + kx * fx
    b.gold.lathe(x, yT, fz, [[0.42, 0], [0.1, 0.12], [0.08, 1.0], [0.42, 1.2], [0.5, 1.42]], '#A9743A', 10); fires.push([x, yT + 1.4, fz])
  }
  // wall hangings between the doors
  for (const kx of [-1, 1]) for (const fx of [8.2, 21.6]) { const x = mid + kx * fx; b.cloth.cbox(x, yT + 2.4, T.z1 - 0.12, 4.4, 5.2, 0.04, shade('#7A2A26', 0.8)); b.cloth.cbox(x, yT + 2.7, T.z1 - 0.15, 3.8, 4.6, 0.03, shade('#21406A', 0.85)); for (let i = 0; i < 4; i++) b.cloth.cbox(x, yT + 3.1 + i * 1.05, T.z1 - 0.18, 3.2, 0.32, 0.02, shade('#C49A4A', 0.8)) }
  return { b, s, facade, lions, fires }
}

export const FIRES = []
export function Palace() {
  const d = useMemo(() => {
    const p = buildPalace()
    FIRES.push(...p.fires)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.facade.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.facade.nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.facade.uv, 2))
    return { geos: Object.entries(p.b).filter(([, v]) => v.n).map(([k, v]) => [k, v.geometry()]), strips: p.s.geometry(), front: g, l0: p.lions.filter((l) => !l[4]), l1: p.lions.filter((l) => l[4]) }
  }, [])
  return (
    <group>
      {d.geos.map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow receiveShadow />)}
      <mesh geometry={d.strips} material={bands} receiveShadow />
      <mesh geometry={d.front} material={throne} receiveShadow />
      <Reliefs name="lionT" flip={false} items={d.l0} />
      <Reliefs name="lionT" flip items={d.l1} />
    </group>
  )
}
