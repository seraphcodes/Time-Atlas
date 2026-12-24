// The town inside the walls: some seven thousand houses of mudbrick on stone
// footings, each built round a small court, along crooked lanes; the city wall
// with its towers and gates; olives and pines on the hills and in the plain.
// Where each house stands is invented; the main streets and walls are not.
import { useMemo } from 'react'
import { Batch, inFrame, shade } from './build'
import { AGORA, CITY, CITYWALL, DIPYLON, ERIDANOS, GATES, ILISSOS, KERAMEIKOS, LITE, LONGNORTH, LONGSOUTH, STREETS, WESTWALL, acroIn, clamp, frame, freeOfHouses, heightAt, inside, noise, rng, segDist, streetEdge, toWorld } from './plan'
import { MATS } from './materials'
import { Many } from './many'
import { PENTELIC2, POROS, pile } from './greek'
import { treeKinds, treeMaterial } from './trees'
import { TILE, TILE2, onGround, pot } from './Agora'

// ---------- houses: one body in plaster and one roof set, per kind ----------
const W1 = [1, 1, 1], ST = [0.62, 0.55, 0.43], WD = [0.20, 0.12, 0.065], DK = [0.05, 0.042, 0.035], T1 = [1, 1, 1], T2 = [0.86, 0.88, 0.9]
// parts: rooms [x0, z0, x1, z1, height, roof] in a plot of 13 x 13 m round a court
const PLANS = [
  { rooms: [[-6.5, -6.5, 6.5, -1.6, 5.4, 'gx'], [-6.5, -1.6, -2.4, 6.5, 3.0, 'sw'], [3.0, -1.6, 6.5, 6.5, 3.0, 'se']], walls: [[-2.4, 6.1, 3.0, 6.5, 2.5]], door: [0.2, 6.5, 's'], porch: [-2.4, -1.6, 3.0, 0.4] },
  { rooms: [[-6.5, -6.5, 6.5, -2.0, 3.2, 'gx'], [-6.5, -2.0, -1.8, 6.5, 5.6, 'gz'], [1.8, 3.0, 6.5, 6.5, 3.0, 'ss']], walls: [[6.1, -2.0, 6.5, 3.0, 2.4], [-1.8, 6.1, 1.8, 6.5, 2.4]], door: [0, 6.5, 's'], porch: [-1.8, -2.0, 6.1, -0.2] },
  { rooms: [[-6.5, -4.6, 6.5, 0.4, 5.2, 'gx'], [-6.5, 0.4, -3.0, 6.5, 2.9, 'sw']], walls: [[-3.0, 6.1, 6.5, 6.5, 2.4], [6.1, 0.4, 6.5, 6.1, 2.4]], door: [1.6, 6.5, 's'], porch: [-3.0, 0.4, 6.1, 2.2] },
  { rooms: [[-6.5, -6.5, -1.4, 6.5, 3.1, 'gz'], [1.8, -6.5, 6.5, 1.4, 5.5, 'gz'], [-1.4, -6.5, 1.8, -3.0, 3.0, 'sn']], walls: [[-1.4, 6.1, 6.5, 6.5, 2.4], [6.1, 1.4, 6.5, 6.5, 2.4]], door: [2.4, 6.5, 's'], porch: null },
  { rooms: [[-6.5, -6.5, 6.5, -0.6, 3.3, 'gx'], [2.4, -0.6, 6.5, 6.5, 3.1, 'se'], [-6.5, -0.6, -3.2, 3.4, 6.2, 'gz']], walls: [[-6.5, 6.1, 2.4, 6.5, 2.4], [-6.5, 3.4, -6.1, 6.1, 2.4]], door: [-1, 6.5, 's'], porch: [-3.2, -0.6, 2.4, 1.0] },
]
const flip = (p) => ({ rooms: p.rooms.map(([a, b, c, d, h, r]) => [-c, b, -a, d, h, r === 'sw' ? 'se' : r === 'se' ? 'sw' : r]), walls: p.walls.map(([a, b, c, d, h]) => [-c, b, -a, d, h]), door: [-p.door[0], p.door[1], 's'], porch: p.porch && [-p.porch[2], p.porch[1], -p.porch[0], p.porch[3]] })
if (!LITE) PLANS.push(...PLANS.map(flip))
function houseShapes(p, far) {
  const b = new Batch(), t = new Batch(), n = { solid: false, faces: 'nsew' }
  for (const [x0, z0, x1, z1, h, roof] of p.rooms) {
    b.box(x0, z0, x1, z1, far ? -2.5 : 0.75, h, W1, n)
    if (!far) b.box(x0 - 0.05, z0 - 0.05, x1 + 0.05, z1 + 0.05, -3.2, 0.78, ST, { solid: false, faces: 'nsewt' })
    const e = 0.42, rise = (roof[1] === 'x' ? z1 - z0 : x1 - x0) * 0.17, k = roof[0] === 'g' ? T1 : T2
    if (roof[0] === 'g') { t.gable(x0 - e, z0 - e, x1 + e, z1 + e, h - 0.05, rise, roof[1], k, { thick: 0.13, under: [0.3, 0.22, 0.15] }); const m = roof[1] === 'x'; const q = m ? [[[x0, h - 0.06, z0], [x0, h - 0.06, z1], [x0, h + rise - 0.12, (z0 + z1) / 2], [-1, 0, 0]], [[x1, h - 0.06, z0], [x1, h - 0.06, z1], [x1, h + rise - 0.12, (z0 + z1) / 2], [1, 0, 0]]] : [[[x0, h - 0.06, z0], [x1, h - 0.06, z0], [(x0 + x1) / 2, h + rise - 0.12, z0], [0, 0, -1]], [[x0, h - 0.06, z1], [x1, h - 0.06, z1], [(x0 + x1) / 2, h + rise - 0.12, z1], [0, 0, 1]]]; for (const [A, B, C, N] of q) b.wedge(A, B, C, W1, N) }
    else { const hi = roof[1], dn = 0.9; t.shed(x0 - (hi === 'e' ? 0 : e), z0 - (hi === 's' ? 0 : e), x1 + (hi === 'w' ? 0 : e), z1 + (hi === 'n' ? 0 : e), h - 0.1, h + dn, { w: 'w', e: 'e', s: 's', n: 'n' }[hi], k, { thick: 0.12, under: [0.3, 0.22, 0.15] }); const c = hi === 'w' ? [x0, z0, x0 + 0.3, z1] : hi === 'e' ? [x1 - 0.3, z0, x1, z1] : hi === 's' ? [x0, z1 - 0.3, x1, z1] : [x0, z0, x1, z0 + 0.3]; b.box(...c, h, h + dn - 0.16, W1, n) }
    if (!far) { // small high windows with dark shutters, upper floors with a few more
      const up = h > 4.5
      for (const [x, z, s] of [[(x0 * 2 + x1) / 3, z0, 'n'], [(x0 + 2 * x1) / 3, z0, 'n'], [(x0 + x1) / 2, z1, 's'], [x0, (z0 + z1) / 2, 'w'], [x1, (z0 + z1) / 2, 'e']]) for (const y of up ? [2.0, 3.9] : [2.05]) { const w = 0.34, d = 0.03; if (s === 'n' || s === 's') { const c = s === 'n' ? -1 : 1; b.box(x - w, z, x + w, z + c * d, y, y + 0.6, DK, { solid: false, faces: 'nsewt' }); b.box(x - w - 0.09, z, x + w + 0.09, z + c * 0.07, y + 0.6, y + 0.7, WD, { solid: false, faces: 'nsewtb' }) } else { const c = s === 'w' ? -1 : 1; b.box(x, z - w, x + c * d, z + w, y, y + 0.6, DK, { solid: false, faces: 'nsewt' }); b.box(x, z - w - 0.09, x + c * 0.07, z + w + 0.09, y + 0.6, y + 0.7, WD, { solid: false, faces: 'nsewtb' }) } }
    }
  }
  for (const [x0, z0, x1, z1, h] of p.walls) { if (!far) b.box(x0 - 0.04, z0 - 0.04, x1 + 0.04, z1 + 0.04, -3.2, 0.7, ST, { solid: false, faces: 'nsewt' }); b.box(x0, z0, x1, z1, far ? -2.5 : -3.2, h, W1, { solid: false, faces: 'nsewt' }); t.gable(x0 - 0.12, z0 - 0.12, x1 + 0.12, z1 + 0.12, h, 0.2, x1 - x0 > z1 - z0 ? 'x' : 'z', T2, { thick: 0.08 }) }
  const [dx, dz] = p.door
  b.box(dx - 0.62, dz, dx + 0.62, dz + 0.05, 0, 2.05, [0.17, 0.095, 0.05], { solid: false, faces: 'sewt' })
  if (!far) { b.box(dx - 0.78, dz, dx + 0.78, dz + 0.1, 2.05, 2.22, WD, { solid: false, faces: 'sewtb' }); b.box(dx - 0.9, dz, dx + 0.9, dz + 0.5, -2, 0.1, ST, { solid: false }); for (let i = 0; i < 6; i++) b.cbox(dx - 0.5 + (i % 2), 0.4 + Math.floor(i / 2) * 0.6, dz + 0.06, 0.05, 0.05, 0.03, [0.3, 0.2, 0.09]) }
  if (!far) { // by the door: a stone bench, a water jar, sometimes a herm
    b.box(dx + 1.15, dz, dx + 2.45, dz + 0.42, -1.5, 0.46, ST, { solid: false }); b.cyl(dx - 1.25, 0, dz + 0.32, 0.12, 0.23, 0.42, [0.46, 0.225, 0.13], 9, { cap: false }); b.cyl(dx - 1.25, 0.42, dz + 0.32, 0.23, 0.08, 0.24, [0.46, 0.225, 0.13], 9, { cap: false }); b.cyl(dx - 1.25, 0.66, dz + 0.32, 0.09, 0.11, 0.07, [0.46, 0.225, 0.13], 9, { top: DK })
    if (Math.abs(p.rooms.length * 7 + dx) % 2 < 1) { b.box(dx - 2.1, dz + 0.12, dx - 1.88, dz + 0.34, -1, 1.22, [0.9, 0.9, 0.92], { solid: false }); b.cyl(dx - 1.99, 1.22, dz + 0.23, 0.07, 0.1, 0.13, [0.9, 0.9, 0.92], 7); b.cyl(dx - 1.99, 1.35, dz + 0.23, 0.1, 0.06, 0.13, [0.55, 0.36, 0.22], 7) }
  }
  if (p.porch && !far) { const [x0, z0, x1, z1] = p.porch; t.shed(x0, z0, x1, z1, 2.5, 3.0, 'n', T2, { thick: 0.1 }); for (let i = 0; i < 3; i++) b.cyl(x0 + 0.3 + ((x1 - x0 - 0.6) * i) / 2, 0, z1 - 0.2, 0.11, 0.09, 2.45, WD, 6) }
  // the floor of the court
  b.box(-6.2, -6.2, 6.2, 6.2, -2.6, 0.03, ST, { solid: false, faces: 't' })
  return [b.geometry(), t.geometry()]
}

