// Athens c. 430 BC as plain functions and numbers: the land, the hills, the
// streets, the walls, and where each building stands.
// Metres; x = true east, z = true south, y = height above the sea.
// Origin: the centre of the Parthenon (37.97154 N, 23.72665 E).
// The land is the EU-DEM elevation model (Copernicus), read on a 50 to 100 m
// grid; the Acropolis rock, the Areopagus and the Pnyx are shaped by hand on
// top of it, because the model rounds them off. Buildings: positions from the
// published plans, checked against the coordinates of the ruins.
import dem from '../img/dem.json'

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
export const track = (keys) => (x) => {
  if (x <= keys[0][0]) return keys[0][1]
  for (let i = 0; i < keys.length - 1; i++) if (x <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], (x - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))
  return keys[keys.length - 1][1]
}

const COARSE = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
const FORCED = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('q') : null
export const LITE = FORCED === 'low' || (COARSE && FORCED !== 'high')
export const WATER_Y = 0
const DEG = Math.PI / 180

// ---------- frames: a building's own axes ----------
// a = degrees its long axis is turned, clockwise from east. Local x runs along
// it, local z to its right (south for a = 0).
export const frame = (x, z, a, y = 0) => ({ x, z, y, a, c: Math.cos(a * DEG), s: Math.sin(a * DEG) })
export const toWorld = (f, lx, lz) => [f.x + lx * f.c - lz * f.s, f.z + lx * f.s + lz * f.c]
export const toLocal = (f, x, z) => { const dx = x - f.x, dz = z - f.z; return [dx * f.c + dz * f.s, -dx * f.s + dz * f.c] }

// ---------- distances ----------
export function segDist(pts, x, z) {
  let d = 1e18
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], ax = p[0], az = p[1], bx = q[0], bz = q[1]
    // too far away to matter: skip the exact sum
    const ex = x < ax && x < bx ? (ax < bx ? ax : bx) - x : x > ax && x > bx ? x - (ax > bx ? ax : bx) : 0
    const ez = z < az && z < bz ? (az < bz ? az : bz) - z : z > az && z > bz ? z - (az > bz ? az : bz) : 0
    if (ex * ex + ez * ez >= d) continue
    const vx = bx - ax, vz = bz - az
    let t = ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const ux = x - ax - vx * t, uz = z - az - vz * t, e = ux * ux + uz * uz
    if (e < d) d = e
  }
  return Math.sqrt(d)
}
const boxes = new WeakMap()
export function inside(poly, x, z) {
  let k = boxes.get(poly)
  if (!k) { k = [1e9, 1e9, -1e9, -1e9]; for (const [a, b] of poly) { k[0] = Math.min(k[0], a); k[1] = Math.min(k[1], b); k[2] = Math.max(k[2], a); k[3] = Math.max(k[3], b) } boxes.set(poly, k) }
  if (x < k[0] || x > k[2] || z < k[1] || z > k[3]) return false
  let r = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const p = poly[i], q = poly[j]
    if (p[1] > z !== q[1] > z && x < ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]) + p[0]) r = !r
  }
  return r
}
const closed = (p) => [...p, p[0]]

