// Athens today over the same ground: what still stands (warm stone), what was
// built after 430 BC (cool grey), the modern town, and pale outlines of the
// vanished buildings of 430 BC. Simplified; which stones stand where is not
// exact to the block.
import { useMemo } from 'react'
import { Batch, inFrame, shade } from './build'
import { BASILEIOS, BOULEUTERION, CITYWALL, DIPYLON, HEPHAISTEION, LITE, ODEION, PARTHENON, PNYX, POIKILE, PROPYLAIA, THEATRE, THOLOS, WESTWALL, addSolid, buildNow, frame, heightAt, noise, onRock, rng, streetEdge, toWorld, freeOfHouses } from './plan'
import { GHOST, T } from './era'
import { colKind, columns, doric, pile, placeStatue, steps, triglyphs } from './greek'
import { circuit } from './Acropolis'
import { MATS, shaft, surface } from './materials'
import { stoneStatue } from './figures'
import { Many } from './many'
import { Statues } from './Statues'
import { treeKinds, treeMaterial } from './trees'
import { landMaterial, landTiles } from './Land'

const OLD = '#DCC9A4', OLD2 = '#CDB88F', LATE = T.later, LATE2 = T.laterLight, POR = '#BFA77E'
const block = surface({ roughness: 0.9 }, { color: `vec2 q = wallUv(); float fw = max(fwidth(q.x), fwidth(q.y)); if (abs(normalize(vN).y) < 0.5) { float s = fract(q.y / 3.1), b = fract(q.x / 3.4), v = 1.0 - smoothstep(0.3, 1.8, fw); float w = step(0.30, s) * step(s, 0.76) * step(0.24, b) * step(b, 0.74), bal = step(s, 0.10); diffuseColor.rgb *= mix(0.88, 1.0 - 0.62 * w - 0.22 * bal, v); } else diffuseColor.rgb *= 0.86 + 0.2 * hash21(floor(q / 3.0));` })

