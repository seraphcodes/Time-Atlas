// Babylon c. 575 BC as plain functions and numbers: the land, the Euphrates,
// the walls, streets and buildings. Metres; x = Babylon "east", z = Babylon
// "south", y up. The city's own grid lies 15 degrees off true north, so
// everything here is square to the axes. Origin: the centre of the ziggurat.
// y = 0 is the excavators' zero (25.5 m above sea level). Positions come from
// the coordinates published in Pedersen 2021; see HISTORICAL_SOURCES.md.
export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function hash2(ix, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}
export function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z)
  let fx = x - ix, fz = z - iz
  fx = fx * fx * (3 - 2 * fx)
  fz = fz * fz * (3 - 2 * fz)
  return lerp(lerp(hash2(ix, iz), hash2(ix + 1, iz), fx), lerp(hash2(ix, iz + 1), hash2(ix + 1, iz + 1), fx), fz)
}
// a track through [x, value] points, straight between them
export const track = (keys) => (x) => {
  if (x <= keys[0][0]) return keys[0][1]
  for (let i = 0; i < keys.length - 1; i++) if (x <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], (x - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))
  return keys[keys.length - 1][1]
}

const COARSE = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
const FORCED = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('q') : null
export const LITE = FORCED === 'low' || (COARSE && FORCED !== 'high')

// ---------- water ----------
export const WATER_Y = -3
// Centre line of the Euphrates. It passed Tell Babil in the north, the west side
// of the citadel, and the bridge west of the ziggurat precinct.
export const RIVER = [
  [2300, -7500], [1500, -5600], [960, -3900], [690, -2900], [430, -2200], [70, -1500], [-125, -1080], [-165, -733],
  [-200, -250], [-238, 205], [-262, 700], [-300, 1200], [-170, 2100], [260, 3300], [-200, 5200], [-900, 8000],
]
export const riverHalf = track([[-3500, 95], [-1300, 78], [-700, 66], [900, 64], [2200, 90]])
function segDist(pts, x, z) {
  let best = 1e18
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1)
    const ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez
    if (d < best) best = d
  }
  return Math.sqrt(best)
}
// negative in the river, positive on land, metres from the edge
export const riverEdge = (x, z) => segDist(RIVER, x, z) - riverHalf(z)

// Inner city: 1.8 km north to south, 2.7 km across. The walls and the moat.
export const CITY = { x0: -1300, x1: 1400, z0: -717, z1: 1083 }
export const MOAT = { gap: 44, w: 76 }
// Farm canals (a pattern typical of the region; their exact lines are ours).
export const CANALS = [
  { pts: [[1700, -4200], [2350, -2400], [2700, -300], [2600, 1700], [2100, 4200]], w: 13 },
  { pts: [[840, -2450], [1350, -1900], [1900, -1500], [2550, -1300]], w: 9 },
  { pts: [[-60, -1700], [-900, -1500], [-1900, -900], [-2300, 400], [-2100, 2400]], w: 12 },
  { pts: [[1520, 300], [2000, 420], [2650, 500]], w: 8 },
  { pts: [[-1450, 700], [-1900, 900], [-2250, 1000]], w: 8 },
]
export const canalEdge = (x, z) => {
  let d = 1e9
  for (const c of CANALS) d = Math.min(d, segDist(c.pts, x, z) - c.w / 2)
  return d
}
// Moat: a ring outside the inner walls, open to the river on both sides and
// interrupted by the citadel terraces north of the palace.
export function moatEdge(x, z) {
  const { x0, x1, z0, z1 } = CITY
  const out = Math.max(x0 - x, x - x1, z0 - z, z - z1)
  if (x > -90 && x < 690 && z < 0) return 1e9
  return Math.abs(out - MOAT.gap - MOAT.w / 2) - MOAT.w / 2
}
// The Libil-hegalla, a narrow brick canal south of the palace (2.6 to 2.9 m wide).
export const HEGALLA = { z: -503, w: 2.8, x0: -110, x1: 1400 }

