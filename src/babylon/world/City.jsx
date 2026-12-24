// The ordinary city: courtyard houses in blocks, and the date palms.
// Confirmed in the Merkes quarter: rooms round an open court, saw-tooth street
// walls, no windows, usually one street door, flat roofs, lanes from 1.2 to 6 m.
// Invented: every single house shown here, and how dense each district was.
import { useMemo } from 'react'
import * as THREE from 'three'
import { Batch, shade } from './build'
import { mud } from './materials'
import { CITY, FARM, LITE, addSolid, canalEdge, heightAt, inKeep, moatEdge, noise, riverEdge, rng, streetEdge, CANALS } from './plan'
import { Many } from './many'
import plantsUrl from '../img/plants.webp'

// the quarter round the market place (see Street.jsx), x0, z0, x1, z1
const MERKES_HOUSES = [
  [372, -284, 398, -258], [400, -284, 425, -260], [427, -284, 451, -259], [372, -255, 396, -229], [398, -256, 424, -230], [426, -255, 451, -229], [373, -227, 398, -206], [400, -228, 425, -207], [427, -227, 451, -206],
  [457, -284, 482, -260], [484, -284, 508, -259], [510, -284, 534, -260], [536, -283, 558, -259], [457, -257, 480, -242.4], [482, -257, 505, -242.4], [508, -256, 532, -231], [534, -256, 558, -231], [500, -229, 524, -207], [526, -229, 558, -206],
  [372, -178, 400, -152], [402, -178, 428, -153], [436, -178, 462, -152], [464, -178, 501, -150], [508, -178, 532, -153], [534, -178, 558, -152],
  [372, -150, 399, -125], [401, -150, 428, -126], [436, -149, 461, -124], [463, -147, 501, -124], [508, -150, 533, -126], [535, -149, 558, -125],
  [373, -123, 400, -99], [402, -123, 428, -99], [436, -121, 462, -99], [464, -121, 501, -98], [508, -123, 558, -99],
]
const WALLS = ['#C2AC8E', '#B59E80', '#CBB698', '#AF987A', '#C4AF92', '#D2C0A4', '#B3A085', '#BCA688']

