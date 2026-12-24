// The theatre of Dionysos before it was built in stone: a hollow in the hill,
// wooden benches on a scaffold of beams, a flat dancing floor and a wooden
// stage building. Next to it the Odeion of Perikles, a forest of ninety posts
// under a pyramid roof.
import { useMemo } from 'react'
import { inFrame, shade } from './build'
import { LITE, ODEION, STOA_D, THEATRE, addSolid, frame, heightAt, rng, toWorld } from './plan'
import { PENTELIC2, POROS, colKind, columns, doric, pile, placeStatue, steps, triglyphs } from './greek'
import { MATS, shaft } from './materials'
import { stoneStatue, paintedStatue } from './figures'
import { Many } from './many'
import { Statues } from './Statues'
import { TILE, TILE2 } from './Agora'

const W1 = '#8A6238', W2 = '#7E5630', DARK = '#5C3F26'
export const T = { ...THEATRE }
// banks of benches: a straight one in the middle and two slanting ones, as the excavated rows and post-holes suggest
const BANKS = [[0, 0, 24], [-42, 1, 17], [42, -1, 17]]
export const ROWS = LITE ? 16 : 20, ROW0 = 15.5, TREAD = 0.82
export const benchFrame = (deg) => { const f = frame(T.x, T.z, T.a + deg, T.y); return f }
const rise = (i) => 0.12 + i * 0.36
export function benches() { // [x, y, z, facing] for spectators
  const out = []
  for (const [deg, , w] of BANKS) { const f = benchFrame(deg); for (let i = 0; i < ROWS; i++) { const hw = w / 2 + i * 0.30, n = Math.floor((hw * 2 - 1.0) / 0.62); for (let k = 0; k < n; k++) { const u = -hw + 0.5 + (k + 0.5) * 0.62; if (Math.abs(u) < 0.55) continue; const [x, z] = toWorld(f, u, -(ROW0 + i * TREAD)); out.push([x, T.y + rise(i) + 0.02, z, Math.atan2(T.x - x, T.z - z)]) } } }
  return out
}
function build() {
  const q = pile('lime', 'wood', 'plain', 'marble', 'tiles', 'plaster', 'cloth', 'paint', 'gold', 'plaster', 'bronze', 'sway', 'earth'), cols = [], st = {}, r = rng(17)
  const put = (name, mat, a) => { const k = name + mat; (st[k] ||= { name, material: { paint: paintedStatue, stone: stoneStatue }[mat], at: [], range: 260 }).at.push(a) }
  for (const [deg, , w] of BANKS) inFrame(benchFrame(deg), () => {
    for (let i = 0; i < ROWS; i++) {
      const hw = w / 2 + i * 0.30, z = -(ROW0 + i * TREAD), y = rise(i), c = shade([W1, W2, '#95703F'][i % 3], 0.92 + r() * 0.12)
      for (const s of [-1, 1]) { q.wood.box(s * 0.5, z - 0.2, s * hw, z + 0.16, y + 0.32, y + 0.39, c, { solid: false, faces: 'nsewtb' }); q.wood.box(s * 0.5, z - 0.62, s * hw, z - 0.2, y + 0.24, y + 0.30, shade(c, 0.86), { solid: false, faces: 'nsewtb' }) }
      q.wood.box(-0.5, z - 0.6, 0.5, z + 0.2, y - 0.02, y + 0.06, shade(c, 0.9), { solid: false, faces: 'nsewtb' })
      if (i % 2 === 0) for (let k = 0; k <= Math.round(w / 3.2); k++) { const u = -hw + 0.2 + ((hw * 2 - 0.4) * k) / Math.round(w / 3.2), [wx, wz] = toWorld(benchFrame(deg), u, z), g = heightAt(wx, wz) - T.y; q.wood.box(u - 0.07, z - 0.07, u + 0.07, z + 0.07, g - 0.3, y + 0.32, DARK, { solid: false, faces: 'nsew' }) }
    }
    addSolid(-w / 2, -(ROW0 + ROWS * TREAD), w / 2, -ROW0 + 0.3, -2, rise(ROWS) + 0.3, ['z', rise(ROWS - 1) + 0.3, 0.15])
    for (const s of [-1, 1]) q.wood.beam([s * (w / 2 + 0.15), rise(0) + 0.2, -ROW0], [s * (w / 2 + ROWS * 0.3 + 0.1), rise(ROWS - 1) + 0.9, -(ROW0 + (ROWS - 1) * TREAD)], 0.08, 0.1, DARK)
  })
  inFrame(T, () => {
    // the dancing floor: beaten earth, roughly rectangular; altar of Dionysos in the middle; seats of honour
    q.earth.box(-13, -12.5, 13, 9.4, -0.02, 0.03, '#B79F78', { solid: false, faces: 't' }); q.lime.cyl(0, 0, 0, 0.75, 0.62, 0.85, '#CDBB95', 14, { solid: true }); q.lime.cyl(0, 0.85, 0, 0.8, 0.8, 0.12, '#D9CBA9', 14)
    for (let i = 0; i < 13; i++) if (i !== 6) { const x = -7.2 + i * 1.2; q.wood.box(x - 0.36, -14.5, x + 0.36, -14.0, 0, 0.46, '#7A4E2C'); q.wood.box(x - 0.36, -14.6, x + 0.36, -14.5, 0.46, 1.05, '#7A4E2C', { solid: false }) }
    // the wooden stage building: painted panels, a wide middle door, a flat roof for gods to speak from
    const h = 4.0, z0 = 9.6, z1 = 14.0, g = 11.5
    for (const [a, b] of [[-g, -6.6], [-5.0, -1.6], [1.6, 5.0], [6.6, g]]) { q.wood.box(a, z0, b, z0 + 0.14, 0.45, h, '#9C7446', { faces: 'nsewtb' }); q.paint.box(a + 0.35, z0 - 0.02, b - 0.35, z0, 0.95, h - 0.7, '#C9B48A', { solid: false, faces: 'n' }); q.paint.box(a + 0.5, z0 - 0.03, b - 0.5, z0 - 0.02, 1.1, h - 0.85, ['#8E4432', '#3F5878'][Math.abs(Math.round(a)) % 2], { solid: false, faces: 'n' }) }
    for (const [a, b, t] of [[-6.6, -5.0, 2.6], [-1.6, 1.6, 3.2], [5.0, 6.6, 2.6]]) { q.wood.box(a, z0, b, z0 + 0.14, t, h, '#9C7446', { faces: 'nsewtb' }); for (const s of [0, 1]) { const w = (b - a) / 2; q.wood.box(s ? b - 0.06 : a, z0 + 0.14, s ? b : a + 0.06, z0 + 0.14 + w, 0.45, t, '#6B4426') } }
    for (const x of [-g, -6.6, -5.0, -1.6, 1.6, 5.0, 6.6, g]) q.wood.box(x - 0.14, z0 - 0.12, x + 0.14, z0 + 0.2, 0, h + 0.1, '#6B4426', { solid: false }); q.wood.box(-g, z1 - 0.14, g, z1, 0, h, '#8A6238'); for (const s of [-1, 1]) q.wood.box(s * g, z0, s * (g - 0.14), z1, 0, h, '#8A6238')
    q.wood.box(-g - 0.3, z0 - 0.35, g + 0.3, z1 + 0.3, h, h + 0.22, '#7E5630', { faces: 'nsewtb' }); q.paint.box(-g - 0.32, z0 - 0.38, g + 0.32, z0 - 0.35, h + 0.02, h + 0.2, '#8E4432', { solid: false, faces: 'n' }); q.wood.box(-g, z0 - 2.4, g, z0, 0, 0.45, '#95703F', { faces: 'nsewt' }); for (let i = 0; i < 3; i++) q.wood.box(-1.4, z0 - 2.4 - 0.3 * (3 - i), 1.4, z0 - 2.4 - 0.3 * (2 - i), 0, 0.15 * i + 0.01, '#8A6238', { solid: false })
    // the crane that let gods fly
    q.wood.beam([8.6, h, 12.4], [8.6, h + 3.4, 12.4], 0.22, 0.22, '#6B4426'); q.wood.beam([10.6, h + 1.9, 13.6], [4.2, h + 5.0, 9.9], 0.16, 0.16, '#6B4426'); q.wood.beam([4.2, h + 5.0, 9.9], [4.2, h + 2.4, 9.9], 0.03, 0.03, '#B59A6A')
    // spare masks and robes behind the stage
    for (let i = 0; i < 8; i++) { const x = -9.8 + i * 1.1; q.wood.box(-10.4, z1 - 0.75, -1.6, z1 - 0.7, 1.9, 1.96, '#6B4426', { solid: false }); if (i < 8) { q.plain.lathe(x, 1.45, z1 - 0.5, [[0.02, 0], [0.12, 0.06], [0.14, 0.2], [0.08, 0.3]], ['#E4D3B4', '#B98A66', '#8E5A40'][i % 3], 9); q.cloth.box(x + 0.3, z1 - 0.42, x + 0.75, z1 - 0.36, 0.5, 1.7, ['#7A3B2C', '#3F5878', '#C9A650', '#5F3B52'][i % 4], { solid: false }) } }
  })
  // the older temple of Dionysos of Eleutherai, small, of limestone, and its altar
  inFrame({ ...STOA_D }, () => {
    const g = 6.75, k = 4, S = steps(q.lime, g, k, [0.3, 0.3], 0.35, POROS), H = 4.2; for (const s of [-1, 1]) q.lime.box(-g + 2.2, s * (k - 0.2), g - 0.2, s * (k - 0.8), S, S + H, '#C6B490'); q.lime.box(g - 0.8, -k + 0.2, g - 0.2, k - 0.2, S, S + H, '#C6B490'); q.lime.box(-g + 2.2, -k + 0.2, -g + 2.8, -1.1, S, S + H, '#C6B490'); q.lime.box(-g + 2.2, 1.1, -g + 2.8, k - 0.2, S, S + H, '#C6B490'); q.lime.box(-g + 2.2, -1.1, -g + 2.8, 1.1, S + 3.1, S + H, '#C6B490', { solid: false, faces: 'nsewtb' })
    for (const z of [-1.3, 1.3]) columns(cols, 0, -g + 0.6, S, z, { r: 0.45, col: POROS }); for (const s of [-1, 1]) q.lime.box(-g + 0.2, s * (k - 0.2), -g + 2.3, s * (k - 0.8), S, S + H, '#C6B490')
    const top = doric({ ...q, big: q.lime }, 'z', -k + 0.1, k - 0.1, -g + 0.6, -1, S + H, triglyphs([-3.5, -1.3, 1.3, 3.5], 0, 0.42), { arch: 0.6, fr: 0.6, gei: 0.3, half: 0.4, tw: 0.42, proj: 0.36, col: POROS, metope: '#D8C9A8', lite: true }); for (const s of [-1, 1]) q.lime.box(-g + 1, s * (k - 0.1), g - 0.1, s * (k - 0.9), S + H, top, '#CDBB95', { solid: false }); q.lime.box(g - 0.9, -k + 0.1, g - 0.1, k - 0.1, S + H, top, '#CDBB95', { solid: false }); q.tiles.gable(-g - 0.2, -k - 0.4, g + 0.3, k + 0.4, top, 1.5, 'x', TILE, { gable: '#CDBB95' }); q.wood.box(3.2, -0.6, 4.4, 0.6, S, S + 0.8, '#6B4426'); put('stand_f', 'paint', { ...placeStatue(3.8, S + 0.8, 0, 1, -90), cloth: '#5F3B52' })
    q.lime.box(-14, -2.4, -12.4, 2.4, -1, 1.1, POROS); q.marble.box(-14.15, -2.55, -12.25, 2.55, 1.1, 1.25, PENTELIC2, { solid: false })
    // victory tripods of chorus leaders
    for (let i = 0; i < 6; i++) { const x = -34 + i * 3.4, z = -5 + (i % 2) * 2; q.lime.box(x - 0.6, z - 0.6, x + 0.6, z + 0.6, -1, 0.8 + (i % 3) * 0.4, POROS) }
  })
  // ---------- the Odeion ----------
  inFrame(ODEION, () => {
    const X = 31.2, Z = 34.3, h = 7.4, N = 9, M = 10; q.lime.box(-X, -Z, X, Z, -8, 0.1, POROS, { solid: true }); q.wood.box(-X + 0.8, -Z + 0.8, X - 0.8, Z - 0.8, 0.1, 0.14, '#C49A68', { solid: false, faces: 't' })
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const x = -X + 1.2 + ((2 * X - 2.4) * i) / (N - 1), z = -Z + 1.2 + ((2 * Z - 2.4) * j) / (M - 1), d = Math.max(Math.abs(x) / X, Math.abs(z) / Z), y = h + (1 - d) * 11.5; q.wood.cyl(x, 0.1, z, 0.4, 0.33, y - 0.3, '#A87848', LITE ? 7 : 12, { solid: true }); q.lime.cyl(x, 0.1, z, 0.55, 0.5, 0.22, POROS, 10) }
    // open sides with low walls between the outer posts; long beams said to come from Persian ships
    for (const s of [-1, 1]) { for (let j = 0; j < M - 1; j++) { const a = -Z + 1.2 + ((2 * Z - 2.4) * j) / (M - 1), b = -Z + 1.2 + ((2 * Z - 2.4) * (j + 1)) / (M - 1); if (j !== 4 && j !== 1 && j !== 7) q.plaster.box(s * (X - 1.4), a, s * (X - 1.0), b, 0, 2.6, '#D8C8A8') } for (let i = 0; i < N - 1; i++) { const a = -X + 1.2 + ((2 * X - 2.4) * i) / (N - 1), b = -X + 1.2 + ((2 * X - 2.4) * (i + 1)) / (N - 1); if (i !== 3 && i !== 4) q.plaster.box(a, s * (Z - 1.4), b, s * (Z - 1.0), 0, 2.6, '#D8C8A8') } }
    for (const s of [-1, 1]) { q.wood.box(-X + 0.7, s * (Z - 0.8), X - 0.7, s * (Z - 1.6), h - 0.6, h, '#8A5F38', { solid: false, faces: 'nsewtb' }); q.wood.box(s * (X - 0.8), -Z + 0.7, s * (X - 1.6), Z - 0.7, h - 0.6, h, '#5F3D24', { solid: false, faces: 'nsewtb' }) }
    const E = 1.3, top = h + 11.6, C = [[-X - E, -Z - E], [X + E, -Z - E], [X + E, Z + E], [-X - E, Z + E]], c = 1.6, D = [[-c, -c * 1.1], [c, -c * 1.1], [c, c * 1.1], [-c, c * 1.1]], n = [[0, 0.95, -0.33], [0.36, 0.95, 0], [0, 0.95, 0.33], [-0.36, 0.95, 0]]
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, P = (p, y) => [p[0], y, p[1]]; for (let k = 0; k < 5; k++) { const A = (p, d, t) => [p[0] + (d[0] - p[0]) * t, h + (top - h) * t, p[1] + (d[1] - p[1]) * t]; q.tiles.two(A(C[i], D[i], k / 5), A(C[j], D[j], k / 5), A(C[j], D[j], (k + 1) / 5), A(C[i], D[i], (k + 1) / 5), TILE2, n[i]) } q.wood.two(P(C[i], h - 0.15), P(C[j], h - 0.15), P(D[j], top - 0.2), P(D[i], top - 0.2), '#9C7046', n[i].map((v) => -v)); q.wood.two(P(C[i], h - 0.3), P(C[j], h - 0.3), P(C[j], h), P(C[i], h), '#6B4426', [n[i][0], 0, n[i][2]]) }
    q.wood.box(-c, -c, c, c, top - 0.2, top + 1.2, '#7A4E2C', { solid: false }); q.tiles.gable(-c - 0.6, -c - 0.6, c + 0.6, c + 0.6, top + 1.2, 0.9, 'x', TILE, { gable: '#7A4E2C' })
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) q.wood.box(-9 + i * 0.0 - i * 1.0, s * 3 - 0 + (s > 0 ? 0 : -8), -8.5 - i * 1.0, s * 3 + (s > 0 ? 8 : 0), 0.14, 0.55 + i * 0.35, '#8A6238', { faces: 'nsewt' }); q.wood.box(2.5, -3, 7, 3, 0.14, 0.7, '#95703F')
  })
  return { geo: Object.entries(q).filter(([, b]) => b.n).map(([k, b]) => [k, b.geometry()]), cols, groups: Object.values(st) }
}
const KINDS = [colKind({ h: 4.2, r0: 0.44, r1: 0.34, cap: 0.42, abacus: 1.02, seg: 2 })]
export function Theatre() {
  const d = useMemo(build, [])
  return (
    <group>
      {d.geo.map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow receiveShadow />)}
      <Many kinds={KINDS} items={d.cols} material={shaft} near={150} />
      <Statues groups={d.groups} />
    </group>
  )
}
