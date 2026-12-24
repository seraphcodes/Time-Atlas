// The Agora about 430 BC: an open square with plane trees, crossed by the
// Panathenaic Way, with public buildings along its west side and the Painted
// Stoa on the north. The long marble stoas visitors know today came later.
import { useMemo } from 'react'
import { inFrame, shade } from './build'
import { AIAKEION, BASILEIOS, BOULEUTERION, FOUNTAIN, HEPHAISTEION, HERMS, LITE, POIKILE, SIMON, STRATEGEION, THOLOS, TWELVE, TYRANTS, ZEUSSITE, addSolid, frame, heightAt, rng, toWorld } from './plan'
import { PENTELIC, PENTELIC2, POROS, RED, colKind, columns, doric, pile, placeStatue, steps, triglyphs } from './greek'
import { MATS, shaft } from './materials'
import { bronzeStatue, paintedStatue, stoneStatue } from './figures'
import { Many } from './many'
import { Statues } from './Statues'
import { treeKinds, treeMaterial } from './trees'

export const TILE = '#9E6C53', TILE2 = '#8F6149', CREAM = '#D8C9A8', WOODC = '#6B4426'
const ground = (f) => ({ ...f, y: f.y ?? heightAt(f.x, f.z) })
export const onGround = (x, z, a = 0) => frame(x, z, a, heightAt(x, z))

// ---------- the temple of Hephaistos, not yet roofed ----------
function hephaisteion(q, cols, put) {
  const HX = 15.89, HZ = 6.85, cx = Array.from({ length: 13 }, (_, i) => (i === 0 ? -15.3 : i === 12 ? 15.3 : (i - 6) * 2.583)), cz = [-6.27, -3.87, -1.29, 1.29, 3.87, 6.27], r = rng(61)
  inFrame(HEPHAISTEION, () => {
    q.lime.box(-17.4, -8.4, 17.4, 8.4, -3, 0.02, POROS); const S = steps(q.marble, HX, HZ, [0.34, 0.35, 0.36], 0.4, PENTELIC, { segs: 6 }), H = 5.71, y = S + H
    for (const x of cx) for (const z of [cz[0], cz[5]]) columns(cols, 0, x, S, z, { r: 0.5 }); for (const z of cz.slice(1, 5)) for (const x of [cx[0], cx[12]]) columns(cols, 0, x, S, z, { r: 0.5 })
    const tx = triglyphs(cx, 15.75, 0.51), tz = triglyphs(cz, 6.72, 0.51), o = { arch: 0.84, fr: 0.83, gei: 0.35, half: 0.45, tw: 0.51, proj: 0.42, lite: true }, Q = { ...q, big: q.marble }
    doric(Q, 'x', -15.75, 15.75, -6.27, -1, y, tx, o); doric(Q, 'x', -15.75, 4.0, 6.27, 1, y, tx.filter((t) => t < 4), o); doric(Q, 'z', -6.72, 6.72, 15.3, 1, y, tz, o); doric(Q, 'z', -6.72, 6.72, -15.3, -1, y, tz, o)
    q.marble.box(4.0, 5.82, 15.75, 6.72, y, y + 0.84, PENTELIC, { solid: false, faces: 'nsewtb' })
    // the inner house
    for (const s of [-1, 1]) { q.marble.box(-11.2, s * 3.95, 11.2, s * 3.2, S, y + 0.5, PENTELIC2); for (const x of [-11.0, 11.0]) for (const z of [-1.15, 1.15]) columns(cols, 1, x, S, z, { r: 0.42 }) }
    for (const x of [-7.2, 5.6]) { q.marble.box(x, -3.2, x + 0.75, -1.3, S, y + 0.5, PENTELIC2); q.marble.box(x, 1.3, x + 0.75, 3.2, S, y + 0.5, PENTELIC2); q.marble.box(x, -1.3, x + 0.75, 1.3, S + 4.6, y + 0.5, PENTELIC2, { solid: false, faces: 'nsewtb' }) }
    // roof timbers waiting for tiles; scaffolding, crane and stone yard
    for (let i = 0; i < 9; i++) { const x = -13.4 + i * 1.9; for (const s of [-1, 1]) q.wood.beam([x, y + 2.05, s * 6.9], [x, y + 4.0, 0], 0.2, 0.28, WOODC) } q.wood.beam([-14.2, y + 4.05, 0], [2.6, y + 4.05, 0], 0.26, 0.3, WOODC)
    for (let j = 0; j < 3; j++) for (const s of [-1, 1]) q.wood.beam([-14.0, y + 2.5 + j * 0.6, s * (5.3 - j * 1.8)], [2.4, y + 2.5 + j * 0.6, s * (5.3 - j * 1.8)], 0.12, 0.1, '#7E5630')
    for (let i = 0; i <= 5; i++) for (const z of [8.0, 9.4]) q.wood.beam([4 + i * 2.5, -0.5, z], [4 + i * 2.5, y + 2.2, z], 0.13, 0.13, '#8A6238')
    for (let j = 1; j < 4; j++) { q.wood.box(3.6, 7.8, 17, 9.6, j * 2.3, j * 2.3 + 0.08, '#8E6A40', { solid: false, faces: 'nsewtb' }); for (const z of [8.0, 9.4]) q.wood.beam([3.6, j * 2.3 - 0.1, z], [17, j * 2.3 - 0.1, z], 0.1, 0.1, '#7E5630') }
    q.wood.beam([3.6, 0, 9.5], [6.4, 4.8, 9.5], 0.1, 0.1, '#7E5630'); q.wood.beam([16.8, 0, 9.5], [14, 4.8, 9.5], 0.1, 0.1, '#7E5630')
    crane(q, 10.5, 0, 14.2, 13.5, Math.PI)
    for (let i = 0; i < 26; i++) { const x = -14 + r() * 32, z = 12 + r() * 8; if (Math.hypot(x - 10.5, z - 14.2) < 4) continue; q.marble.cbox(x, 0, z, 0.8 + r() * 0.9, 0.4 + r() * 0.5, 0.6 + r() * 0.3, PENTELIC2, { solid: true }) }
    for (let i = 0; i < 5; i++) q.marble.cyl(-12 + i * 1.5, 0, 16.5, 0.51, 0.51, 0.7, PENTELIC, 18)
    for (let i = 0; i < 60; i++) q.tiles.cbox(-16 + (i % 12) * 0.5, Math.floor(i / 24) * 0.1, 21 + Math.floor((i % 24) / 12) * 0.7, 0.45, 0.08, 0.65, TILE)
  })
}
// a building crane: two legs, a windlass, pulleys and a block of marble in the air
export function crane(q, x, y, z, h, face = 0) {
  const c = Math.cos(face), s = Math.sin(face), P = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c], top = P(0, h, 3.4), W = '#7E5630'
  q.wood.beam(P(-1.7, 0, 0), top, 0.26, 0.26, W); q.wood.beam(P(1.7, 0, 0), top, 0.26, 0.26, W); for (const t of [0.12, 0.45]) q.wood.beam(P(-1.7 * (1 - t), h * t, 3.4 * t), P(1.7 * (1 - t), h * t, 3.4 * t), 0.14, 0.14, W)
  q.wood.beam(P(-1.4, 1.1, 0.4), P(1.4, 1.1, 0.4), 0.34, 0.34, '#8E6A40'); for (const a of [-1.55, 1.55]) for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI; q.wood.beam(P(a, 1.1 - Math.cos(t) * 0.8, 0.4 - Math.sin(t) * 0.8), P(a, 1.1 + Math.cos(t) * 0.8, 0.4 + Math.sin(t) * 0.8), 0.07, 0.07, W) }
  for (const [a, d] of [[-6, -9], [6, -9]]) q.wood.beam(top, P(a, 0, d), 0.05, 0.05, '#B59A6A', { ends: false })
  const hy = h * 0.55; q.wood.beam(top, P(0, hy, 3.4), 0.05, 0.05, '#B59A6A', { ends: false }); q.wood.beam(top, P(0, 1.2, 0.5), 0.05, 0.05, '#B59A6A', { ends: false }); q.wood.cbox(top[0], top[1] - 0.8, top[2], 0.3, 0.6, 0.3, W)
  const b = P(0, hy - 1.0, 3.4); q.marble.cbox(b[0], b[1], b[2], 1.5, 0.75, 0.8, PENTELIC); for (const d of [-0.5, 0.5]) q.wood.beam(P(0, hy, 3.4), [b[0] + d, b[1] + 0.75, b[2]], 0.04, 0.04, '#B59A6A', { ends: false })
}