// ---------- seven house shapes, 24 x 24 m, to be scaled ----------
function house(seed) {
  const r = rng(seed), b = new Batch(), o = { solid: false }, W = '#ffffff'
  const H = 24, h = 4.6, roof = '#E3D2B6'
  const t = [5.4 + r() * 2.4, 5.4 + r() * 2.4, 5 + r() * 2, 5 + r() * 2] // depths of the n, s, w, e ranges
  const R = H / 2, cx0 = -R + t[2], cx1 = R - t[3], cz0 = -R + t[0], cz1 = R - t[1]
  const hs = [0, 1, 2, 3].map(() => h + (r() < 0.4 ? 0.7 : 0) + r() * 0.3)
  hs[1] += 0.9 // the main room, on the south side, stands a little higher
  const ranges = [[-R, -R, R, cz0, hs[0]], [-R, cz1, R, R, hs[1]], [-R, cz0, cx0, cz1, hs[2]], [cx1, cz0, R, cz1, hs[3]]]
  const far = new Batch()
  for (const [x0, z0, x1, z1, y] of ranges) {
    b.box(x0, z0, x1, z1, -2.5, y, W, { ...o, top: roof })
    far.box(x0, z0, x1, z1, -2.5, y + 0.5, W, { ...o, top: '#D9C6A8' })
    for (const q of [[x0, z0, x1, z0 + 0.35], [x0, z1 - 0.35, x1, z1], [x0, z0 + 0.35, x0 + 0.35, z1 - 0.35], [x1 - 0.35, z0 + 0.35, x1, z1 - 0.35]]) b.box(...q, y, y + 0.75, W, o)
  }
  // courtyard: baked-brick floor, doors to the rooms, a drain, jars
  b.quad([cx0, 0.12, cz1], [cx1, 0.12, cz1], [cx1, 0.12, cz0], [cx0, 0.12, cz0], '#C9A684', [0, 1, 0])
  far.quad([cx0, 0.12, cz1], [cx1, 0.12, cz1], [cx1, 0.12, cz0], [cx0, 0.12, cz0], '#8E7051', [0, 1, 0])
  const D = '#3A2818', mx = (cx0 + cx1) / 2, mz = (cz0 + cz1) / 2
  b.box(mx - 0.8, cz1 - 0.06, mx + 0.8, cz1, 0.1, 2.9, D, o); b.box(mx - 0.6, cz0, mx + 0.6, cz0 + 0.06, 0.1, 2.3, D, o); b.box(cx0, mz - 0.55, cx0 + 0.06, mz + 0.55, 0.1, 2.3, D, o); b.box(cx1 - 0.06, mz - 0.55, cx1, mz + 0.55, 0.1, 2.3, D, o)
  // saw-tooth street walls
  const n = 4 + Math.floor(r() * 3), dep = 0.42, top = Math.min(...hs) + 0.6
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) {
    const a = -R + (i / n) * H, c = -R + ((i + 1) / n) * H
    const P = (u, e, y) => (k === 0 ? [-u, y, -R - e] : k === 1 ? [u, y, R + e] : k === 2 ? [-R - e, y, u] : [R + e, y, -u])
    b.quad(P(a, 0.02, -2.5), P(c, dep, -2.5), P(c, dep, top), P(a, 0.02, top), W)
    b.quad(P(c, dep, -2.5), P(c, 0, -2.5), P(c, 0, top), P(c, dep, top), W)
    b.tri(P(a, 0, top), P(c, dep, top), P(c, 0, top), roof)
  }
  // the one street door
  const s = Math.floor(r() * 4), u = (r() - 0.5) * 12
  const dq = (e, w0, w1, y0, y1, col) => { const P = (a, y) => (s === 0 ? [-a, y, -R - e] : s === 1 ? [a, y, R + e] : s === 2 ? [-R - e, y, a] : [R + e, y, -a]); b.quad(P(u + w0, y0), P(u + w1, y0), P(u + w1, y1), P(u + w0, y1), col) }
  dq(0.47, -0.95, 0.95, 0, 2.7, '#8E6A48'); dq(0.5, -0.65, 0.65, 0, 2.35, D)
  // on the roof: a stair head, a reed shelter, mats with drying dates, jars
  const ry = hs[1]
  b.box(-R + 1.2, cz1 + 1, -R + 4.4, cz1 + 3.8, ry, ry + 2.2, W, { ...o, top: roof }); far.box(-R + 1.2, cz1 + 1, -R + 4.4, cz1 + 3.8, ry, ry + 2.2, W, { ...o, top: '#D9C6A8' })
  const sx = 2 + r() * 4, sz = cz1 + 1.2
  if (r() < 0.75) {
    for (const [px, pz] of [[0, 0], [3.4, 0], [0, 2.6], [3.4, 2.6]]) b.box(sx + px - 0.06, sz + pz - 0.06, sx + px + 0.06, sz + pz + 0.06, ry, ry + 2.1, '#8A6A45', o)
    b.quad([sx - 0.3, ry + 2.1, sz + 3], [sx + 3.8, ry + 2.15, sz + 3], [sx + 3.8, ry + 2.3, sz - 0.4], [sx - 0.3, ry + 2.2, sz - 0.4], '#CDB27C', [0, 1, 0])
    far.quad([sx - 0.3, ry + 2.1, sz + 3], [sx + 3.8, ry + 2.15, sz + 3], [sx + 3.8, ry + 2.3, sz - 0.4], [sx - 0.3, ry + 2.2, sz - 0.4], '#BFA470', [0, 1, 0])
  }
  for (let i = 0; i < 3; i++) if (r() < 0.6) { const mx2 = cx1 + 0.6 + r() * 1.6, mz2 = cz0 + 1.5 + i * 3.6; b.box(mx2, mz2, mx2 + 2, mz2 + 2.8, hs[3], hs[3] + 0.05, ['#7A4A28', '#D8BE88', '#9C6A3A'][i], o) }
  for (let i = 0; i < 4; i++) b.lathe(cx0 + 0.6 + r() * 1.5, 0.12, cz0 + 0.7 + i * 0.75, [[0.12, 0], [0.3, 0.35], [0.26, 0.65], [0.13, 0.75]], '#C08A60', 6)
  if (r() < 0.4) b.box(cx1 - 1.7, cz0 + 0.6, cx1 - 0.6, cz0 + 1.7, 0.1, 1.0, '#A9845E', o)
  return { near: b.geometry(), far: far.geometry() }
}