// Outer wall of Nebuchadnezzar: from the river at the Summer Palace, round the
// east, back to the river in the south; 7.5 km (line simplified).
export const OUTER = [[735, -3040], [1000, -3060], [3180, -640], [3130, -520], [330, 2560], [60, 2600]]

// ---------- the Processional Way ----------
// It climbs from the North Gate to the Ishtar Gate and falls to the ziggurat.
export const WAY = { x: 337, half: 10, zN: -940, zS: 190 }
export const wayY = track([[-1160, 3], [-947, 7.5], [-742, 14.6], [-690, 15], [-640, 13.6], [-600, 12.9], [-524, 10.2], [-470, 9], [-300, 4.6], [-230, 3.1], [205, 2.6], [400, 3], [1083, 3]])
export const EWAY = { z: 212, half: 9, x0: -301, x1: 347 } // from the corner to the bridge
export const BRIDGE = { z: 212, x0: -301, x1: -175, w: 5, y: 3.4 }

export const STREETS = [
  { name: 'Processional Way south', pts: [[337, 212], [372, 290], [372, 1083]], w: 14 },
  { name: 'Marduk Gate street', pts: [[560, -210], [760, -230], [1400, -230]], w: 9 },
  { name: 'Zababa Gate street', pts: [[372, 500], [1400, 500]], w: 9 },
  { name: 'cross street', pts: [[740, -700], [740, 1070]], w: 7 },
  { name: 'cross street', pts: [[1070, -700], [1070, 1070]], w: 7 },
  { name: 'cross street', pts: [[372, 130], [1400, 130]], w: 7 },
  { name: 'cross street', pts: [[372, 820], [1400, 820]], w: 6 },
  { name: 'west street', pts: [[-301, 212], [-1300, 212]], w: 10 },
  { name: 'west street', pts: [[-720, -700], [-720, 1070]], w: 8 },
  { name: 'west street', pts: [[-1300, -300], [-300, -300]], w: 6 },
  { name: 'west street', pts: [[-1300, 660], [-360, 660]], w: 6 },
  { name: 'road north', pts: [[337, -940], [400, -1300], [900, -2100], [1100, -2700]], w: 9 },
  { name: 'road east', pts: [[1520, -230], [2200, -420], [3000, -560]], w: 8 },
  { name: 'road south', pts: [[372, 1190], [430, 1700], [330, 2540]], w: 8 },
  { name: 'Processional Way', pts: [[337, -690], [337, 212]], w: 25 },
  { name: 'bridge street', pts: [[337, 212], [-170, 212]], w: 20 },
]
export function streetEdge(x, z) {
  let d = 1e9
  for (const s of STREETS) d = Math.min(d, segDist(s.pts, x, z) - s.w / 2)
  return d
}

// ---------- buildings (centres and sizes) ----------
export const GATE = { x: 337, front: [-742, -729], main: [-725, -692], south: -692 }
// The South Palace: a trapezoid. Its north front runs at 11 degrees to the wall.
export const PALACE = { x0: 22, x1: 322, zS: -522, zNE: -712, zNW: -648 }
export const palaceNorth = (x) => lerp(PALACE.zNW, PALACE.zNE, (x - PALACE.x0) / 300)
export const NPALACE = { x0: 40, x1: 316, z0: -960, z1: -752 }
export const EFORT = { x0: 358, x1: 640, z0: -960, z1: -752 }
export const WFORT = { x0: -84, x1: 8, z0: -884, z1: -584 }
export const PRECINCT = { x0: -88, x1: 324, z0: -230, z1: 194 }
export const ESAGILA = { x: -54, z: 317, w: 86, d: 79 }
export const TEMPLES = {
  ninmah: { x: 400, z: -655, w: 53, d: 35 },
  nabu: { x: 306, z: -300, w: 34, d: 32 },
  ishtar: { x: 437, z: -318, w: 37, d: 31 },
  ninurta: { x: 317, z: 748, w: 41, d: 43 },
  ishhara: { x: 139, z: 679, w: 45, d: 38 },
}
// Everyday Babylon: a piece of the Merkes quarter built in detail, with the
// wide open place found along "Zikkurratstrasse" used as a market.
export const MERKES = { x0: 368, x1: 560, z0: -286, z1: -96 }
export const QUAY = { x0: -172, x1: -96, z0: 232, z1: 420 }
export const POTTERS = { x0: 590, x1: 690, z0: -190, z1: -110 }
export const FARM = { x0: -560, x1: -340, z0: -1560, z1: -1330 }
export const SUMMER = { x: 850, z: -2850, w: 173, d: 153 }