// A stoa: back and side walls, Doric front, roof. Local x along the front, front towards +z.
function stoa(q, cols, f, o) {
  const { L, W, n, h, kind, inner = 0, ikind, col = POROS, wall = '#CDBB95', depthIn = 0.5 } = o
  const g = L / 2, k = W / 2
  inFrame(f, () => {
    const S = steps(o.marble ? q.marble : q.lime, g, k, o.risers || [0.3, 0.3], 0.36, col, { segs: Math.ceil(L / 12) })
    q.lime.box(-g, -k, g, -k + 0.65, S, S + h + 1.4, wall); for (const s of [-1, 1]) q.lime.box(s * g, -k, s * (g - 0.65), k, S, S + h + 1.4, wall)
    const axes = Array.from({ length: n }, (_, i) => -g + 0.7 + ((L - 1.4) * i) / (n - 1)), z = k - depthIn
    for (const x of axes) columns(cols, kind, x, S, z, { r: 0.4, col })
    const top = doric({ ...q, big: q.lime }, 'x', -g, g, z, 1, S + h, triglyphs(axes, 0, 0.42), { arch: 0.62, fr: 0.62, gei: 0.28, half: 0.4, tw: 0.42, proj: 0.36, col, metope: o.metope || CREAM, lite: true, mutules: !LITE })
    for (let i = 0; i < inner; i++) columns(cols, ikind, -g + ((i + 1) * L) / (inner + 1), S, -0.1, { r: 0.35, sy: o.isy || 1, s: o.is || 1, turn: 90 })
    q.tiles.gable(-g - 0.45, -k - 0.4, g + 0.45, k + 0.4, top - 0.02, o.rise || W * 0.17, 'x', o.tile || TILE, { gable: wall, in: 0.6 })
    q.wood.box(-g + 0.6, -k + 0.6, g - 0.6, z - 0.4, top - 0.35, top - 0.2, '#5C3F26', { solid: false, faces: 'b' }); for (let x = -g + 1.5; x < g; x += 1.9) q.wood.box(x, -k + 0.6, x + 0.2, z, top - 0.6, top - 0.35, WOODC, { solid: false, faces: 'nsewb' })
    if (o.more) o.more(S, g, k, top)
  })
}