// ---------- the layout: rows of houses in blocks between the streets ----------
function layOut() {
  const r = rng(575), houses = [], palms = []
  const put = (x0, z0, x1, z1, rot = 0) => {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0
    const quarter = Math.floor(r() * 4), turned = quarter % 2 === 1
    const y = Math.min(heightAt(x0, z0), heightAt(x1, z0), heightAt(x0, z1), heightAt(x1, z1)) + 0.15
    const big = w * d > 620 ? 1.12 : 1
    houses.push([x, y, z, (turned ? d : w) / 24, big * (0.9 + r() * 0.2), (turned ? w : d) / 24, (quarter * Math.PI) / 2 + rot, shade(WALLS[Math.floor(r() * WALLS.length)], 0.92 + r() * 0.16), Math.floor(r() * 7)])
    if (!rot) addSolid(x0, z0, x1, z1, y - 2, y + 5)
    if (r() < 0.09) palms.push([x, y, z, 0.75 + r() * 0.3])
  }
  const district = (ax0, az0, ax1, az1, density, seed) => {
    // blocks of about 96 x 78 m, each with its own rhythm of rows and lanes
    for (let bx = ax0; bx < ax1; bx += 98) for (let bz = az0; bz < az1; bz += 80) {
      const shift = noise(bx * 0.013 + seed, bz * 0.017) * 14
      let z = bz + (r() - 0.5) * 6
      const rows = 3
      for (let j = 0; j < rows; j++) {
        const d = 21 + r() * 7
        let x = bx + shift + (r() - 0.5) * 8
        while (x < bx + 98 - 14 + shift) {
          const w = r() < 0.12 ? 30 + r() * 12 : 17 + r() * 11
          const x1 = Math.min(x + w, bx + 98 + shift)
          const den = density * (0.65 + 0.6 * noise(x * 0.004 + 5, z * 0.004 + seed))
          if (x1 - x > 12 && r() < den) {
            const q = [x, z, x1, z + d], m = [(x + x1) / 2, z + d / 2]
            const ok = x > CITY.x0 + 14 && x1 < CITY.x1 - 16 && z > CITY.z0 + 16 && z + d < CITY.z1 - 16 && !inKeep(...q) &&
              [[x, z], [x1, z], [x, z + d], [x1, z + d], m].every(([u, v]) => riverEdge(u, v) > 24 && streetEdge(u, v) > 1.2 && !(Math.abs(v + 503) < 7 && u > 0))
            if (ok) put(...q)
            else if (r() < 0.3 && !inKeep(...q) && riverEdge(...m) > 20 && streetEdge(...m) > 3) palms.push([m[0], heightAt(...m), m[1], 0.8 + r() * 0.35])
          } else if (r() < 0.55 && !inKeep(x, z, x1, z + d) && riverEdge(x, z) > 18 && streetEdge(x, z) > 3 && x > CITY.x0 + 12 && x < CITY.x1 - 12 && z > CITY.z0 + 12 && z < CITY.z1 - 12) {
            // an open plot: a garden of palms
            for (let k = 0; k < 4; k++) { const px = x + r() * (x1 - x), pz = z + r() * d; palms.push([px, heightAt(px, pz), pz, 0.75 + r() * 0.45]) }
          }
          x = x1 + (r() < 0.35 ? 1.5 + r() * 1.6 : 0.25)
        }
        z += d + (j % 2 ? 2 + r() * 2.2 : 0.4)
      }
    }
  }
  district(360, -690, 1390, 1070, LITE ? 0.66 : 0.98, 1)
  district(-170, 380, 360, 1070, LITE ? 0.62 : 0.95, 2)
  district(-1280, -700, -310, 1070, LITE ? 0.42 : 0.66, 3)
  district(-96, -486, 306, -262, LITE ? 0.62 : 0.95, 4)
  for (const q of MERKES_HOUSES) put(...q)
  // farmsteads and hamlets between the inner and the outer wall
  for (let i = 0; i < 90; i++) {
    const c = CANALS[i % CANALS.length], k = Math.floor(r() * (c.pts.length - 1)), t = r(), s = r() < 0.5 ? -1 : 1
    const x = c.pts[k][0] + (c.pts[k + 1][0] - c.pts[k][0]) * t + s * (30 + r() * 90), z = c.pts[k][1] + (c.pts[k + 1][1] - c.pts[k][1]) * t + (r() - 0.5) * 80
    if (canalEdge(x, z) < 26 || riverEdge(x, z) < 40 || moatEdge(x, z) < 40 || streetEdge(x, z) < 20) continue
    const w = 16 + r() * 9, d = 15 + r() * 8
    put(x - w / 2, z - d / 2, x + w / 2, z + d / 2, (r() - 0.5) * 0.9)
    for (let j = 0; j < 7; j++) { const a = r() * 6.28, q = 20 + r() * 26; palms.push([x + Math.cos(a) * q, heightAt(x, z), z + Math.sin(a) * q, 0.8 + r() * 0.4]) }
  }
  // date gardens along the river and the canals
  const grove = (x, z, R, n) => {
    for (let i = 0; i < n * (LITE ? 0.45 : 1); i++) {
      const a = r() * 6.28, q = Math.sqrt(r()) * R, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q
      if (riverEdge(px, pz) < 13 || canalEdge(px, pz) < 6 || moatEdge(px, pz) < 8 || streetEdge(px, pz) < 4 || (px > FARM.x0 && px < FARM.x1 && pz > FARM.z0 && pz < FARM.z1)) continue
      if (px > CITY.x0 - 20 && px < CITY.x1 + 20 && pz > CITY.z0 - 20 && pz < CITY.z1 + 20) continue
      palms.push([px, heightAt(px, pz) - 0.1, pz, 0.8 + r() * 0.45])
    }
  }
  for (let z = -3600; z < 3400; z += 150) for (const s of [-1, 1]) {
    if (z > -800 && z < 1160) continue
    // the bank at this height, found by stepping out from the middle
    let x = s > 0 ? -400 : 1400
    for (let k = 0; k < 400; k++) { const q = s > 0 ? 1500 - k * 6 : -900 + k * 6; if (riverEdge(q, z) < 10) { x = q; break } }
    grove(x + s * (50 + r() * 40), z + r() * 60, 70 + r() * 50, 62)
  }
  for (const c of CANALS) for (let i = 0; i < c.pts.length - 1; i++) for (let k = 0; k < 7; k++) {
    const t = (k + r()) / 7, s = r() < 0.5 ? -1 : 1
    grove(c.pts[i][0] + (c.pts[i + 1][0] - c.pts[i][0]) * t + s * 55, c.pts[i][1] + (c.pts[i + 1][1] - c.pts[i][1]) * t, 50 + r() * 40, 24)
  }
  grove(-980, -1320, 200, 420); grove(-420, -1130, 130, 210); grove(-1420, -1500, 170, 260); grove(-640, -1700, 150, 220); grove(980, -1180, 200, 190); grove(620, -1290, 120, 90); grove(-760, -1010, 120, 90); grove(-1220, -1800, 170, 120)
  // round the citadel, along the moat and beside the road to the north
  grove(120, -1090, 130, 90); grove(-150, -960, 60, 34); grove(560, -1110, 150, 130); grove(860, -960, 130, 110); grove(1220, -980, 190, 170); grove(200, -1290, 160, 150); grove(-1150, -960, 160, 130)
  for (let z = -990; z > -2050; z -= 11) for (const s of [-1, 1]) { const f = clampT((-940 - z) / 360), x = z > -1300 ? 337 + 63 * f : 400 + ((-1300 - z) / 800) * 500; if (r() < 0.8) palms.push([x + s * (12 + r() * 3), heightAt(x + s * 13, z) - 0.1, z, 0.85 + r() * 0.35]) }
  // palms inside the city along the river wall
  for (let z = 440; z < 1040; z += 16) { const x = riverXAt(z) + 30 + r() * 10; if (r() < 0.6) palms.push([x, heightAt(x, z), z, 0.85 + r() * 0.3]) }
  for (const [x, z] of [[-70, -200], [-60, -170], [200, -206], [214, -28], [208, 14], [-72, 60], [-68, 96], [196, 184], [320, -470], [300, -480]]) palms.push([x, heightAt(x, z), z, 0.95])
  return { houses, palms }
}
const clampT = (t) => Math.min(1, Math.max(0, t))
const riverXAt = (z) => { for (let x = -120; x > -300; x -= 2) if (riverEdge(x, z) < 1) return x; return -170 }