// where the ordinary houses may not stand
export const KEEP = [
  [PALACE.x0 - 130, -990, 700, -496], [PRECINCT.x0 - 16, PRECINCT.z0 - 14, 360, PRECINCT.z1 + 40], [-112, 226, 110, 372],
  ...Object.values(TEMPLES).map((t) => [t.x - t.w / 2 - 7, t.z - t.d / 2 - 7, t.x + t.w / 2 + 7, t.z + t.d / 2 + 7]),
  [MERKES.x0 - 2, MERKES.z0 - 2, MERKES.x1 + 2, MERKES.z1 + 2], [QUAY.x0, QUAY.z0, QUAY.x1, QUAY.z1], [POTTERS.x0 - 3, POTTERS.z0 - 3, POTTERS.x1 + 3, POTTERS.z1 + 3],
]
export const inKeep = (x0, z0, x1, z1) => KEEP.some((k) => x1 > k[0] && x0 < k[2] && z1 > k[1] && z0 < k[3])

// ---------- the ground ----------
const mound = (x, z, mx, mz, r, h) => h * (1 - smoothstep(0.35, 1, Math.hypot(x - mx, z - mz) / r))
function landAt(x, z) {
  const inside = Math.max(CITY.x0 - x, x - CITY.x1, CITY.z0 - z, z - CITY.z1)
  // centuries of rebuilding had raised the inner city above the plain
  let h = lerp(3.2, 1.1, smoothstep(-60, 40, inside)) + (noise(x * 0.008, z * 0.008) - 0.5) * lerp(1.4, 0.7, smoothstep(0, 60, inside))
  h += mound(x, z, 520, -230, 330, 3.4) // Merkes stood higher than its neighbours
  h += mound(x, z, 850, -2850, 260, 7)
  const r = Math.hypot(x, z)
  if (r > 3800) h += (noise(x * 0.0009, z * 0.0009) - 0.4) * 5 * smoothstep(3800, 9000, r)
  return h
}
// The ground mesh is kept a little below paved streets and courts.
export const sunk = (x, z) => ((Math.abs(x - WAY.x) < 24 && z > -1170 && z < 226) || (x > PALACE.x0 - 4 && x < 640 && z > -962 && z < -520) ? 0.7 : 0)
// Which Babylon is on show: heights and solid things differ.
export const world = { now: false }
export const heightAt = (x, z) => (world.now ? todayHeight(x, z) : ancientHeight(x, z))
export function ancientHeight(x, z) {
  let h = landAt(x, z)
  // the Processional Way on its long ramp
  const dx = Math.abs(x - WAY.x)
  if (z < 232 && z > -1200 && dx < 90) h = lerp(wayY(z), h, smoothstep(12, 46, dx))
  // level ground: the precinct, the Merkes quarter, the potters, the quay
  for (const f of FLATS) {
    const d = Math.max(f[0] - x, x - f[2], f[1] - z, z - f[3])
    if (d < f[5]) h = lerp(f[4], h, smoothstep(0, f[5], d))
  }
  const cut = (edge, depth, bank) => {
    if (edge < bank) h = lerp(depth, h, smoothstep(-bank * 0.8, bank, edge))
  }
  cut(moatEdge(x, z), -7, 7)
  cut(riverEdge(x, z), -8, 15)
  return h
}
const FLATS = [
  [PRECINCT.x0 - 6, PRECINCT.z0 - 6, 326, 232, 2.6, 14],
  [-120, 200, 120, 372, 2.6, 14],
  [MERKES.x0, MERKES.z0, MERKES.x1, MERKES.z1, 6, 16],
  [POTTERS.x0, POTTERS.z0, POTTERS.x1, POTTERS.z1, 5, 14],
  [QUAY.x0 + 6, QUAY.z0 - 20, QUAY.x1, QUAY.z1, 2.4, 10],
  [-84, -884, 8, -584, 3, 10],
]