function painting(b, x0, y0, x1, y1, z, seed, theme) {
  // The famous pictures are lost. These panels show only rows of small painted
  // warriors in the four colours of the time, not a copy of anything known.
  const r = rng(seed), P = ['#D8C39A', '#A8452F', '#2C2A2E', '#C08E4A', '#E4DAC2', '#6E3A2A'], w = x1 - x0, h = y1 - y0, lay = (n) => z + 0.004 * n
  const rectq = (ax, ay, bx, by, c, n) => b.quad([ax, ay, lay(n)], [bx, ay, lay(n)], [bx, by, lay(n)], [ax, by, lay(n)], c, [0, 0, 1])
  rectq(x0, y0, x1, y1, theme === 'sea' ? '#B9B79C' : '#D3BE95', 1)
  for (let i = 0; i < 5; i++) { const cx = x0 + r() * w, s = 0.5 + r(); b.wedge([cx - s, y0 + h * 0.12 * i, lay(2)], [cx + s * 1.3, y0 + h * 0.12 * i, lay(2)], [cx, y0 + h * 0.12 * i + 0.3 + r() * 0.3, lay(2)], ['#B89C6A', '#A98B5C'][i % 2], [0, 0, 1]) }
  const n = LITE ? 14 : 40
  for (let i = 0; i < n; i++) {
    const row = 2 - Math.floor((i * 3) / n), cx = x0 + 0.3 + r() * (w - 0.6), cy = y0 + 0.12 + row * h * 0.29 + r() * 0.12, t = 0.62 + r() * 0.08, k = P[1 + Math.floor(r() * 5)], lean = (r() - 0.5) * 0.3, N = [0, 0, 1], v = (a, c, e = 4) => [cx + a * t, cy + c * t, lay(e + (2 - row) * 3)]
    b.wedge(v(-0.16, 0), v(-0.06, 0), v(lean * 0.3, 0.48), P[5], N); b.wedge(v(0.12, 0), v(0.24, 0), v(lean * 0.3 + 0.03, 0.48), P[5], N)
    b.two(v(-0.12, 0.38), v(0.13, 0.38), v(lean + 0.13, 0.80), v(lean - 0.12, 0.80), k, N); b.two(v(lean - 0.06, 0.82), v(lean + 0.07, 0.82), v(lean + 0.07, 0.98), v(lean - 0.06, 0.98), P[5], N); b.wedge(v(lean - 0.09, 0.96), v(lean + 0.10, 0.96), v(lean, 1.14), P[3], N)
    const sx = r() < 0.5 ? -1 : 1; for (let q = 0; q < 8; q++) { const a = (q / 8) * 6.283, c = ((q + 1) / 8) * 6.283; b.wedge(v(sx * 0.22, 0.58, 5), v(sx * 0.22 + Math.cos(a) * 0.19, 0.58 + Math.sin(a) * 0.19, 5), v(sx * 0.22 + Math.cos(c) * 0.19, 0.58 + Math.sin(c) * 0.19, 5), P[(i + 2) % 5 + (i % 5 === 3 ? 0 : 1) > 5 ? 1 : (i + 2) % 5 + 1], N) }
    b.two(v(-sx * 0.1 - 0.5, 0.62, 5), v(-sx * 0.1 - 0.5, 0.645, 5), v(-sx * 0.1 + 0.5, 0.80, 5), v(-sx * 0.1 + 0.5, 0.775, 5), P[2], N)
  }
}