// ---------- the raw land ----------
const cub = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
function sample(g, x, z) {
  const lon = 23.72665 + x / 87830, lat = 37.97154 - z / 110995
  const u = clamp((lon - g.lon) / g.dlon, 0, g.c - 1.001), v = clamp((lat - g.lat) / g.dlat, 0, g.r - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, h = v - j
  const at = (r, c) => g.v[clamp(r, 0, g.r - 1) * g.c + clamp(c, 0, g.c - 1)]
  const row = (r) => cub(at(r, i - 1), at(r, i), at(r, i + 1), at(r, i + 2), f)
  return cub(row(j - 1), row(j), row(j + 1), row(j + 2), h)
}
const rect = (g) => { const x0 = (g.lon - 23.72665) * 87830, x1 = x0 + (g.c - 1) * g.dlon * 87830, z1 = (37.97154 - g.lat) * 110995, z0 = z1 - (g.r - 1) * g.dlat * 110995; return [x0, z0, x1, z1] }
const RF = rect(dem.fine), RD = rect(dem.detail)
const within = (r, x, z) => Math.min(x - r[0], r[2] - x, z - r[1], r[3] - z)
export const CORE = RF
function rawLand(x, z) {
  const wf = smoothstep(0, 260, within(RF, x, z)), wd = smoothstep(0, 90, within(RD, x, z))
  let h = 0
  if (wf < 1) { const f = sample(dem.far, x, z); h = f < 6 ? lerp(-14, f, smoothstep(-1, 6, f)) : f }
  if (wf > 0) { let f = sample(dem.fine, x, z); if (wd > 0) f = lerp(f, sample(dem.detail, x, z), wd); h = lerp(h, f, wf) }
  return h
}

// ---------- the Acropolis ----------
// From the site plan: 1.74 px per metre, turned 6.3 degrees to true north.
const S = (px, py) => { const dx = (px - 639.5) / 1.74, dz = (py - 366) / 1.74, c = Math.cos(6.3 * DEG), s = Math.sin(6.3 * DEG); return [dx * c - dz * s, dx * s + dz * c] }
export const CIRCUIT = [[411, 285], [468, 243], [520, 235], [575, 219], [596, 232], [624, 220], [663, 212], [697, 235], [716, 246], [765, 243], [792, 265], [841, 267], [908, 375], [700, 430], [611, 451], [487, 425], [418, 407], [413, 388], [398, 372], [392, 340], [388, 318], [392, 300]].map(([a, b]) => S(a, b))
const RIM = closed(CIRCUIT)
export const ACRO_BOX = [-190, -120, 190, 100]
const TOPS = [[15, -30, 156, 26], [0, 0, 155.6, 42], [0, 46, 152.4, 22], [120, 10, 151.4, 40], [60, 32, 153, 26], [-20, -64, 151.6, 22], [40, -70, 151.2, 24], [80, -50, 151.6, 26], [-62, -30, 150.2, 22], [-85, -42, 147.4, 18], [-95, 8, 149.6, 20], [-75, 25, 150.4, 18], [-112, -22, 146.4, 14], [-104, -66, 143.8, 18], [-70, -72, 147, 18], [-50, 10, 152.8, 18], [-140, -8, 143, 12]]
function plateau(x, z) {
  let s = 0, w = 0
  for (const [px, pz, h, r] of TOPS) { const k = 1 / (0.02 + ((x - px) ** 2 + (z - pz) ** 2) / (r * r)) ** 1.6; s += h * k; w += k }
  return s / w + (noise(x * 0.07, z * 0.07) - 0.5) * 1.1 + (noise(x * 0.31, z * 0.31) - 0.5) * 0.35
}
// height of the ground at the foot of the cliffs, by direction (degrees, 0 east, 90 south)
const FOOT = track([[-180, 131], [-165, 127], [-140, 119], [-100, 118], [-60, 121], [-20, 120], [0, 119], [40, 114], [75, 115], [100, 117], [130, 118], [155, 125], [172, 131], [180, 131]])
const WALLED = track([[-180, 0], [-160, 5], [-140, 6], [-90, 5], [-40, 7], [0, 10], [40, 14], [80, 16], [120, 13], [150, 9], [170, 3], [180, 0]]) // how much of the drop is masonry
export const WALLED_AT = (x, z) => WALLED(Math.atan2(z, x + 5) / DEG)
export const acroIn = (x, z) => x > ACRO_BOX[0] && x < ACRO_BOX[2] && z > ACRO_BOX[1] && z < ACRO_BOX[3] && inside(CIRCUIT, x, z)

// The ramp up to the gate and its approach from the west
export const onRock = (px, py, a = -7, y = 0) => { const [x, z] = S(px, py); return frame(x, z, a, y) }
export const RAMP = { pts: [[-262, 12], [-224, 1], [-186, -7.6], [-138.4, -18.6]], y: track([[0, 119], [40, 124.5], [79, 132.5], [122, 143.35]]), w: 10.5 }

// ---------- flattened building ground ----------
// [frame, half length, half width, height, softness]
const K = 2.1 // px per metre on the Agora plan
const A = (px, py) => [-462 + (px - 165) / K, -446 + (py - 255) / K]
const at = (px, py, a) => { const [x, z] = A(px, py); return frame(x, z, a) }
export const PARTHENON = frame(0, 0, -13, 155.4)
export const PROPYLAIA = frame(...S(417, 353), -13, 143.4)
export const HEPHAISTEION = { ...at(165, 255, 14), y: 67.6 }
export const THOLOS = { ...at(261, 435, 0), y: 57.6 }
export const BOULEUTERION = { ...at(288, 364, 10), y: 57.2 }
export const BASILEIOS = { ...at(343, 124, 20), y: 53.4 }
export const ZEUSSITE = { ...at(314, 199, 12), y: 54.6 }
export const POIKILE = { ...at(437, 72, 20), y: 52.9 }
export const TWELVE = { ...at(426, 190, 10), y: 54.0 }
export const STRATEGEION = { ...at(199, 498, 43), y: 61.0 }
export const AIAKEION = { ...at(358, 585, -4), y: 61.6 }
export const FOUNTAIN = { ...at(615, 652, 16), y: 68.0 }
export const HERMS = at(330, 78, 38)
export const TYRANTS = at(470, 330, 60)
export const SIMON = { ...at(252, 486, 34), y: 59.4 }
export const PNYX = { x: -612, z: -46, a: 118, y: 95.5 } // the speaker's place; the people sit up the slope
export const THEATRE = frame(100, 128, 0, 91.5)
export const ODEION = frame(...S(968, 509), 45 + 6.3, 95.5)
export const STOA_D = frame(108, 176, 6, 88)
export const DIPYLON = frame(-690, -790, -48, 45.4)
export const KERAMEIKOS = frame(-621, -781, 49, 48.4)
// houses and workshops in the hollow between the Areopagus and the Pnyx
const Q = (x, z, a) => { const f = frame(x, z, a); f.y = Math.round((rawLand(x, z) - 0.6) * 10) / 10; return f }
export const HOUSE = Q(-444.2, -114, 69), SCULPTOR = Q(-465.6, -105.6, 249), FOUNDRY = Q(-471.4, -193.6, 72), TAVERN = Q(-494.6, -186.2, 252)
const PADS = [
  [HEPHAISTEION, 26, 22, 67.6, 26], [THOLOS, 13, 13, 57.6, 10], [BOULEUTERION, 15, 15, 57.2, 9], [BASILEIOS, 7, 12, 53.4, 8], [ZEUSSITE, 12, 26, 54.6, 8], [POIKILE, 26, 10, 52.9, 9], [TWELVE, 9, 9, 54, 9],
  [STRATEGEION, 14, 12, 61, 8], [AIAKEION, 19, 16, 61.6, 10], [FOUNTAIN, 13, 7, 68, 8], [SIMON, 7, 8, 59.4, 6], [ODEION, 37, 34, 95.5, 14], [STOA_D, 40, 8, 88, 10], [DIPYLON, 24, 26, 45.4, 16], [KERAMEIKOS, 17.5, 15, 48.4, 12], [HOUSE, 11, 9.4, HOUSE.y, 9], [SCULPTOR, 10, 9, SCULPTOR.y, 9], [FOUNDRY, 10, 9, FOUNDRY.y, 9], [TAVERN, 8, 8, TAVERN.y, 8],
]

// ---------- streets, from the public-domain map of Athens c. 430 BC ----------
const M = (px, py) => [(px - 621) * 3.33, (py - 561) * 3.33]
export const PANATHENAIC = [[-1010, -1010], M(410, 306), [-566, -690], [-480, -625], A(283, 20), A(490, 228), A(690, 575), A(753, 685), [-166, -170], [-196, -108], [-240, -52], [-262, 12]]
const road = (w, ...p) => ({ w, pts: p.map(([a, b]) => M(a, b)) })
export const STREETS = [
  { w: 9, pts: PANATHENAIC },
  { w: 4.2, pts: [A(262, 520), [-452, -300], [-497, -232], [-470, -150], [-440, -70], [-425, 20], [-400, 110], [-350, 168]] }, // from the Agora between the hills
  { w: 4.5, pts: [M(264, 690), M(330, 660), M(400, 612), M(450, 610), M(520, 606), M(545, 590), [-262, 12]] },
  { w: 4.5, pts: [M(520, 606), [-180, 150], [-60, 205], [60, 214], [170, 196], [262, 120], [280, 30], [262, -70], [200, -150], [90, -190], [-60, -196], [-166, -170]] }, // round the Acropolis: the street of the tripods on the east
  road(4, [664, 228], [650, 330], [640, 376], [630, 440], [618, 500]),
  road(4, [432, 296], [500, 330], [590, 310], [664, 246]),
  road(4.5, [800, 425], [700, 430], [640, 405], [560, 400], [520, 396]),
  road(4, [800, 440], [720, 520], [706, 560]),
  road(4, [690, 722], [705, 650], [715, 600], [706, 580]),
  road(3.6, [456, 650], [500, 640], [560, 625], [600, 622]),
  road(3.6, [328, 440], [400, 405], [470, 365]),
  road(3.4, [349, 458], [410, 470], [455, 478], [478, 476]),
  road(3.4, [620, 400], [625, 440], [612, 498]),
  road(3.4, [700, 330], [690, 430], [712, 520]),
  road(3.4, [600, 626], [590, 660], [573, 712]),
  road(3.4, [650, 625], [642, 690]),
  road(3.4, [520, 612], [508, 690]),
  road(3.2, [560, 400], [575, 340], [590, 310]),
  road(3.2, [700, 430], [750, 400], [800, 385]),
  road(3.2, [560, 500], [570, 450], [560, 400]),
  road(3.2, [470, 365], [455, 410], [440, 470]),
  road(3.2, [420, 520], [455, 540], [478, 530]),
  road(3.2, [640, 376], [700, 360], [760, 310]),
  road(3.2, [720, 590], [760, 600], [800, 590]),
]
const BOXES = STREETS.map((s) => { const xs = s.pts.map((p) => p[0]), zs = s.pts.map((p) => p[1]); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] })
export function streetEdge(x, z) {
  let d = 200
  STREETS.forEach((s, i) => { const b = BOXES[i]; if (x > b[0] - d && x < b[2] + d && z > b[1] - d && z < b[3] + d) d = Math.min(d, segDist(s.pts, x, z) - s.w / 2) })
  return d
}
export const ERIDANOS = [M(1040, 188), M(960, 258), M(765, 288), M(735, 335), M(683, 343), M(655, 376), M(570, 368), M(480, 357), [-566, -648], [-640, -716], [-720, -800], M(366, 299), M(264, 322), [-1700, -760]]
export const ILISSOS = [[1900, -430], M(1062, 590), M(970, 630), M(940, 652), M(880, 638), M(865, 655), M(828, 682), M(797, 710), M(725, 736), M(690, 762), M(640, 788), [-200, 1000], [-700, 1500]]