export function houseSpots() {
  const r = rng(1200), out = [], grid = new Map(), cell = 16, key = (i, j) => i * 4099 + j
  const fits = (x, z, R) => { const i = Math.floor(x / cell), j = Math.floor(z / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of grid.get(key(i + a, j + b)) || []) if (Math.hypot(q[0] - x, q[1] - z) < (q[2] + R) * 0.5) return false; return true }
  const put = (x, z, a, s) => {
    const R = 13.4 * s
    if (!inside(CITY, x, z) || x < -1150 || freeOfHouses(x, z) || streetEdge(x, z) < 5.9 * s || !fits(x, z, R)) return
    if (Math.min(segDist(CITYWALL, x, z), segDist(WESTWALL, x, z)) < 13 || segDist(ERIDANOS, x, z) < 10) return
    const c = Math.cos(a), n = Math.sin(a), h = [[-6, -6], [6, -6], [6, 6], [-6, 6], [0, 0]].map(([u, v]) => heightAt(x + (u * c - v * n) * s, z + (u * n + v * c) * s)), hi = Math.max(...h), lo = Math.min(...h)
    if (hi - lo > 5.2) return
    const i = Math.floor(x / cell), j = Math.floor(z / cell), k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, R])
    out.push([x, lo + (hi - lo) * 0.55, z, s, 0.9 + r() * 0.22, s, -a, null, Math.floor(r() * PLANS.length)])
  }
  // first along the streets, facing them; then rows behind
  for (const row of [0, 1, 2, 3]) for (const s of STREETS) for (let i = 0; i < s.pts.length - 1; i++) {
    const [ax, az] = s.pts[i], [bx, bz] = s.pts[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L
    for (const side of [-1, 1]) for (let t = 7; t < L - 4; t += 12.6 + r() * 2.2) { const sc = 0.82 + r() * 0.24, o = s.w / 2 + 6.6 * sc + row * 14.6 + r() * 0.8, x = ax + dx * t - dz * o * side, z = az + dz * t + dx * o * side; put(x, z, Math.atan2(dz, dx) + (side > 0 ? Math.PI : 0) + (r() - 0.5) * 0.08 + (row % 2 ? Math.PI : 0), sc) }
  }
  // then the quarters between, on small crooked grids of their own
  for (let z = -1010; z < 560; z += 13.6) for (let x = -1140; x < 720; x += 13.9) { const a = Math.floor(noise(x * 0.006, z * 0.006 + 40) * 9) * 0.35 + (r() - 0.5) * 0.1; put(x + (r() - 0.5) * 3, z + (r() - 0.5) * 3, a + Math.floor(r() * 4) * 1.5708, 0.8 + r() * 0.22) }
  // thinner towards the edge of town and on steep ground
  return out.filter((h) => { const d = Math.min(segDist(CITYWALL, h[0], h[2]), segDist(WESTWALL, h[0], h[2])); return r() < 0.42 + 0.58 * clamp(d / 260, 0, 1) })
}