// market goods
export function stall(q, r, x, y, z, kind, face = 0) {
  const f = frame(x, z, face, y)
  inFrame(f, () => {
    const c = ['#C9B48A', '#B9826A', '#8E9A9C', '#D8CBAE', '#A8895A'][Math.floor(r() * 5)], H = 2.25
    for (const [a, b] of [[-1.5, -1.1], [1.5, -1.1], [-1.5, 1.1], [1.5, 1.1]]) q.wood.beam([a, 0, b], [a, H - (b > 0 ? 0.25 : 0), b], 0.07, 0.07, '#7E5630')
    for (let i = 0; i < 6; i++) { const a0 = -1.7 + (3.4 * i) / 6, a1 = -1.7 + (3.4 * (i + 1)) / 6, s0 = 0.12 * Math.sin((i / 6) * 3.14), s1 = 0.12 * Math.sin(((i + 1) / 6) * 3.14); q.sway.quad([a0, H - 0.3 - s0, 1.45], [a1, H - 0.3 - s1, 1.45], [a1, H - s1, -1.3], [a0, H - s0, -1.3], i % 2 ? c : shade(c, 0.9), [0, 1, 0.1]); q.sway.quad([a0, H - 0.52 - s0, 1.47], [a1, H - 0.52 - s1, 1.47], [a1, H - 0.3 - s1, 1.45], [a0, H - 0.3 - s0, 1.45], c, [0, 0, 1]) }
    q.wood.box(-1.4, 0.15, 1.4, 1.0, 0.62, 0.7, '#8A6238', { faces: 'nsewtb' }); for (const a of [-1.25, 1.25]) for (const b of [0.25, 0.9]) q.wood.cbox(a, 0, b, 0.09, 0.62, 0.09, '#7E5630')
    const T = 0.7
    if (kind === 'pots') for (let i = 0; i < 11; i++) { const a = -1.2 + (i % 6) * 0.48, b = i < 6 ? 0.35 : 0.78, red = i % 3; pot(q.plain, a, T, b, ['amphora', 'cup', 'oil', 'jug'][i % 4], 0.8, red) }
    else if (kind === 'food') for (let i = 0; i < 5; i++) { const a = -1.12 + i * 0.56, k = ['#7E8B3E', '#8C3B34', '#C9A650', '#4B3547', '#B9763A'][i]; q.plain.lathe(a, T, 0.58, [[0.14, 0], [0.24, 0.16], [0.25, 0.18]], '#A98B54', 9); for (let j = 0; j < (LITE ? 8 : 26); j++) { const t = r() * 6.28, d = r() * 0.2; q.plain.cyl(a + Math.cos(t) * d, T + 0.14 + (0.2 - d) * 0.4, 0.58 + Math.sin(t) * d, 0.028, 0.012, 0.05, shade(k, 0.8 + r() * 0.4), 5) } }
    else if (kind === 'fish') for (let i = 0; i < 12; i++) { const a = -1.2 + (i % 8) * 0.33, b = i < 8 ? 0.4 : 0.8; q.plain.beam([a, T + 0.03, b - 0.14], [a + 0.03, T + 0.04, b + 0.12], 0.07, 0.05, ['#8E979C', '#A9A79A', '#6F7C86'][i % 3]); q.plain.beam([a + 0.03, T + 0.04, b + 0.12], [a + 0.04, T + 0.04, b + 0.19], 0.09, 0.012, '#7C868C') }
    else if (kind === 'cloth') for (let i = 0; i < 8; i++) { const k = ['#8A3B2E', '#C9A650', '#3F5878', '#D9CDB4', '#6B5A3A', '#5F3B52'][i % 6]; q.plain.box(-1.3 + (i % 4) * 0.66, 0.22 + Math.floor(i / 4) * 0.02, -0.75 + (i % 4) * 0.66, 0.9, T + Math.floor(i / 4) * 0.13, T + 0.12 + Math.floor(i / 4) * 0.13, k, { solid: false }) }
    else for (let i = 0; i < 7; i++) q.plain.lathe(-1.15 + i * 0.38, T, 0.55, [[0.05, 0], [0.08, 0.02], [0.03, 0.09], [0.10, 0.17]], ['#B9853B', '#8E5E2C'][i % 2], 8)
    for (let i = 0; i < 4; i++) pot(q.plain, -1.9 + r() * 0.3 + (i > 1 ? 3.7 : 0), 0, -0.6 + (i % 2) * 0.8, 'store', 0.9 + r() * 0.3, 3)
  })
  const [sx, sz] = toWorld(f, 0, 0); addSolid(sx - 0.9, sz - 0.9, sx + 0.9, sz + 0.9, y, y + 1.1)
}
// Greek pots by shape. style: 0 red-figure, 1 black-figure, 2 plain black gloss, 3 plain clay, 4 unfired
const PR = { amphora: [[0.08, 0], [0.09, 0.02], [0.055, 0.05], [0.16, 0.18], [0.175, 0.28], [0.13, 0.38], [0.055, 0.43], [0.05, 0.52], [0.075, 0.54]], hydria: [[0.09, 0], [0.05, 0.04], [0.17, 0.20], [0.185, 0.30], [0.08, 0.40], [0.055, 0.46], [0.09, 0.50]], krater: [[0.13, 0], [0.09, 0.05], [0.16, 0.14], [0.21, 0.26], [0.22, 0.40], [0.25, 0.43]], cup: [[0.06, 0], [0.012, 0.03], [0.012, 0.07], [0.09, 0.10], [0.15, 0.15]], oil: [[0.035, 0], [0.05, 0.02], [0.05, 0.20], [0.02, 0.24], [0.015, 0.30], [0.03, 0.34]], jug: [[0.06, 0], [0.10, 0.09], [0.10, 0.16], [0.045, 0.24], [0.055, 0.30]], store: [[0.05, 0], [0.16, 0.16], [0.20, 0.42], [0.16, 0.62], [0.075, 0.70], [0.07, 0.80], [0.10, 0.84]], pithos: [[0.2, 0], [0.45, 0.35], [0.55, 0.8], [0.45, 1.2], [0.28, 1.38], [0.36, 1.46]] }
const CLAYC = '#B3603A', GLOSS = '#17130F'
export function pot(b, x, y, z, shape, s = 1, style = 3, seg = LITE ? 8 : 12) {
  const p = PR[shape], base = style === 3 ? '#B07C58' : style === 4 ? '#9C8166' : style === 1 ? CLAYC : GLOSS, H = p[p.length - 1][1]
  for (let i = 0; i < p.length - 1; i++) {
    const m = (p[i][1] + p[i + 1][1]) / 2 / H
    b.cyl(x, y + p[i][1] * s, z, p[i][0] * s, p[i + 1][0] * s, (p[i + 1][1] - p[i][1]) * s, style < 2 && (m < 0.12 || m > 0.86) ? GLOSS : base, seg, { cap: i === p.length - 2, top: '#1A120C' })
  }
  if (style < 2 && !LITE && ['amphora', 'krater', 'hydria'].includes(shape)) { // small figures standing round the belly
    const i = p.findIndex((a) => a[1] / H > 0.3), y0 = y + H * s * 0.36, h = H * s * 0.32, k = style ? GLOSS : CLAYC; if (i > 0) for (let j = 0; j < 7; j++) { const a = (j / 7) * 6.283, P = (u, v) => { const yy = (y0 + v * h - y) / s; let j2 = 0; while (j2 < p.length - 2 && p[j2 + 1][1] < yy) j2++; const t = (yy - p[j2][1]) / (p[j2 + 1][1] - p[j2][1]), rr = (p[j2][0] + (p[j2 + 1][0] - p[j2][0]) * t) * s * 1.02; return [x + Math.cos(a + u) * rr, y0 + v * h, z + Math.sin(a + u) * rr] }, n = [Math.cos(a), 0, Math.sin(a)]; b.two(P(-0.10, 0), P(0.12, 0), P(0.07, 0.72), P(-0.07, 0.72), k, n); b.two(P(-0.05, 0.76), P(0.05, 0.76), P(0.04, 1), P(-0.04, 1), k, n); b.two(P(0.07, 0.62), P(0.07, 0.52), P(0.26, 0.66), P(0.26, 0.74), k, n) }
  }
  if (shape === 'amphora' || shape === 'jug' || shape === 'store') for (const t of shape === 'jug' ? [1] : [-1, 1]) { const w = Math.max(...p.map((a) => a[0])) * s, hy = y + H * s; b.beam([x + t * w * 0.35, hy * 1 - 0.05 * s, z], [x + t * w * 0.85, hy - 0.08 * s, z], 0.02 * s, 0.025 * s, base, { ends: false }); b.beam([x + t * w * 0.85, hy - 0.08 * s, z], [x + t * w * 0.85, hy - H * s * 0.38, z], 0.02 * s, 0.025 * s, base, { ends: false }) }
}
export const STALLS = []