// ---------- the city wall ----------
export const CITYWALL = [M(410, 306), M(432, 291), M(447, 285), M(500, 278), M(504, 243), M(553, 241), M(615, 224), M(664, 233), M(684, 236), M(716, 250), M(754, 297), M(803, 354), M(812, 384), M(806, 410), M(796, 438), M(795, 455), M(808, 484), M(819, 556), M(811, 588), M(833, 625), M(833, 653), M(806, 661), M(771, 700), M(733, 711), M(715, 703), M(693, 728), M(668, 705), M(645, 720), M(612, 718), M(573, 712), M(523, 695), M(500, 700), M(496, 715), M(475, 711)]
export const WESTWALL = [M(410, 306), M(384, 342), M(346, 380), M(328, 440), M(349, 458)]
export const LONGNORTH = [M(349, 458), M(337, 516), M(287, 555), [-1300, 260], [-2300, 1050], [-5200, 3150]]
export const LONGSOUTH = [M(475, 711), M(379, 758), M(377, 735), M(331, 705), [-1240, 640], [-2230, 1190], [-5110, 3290]]
// inside the walls (the space between the Long Walls belongs to the city too)
export const CITY = [...CITYWALL, M(379, 758), M(377, 735), M(331, 705), [-1240, 640], [-1300, 260], M(287, 555), M(337, 516), M(349, 458), M(328, 440), M(346, 380), M(384, 342)]
export const GATES = [{ at: M(664, 233), name: 'Acharnian Gate' }, { at: M(802, 424), name: 'Gate of Diochares' }, { at: M(693, 727), name: 'Itonian Gate' }, { at: M(819, 540), name: 'Gate of Aigeus' }]