// ---------- plants ----------
const plantTex = (() => {
  const t = new THREE.TextureLoader().load(plantsUrl)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
})()
export const plantMaterial = new THREE.MeshStandardMaterial({ map: plantTex, alphaTest: 0.42, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })
// Leaves are lit the same from both sides, so the shaded half does not go black.
plantMaterial.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
}
class Leafy {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; this.col = [] }
  tri(P, N, U, C) { for (let i = 0; i < 3; i++) { this.pos.push(...P[i]); this.nrm.push(...N[i]); this.uv.push(...U[i]); this.col.push(...C) } }
  quad(P, N, U, C) { this.tri([P[0], P[1], P[2]], [N[0], N[1], N[2]], [U[0], U[1], U[2]], C); this.tri([P[0], P[2], P[3]], [N[0], N[2], N[3]], [U[0], U[2], U[3]], C) }
  geometry() {
    const g = new THREE.BufferGeometry()
    for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nrm, 3], ['uv', this.uv, 2], ['color', this.col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
    return g
  }
}
// A date palm about 11 m tall: a slightly curved, ringed trunk, old fronds
// hanging, new ones upright, clusters of dates.
export function palm(seed, near) {
  const r = rng(seed), g = new Leafy(), H = 8.2 + r() * 2.2, bend = (r() - 0.5) * 1.6, tw = [0.5, 0.05]
  const seg = near ? 7 : 1, sides = near ? 7 : 3
  const at = (t) => [bend * t * t, H * t, bend * 0.4 * t]
  for (let i = 0; i < seg; i++) for (let k = 0; k < sides; k++) {
    const t0 = i / seg, t1 = (i + 1) / seg, a = (k / sides) * 6.283, b = ((k + 1) / sides) * 6.283, p0 = at(t0), p1 = at(t1)
    const r0 = 0.27 - 0.06 * t0 + (i === 0 ? 0.08 : 0), r1 = 0.27 - 0.06 * t1 + (near ? 0.045 : 0), c = i % 2 ? [0.30, 0.21, 0.13] : [0.36, 0.255, 0.16]
    const P = (p, a2, q, y) => [p[0] + Math.cos(a2) * q, y, p[2] + Math.sin(a2) * q], N = (a2) => [Math.cos(a2), 0, Math.sin(a2)]
    g.quad([P(p0, b, r0, p0[1] - (i ? 0 : 1)), P(p0, a, r0, p0[1] - (i ? 0 : 1)), P(p1, a, r1, p1[1]), P(p1, b, r1, p1[1])], [N(b), N(a), N(a), N(b)], [tw, tw, tw, tw], c)
  }
  const top = at(1), n = near ? 26 : 9, S = near ? 5 : 2
  for (let i = 0; i < n; i++) {
    const a = i * 2.399 + r() * 0.3, age = i / n // 0 = young and upright, 1 = old and hanging
    const L = 3.5 + r() * 0.9, up = 1.25 - age * 1.75, w = near ? 0.62 : 0.86, g0 = 0.8 + r() * 0.35
    const col = age > 0.86 ? [0.62 * g0, 0.46 * g0, 0.26 * g0] : [0.50 * g0 * (1 - age * 0.2), 0.60 * g0 * (1 - age * 0.28), 0.36 * g0 * (1 - age * 0.3)]
    let x = 0, y = 0, ang = up
    const pts = [[0, 0]]
    for (let k = 0; k < S; k++) { x += Math.cos(ang) * (L / S); y += Math.sin(ang) * (L / S); pts.push([x, y]); ang -= (1.55 / S) * (0.75 + 0.35 * age) }
    const ca = Math.cos(a), sa = Math.sin(a)
    const P = (k, s, drop) => [top[0] + ca * pts[k][0] - sa * s * w, top[1] + pts[k][1] - drop, top[2] + sa * pts[k][0] + ca * s * w]
    for (let k = 0; k < S; k++) for (const s of near ? [-1, 1] : [0]) {
      const u0 = k / S, u1 = (k + 1) / S, V = (s2) => 1 - (80 + s2 * 78) / 512, nn = [ca * 0.35, 0.9, sa * 0.35], N = [nn, nn, nn, nn]
      if (near) g.quad([P(k, 0, 0), P(k + 1, 0, 0), P(k + 1, s, 0.16), P(k, s, 0.16)], N, [[u0, V(0)], [u1, V(0)], [u1, V(s)], [u0, V(s)]], col)
      else g.quad([P(k, -1, 0.1), P(k + 1, -1, 0.1), P(k + 1, 1, 0.1), P(k, 1, 0.1)], N, [[u0, V(-1)], [u1, V(-1)], [u1, V(1)], [u0, V(1)]], [col[0] * 1.15, col[1] * 1.12, col[2] * 1.1])
    }
  }
  if (near) for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + r(), d = 0.55, x = top[0] + Math.cos(a) * d, z = top[2] + Math.sin(a) * d, y = top[1] - 0.75, c = [0.62, 0.32, 0.10]
    for (let k = 0; k < 4; k++) { const b0 = k * 1.571, b1 = b0 + 1.571, q = 0.2; g.tri([[x + Math.cos(b0) * q, y, z + Math.sin(b0) * q], [x, y - 0.6, z], [x + Math.cos(b1) * q, y, z + Math.sin(b1) * q]], [[Math.cos(b0), 0, Math.sin(b0)], [0, -1, 0], [Math.cos(b1), 0, Math.sin(b1)]], [tw, tw, tw], c); g.tri([[x + Math.cos(b1) * q, y, z + Math.sin(b1) * q], [x, y + 0.35, z], [x + Math.cos(b0) * q, y, z + Math.sin(b0) * q]], [[Math.cos(b1), 0, Math.sin(b1)], [0, 1, 0], [Math.cos(b0), 0, Math.sin(b0)]], [tw, tw, tw], c) }
  }
  return g.geometry()
}
// crossed cards of reeds or barley
export function tuft(kind, h, w) {
  const g = new Leafy(), u = kind === 'reed' ? [0.02, 0.48] : [0.52, 0.99], v = [1 - 424 / 512, 1 - 170 / 512]
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI, c = (Math.cos(a) * w) / 2, s = (Math.sin(a) * w) / 2, N = [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]
    g.quad([[-c, 0, -s], [c, 0, s], [c, h, s], [-c, h, -s]], N, [[u[0], v[0]], [u[1], v[0]], [u[1], v[1]], [u[0], v[1]]], kind === 'reed' ? [0.62, 0.70, 0.42] : [0.82, 0.78, 0.62])
  }
  return g.geometry()
}