function square(q, cols, put, trees) {
  const r = rng(430)
  // the Royal Stoa: seat of the archon basileus; the law code stood here; Socrates would be charged here in 399
  stoa(q, cols, { ...BASILEIOS, ...turn(BASILEIOS, -90) }, { L: 17.72, W: 7.18, n: 8, h: 3.0, kind: 2, inner: 2, ikind: 2, col: '#D6C8A6', rise: 1.4, more: (S, g, k) => {
    q.lime.box(-g + 0.7, -k + 0.65, g - 0.7, -k + 1.15, S, S + 0.45, POROS); q.lime.box(-g + 0.7, -k + 1.1, -g + 1.2, k - 1.6, S, S + 0.45, POROS); q.lime.box(g - 1.2, -k + 1.1, g - 0.7, k - 1.6, S, S + 0.45, POROS)
    // the oath stone in front, and slabs with the laws
    q.lime.box(-1.5, k + 1.8, 1.45, k + 2.75, -0.4, 0.42, '#A89E8C'); for (let i = 0; i < 5; i++) slab(q, -7 + i * 1.4, 0, k + 1.5, 1.5, 0.42); for (let i = 0; i < 4; i++) herm(put, q, 3.6 + i * 1.2, 0, k + 1.6, 0)
  } })
  // the Painted Stoa
  stoa(q, cols, { ...POIKILE, ...turn(POIKILE, 0) }, { L: 46, W: 12.6, n: 24, h: 5.1, kind: 3, inner: 10, ikind: 4, col: '#D6C8A6', rise: 2.3, risers: [0.32, 0.32, 0.32], more: (S, g, k) => {
    q.lime.box(-g + 0.65, -k + 0.65, g - 0.65, -k + 1.2, S, S + 0.46, POROS)
    const t = ['land', 'horse', 'city', 'sea']; for (let i = 0; i < 4; i++) { const x0 = -g + 2.0 + i * 10.7, x1 = x0 + 9.6; q.wood.box(x0 - 0.12, -k + 0.65, x1 + 0.12, -k + 0.72, S + 1.35, S + 3.95, WOODC, { solid: false, faces: 'nsewtb' }); painting(q.plain, x0, S + 1.45, x1, S + 3.85, -k + 0.725, 90 + i, t[i]) }
    // captured Spartan shields came only in 425
  } })
  // Zeus of Freedom: his stoa is still to come; altar and statue stand in an open precinct
  inFrame(ground(ZEUSSITE), () => { for (const [a, b, c, d] of [[-7, -16, 7, -15.6], [-7, 15.6, 7, 16], [-7, -16, -6.6, 16]]) q.lime.box(a, b, c, d, -0.6, 0.9, POROS); q.lime.box(-1.8, -2.6, 0.6, 2.6, -0.4, 1.1, POROS); q.marble.box(-2, -2.8, 0.8, 2.8, 1.1, 1.3, PENTELIC2, { solid: false }); q.marble.box(-5.2, -0.8, -3.6, 0.8, -0.4, 1.2, PENTELIC2); put('zeus', 'bronze', placeStatue(-4.4, 1.2, 0, 1.7, 90)) })
  // the council house: a square hall with wooden benches for the 500
  inFrame(ground(BOULEUTERION), () => {
    const h = 11.65, k = 11.9, W = '#CDBB95'; steps(q.lime, h + 0.4, k + 0.4, [0.3, 0.3], 0.36, POROS); const S = 0.6, H = 7.4
    q.lime.box(-h, -k, -h + 0.7, k, S, S + H, W); q.lime.box(-h, -k, h, -k + 0.7, S, S + H, W); q.lime.box(-h, k - 0.7, h, k, S, S + H, W); for (const s of [-1, 1]) { q.lime.box(h - 6, s * k, h - 5.3, s * 5.4, S, S + H, W); q.lime.box(h - 6, s * 3.0, h - 5.3, s * 1.8, S, S + H, W) }
    q.lime.box(h - 6, -5.4, h - 5.3, 5.4, S + 4.3, S + H, W, { solid: false, faces: 'nsewtb' }); for (let i = 0; i < 6; i++) columns(cols, 3, h - 0.8, S, -k + 1 + (i * (2 * k - 2)) / 5, { r: 0.4, sy: 1.18, col: POROS }); q.lime.box(h - 1.3, -k, h - 0.3, k, S + 6.0, S + H, POROS, { solid: false, faces: 'nsewtb' })
    for (let i = 0; i < 6; i++) for (const [a, b, c, d] of [[-h + 0.7 + i * 0.95, -k + 0.7 + i * 0.95, h - 6.2, -k + 1.65 + i * 0.95], [-h + 0.7 + i * 0.95, k - 1.65 - i * 0.95, h - 6.2, k - 0.7 - i * 0.95], [-h + 0.7 + i * 0.95, -k + 0.7 + i * 0.95, -h + 1.65 + i * 0.95, k - 0.7 - i * 0.95]]) q.wood.box(a, b, c, d, S, S + 0.42 * (6 - i), i % 2 ? '#8A6238' : '#80592F', { faces: 'nsewt' })
    q.lime.box(0.6, -1.3, 2.6, 1.3, S, S + 0.7, '#D3C39E'); for (const x of [-4.6, 2.4]) for (const z of [-5, 5]) q.wood.cyl(x, S, z, 0.28, 0.24, H + 1.2, WOODC, 10, { solid: true }); q.tiles.gable(-h - 0.6, -k - 0.6, h + 0.6, k + 0.6, S + H, 4.0, 'x', TILE2, { gable: W, in: 0.7, under: '#6E4B2C' })
  })
  // the Tholos: the round dining house of the fifty presidents of the council
  inFrame(ground(THOLOS), () => {
    const R = 9.16, H = 5.2, S = 0.3, N = LITE ? 24 : 40; q.lime.cyl(0, -1, 0, R + 0.25, R + 0.25, 1 + S, POROS, N)
    for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832, m = (a + b) / 2, door = Math.abs(m - 0.02) < 0.16 || Math.abs(m - 6.2832) < 0.16; const p = (t, r_) => [Math.cos(t) * r_, Math.sin(t) * r_]; const [ax, az] = p(a, R - 0.35), [bx, bz] = p(b, R - 0.35); if (!door) wallLocal(q.plaster, ax, az, bx, bz, 0.7, S, S + H, '#D9CDB4'); else wallLocal(q.plaster, ax, az, bx, bz, 0.7, S + 3.0, S + H, '#D9CDB4') }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.52, d = i % 3 === 1 ? 5.2 : 5.2; q.wood.cyl(Math.cos(a) * d, S, Math.sin(a) * d, 0.3, 0.26, H + 1.8, WOODC, 12, { solid: true }) }
    // diamond-shaped tiles are known from the finds; the cone and its opening are inferred
    const E = R + 0.6; for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832, P = (t, d, y) => [Math.cos(t) * d, y, Math.sin(t) * d], n = [Math.cos((a + b) / 2) * 0.42, 0.9, Math.sin((a + b) / 2) * 0.42]; q.tiles.two(P(a, E, S + H - 0.1), P(b, E, S + H - 0.1), P(b, 0.9, S + H + 4.2), P(a, 0.9, S + H + 4.2), TILE, n); q.wood.two(P(a, E, S + H - 0.25), P(b, E, S + H - 0.25), P(b, 0.9, S + H + 4.05), P(a, 0.9, S + H + 4.05), '#5F4028', n.map((v) => -v)); if (i % 2) q.plain.beam(P(a, E, S + H + 0.05), P(a, E + 0.02, S + H + 0.3), 0.22, 0.05, i % 4 === 1 ? '#8E4432' : '#2E2A26') }
    q.bronze.cyl(0, S + H + 4.2, 0, 1.0, 0.1, 0.7, '#8E6A3C', 14); for (let i = 0; i < 14; i++) { const a = 0.55 + (i / 14) * 5.3; q.wood.box(Math.cos(a) * 7.6 - 0.5, Math.sin(a) * 7.6 - 0.5, Math.cos(a) * 7.6 + 0.5, Math.sin(a) * 7.6 + 0.5, S, S + 0.42, '#7A4E2C') } q.lime.cyl(0, S, 0, 1.3, 1.25, 0.6, POROS, 14, { solid: true })
    wallLocal(q.lime, R + 2.4, -6, R + 2.4, -2, 0.5, -1, 1.3, POROS); wallLocal(q.lime, R + 2.4, 2, R + 2.4, 8, 0.5, -1, 1.3, POROS)
  })
  // the office of the ten generals, the walled court of Aiakos (perhaps a law court)
  inFrame(ground(STRATEGEION), () => { house(q, -9, -7, 9, 7, 3.8, r) })
  inFrame(ground(AIAKEION), () => { const h = 15.5, k = 13.2; for (const [a, b, c, d] of [[-h, -k, h, -k + 0.7], [-h, k - 0.7, h, k], [-h, -k, -h + 0.7, k], [h - 0.7, -k, h, -2], [h - 0.7, 2, h, k]]) q.lime.box(a, b, c, d, -1.5, 3.4, '#CDBB95'); q.lime.box(-h - 0.15, -k - 0.15, h + 0.15, -k + 0.85, 3.4, 3.7, '#D9CBA9', { solid: false }); q.lime.box(-h - 0.15, k - 0.85, h + 0.15, k + 0.15, 3.4, 3.7, '#D9CBA9', { solid: false }); for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) if (j !== 4) q.wood.box(-9 + i * 2.2, -9 + j * 2.1, -8.5 + i * 2.2, -7.2 + j * 2.1, 0, 0.42, '#8A6238'); q.wood.box(-13, -1.6, -11, 1.6, -0.2, 0.6, '#7A4E2C'); for (const s of [-1, 1]) { q.wood.box(-12, s * 3.4, -11.2, s * 4.2, 0, 0.9, '#7A4E2C'); pot(q.plain, -11.6, 0.9, s * 3.8, 'krater', 1, 2) } })
  // the fountain house by the Panathenaic Way
  inFrame(ground(FOUNTAIN), () => { const h = 9.1, k = 3.4, W = '#CDBB95', S = 0.35; q.lime.box(-h, -k, h, k, -1.5, S, POROS); q.lime.box(-h, k - 0.6, h, k, S, 4.4, W); for (const s of [-1, 1]) { q.lime.box(s * h, -k, s * (h - 0.6), k, S, 4.4, W); q.lime.box(s * h, -k + 1.4, s * (h - 3.6), k - 0.6, S, S + 0.95, POROS, { solid: true }); q.water.quad([s > 0 ? h - 3.4 : -h + 0.7, S + 0.97, k - 0.7], [s > 0 ? h - 0.7 : -h + 3.4, S + 0.97, k - 0.7], [s > 0 ? h - 0.7 : -h + 3.4, S + 0.97, -k + 1.6], [s > 0 ? h - 3.4 : -h + 0.7, S + 0.97, -k + 1.6], '#5C7B84', [0, 1, 0]) } for (let i = 0; i < 4; i++) columns(cols, 2, -5.1 + i * 3.4, S, -k + 0.5, { r: 0.35, sy: 1.12, col: POROS }); q.lime.box(-h, -k, h, -k + 0.9, 3.7, 4.4, '#D3C39E', { solid: false, faces: 'nsewtb' }); q.tiles.gable(-h - 0.4, -k - 0.4, h + 0.4, k + 0.4, 4.4, 1.4, 'x', TILE, { gable: W }); for (let i = 0; i < 5; i++) { q.bronze.cbox(-2.8 + i * 1.4, S + 1.5, k - 0.78, 0.2, 0.2, 0.2, '#8E6A3C'); q.water.beam([-2.8 + i * 1.4, S + 1.55, k - 0.85], [-2.8 + i * 1.4, S + 0.1, k - 1.15], 0.035, 0.035, '#CFE2E6', { ends: false }); pot(q.plain, -2.8 + i * 1.4, S, k - 1.2, 'hydria', 0.9, i % 2 ? 1 : 0) } })
  // Altar of the Twelve Gods: the point from which roads were measured
  inFrame(ground(TWELVE), () => { const h = 4.9; q.lime.box(-h, -h, h, h, -0.8, 0.18, POROS); for (const [a, b, c, d, s] of [[-h, -h, h, -h + 0.3, 0], [-h, h - 0.3, h, h, 0], [-h, -h, -h + 0.3, h, 1], [h - 0.3, -h, h, h, 1]]) for (const t of [-1, 1]) { const m = s ? [a, t > 0 ? 0.9 : b, c, t > 0 ? d : -0.9] : [a, b, c, d]; if (s || t > 0) q.lime.box(...m, 0.18, 1.1, '#D3C39E') } q.lime.box(-1.6, -1.1, 1.6, 1.1, 0.18, 1.2, '#D3C39E'); q.marble.box(-1.8, -1.3, 1.8, 1.3, 1.2, 1.4, PENTELIC2, { solid: false }); q.plain.box(-1.0, -0.7, 1.0, 0.7, 1.4, 1.46, '#4A443C', { solid: false }); q.marble.box(-0.5, h + 0.6, 0.5, h + 1.4, -0.4, 0.5, PENTELIC2) })
  // the Tyrannicides: the first statues of citizens in the square (477 BC)
  inFrame(ground(TYRANTS), () => { q.lime.box(-1.8, -1.2, 1.8, 1.2, -0.5, 0.25, POROS); q.marble.box(-1.4, -0.85, 1.4, 0.85, 0.25, 1.2, PENTELIC); put('tyrant', 'bronze', placeStatue(0, 1.2, 0, 1.15, 0)) })
  { const f = ground(HERMS); inFrame(f, () => { for (let i = 0; i < 13; i++) herm(put, q, -12 + i * 1.9, heightAt(...toWorld(f, -12 + i * 1.9, 0)) - f.y, 0, 0) }) }
  // plane trees planted by Kimon, a generation old (Plutarch, Kimon 13)
  for (const [x, z, s] of [[-318, -430, 1.05], [-300, -404, 0.95], [-330, -394, 1.1], [-286, -372, 1], [-352, -424, 0.9], [-300, -350, 0.95], [-262, -330, 1.0], [-344, -352, 0.85], [-362, -452, 0.9], [-280, -438, 0.85], [-318, -330, 0.9], [-270, -400, 0.95], [-250, -372, 0.8], [-300, -378, 1.1], [-342, -410, 1.0], [-334, -452, 0.95], [-232, -330, 0.9], [-216, -300, 0.85], [-352, -310, 0.95], [-296, -300, 0.9], [-256, -300, 1.0], [-372, -336, 0.8]]) trees.push([x, heightAt(x, z) - 0.1, z, s, s, s, x, '#ffffff', 4])
  for (let i = 0; i < 16; i++) { const a = [-462, -446], x = a[0] - 28 + (i % 8) * 8.5, z = a[1] + (i < 8 ? 21 : -19) + r() * 2; trees.push([x, heightAt(x, z), z, 0.55, 0.55, 0.55, i, '#ffffff', i % 3 ? 0 : 3]) }
  // stalls, in rings by trade; wicker screens and cloths
  const kinds = ['pots', 'food', 'fish', 'cloth', 'bronze', 'food', 'pots', 'food']
  for (const [cx, cz, a, n] of [[-292, -470, 38, 6], [-272, -452, 38, 5], [-262, -420, 62, 6], [-240, -400, 62, 5], [-318, -466, 38, 4], [-246, -366, 68, 5], [-342, -376, 12, 4], [-326, -308, 6, 5]]) for (let i = 0; i < n; i++) { const f = frame(cx, cz, a), [x, z] = toWorld(f, (i - (n - 1) / 2) * 4.7, r() * 0.8), k = kinds[Math.floor(r() * 8)], flip = r() < 0.5 ? 0 : 180; stall(q, r, x, heightAt(x, z), z, k, a + flip); STALLS.push([x, z, a + flip, k]) }
  // money changers' tables
  for (const [x, z] of [[-356, -484], [-352, -480]]) { const y = heightAt(x, z); q.wood.cbox(x, y + 0.7, z, 1.3, 0.07, 0.7, '#7A4E2C'); for (const s of [-0.55, 0.55]) q.wood.cbox(x + s, y, z, 0.07, 0.7, 0.6, '#7A4E2C'); for (let i = 0; i < 12; i++) q.gold.cyl(x - 0.5 + (i % 6) * 0.13, y + 0.77, z - 0.1 + Math.floor(i / 6) * 0.2, 0.035, 0.035, 0.02 + (i % 4) * 0.02, '#C9C6BC', 8); addSolid(x - 0.65, z - 0.35, x + 0.65, z + 0.35, y, y + 0.8) }
  // Simon the shoemaker's house by the square: nails and a cup with his name were found (Agora excavations, 1953)
  { const f = ground(SIMON); inFrame(f, () => { house(q, -5.4, -6.2, 5.4, 6.2, 3.1, r, { front: 'n', open: [-4.6, -0.6] }); q.wood.box(-4.4, -4.7, -1.2, -4.0, 0.62, 0.7, '#7A4E2C', { faces: 'nsewtb' }); for (const s of [-4.2, -1.4]) q.wood.cbox(s, 0, -4.35, 0.1, 0.62, 0.6, '#7A4E2C'); for (let i = 0; i < 8; i++) { q.plain.beam([-4.3 + i * 0.42, 0.72, -4.5], [-4.3 + i * 0.42, 0.75, -4.26], 0.09, 0.05, ['#6B4426', '#8A5A34', '#4E3220'][i % 3]); q.plain.beam([-4.3 + i * 0.42, 1.9, -5.75], [-4.3 + i * 0.42, 1.55, -5.72], 0.12, 0.03, ['#8A5A34', '#6B4426'][i % 2]) } q.plain.box(-5.0, -3.4, -4.4, -2.0, 0.5, 0.56, '#8A5A34', { solid: false }) }) }
  // boundary stone: 'I am the boundary of the Agora'
  { const f = ground(frame(-406, -344.5, 20)); inFrame(f, () => { q.marble.box(-0.16, -0.1, 0.16, 0.1, -0.3, 1.2, PENTELIC2); for (let i = 0; i < 3; i++) q.paint.box(-0.12, 0.1, 0.12 - i * 0.03, 0.104, 1.02 - i * 0.1, 1.05 - i * 0.1, RED, { solid: false, faces: 's' }) }) }
  // public notices, honours and laws on stone all over the west side
  for (let i = 0; i < 26; i++) { const x = -372 + r() * 26 - i * 0.9, z = -462 + i * 4.2 + r() * 3; if (Math.hypot(x + 416, z + 360) < 14) continue; const f = onGround(x, z, 100 + r() * 20); inFrame(f, () => slab(q, 0, 0, 0, 1.2 + r() * 0.8, 0.36)) }
}
const turn = (f, a) => { const t = f.a + a; return { a: t, c: Math.cos((t * Math.PI) / 180), s: Math.sin((t * Math.PI) / 180) } }
// a wall between two points in the present frame
export function wallLocal(b, ax, az, bx, bz, w, y0, y1, col) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), nx = (-dz / L) * w * 0.5, nz = (dx / L) * w * 0.5, P = (x, z, s, y) => [x + nx * s, y, z + nz * s]
  b.two(P(ax, az, 1, y0), P(bx, bz, 1, y0), P(bx, bz, 1, y1), P(ax, az, 1, y1), col, [nx, 0, nz].map((v) => (v * 2) / w)); b.two(P(ax, az, -1, y0), P(bx, bz, -1, y0), P(bx, bz, -1, y1), P(ax, az, -1, y1), col, [-nx, 0, -nz].map((v) => (v * 2) / w))
  b.two(P(ax, az, 1, y1), P(bx, bz, 1, y1), P(bx, bz, -1, y1), P(ax, az, -1, y1), col, [0, 1, 0]); b.two(P(ax, az, 1, y0), P(ax, az, -1, y0), P(ax, az, -1, y1), P(ax, az, 1, y1), col, [-dx / L, 0, -dz / L]); b.two(P(bx, bz, 1, y0), P(bx, bz, -1, y0), P(bx, bz, -1, y1), P(bx, bz, 1, y1), col, [dx / L, 0, dz / L]); if (y0 > 2) b.two(P(ax, az, 1, y0), P(bx, bz, 1, y0), P(bx, bz, -1, y0), P(ax, az, -1, y0), col, [0, -1, 0])
  if (y0 < 2) for (let k = 0; k < Math.ceil(L / 1.2); k++) { const n = Math.ceil(L / 1.2), x = ax + (dx * (k + 0.5)) / n, z = az + (dz * (k + 0.5)) / n; addSolid(x - 0.42, z - 0.42, x + 0.42, z + 0.42, y0, y1) }
}
function slab(q, x, y, z, h, w) { q.marble.box(x - w, z - 0.09, x + w, z + 0.09, y - 0.4, y + h, PENTELIC2); q.marble.box(x - w - 0.04, z - 0.12, x + w + 0.04, z + 0.12, y + h, y + h + 0.1, PENTELIC, { solid: false }); for (let j = 0; j < 14; j++) q.paint.box(x - w * 0.88, z + 0.09, x + w * (0.86 - (j * 37 % 5) * 0.05), z + 0.094, y + h - 0.12 - j * 0.06, y + h - 0.1 - j * 0.06, '#7A3B2C', { solid: false, faces: 's' }) }
function herm(put, q, x, y, z, yaw) { q.lime.box(x - 0.34, z - 0.34, x + 0.34, z + 0.34, y - 0.5, y + 0.16, POROS); put('herm', 'stone', placeStatue(x, y + 0.16, z, 1, yaw)) }
// a plain walled building with a court, for offices and shops
export function house(q, x0, z0, x1, z1, h, r, o = {}) {
  const W = '#D3C2A0', t = 0.45, cx = (x0 + x1) / 2, w = (x1 - x0) * 0.5
  q.lime.box(x0 - 0.05, z0 - 0.05, x1 + 0.05, z1 + 0.05, -2.5, 0.06, POROS)
  const seg = (a, b, c, d, y0 = 0, y1 = h) => { q.plaster.box(a, b, c, d, y0, y1, W, { faces: 'nsewt' }); if (y0 === 0) q.lime.box(a - 0.03, b - 0.03, c + 0.03, d + 0.03, 0, 0.7, '#B8A885', { solid: false, faces: 'nsewt' }) }
  seg(x0, z0, x0 + t, z1); seg(x1 - t, z0, x1, z1); seg(x0, z1 - t, x1, z1); const op = o.open || [cx - 0.8, cx + 0.8]
  seg(x0, z0, op[0], z0 + t); seg(op[1], z0, x1, z0 + t); q.plaster.box(op[0], z0, op[1], z0 + t, 2.4, h, W, { solid: false, faces: 'nsewtb' }); q.wood.box(op[0] - 0.1, z0 - 0.05, op[1] + 0.1, z0 + t + 0.05, 2.25, 2.42, WOODC, { solid: false, faces: 'nsewtb' })
  const m = (z0 + z1) / 2; seg(x0, m - 0.2, cx - 0.6, m + 0.2); seg(cx + 0.6, m - 0.2, x1, m + 0.2); q.plaster.box(cx - 0.6, m - 0.2, cx + 0.6, m + 0.2, 2.2, h, W, { solid: false, faces: 'nsewtb' })
  q.tiles.gable(x0 - 0.5, m - 0.2, x1 + 0.5, z1 + 0.5, h, 1.3, 'x', TILE, { gable: W, in: 0.6 }); q.tiles.shed(x0 - 0.4, z0 - 0.5, x1 + 0.4, z0 + (m - z0) * 0.62, h - 0.7, h + 0.4, 's', TILE2)
}