// ---------- the site today ----------
// Mounds, trenches and the river as they roughly are now. The big shapes and
// places are real; the exact contours are ours.
export const RIVER_NOW = [[-100, -7500], [180, -4500], [330, -3300], [150, -2300], [-260, -1400], [-440, -700], [-480, 0], [-420, 700], [-620, 1600], [-900, 3000], [-600, 5000], [-400, 8000]]
// paths and roads of the archaeological site (simplified)
export const ROADS_NOW = [
  [[470, -1025], [470, -760], [420, -500], [352, -290], [150, -70], [-70, -62]], [[470, -1025], [760, -1400], [1500, -2500]],
  [[-118, -536], [40, -470], [200, -440], [400, -470]], [[352, -290], [520, -180], [640, 60], [420, 420], [60, 560]],
]
export const roadNowEdge = (x, z) => Math.min(...ROADS_NOW.map((p) => segDist(p, x, z))) - 4
export const riverNowEdge = (x, z) => segDist(RIVER_NOW, x, z) - 44
export function todayHeight(x, z) {
  let h = 1.6 + (noise(x * 0.008, z * 0.008) - 0.5) * 1.6 + (noise(x * 0.04, z * 0.04) - 0.5) * 0.5
  const rough = 0.75 + 0.5 * noise(x * 0.022, z * 0.022)
  h += mound(x, z, 190, -690, 330, 7.5) * rough // Kasr, "the castle"
  h += mound(x, z, 510, -230, 270, 5.5) * rough // Merkes
  h += mound(x, z, 1130, -460, 210, 8) * rough // Homera
  h += mound(x, z, 0, 470, 270, 20) * rough // Amran ibn Ali, over Esagila
  h += mound(x, z, 850, -2850, 190, 19) * rough // Tell Babil
  h += mound(x, z, -118, -590, 150, 17) // the hill heaped up for the modern palace
  const { x0, x1, z0, z1 } = CITY
  const out = Math.abs(Math.max(x0 - x, x - x1, z0 - z, z - z1))
  if (x > 300) h += 5.2 * (1 - smoothstep(6, 26, out)) * (0.5 + noise(x * 0.03, z * 0.03))
  h += 3 * (1 - smoothstep(6, 30, segDist(OUTER, x, z))) * (0.45 + noise(x * 0.02, z * 0.02))
  // the palace and the gate stand on cleared ground
  const flat = (a, b, c, d, y, e) => { const q = Math.max(a - x, x - c, b - z, z - d); if (q < e) h = lerp(y, h, smoothstep(0, e, q)) }
  flat(PALACE.x0, -708, PALACE.x1, PALACE.zS, 9, 24)
  flat(326, -960, 348, -500, 9, 10)
  flat(308, -752, 366, -684, 3, 9)
  flat(330, -790, 344, -752, 3 + clamp((-752 - z) / 38, 0, 1) * 6, 4)
  flat(330, -684, 344, -646, 3 + clamp((z + 684) / 38, 0, 1) * 6, 4)
  for (const t of [TEMPLES.nabu, TEMPLES.ishtar, TEMPLES.ninmah]) flat(t.x - t.w / 2 - 8, t.z - t.d / 2 - 8, t.x + t.w / 2 + 8, t.z + t.d / 2 + 8, 6, 20)
  // Etemenanki: a square trench full of ground water round the mudbrick core
  const m = Math.max(Math.abs(x), Math.abs(z))
  h = lerp(1.6, h, smoothstep(60, 110, Math.hypot(x, z - 15)))
  if (m < 50) h = m < 31 ? 3.6 + noise(x * 0.12, z * 0.12) * 1.8 : lerp(-2.4, h, smoothstep(43, 50, m))
  if (m > 27 && m < 35) h = lerp(3.8, -2.4, smoothstep(28, 34, m))
  if (Math.abs(x) < 10 && z > 40 && z < 100) h = Math.min(h, lerp(-2.4, h, Math.max(smoothstep(6, 10, Math.abs(x)), smoothstep(92, 100, z))))
  const e = riverNowEdge(x, z)
  if (e < 16) h = lerp(-8, h, smoothstep(-13, 16, e))
  return h
}