// ---------- the city wall ----------
function walls(q) {
  const r = rng(77), H = 8.2, T = 3.2, run = (pts, o = {}) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / (o.step || 26))), dx = (bx - ax) / L, dz = (bz - az) / L
      for (let k = 0; k < n; k++) {
        const P = (t) => [ax + (bx - ax) * t, az + (bz - az) * t], a = P(k / n), b = P((k + 1) / n), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        if (GATES.some((g) => Math.hypot(g.at[0] - m[0], g.at[1] - m[1]) < 9) || Math.hypot(DIPYLON.x - m[0], DIPYLON.z - m[1]) < 34) continue
        if (Math.hypot(m[0], m[1]) < 1500 && Math.min(segDist(ERIDANOS, m[0], m[1]), 99) < 4) continue
        const y = Math.max(heightAt(...a), heightAt(...b), heightAt(...m)), lo = Math.min(heightAt(...a), heightAt(...b), heightAt(...m)), base = shade('#C2B294', 0.95 + r() * 0.08)
        q.lime.wall(a[0], a[1], b[0], b[1], T, lo - 2, y + 1.9, base, { over: 0.1 }); q.plaster.wall(a[0], a[1], b[0], b[1], T - 0.2, y + 1.9, y + H, '#C9B189', { over: 0.1 })
        if (LITE && Math.hypot(...m) > 1500) continue
        // battlements towards the enemy, a tiled cover over the walk
        const f = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Math.atan2(dz, dx) * 180) / Math.PI, y + H), l = L / n
        inFrame(f, () => { const s = o.out || -1; for (let x = -l / 2 + 1; x < l / 2; x += 2.6) q.plaster.box(x, s * (T / 2 - 0.1), x + 1.4, s * (T / 2 - 0.55), 0, 1.35, '#C9B189', { solid: false }) })
        if ((k + i) % (o.every || 2) === 0) { const f2 = frame(a[0], a[1], f.a, 0); inFrame(f2, () => { const s = o.out || -1, y0 = Math.min(heightAt(a[0], a[1]), y) - 2; q.lime.box(-3.2, s * -1.2, 3.2, s * 5.4, y0, y + 2.2, base); q.plaster.box(-3.1, s * -1.1, 3.1, s * 5.3, y + 2.2, y + H + 3.4, '#C9B189'); for (const e of [-1, 1]) q.plain.box(e * 1.2 - 0.25, s * 5.31, e * 1.2 + 0.25, s * 5.34, y + H + 0.9, y + H + 1.9, '#1E1813', { solid: false, faces: 'ns' }); q.tiles.gable(-3.6, Math.min(s * -1.6, s * 5.8), 3.6, Math.max(s * -1.6, s * 5.8), y + H + 3.4, 1.0, 'z', TILE2, { gable: '#C9B189' }) }) }
      }
    }
  }
  run(CITYWALL); run(WESTWALL, { out: 1 }); run(LONGNORTH, { step: 60, every: 3, out: 1 }); run(LONGSOUTH, { step: 60, every: 3 })
  // gates: two towers and an arched-over passage of beams
  for (const g of GATES) { const y = heightAt(...g.at), a = (Math.atan2(g.at[1], g.at[0]) * 180) / Math.PI; inFrame(frame(g.at[0], g.at[1], a, y), () => { for (const s of [-1, 1]) { q.lime.box(-4, s * 2.6, 4.5, s * 8.6, -2, 3, '#C2B294'); q.plaster.box(-3.9, s * 2.7, 4.4, s * 8.5, 3, 11, '#C9B189'); q.tiles.gable(-4.4, Math.min(s * 2.2, s * 9), 4.9, Math.max(s * 2.2, s * 9), 11, 1.2, 'x', TILE2, { gable: '#C9B189' }) } q.plaster.box(-1.6, -2.7, 1.6, 2.7, 5, 8.2, '#C9B189', { solid: false, faces: 'nsewtb' }); q.wood.box(-1.7, -2.6, 1.7, 2.6, 4.7, 5, '#6B4426', { solid: false, faces: 'nsewtb' }) }) }
  // the great north-west gate (the Dipylon): a court between four towers, two passages
  inFrame(DIPYLON, () => {
    const C = '#C2B294', B = '#C9B189'
    const tower = (x, z) => { q.lime.box(x - 3.6, z - 3.6, x + 3.6, z + 3.6, -2, 5, C); q.plaster.box(x - 3.5, z - 3.5, x + 3.5, z + 3.5, 5, 13, B); q.tiles.gable(x - 4, z - 4, x + 4, z + 4, 13, 1.3, 'x', TILE2, { gable: B }); for (const s of [-1.3, 1.3]) q.plain.box(x + s - 0.25, z - 3.53, x + s + 0.25, z + 3.53, 10.2, 11.3, '#1E1813', { solid: false, faces: 'ns' }) }
    tower(-12, -14); tower(-12, 14); tower(12, -14); tower(12, 14)
    for (const s of [-1, 1]) { q.lime.box(-9, s * 12.2, 9, s * 15, -2, 3, C); q.plaster.box(-9, s * 12.3, 9, s * 14.9, 3, 8.4, B) }
    q.lime.box(10, -2, 14, 2, -2, 6, C); for (const s of [-1, 1]) { q.wood.box(10.4, s * 2, 13.6, s * 10.6, 5.6, 6, '#6B4426', { solid: false, faces: 'nsewtb' }); q.wood.box(13.0, s * 10.3, 13.2, s * 7.0, 0, 5.6, '#5C3A22', { faces: 'nsew' }) } q.plaster.box(10.2, -10.6, 13.8, 10.6, 6, 8.4, B, { solid: false, faces: 'nsewtb' })
    q.lime.box(15.5, -1.2, 17.2, 1.2, -1, 1.1, POROS)
  })
  // tombs along the road outside: white slabs, mounds, tall vases
  const road = [[-1010, -1010], [-720, -826]], R = rng(5)
  for (let i = 0; i < 46; i++) { const t = R(), s = i % 2 ? 1 : -1, d = 7 + R() * 9, x = road[0][0] + 290 * t - s * d * 0.54, z = road[0][1] + 184 * t + s * d * 0.84, f = onGround(x, z, 32); inFrame(f, () => { if (i % 5 === 0) q.lime.cyl(0, -0.5, 0, 3.2, 0.6, 2.2, '#B59F77', 14, { solid: true }); else if (i % 5 === 3) { q.marble.box(-0.5, -0.4, 0.5, 0.4, -0.4, 0.5, PENTELIC2); pot(q.marble, 0, 0.5, 0, 'oil', 3.2, 3) } else { const h = 1.4 + R(); q.marble.box(-0.42, -0.11, 0.42, 0.11, -0.4, h, PENTELIC2); q.marble.gable(-0.5, -0.15, 0.5, 0.15, h, 0.28, 'z', PENTELIC2, { gable: PENTELIC2, in: 0 }) } }) }
}