function ruins() {
  const q = pile('marble', 'marbleBig', 'paint', 'lime', 'tiles', 'marbleTiles', 'plain', 'wood', 'ghost', 'later'), cols = [], st = {}, r = rng(1687)
  const put = (name, a) => (st[name] ||= { name, material: stoneStatue, at: [], range: 420 }).at.push(a)
  const P = { ...q, big: q.marble }, plain = { plain: true, col: OLD, metope: OLD2, mutules: false }
  // ---------- Parthenon ----------
  inFrame(PARTHENON, () => {
    q.marble.box(-36.8, -17.3, 36.8, 17.3, -6, 0.02, OLD2); steps(q.marble, 34.75, 15.44, [0.516, 0.512, 0.552], 0.7, OLD, { segs: 4 })
    const CX = Array.from({ length: 17 }, (_, i) => (i === 0 ? -33.75 : i === 16 ? 33.75 : (i - 8) * 4.291)), CZ = Array.from({ length: 8 }, (_, i) => (i === 0 ? -14.44 : i === 7 ? 14.44 : (i - 3.5) * 4.296)), S = 1.58, y = S + 10.43
    for (const z of CZ) for (const x of [CX[0], CX[16]]) columns(cols, 0, x, S, z, { col: OLD })
    CX.slice(1, 16).forEach((x, i) => { if (i < 13) columns(cols, 0, x, S, -14.44, { col: OLD }); if (i < 5 || i > 10) columns(cols, 0, x, S, 14.44, { col: OLD }); else if (i < 7) q.marble.cyl(x, S, 14.44, 0.95, 0.9, 1.5 + r() * 4, OLD, 18) })
    const run = (axis, a, b, c, out, axes, h) => doric(P, axis, a, b, c, out, y, triglyphs(axes, h, 0.845).filter((t) => t > a && t < b), { ...plain, lite: true })
    run('x', -34.6, 22, -14.44, -1, CX, 34.6); run('x', -34.6, -12, 14.44, 1, CX, 34.6); run('x', 13, 34.6, 14.44, 1, CX, 34.6); run('z', -15.3, 15.3, 33.75, 1, CZ, 15.3); run('z', -15.3, 15.3, -33.75, -1, CZ, 15.3)
    for (const s of [-1, 1]) for (const t of [-1, 1]) q.marble.wedge([s * 34.2, y + 3.3, t * 16], [s * 34.2, y + 3.3, t * (s < 0 ? 4 : 9)], [s * 34.2, y + (s < 0 ? 6.2 : 4.9), t * (s < 0 ? 4 : 9)], OLD2, [s, 0, 0]); q.marble.wedge([-34.2, y + 3.3, -4], [-34.2, y + 3.3, 4], [-34.2, y + 6.9, 0], OLD2, [-1, 0, 0])
    const F = S + 0.7; q.marble.box(-29.5, -10.86, 29.5, 10.86, S, F, OLD2); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) if (s < 0 || i > 3) columns(cols, 1, s * 28.5, F, (i - 2.5) * 3.98, { col: OLD }); for (let i = 0; i < 14; i++) { const x = -26.4 + i * 3.77, h = i < 4 ? 12 : 1.2 + r() * (s > 0 ? 4 : 2.6); q.marble.box(x, s * 10.86, x + 3.77, s * 9.6, F, F + h, OLD) } } for (const s of [-1, 1]) q.marble.box(-24.6, s * 2.5, -22.6, s * 9.6, F, F + 12, OLD); q.marble.box(-24.6, -2.5, -22.6, 2.5, F + 9.7, F + 12, OLD, { faces: 'nsewtb' })
for (let i = 0; i < 7; i++) for (const z of [15.9, 17.4]) q.later.beam([-9 + i * 3, 0, z], [-9 + i * 3, 13, z], 0.12, 0.12, '#AEB4B8') // scaffolding of the restorers
    for (let j = 1; j < 6; j++) for (const z of [15.9, 17.4]) q.later.beam([-9, j * 2.4, z], [9, j * 2.4, z], 0.1, 0.1, '#AEB4B8')
    for (let i = 0; i < 60; i++) q.marble.cbox(-30 + r() * 62, -0.2, 21 + r() * 12, 0.8 + r(), 0.5 + r() * 0.6, 0.6 + r() * 0.5, r() < 0.2 ? '#F0EADC' : OLD, { solid: true })
  })
  circuit(q, '#C4AE84')
  // ---------- Propylaia ----------
  inFrame(PROPYLAIA, () => {
    q.lime.box(-12, -11, 14, 11, -9, 0.05, OLD2); const cz = [-9.05, -5.42, -2.7, 2.7, 5.42, 9.05], h0 = 1.6, L1 = 2.95; q.marble.box(-11.6, -10.6, 3, 10.6, 0, h0, OLD); q.marble.box(3, -10.6, 13.6, 10.6, 0, L1, OLD); addSolid(-13, -2, 5, 2, 0, L1, ['x', 0, L1])
    for (const z of cz) { columns(cols, 2, -9.8, h0, z, { col: OLD }); columns(cols, 2, 12.6, L1, z, { col: OLD, sy: 0.97 }) } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) columns(cols, 3, -6.2 + i * 3.7, h0, s * 2.75, { col: OLD, sy: i ? 0.6 : 1 })
    const D = { arch: 1.14, fr: 1.2, gei: 0.55, half: 0.8, tw: 0.72, proj: 0.62, ...plain, lite: true }; doric(P, 'z', -9.95, 9.95, 12.6, 1, L1 + 8.53, triglyphs(cz, 9.95, 0.72), D); q.marble.box(-10.6, -9.95, -9, 9.95, h0 + 8.81, h0 + 9.95, OLD, { faces: 'nsewtb', solid: false })
    for (const s of [-1, 1]) q.marble.box(-10.4, s * 9.1, 12.6, s * 10.2, h0, h0 + 10, OLD); let z = -9.1; [[-7.9, -6.45, 3.4], [-5.1, -2.8, 5.4], [-2.1, 2.1, 7.4], [2.8, 5.1, 5.4], [6.45, 7.9, 3.4]].forEach(([a, b, h]) => { q.marble.box(4.2, z, 5.5, a, 0, L1 + 9, OLD); q.marble.box(4.2, a, 5.5, b, L1 + h, L1 + 9, OLD, { faces: 'nsewtb' }); z = b }); q.marble.box(4.2, z, 5.5, 9.1, 0, L1 + 9, OLD)
    for (const [s, x0, zb] of [[-1, -22.2, 24.8], [1, -19.4, 17.6]]) { q.lime.box(x0 - 0.9, s * 10.1, -11.4, s * zb, -17, 1.6, OLD2); q.marble.box(x0, s * 11, x0 + 0.9, s * zb, 1.6, 8.6, OLD); q.marble.box(x0, s * (zb - 0.9), -11.4, s * zb, 1.6, 8.6, OLD); for (const x of [-19.4, -16.8, -14.2]) if (x > x0 + 1.5) columns(cols, 4, x, 1.6, s * 11.5, { col: OLD }) }
    // the little temple of Athena Nike, 420s BC
    q.lime.box(-31, 11.2, -19.6, 25, -20, -0.8, OLD2); inFrame(frame(...toWorld(PROPYLAIA, -25.4, 18.2), PROPYLAIA.a + 5, PROPYLAIA.y - 0.8), () => { const S = steps(q.marble, 4.1, 2.7, [0.28, 0.28, 0.28], 0.3, LATE2); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) columns(cols, 5, s * 3.7, S, -2.32 + i * 1.55, { r: 0.3, col: LATE2, turn: 0 }); q.marble.box(-2.4, -2.2, 2.6, 2.2, S, S + 4.05, LATE2); q.marble.box(-4.1, -2.7, 4.1, 2.7, S + 4.06, S + 5.2, LATE2, { solid: false, faces: 'nsewtb' }); q.marbleTiles.gable(-4.4, -3, 4.4, 3, S + 5.2, 0.8, 'x', LATE2, { gable: LATE }) })
  })
  // ---------- Erechtheion ----------
  { const f = onRock(598, 262, -9); f.y = heightAt(f.x, f.z) - 0.2; inFrame(f, () => {
    const S = 0.9, h = 6.6; q.marble.box(-12, -6.2, 12.4, 6.2, -5, S, LATE2); for (let i = 0; i < 6; i++) columns(cols, 6, 11.6, S, -5.2 + i * 2.08, { r: 0.35, col: LATE2 }); q.marble.box(-11.2, 5.0, 10, 5.7, S, S + h, LATE2); q.marble.box(-11.2, -5.7, 10, -5.0, S, S + h * 0.75, LATE2); q.marble.box(9.4, -5.6, 10, -1.2, S, S + h, LATE2); q.marble.box(9.4, 1.2, 10, 5.6, S, S + h, LATE2); q.marble.box(-11.4, -5.7, -10.7, 5.7, S - 3, S + h, LATE2)
    q.marble.box(10.6, -5.9, 12.2, 5.9, S + h, S + h + 1.5, LATE2, { solid: false, faces: 'nsewtb' }); for (const s of [-1, 1]) q.marble.box(-11.4, s * 5.9, 12.2, s * 4.9, S + h, S + h + 1.5, LATE2, { solid: false, faces: 'nsewtb' })
    q.marble.box(-11, -13, -0.6, -6.2, -5, -1.4, LATE2); for (const x of [-10.2, -7.2, -4.2, -1.2]) columns(cols, 6, x, -1.4, -12.2, { r: 0.4, sy: 1.16, col: LATE2 }); for (const x of [-10.2, -1.2]) columns(cols, 6, x, -1.4, -9.2, { r: 0.4, sy: 1.16, col: LATE2 }); q.marble.box(-11, -13, -0.4, -6, 6.3, 7.8, LATE2, { solid: false, faces: 'nsewtb' }); q.marbleTiles.gable(-11.4, -13.4, 0, -5.8, 7.8, 1.6, 'z', LATE2, { gable: LATE })
    q.marble.box(-10.6, 6.2, -4.6, 9.4, -4, 2.5, LATE2); for (const [x, z] of [[-10, 9], [-8.4, 9], [-6.8, 9], [-5.2, 9], [-10, 7.5], [-5.2, 7.5]]) put('stand_f', placeStatue(x, 2.5, z, 1.3, 0)); q.marble.box(-10.7, 6.2, -4.5, 9.5, 4.8, 5.7, LATE2, { solid: false, faces: 'nsewtb' })
  }) }
  // ---------- Agora ----------
  inFrame(HEPHAISTEION, () => {
    const cx = Array.from({ length: 13 }, (_, i) => (i === 0 ? -15.3 : i === 12 ? 15.3 : (i - 6) * 2.583)), cz = [-6.27, -3.87, -1.29, 1.29, 3.87, 6.27], S = steps(q.marble, 15.89, 6.85, [0.34, 0.35, 0.36], 0.4, OLD, { segs: 4 }), y = S + 5.71, o = { arch: 0.84, fr: 0.83, gei: 0.35, half: 0.45, tw: 0.51, proj: 0.42, ...plain, lite: true }
    q.lime.box(-17.4, -8.4, 17.4, 8.4, -3, 0.02, OLD2); for (const x of cx) for (const z of [cz[0], cz[5]]) columns(cols, 7, x, S, z, { col: OLD }); for (const z of cz.slice(1, 5)) for (const x of [cx[0], cx[12]]) columns(cols, 7, x, S, z, { col: OLD })
    for (const s of [-1, 1]) { doric(P, 'x', -15.75, 15.75, s * 6.27, s, y, triglyphs(cx, 15.75, 0.51), o); doric(P, 'z', -6.72, 6.72, s * 15.3, s, y, triglyphs(cz, 6.72, 0.51), o); q.marble.box(-11.2, s * 3.95, 11.2, s * 3.2, S, y + 1, OLD) } q.marble.box(-7.2, -3.2, -6.4, 3.2, S, y + 1, OLD); q.marbleTiles.gable(-16.2, -7.2, 16.2, 7.2, y + 2.0, 1.75, 'x', OLD, { gable: OLD2, in: 0.5 })
  })
  // the rebuilt Stoa of Attalos
  inFrame(frame(-236, -404, 76, 61), () => {
    const L = 58, W = 10; q.marble.box(-L, -W, L, W, -5, 0.6, LATE2); q.lime.box(-L, -W, L, -W + 0.8, 0.6, 12, LATE); for (const s of [-1, 1]) q.lime.box(s * L, -W, s * (L - 0.8), W, 0.6, 12, LATE); for (let i = 0; i < 45; i++) { const x = -L + 1.4 + (i * (2 * L - 2.8)) / 44; columns(cols, 7, x, 0.6, W - 0.7, { r: 0.4, sy: 0.92, col: LATE2 }); columns(cols, 5, x, 6.9, W - 0.7, { solid: false, col: LATE2 }) } q.marble.box(-L, W - 1.3, L, W - 0.1, 5.85, 6.9, LATE2, { solid: false, faces: 'nsewtb' }); q.marble.box(-L, W - 1.3, L, W - 0.1, 10.96, 12, LATE2, { solid: false, faces: 'nsewtb' }); q.lime.box(-L + 0.8, -W + 0.8, L - 0.8, W - 1.2, 5.85, 6.2, LATE, { faces: 'tb', solid: false }); q.tiles.gable(-L - 0.5, -W - 0.5, L + 0.5, W + 0.5, 12, 2.6, 'x', '#A98C80', { gable: LATE })
  })
  const low = (f, hx, hz, h = 0.5, col = POR) => inFrame({ ...f, y: f.y ?? heightAt(f.x, f.z) }, () => { for (const s of [-1, 1]) { q.lime.box(-hx, s * hz, hx, s * (hz - 0.8), -1, h, col); q.lime.box(s * hx, -hz, s * (hx - 0.8), hz, -1, h * 0.8, col) } })
  low(BOULEUTERION, 11.6, 11.9); low({ ...BASILEIOS }, 3.6, 8.8, 0.4); low(frame(-300, -330, 10), 66, 9, 0.7, T.later); low(frame(-320, -400, 12), 25, 21, 0.8, T.later); inFrame(THOLOS, () => { for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283; q.lime.cbox(Math.cos(a) * 8.9, -0.4, Math.sin(a) * 8.9, 1.2, 0.9, 1.2, POR) } })
  // ---------- theatre, odeion of Herodes, Pnyx, Kerameikos, temple of Zeus ----------
  inFrame(THEATRE, () => { q.marble.cyl(0, -0.2, 0, 10, 10, 0.25, LATE2, 40); for (let i = 0; i < 22; i++) for (let k = 0; k < 26; k++) { const a = Math.PI + ((k + 0.5) / 26) * Math.PI, R = 12.5 + i * 0.86, n = 26, b = a - Math.PI / n / 2 + 0.004, c = a + Math.PI / n / 2 - 0.004; if (i > 13 && noise(i * 0.4, k * 0.4) < 0.5) continue; const y = 0.3 + i * 0.37, Q = (t, r_, yy) => [Math.cos(t) * r_, yy, Math.sin(t) * r_], col = shade(k % 5 === 2 ? POR : T.later, 0.95 + r() * 0.1); q.lime.two(Q(b, R, y), Q(c, R, y), Q(c, R + 0.86, y), Q(b, R + 0.86, y), col, [0, 1, 0]); q.lime.two(Q(b, R, y - 0.37), Q(c, R, y - 0.37), Q(c, R, y), Q(b, R, y), shade(col, 0.85), [-Math.cos(a), 0, -Math.sin(a)]) } for (let i = 0; i < 14; i++) q.lime.box(-16 + i * 2.4, 11, -14 + i * 2.4, 13, -0.5, 0.6 + r() * 1.6, T.later) })
  inFrame(frame(-136, 62, -8, 112), () => { q.lime.box(-46, 24, 46, 27, -14, 9, T.later); for (let i = 0; i < 13; i++) q.lime.archWall('x', -44 + i * 6.8, -37.2 + i * 6.8, 24.2, 26.8, 9, 17 - Math.abs(i - 6) * 0.9, -40.6 + i * 6.8, 3.4, 5.6, T.later); for (let i = 0; i < 20; i++) for (let k = 0; k < 28; k++) { const a = Math.PI + (k / 28) * Math.PI, c = a + Math.PI / 28, R = 11 + i * 1.3, y = -11 + i * 0.95, Q = (t, r_, yy) => [Math.cos(t) * r_, yy, 22 + Math.sin(t) * r_], col = shade(LATE2, 0.96 + 0.06 * (k % 2)); q.marble.two(Q(a, R, y), Q(c, R, y), Q(c, R + 1.3, y), Q(a, R + 1.3, y), col, [0, 1, 0]); q.marble.two(Q(a, R, y - 0.95), Q(c, R, y - 0.95), Q(c, R, y), Q(a, R, y), shade(col, 0.86), [-Math.cos(a), 0, -Math.sin(a)]) } })
  inFrame({ ...frame(PNYX.x, PNYX.z, PNYX.a), y: PNYX.y }, () => { for (let i = 0; i < 34; i++) { const a = Math.PI + 1.57 - 1.45 + (i / 33) * 2.9, R = 62, x = 48 + Math.cos(a) * R, z = Math.sin(a) * R, [wx, wz] = toWorld(frame(PNYX.x, PNYX.z, PNYX.a), x, z), y = heightAt(wx, wz) - PNYX.y; q.lime.cbox(x, y - 1.5, z, 4.4, 4.2, 4.4, T.later, { solid: true }) } q.lime.box(47, -4.8, 57, 4.8, 4, 9.6, T.later); q.lime.box(44, -5.6, 47, 5.6, 4, 8.7, T.later) })
  low(DIPYLON, 16, 17, 1.2); const N = (x, z, a = 0) => ({ ...frame(x, z, a), y: heightAt(x, z) }); for (let i = 0; i < 40; i++) { const t = r(), x = -720 - 260 * t + (i % 2 ? 9 : -9) * 0.54, z = -826 - 164 * t - (i % 2 ? 9 : -9) * 0.84; inFrame(N(x, z, 32), () => q.marble.box(-0.45, -0.15, 0.45, 0.15, -0.5, 1 + r() * 1.6, r() < 0.5 ? T.later : OLD)) }
  for (const line of [CITYWALL, WESTWALL]) for (let i = 0; i < line.length - 1; i++) if (r() < 0.35) { const [ax, az] = line[i], [bx, bz] = line[i + 1], y = heightAt(ax, az); q.lime.wall(ax, az, ax + (bx - ax) * 0.3, az + (bz - az) * 0.3, 3, y - 2, y + 1.6, POR) }
  inFrame(N(590, 250, 0), () => { q.marble.box(-54, -21, 54, 21, -4, 0.8, T.laterDark); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if (i < 5 || j < 1) if (i * 3 + j < 13) columns(cols, 8, 24 + i * 5.4, 0.8, 19 - j * 6.2, { col: LATE2, r: 1 }); for (const x of [-26, -14]) columns(cols, 8, x, 0.8, 19, { col: LATE2 }); q.marble.box(23, 18, 47, 20, 17.7, 19.6, LATE2, { solid: false, faces: 'nsewtb' }); for (let i = 0; i < 11; i++) q.marble.cyl(-2 + i * 1.3, 0.8, 10 + i * 0.3, 0.9, 0.9, 1.2, LATE2, 16) })
  // ---------- outlines of what is gone ----------
  const g = q.ghost, box = (f, hx, hz, h, rise, axis = 'x') => inFrame({ ...f, y: f.y ?? heightAt(f.x, f.z) }, () => { g.box(-hx, -hz, hx, hz, 0, h, '#fff', { solid: false, faces: 'nsew' }); if (rise) g.gable(-hx, -hz, hx, hz, h, rise, axis, '#fff', { thick: 0.01, gable: '#fff', in: 0 }) })
  box(POIKILE, 23, 6.3, 7.6, 2.3); box(BASILEIOS, 3.6, 8.9, 5, 1.4, 'z'); box(BOULEUTERION, 11.9, 12.1, 8, 4); inFrame(THOLOS, () => { g.cyl(0, 0, 0, 9.2, 9.2, 5.5, '#fff', 28, { cap: false }); g.cyl(0, 5.5, 0, 9.7, 0.9, 4.2, '#fff', 28, { cap: false }) })
  inFrame(ODEION, () => { g.box(-31, -34, 31, 34, 0, 7.4, '#fff', { solid: false, faces: 'nsew' }); const C = [[-32, -35], [32, -35], [32, 35], [-32, 35]], n = [[0, 1, -0.4], [0.4, 1, 0], [0, 1, 0.4], [-0.4, 1, 0]]; for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4]; g.wedge([a[0], 7.4, a[1]], [b[0], 7.4, b[1]], [0, 20, 0], '#fff', n[i]) } })
  { const f = onRock(497, 318); f.y = heightAt(f.x, f.z); inFrame(f, () => { g.box(-2.7, -2.7, 2.7, 2.7, 0, 1.7, '#fff', { solid: false }); g.cyl(0, 1.7, 0, 1.3, 0.8, 7.6, '#fff', 12, {}); g.cyl(0, 9.3, 0, 0.5, 0.4, 1.2, '#fff', 10, {}) }) }
  for (const line of [CITYWALL, WESTWALL]) for (let i = 0; i < line.length - 1; i++) { const [ax, az] = line[i], [bx, bz] = line[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 40); for (let k = 0; k < n; k++) { const a = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n], b = [ax + ((bx - ax) * (k + 1)) / n, az + ((bz - az) * (k + 1)) / n], y = Math.max(heightAt(...a), heightAt(...b)); g.wall(...a, ...b, 3, y - 1, y + 20, '#fff', { solid: false }) } }
  return { geo: Object.entries(q).filter(([, b]) => b.n).map(([k, b]) => [k, b.geometry()]), cols, groups: Object.values(st) }
}
const PARKS = [[-330, -400, 175], [-462, -446, 60], [-612, -60, 200], [-478, 430, 300], [-745, -180, 130], [-262, -92, 120], [-700, -800, 95], [590, 250, 120], [880, 60, 230], [860, 330, 200], [1441, -1142, 330], [-900, 250, 170]]
function town() {
  const r = rng(2026), out = [], trees = [], n = LITE ? 46 : 21
  const park = (x, z) => PARKS.some(([a, b, q]) => Math.hypot(x - a, z - b) < q * (0.9 + 0.2 * noise(x * 0.02, z * 0.02))) || Math.hypot(x, z * 1.35) < 262
  for (let z = -3000; z < 2700; z += n) for (let x = -3300; x < 3300; x += n) {
    const d = Math.hypot(x, z); if (d > 3300) continue; const a = Math.floor(noise(x * 0.0021 + 3, z * 0.0021) * 7) * 0.4, px = x + (r() - 0.5) * 3, pz = z + (r() - 0.5) * 3
    if (park(px, pz) || (d < 900 && streetEdge(px, pz) < 9)) { if (r() < (LITE ? 0.35 : 0.22) && !(d < 260) && (Math.hypot(px + 330, pz + 400) > 60) && !freeOfHouses(px, pz, -8)) trees.push([px, heightAt(px, pz) - 0.1, pz, 0.9 + r() * 0.4, 0.8 + r() * 0.5, 0.9 + r() * 0.4, r() * 6, '#ffffff', r() < 0.5 ? 2 : r() < 0.5 ? 0 : 3]); continue }
    const c = Math.cos(a), s = Math.sin(a), gx = x * c + z * s, gz = -x * s + z * c; if (((gx % 88) + 88) % 88 < 13 || ((gz % 66) + 66) % 66 < 11 || r() < 0.08) continue
    const h = heightAt(px, pz); if (h < 3) continue; const low = d < 620 ? 0.55 : 1, H = (8 + r() * 12) * low, k = r(), w = n * (0.72 + r() * 0.24)
    out.push([px, h - 3, pz, w, H + 3, w * (0.8 + r() * 0.3), -a, k < 0.5 ? '#E6E1D6' : k < 0.75 ? '#D9CDB8' : k < 0.9 ? '#D2D3D2' : '#E2C9A8', 0])
  }
  return { out, trees }
}
export function Today() {
  const d = useMemo(() => buildNow(() => {
    const b = new Batch(), w = [1, 1, 1]; b.box(-0.5, -0.5, 0.5, 0.5, 0, 1, w, { solid: false }); const n = new Batch(); n.box(-0.5, -0.5, 0.5, 0.5, 0, 1, w, { solid: false }); n.box(-0.2, -0.3, 0.25, 0.1, 1, 1.14, [0.86, 0.86, 0.86], { solid: false })
    return { ...ruins(), ...town(), kinds: [{ near: n.geometry(), far: b.geometry() }], land: landTiles() }
  }), [])
  const tk = useMemo(treeKinds, []), mat = useMemo(() => landMaterial(true), []), K = useMemo(() => [
    colKind({ h: 10.43, r0: 0.9525, r1: 0.7405, cap: 0.86, abacus: 2.0, seg: LITE ? 2 : 3 }), colKind({ h: 10.05, r0: 0.825, r1: 0.64, cap: 0.8, abacus: 1.72, seg: 2 }), colKind({ h: 8.81, r0: 0.78, r1: 0.605, cap: 0.72, abacus: 1.68, seg: 2 }), colKind({ h: 10.25, r0: 0.52, r1: 0.44, cap: 0.8, order: 'ionic', flutes: 24, base: 0.42, seg: 2 }), colKind({ h: 5.85, r0: 0.53, r1: 0.41, cap: 0.5, abacus: 1.14, seg: 2 }),
    colKind({ h: 4.06, r0: 0.26, r1: 0.22, cap: 0.4, order: 'ionic', flutes: 24, base: 0.24, seg: 2 }), colKind({ h: 6.6, r0: 0.35, r1: 0.29, cap: 0.55, order: 'ionic', flutes: 24, base: 0.3, seg: 2 }), colKind({ h: 5.71, r0: 0.509, r1: 0.395, cap: 0.5, abacus: 1.14, seg: 2 }), colKind({ h: 17.0, r0: 0.96, r1: 0.82, cap: 1.9, order: 'ionic', flutes: 24, base: 0.9, seg: 2 }),
  ], [])
  return (
    <group>
      {d.land.map((g, i) => <mesh key={i} geometry={g} material={mat} receiveShadow castShadow={g.boundingSphere.radius < 900 && g.boundingBox.max.y - g.boundingBox.min.y > 38} />)}
      {d.geo.map(([k, g]) => <mesh key={k} geometry={g} material={k === 'ghost' ? GHOST : k === 'later' ? MATS.plain : MATS[k]} castShadow={k !== 'ghost'} receiveShadow={k !== 'ghost'} renderOrder={k === 'ghost' ? 2 : 0} />)}
      <Many kinds={K} items={d.cols} material={shaft} near={LITE ? 90 : 320} radius={12} />
      <Many kinds={d.kinds} items={d.out} material={block} near={260} radius={20} farCast={!LITE} />
      <Many kinds={tk} items={d.trees} material={treeMaterial} near={LITE ? 60 : 160} max={3000} radius={8} farCast={false} />
      <Statues groups={d.groups} />
    </group>
  )
}