// ---------- what you can stand on and bump into ----------
// Every wall, terrace and stair registers a box: [x0, z0, x1, z1, bottom, top,
// slope]. A walker steps up at most 0.9 m, so a wall stops you, a stair does
// not. slope = [axis, y at the low coordinate, y at the high coordinate].
const CELL = 20
const grids = { then: new Map(), now: new Map() }
let building = 'then'
// Run fn with everything it builds registered in today's set of solids.
export function buildNow(fn) {
  const was = world.now
  building = 'now'
  world.now = true
  try { return fn() } finally { building = 'then'; world.now = was }
}
const solids = () => (world.now ? grids.now : grids.then)
const gk = (i, j) => i * 65537 + j
export function addSolid(x0, z0, x1, z1, bottom, top, slope = null) {
  const s = [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), bottom, top, slope]
  for (let i = Math.floor(s[0] / CELL); i <= Math.floor(s[2] / CELL); i++)
    for (let j = Math.floor(s[1] / CELL); j <= Math.floor(s[3] / CELL); j++) {
      const k = gk(i, j)
      const a = grids[building].get(k)
      if (a) a.push(s)
      else grids[building].set(k, [s])
    }
}
const topOf = (s, x, z) => {
  if (!s[6]) return s[5]
  const [axis, a, b] = s[6]
  return axis === 'x' ? lerp(a, b, clamp((x - s[0]) / (s[2] - s[0]), 0, 1)) : lerp(a, b, clamp((z - s[1]) / (s[3] - s[1]), 0, 1))
}
const STEP = 0.9
// The floor under a walker who now stands at height y.
export function floorAt(x, z, y = 1e9) {
  let best = heightAt(x, z)
  const list = solids().get(gk(Math.floor(x / CELL), Math.floor(z / CELL)))
  if (list) for (const s of list) {
    if (x < s[0] || x > s[2] || z < s[1] || z > s[3]) continue
    const t = topOf(s, x, z)
    if (t <= y + STEP && t > best) best = t
  }
  return best
}
const BODY = 0.35
export function blocked(x, z, y) {
  if ((world.now ? riverNowEdge(x, z) : riverEdge(x, z)) < 1 && floorAt(x, z, y) < 1) return true
  if (heightAt(x, z) < WATER_Y + 0.6 && floorAt(x, z, y) < WATER_Y + 1) return true
  const f = floorAt(x, z, y)
  if (f < y - 2.2 && y < 1e8) return true // do not walk off an edge
  const list = solids().get(gk(Math.floor(x / CELL), Math.floor(z / CELL)))
  if (!list) return false
  for (const s of list) {
    if (x < s[0] - BODY || x > s[2] + BODY || z < s[1] - BODY || z > s[3] + BODY) continue
    if (topOf(s, x, z) > f + STEP && s[4] < f + 1.7) return true
  }
  return false
}
export function openSpot(x, z, y = 1e9) {
  const ok = (a, b) => !blocked(a, b, y < 1e8 ? y : heightAt(a, b))
  if (ok(x, z)) return [x, z]
  for (let r = 1.5; r < 140; r += r < 12 ? 1.5 : 5)
    for (let a = 0; a < 16; a++) {
      const px = x + Math.cos((a / 16) * Math.PI * 2) * r, pz = z + Math.sin((a / 16) * Math.PI * 2) * r
      if (ok(px, pz)) return [px, pz]
    }
  return [WAY.x, -300]
}
// for cameras: never below the water
export const groundAt = (x, z) => Math.max(heightAt(x, z), WATER_Y)