export function City() {
  const d = useMemo(layOut, [])
  const kinds = useMemo(() => Array.from({ length: 7 }, (_, i) => house(11 + i * 17)), [])
  const trees = useMemo(() => Array.from({ length: 4 }, (_, i) => ({ near: palm(5 + i * 9, true), far: palm(5 + i * 9, false) })), [])
  const palms = useMemo(() => { const r = rng(9); return d.palms.map(([x, y, z, s]) => { const g = 0.82 + r() * 0.32; return [x, y, z, s, s * (0.88 + r() * 0.3), s, r() * 6.28, [g, g, g * 0.95], Math.floor(r() * 4)] }) }, [d])
  // reeds where the bank is natural
  const reeds = useMemo(() => {
    const r = rng(71), out = []
    for (let i = 0; i < (LITE ? 700 : 2400); i++) {
      const z = r() < 0.5 ? -760 - r() * 1700 : 1130 + r() * 900, side = r() < 0.5 ? -1 : 1
      if (noise(z * 0.03, side * 7) < 0.42) continue
      // step towards the bank from the land side
      let x = null
      for (let q = -900 + (side > 0 ? 2400 : 0), k = 0; k < 500; k++, q -= side * 4) if (riverEdge(q, z) < 5) { x = q; break }
      if (x === null) continue
      x += side * -1 * r() * 7
      const y = heightAt(x, z)
      if (y < -4.6) continue
      out.push([x, Math.max(y, -3.3) - 0.1, z + r() * 4, 0.8 + r() * 0.7, 0.75 + r() * 0.6, 0.8 + r() * 0.7, r() * 3, [0.85 + r() * 0.3, 0.9 + r() * 0.2, 0.8], 0])
    }
    return out
  }, [])
  const reedKinds = useMemo(() => [{ near: tuft('reed', 3.2, 2.8), far: tuft('reed', 3.2, 2.8) }], [])
  if (typeof window !== 'undefined') window.__city = { houses: d.houses.length, palms: palms.length, reeds: reeds.length }
  return (
    <group>
      <Many kinds={kinds} items={d.houses} material={mud} near={LITE ? 190 : 360} />
      <Many kinds={trees} items={palms} material={plantMaterial} near={LITE ? 70 : 170} cast={!LITE} radius={12} />
      <Many kinds={reedKinds} items={reeds} material={plantMaterial} cast={false} near={90} max={900} radius={4} />
    </group>
  )
}