export const AGORA_KINDS = [
  colKind({ h: 5.71, r0: 0.509, r1: 0.395, cap: 0.5, abacus: 1.14, seg: 2 }), colKind({ h: 5.71, r0: 0.45, r1: 0.36, cap: 0.45, abacus: 1.0, seg: 2 }),
  colKind({ h: 3.0, r0: 0.30, r1: 0.235, cap: 0.3, abacus: 0.7, seg: 2, flutes: 16 }), colKind({ h: 5.1, r0: 0.39, r1: 0.31, cap: 0.4, abacus: 0.92, seg: 2 }),
  colKind({ h: 6.1, r0: 0.33, r1: 0.28, cap: 0.55, order: 'ionic', flutes: 20, base: 0.3, seg: 2, paint: { gold: [0.86, 0.62, 0.26], blue: [0.22, 0.34, 0.62] } }),
]
export function Agora() {
  const d = useMemo(() => {
    const q = pile('marble', 'marbleBig', 'paint', 'tiles', 'wood', 'gold', 'bronze', 'plain', 'lime', 'plaster', 'cloth', 'sway', 'water'), cols = [], st = {}, trees = []
    const put = (name, mat, a) => { const k = name + mat; (st[k] ||= { name, material: { paint: paintedStatue, bronze: bronzeStatue, stone: stoneStatue }[mat], at: [], range: 420 }).at.push(a) }
    hephaisteion(q, cols, put); square(q, cols, put, trees)
    return { geo: Object.entries(q).filter(([, b]) => b.n).map(([k, b]) => [k, b.geometry()]), cols, groups: Object.values(st), trees }
  }, [])
  const kinds = useMemo(treeKinds, [])
  return (
    <group>
      {d.geo.map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow={k !== 'water'} receiveShadow />)}
      <Many kinds={AGORA_KINDS} items={d.cols} material={shaft} near={LITE ? 60 : 200} radius={7} />
      <Many kinds={kinds} items={d.trees} material={treeMaterial} near={LITE ? 90 : 260} radius={10} />
      <Statues groups={d.groups} />
    </group>
  )
}