// ---------- the shaped land ----------
const bump = (x, z, cx, cz, a, ra, rb) => { const c = Math.cos(a * DEG), s = Math.sin(a * DEG), dx = x - cx, dz = z - cz, u = (dx * c + dz * s) / ra, v = (-dx * s + dz * c) / rb; return u * u + v * v }
export const AREOPAGUS = { x: -262, z: -92, a: 22, y: 114 }
// The square itself lay five to eight metres below today's town: levels from the excavated buildings.
const FLAT = [A(285, 60), A(470, 10), A(560, 90), A(760, 470), A(790, 690), A(600, 700), A(330, 650), A(235, 560), A(228, 420), A(262, 330), A(288, 200)], FLATR = closed(FLAT)
const LEVELS = [[-377, -508, 53.3], [-332, -533, 52.8], [-391, -473, 54.5], [-338, -477, 53.9], [-403, -394, 57.1], [-416, -360, 57.5], [-370, -289, 61.5], [-248, -257, 67.8], [-300, -385, 57.6], [-262, -330, 61.2], [-222, -400, 59.4], [-262, -480, 55.4], [-176, -330, 65], [-190, -270, 69], [-320, -320, 60.4]]
function square(x, z) { let s = 0, w = 0; for (const [a, b, h] of LEVELS) { const k = 1 / (1 + ((x - a) ** 2 + (z - b) ** 2) / 500) ** 1.5; s += h * k; w += k } return s / w + (noise(x * 0.09, z * 0.09) - 0.5) * 0.35 }
function landAt(x, z) {
  let h = rawLand(x, z)
  const r = Math.hypot(x, z)
  if (r < 1500) {
    // small folds the model is too coarse to know
    const e = smoothstep(1500, 1200, r)
    h += ((noise(x * 0.018, z * 0.018) - 0.5) * 2.4 + (noise(x * 0.07, z * 0.07) - 0.5) * 0.7) * e
    // the Areopagus: a bare hump of limestone, steep to the north and east
    const q = bump(x, z, AREOPAGUS.x, AREOPAGUS.z, AREOPAGUS.a, 74, 34)
    if (q < 5) { const k = Math.exp(-q * 1.15), crag = smoothstep(1.05, 0.55, q + (noise(x * 0.09, z * 0.09) - 0.5) * 0.5); h = Math.max(h, lerp(h, 105.5, k)) + crag * (6.2 + 2.2 * (noise(x * 0.16, z * 0.16) - 0.5)) }
    // the Pnyx: an even slope facing the speaker (see PNYX)
    const c = Math.cos(PNYX.a * DEG), s = Math.sin(PNYX.a * DEG), u = (x - PNYX.x) * c + (z - PNYX.z) * s, v = -(x - PNYX.x) * s + (z - PNYX.z) * c
    const w = smoothstep(86, 40, Math.abs(v)) * smoothstep(-52, -8, u) * smoothstep(100, 52, u)
    if (w > 0) h = lerp(h, PNYX.y + Math.max(0, u) * 0.155 + v * v * 0.0008, w)
    // the sanctuary of Dionysos and the Odeion: today's surface lies higher than the ancient ground
    { const d = inside(SOUTH, x, z) ? 0 : segDist(SOUTHR, x, z); if (d < 90) h = lerp(southLevel(x, z), h, smoothstep(0, 90, d)) }
    // the hollow of the theatre under the south-east cliff
    const [tx, tz] = [x - THEATRE.x, z - THEATRE.z], td = Math.hypot(tx, tz * 0.95)
    if (td < 120 && z < THEATRE.z + 40) {
      const bowl = THEATRE.y + Math.max(0, td - 15) * 0.43 * smoothstep(24, -26, tz)
      h = lerp(h, tz > 8 ? THEATRE.y : bowl, smoothstep(96, 60, td) * smoothstep(36, 16, tz))
    }
  }
  if (x > -560 && x < -90 && z > -640 && z < -110) { const d = inside(FLAT, x, z) ? 0 : segDist(FLATR, x, z); if (d < 80) h = lerp(square(x, z), h, smoothstep(0, 80, d)) }
  for (const [f, hx, hz, y, soft] of PADS) {
    const dx = x - f.x, dz = z - f.z
    if (Math.abs(dx) + Math.abs(dz) > (hx + hz + soft) * 1.5) continue
    const [lx, lz] = toLocal(f, x, z), d = Math.max(Math.abs(lx) - hx, Math.abs(lz) - hz)
    if (d < soft) h = lerp(y, h, smoothstep(0, soft, d))
  }
  return h
}
function acropolis(x, z, h) {
  const d = segDist(RIM, x, z), isIn = inside(CIRCUIT, x, z)
  if (isIn) return plateau(x, z)
  if (d > 100) return h
  const a = Math.atan2(z - 0, x + 5) / DEG, foot = FOOT(a) + (noise(x * 0.05, z * 0.05) - 0.5) * 4
  const slope = lerp(foot, h, smoothstep(0, 1, d / 100) * 0.35 + 0.65 * smoothstep(20, 100, d))
  // the rock face between the slope and the wall
  const rag = 3 + 7 * noise(x * 0.06 + 7, z * 0.06), top = plateau(x, z) - WALLED(a) - 1.5
  const cliff = lerp(top, slope, smoothstep(0, rag, d) ** 0.7)
  const step = (noise(x * 0.22, z * 0.22) - 0.5) * 2.6 * smoothstep(0, 2, d) * smoothstep(16, 4, d)
  // the hollow of the theatre and the floor of the Odeion are cut into this slope
  let keep = 0
  if (x > -10 && z > 20) { const [ox, oz] = toLocal(ODEION, x, z), od = Math.max(Math.abs(ox) - 38, Math.abs(oz) - 36); keep = Math.max(smoothstep(28, 66, d) * smoothstep(-10, 30, x), smoothstep(70, 46, Math.hypot(x - THEATRE.x, z - THEATRE.z)), smoothstep(14, 0, od)); keep = Math.max(keep, inside(SOUTH, x, z) ? 1 : smoothstep(40, 0, segDist(SOUTHR, x, z))) }
  return lerp(Math.max(cliff + step, slope), h, keep)
}
function ramp(x, z, h) {
  const P = RAMP.pts
  if (x < -310 || x > -134 || z < -70 || z > 62) return h
  let best = 1e9, s = 0, at = 0
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L), 0, 1), d = Math.hypot(x - lerp(ax, bx, t), z - lerp(az, bz, t))
    if (d < best) { best = d; at = s + t * L }
    s += L
  }
  return lerp(RAMP.y(at), h, smoothstep(RAMP.w - 4, RAMP.w + 34, best))
}
// level ground up to the Parthenon's steps, except on the south, where the rock falls away
function templeGround(x, z, h) {
  const [u, v] = toLocal(PARTHENON, x, z), d = Math.max(Math.abs(u) - 36.8, Math.abs(v) - 17.3)
  return d > 16 || v > 17 ? h : lerp(PARTHENON.y - 0.04, h, smoothstep(0, 16, d))
}
function gateGround(x, z, h) {
  const [u, v] = toLocal(PROPYLAIA, x, z), w = Math.abs(v)
  if (u < -14 || u > 36 || w > 24) return h
  const y = u < 13.6 ? PROPYLAIA.y - 0.08 : PROPYLAIA.y + 2.5, e = smoothstep(11.5, 22, w)
  return u < 13.6 ? lerp(y, h, Math.max(e, smoothstep(-12, -14, u))) : lerp(y, h, Math.max(e, smoothstep(15, 36, u)))
}