// ---------- trees ----------
function forest() {
  const r = rng(9), out = [], t = (x, z, k, s) => out.push([x, heightAt(x, z) - 0.1, z, s * (0.9 + r() * 0.2), s, s * (0.9 + r() * 0.2), r() * 6.28, [0.8 + r() * 0.35, 0.85 + r() * 0.3, 0.8 + r() * 0.3], k])
  const near = LITE ? 0.45 : 1
  // olive groves in the plain, in loose rows; denser to the west along the Kephisos
  for (let i = 0; i < 95 * (LITE ? 0.6 : 1); i++) {
    const a = r() * 6.283, d = 1050 + r() ** 1.4 * 3400, gx = Math.cos(a) * d - (r() < 0.45 ? 900 : 0), gz = Math.sin(a) * d, rot = r() * 3, n = 5 + Math.floor(r() * 6)
    for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) { if (r() < 0.16) continue; const u = (j - n / 2) * 11 + (r() - 0.5) * 3, v = (k - n / 2) * 11 + (r() - 0.5) * 3, x = gx + u * Math.cos(rot) - v * Math.sin(rot), z = gz + u * Math.sin(rot) + v * Math.cos(rot); if (inside(CITY, x, z) || streetEdge(x, z) < 4 || segDist(ILISSOS, x, z) < 9 || heightAt(x, z) < 5 || Math.hypot(x, z) < 760) continue; t(x, z, r() < 0.5 ? 0 : 1, 0.95 + r() * 0.35) }
  }
  // scattered on the hills inside the walls, courts and lanes
  for (let i = 0; i < 3600 * near; i++) {
    const x = -1050 + r() * 1700, z = -1000 + r() * 1650; if (acroIn(x, z) || streetEdge(x, z) < 3 || inside(AGORA, x, z)) continue
    const d = Math.hypot(x, z), free = freeOfHouses(x, z), hill = Math.hypot(x + 478, z - 456) < 190 || Math.hypot(x + 700, z + 60) < 190, slopes = d < 240
    if (Math.hypot(x + 612, z + 46) < 92 || Math.hypot(x - 100, z - 128) < 78 || Math.hypot(x - 179, z - 102) < 58 || Math.hypot(x + 262, z + 92) < 58 || (x < -130 && x > -300 && Math.abs(z) < 34)) continue
    if (inside(CITY, x, z)) { if (free && (hill || slopes) && r() < 0.5) t(x, z, r() < 0.55 ? 2 : r() < 0.6 ? 0 : 3, 0.6 + r() * 0.4); else if (!free && r() < 0.02) t(x, z, r() < 0.7 ? 0 : 3, 0.6 + r() * 0.2) } else if (r() < 0.30) t(x, z, r() < 0.5 ? 0 : r() < 0.75 ? 2 : 3, 0.8 + r() * 0.4)
  }
  // planes and willows along the Ilissos
  for (const c of [ILISSOS, ERIDANOS]) for (let i = 0; i < c.length - 1; i++) { const [ax, az] = c[i], [bx, bz] = c[i + 1], L = Math.hypot(bx - ax, bz - az); for (let s = 0; s < L; s += c === ILISSOS ? 13 : 26) { const e = (r() < 0.5 ? -1 : 1) * (6 + r() * 9), x = ax + ((bx - ax) * s) / L - ((bz - az) / L) * e, z = az + ((bz - az) * s) / L + ((bx - ax) / L) * e; if (Math.hypot(x, z) > 2300 || (c === ERIDANOS && inside(CITY, x, z)) || streetEdge(x, z) < 2) continue; t(x, z, r() < 0.7 ? 4 : 0, 0.7 + r() * 0.4) } }
  return out
}

const TINT = ['#DCCDAE', '#D3C09A', '#E0D6C0', '#C9AE84', '#D6C2A2', '#CDB48E', '#E3DACA', '#BFA27A'], ROOF = ['#9E6C53', '#A3745A', '#8F6149', '#96694F', '#A97C60']
export function City() {
  const d = useMemo(() => {
    const spots = houseSpots(), r = rng(3), body = spots.map((h) => { const a = h.slice(); a[7] = TINT[Math.floor(r() * 8)]; return a }), roof = spots.map((h) => { const a = h.slice(); a[7] = ROOF[Math.floor(r() * 5)]; return a })
    if (typeof window !== 'undefined') window.__houses = spots.length
    const shapes = PLANS.map((p) => ({ n: houseShapes(p, false), f: houseShapes(p, true) })), q = pile('lime', 'plaster', 'tiles', 'wood', 'plain', 'marble')
    walls(q)
    return { body, roof, bk: shapes.map((s) => ({ near: s.n[0], far: s.f[0] })), rk: shapes.map((s) => ({ near: s.n[1], far: s.f[1] })), geo: Object.entries(q).filter(([, b]) => b.n).map(([k, b]) => [k, b.chunks(700)]), trees: forest() }
  }, [])
  const kinds = useMemo(treeKinds, [])
  return (
    <group>
      <Many kinds={d.bk} items={d.body} material={MATS.plaster} near={LITE ? 70 : 170} radius={12} farCast={!LITE} />
      <Many kinds={d.rk} items={d.roof} material={MATS.tiles} near={LITE ? 70 : 170} radius={12} farCast={!LITE} />
      <Many kinds={kinds} items={d.trees} material={treeMaterial} near={LITE ? 60 : 150} max={LITE ? 2600 : 5200} radius={8} farCast={false} />
      {d.geo.flatMap(([k, gs]) => gs.map((g, i) => <mesh key={k + i} geometry={g} material={MATS[k]} castShadow receiveShadow />))}
    </group>
  )
}