// The core is worked out once on a grid (and read back smoothly); far land directly.
const CELL_H = LITE ? 6 : 4, G = { x0: -1240, z0: -1160, n: LITE ? 414 : 620, m: LITE ? 387 : 580 }
let cache
function core() {
  if (cache) return cache
  cache = new Float32Array(G.n * G.m)
  for (let j = 0, p = 0; j < G.m; j++) for (let i = 0; i < G.n; i++) cache[p++] = landAt(G.x0 + i * CELL_H, G.z0 + j * CELL_H)
  return cache
}
const SOUTH = [[72, 122], [132, 64], [236, 56], [246, 204], [52, 206]], SOUTHR = closed(SOUTH), southLevel = (x, z) => 95.4 - (z - 102) * 0.1 + (noise(x * 0.05, z * 0.05) - 0.5) * 0.8
export const world = { now: false }
export function ancientHeight(x, z) {
  const u = (x - G.x0) / CELL_H, v = (z - G.z0) / CELL_H
  let h
  if (u >= 0 && v >= 0 && u < G.n - 1 && v < G.m - 1) {
    const c = core(), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, p = j * G.n + i
    h = lerp(lerp(c[p], c[p + 1], f), lerp(c[p + G.n], c[p + G.n + 1], f), g)
  } else h = landAt(x, z)
  if (x > -300 && x < 300 && z > -240 && z < 220) { h = acropolis(x, z, h); h = ramp(x, z, h); h = gateGround(x, z, h); h = templeGround(x, z, h) }
  return h
}
// Today the same rock and hills; the excavated Agora lies a few metres below the modern town.
export const todayHeight = (x, z) => ancientHeight(x, z)
export const heightAt = (x, z) => ancientHeight(x, z)

// ---------- what stops a walker ----------
const CELL = 24
const grids = { then: new Map(), now: new Map() }
let building = 'then', FR = null
export const currentFrame = () => FR
// Build in a building's own axes: everything drawn and every solid is turned with it.
export function inFrame(f, fn) {
  const was = FR
  FR = f
  try { return fn() } finally { FR = was }
}
export function buildNow(fn) {
  const was = world.now
  building = 'now'
  world.now = true
  try { return fn() } finally { building = 'then'; world.now = was }
}
const solids = () => (world.now ? grids.now : grids.then)
const gk = (i, j) => i * 65537 + j
export function addSolid(x0, z0, x1, z1, bottom, top, slope = null) {
  const f = FR, y = f ? f.y : 0
  const s = [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), bottom + y, top + y, slope && [slope[0], slope[1] + y, slope[2] + y], f]
  let b = [s[0], s[1], s[2], s[3]]
  if (f) { const c = [[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]].map(([a, d]) => toWorld(f, a, d)); b = [Math.min(...c.map((p) => p[0])), Math.min(...c.map((p) => p[1])), Math.max(...c.map((p) => p[0])), Math.max(...c.map((p) => p[1]))] }
  for (let i = Math.floor((b[0] - 0.4) / CELL); i <= Math.floor((b[2] + 0.4) / CELL); i++)
    for (let j = Math.floor((b[1] - 0.4) / CELL); j <= Math.floor((b[3] + 0.4) / CELL); j++) {
      const k = gk(i, j), a = grids[building].get(k)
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
const loc = (s, x, z) => (s[7] ? toLocal(s[7], x, z) : [x, z])
export function floorAt(x, z, y = 1e9) {
  let best = heightAt(x, z)
  const list = solids().get(gk(Math.floor(x / CELL), Math.floor(z / CELL)))
  if (list) for (const s of list) {
    const [u, v] = loc(s, x, z)
    if (u < s[0] || u > s[2] || v < s[1] || v > s[3]) continue
    const t = topOf(s, u, v)
    if (t <= y + STEP && t > best) best = t
  }
  return best
}
const BODY = 0.35
export function blocked(x, z, y) {
  const f = floorAt(x, z, y)
  if (f < WATER_Y + 0.3) return true
  if (y < 1e8 && (f < y - 2.2 || f > y + 1.6)) return true // no walking off a cliff or up one
  const list = solids().get(gk(Math.floor(x / CELL), Math.floor(z / CELL)))
  if (!list) return false
  for (const s of list) {
    const [u, v] = loc(s, x, z)
    if (u < s[0] - BODY || u > s[2] + BODY || v < s[1] - BODY || v > s[3] + BODY) continue
    if (topOf(s, u, v) > f + STEP && s[4] < f + 1.7) return true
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
  return A(480, 300)
}
export const groundAt = (x, z) => Math.max(heightAt(x, z), WATER_Y)

// Kept free of houses: public places, the hills' bare tops, sanctuaries.
export const AGORA = [A(270, 60), A(470, 20), A(560, 90), A(760, 470), A(790, 700), A(600, 700), A(380, 640), A(280, 600), A(230, 520), A(215, 400), A(80, 340), A(60, 180), A(230, 170)]
export function freeOfHouses(x, z, pad = 0) {
  if (inside(AGORA, x, z)) return true
  if (x > -300 && x < 300 && z > -240 && z < 220) { if (acroIn(x, z) || segDist(RIM, x, z) < 62 + pad) return true; if (segDist(RAMP.pts, x, z) < 34) return true }
  if (bump(x, z, AREOPAGUS.x, AREOPAGUS.z, AREOPAGUS.a, 96, 58) < 1) return true
  if (Math.hypot(x - PNYX.x - 10, z - PNYX.z - 20) < 105 + pad) return true
  if (Math.hypot(x - THEATRE.x, z - THEATRE.z + 10) < 96 + pad || Math.hypot(x - ODEION.x, z - ODEION.z) < 62 + pad) return true
  if (z > 120 && z < 214 && x > 30 && x < 190) return true
  if (Math.hypot(x + 478, z - 456) < 130) return true // the Hill of the Muses
  if (Math.hypot(x + 745, z + 180) < 80) return true // the Hill of the Nymphs
  if (Math.hypot(x - 590, z - 250) < 75) return true // the unfinished temple of Zeus
  for (const [f, hx, hz] of PADS) { const [lx, lz] = toLocal(f, x, z); if (Math.abs(lx) < hx + 7 + pad && Math.abs(lz) < hz + 7 + pad) return true }
  return false
}
