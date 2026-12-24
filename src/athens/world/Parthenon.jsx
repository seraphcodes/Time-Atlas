// The Parthenon as it stood new, about two years after its sculptures were
// finished (432 BC). Measures after Orlandos and Korres: stylobate
// 69.50 x 30.88 m, 8 x 17 columns 10.43 m high, corner columns closer and
// thicker, floor and beams bowed upwards by 11 cm on the long sides. Inside:
// the two-storeyed colonnade, the pool, and Athena in gold and ivory (438 BC).
// Colours are known only from traces: the scheme here is a careful guess.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { inFrame, shade } from './build'
import { addSolid, LITE, PARTHENON as F, rng, toLocal } from './plan'
import { BLUE, GOLD, PENTELIC, PENTELIC2, RED, colKind, columns, doric, palmette, pile, placeStatue, steps, triglyphs } from './greek'
import { MATS, frieze, shaft } from './materials'
import { bronzeStatue, goldIvory, paintedStatue } from './figures'
import { Many } from './many'
import { Statues } from './Statues'
import { waterMaterial } from './water'

const HX = 34.75, HZ = 15.44, S = 1.58, COL = 10.43
const CX = Array.from({ length: 17 }, (_, i) => (i === 0 ? -33.75 : i === 16 ? 33.75 : (i - 8) * 4.291))
const CZ = Array.from({ length: 8 }, (_, i) => (i === 0 ? -14.44 : i === 7 ? 14.44 : (i - 3.5) * 4.296))
const bow = (x, z) => Math.max(0, 0.11 * (1 - (x / HX) ** 2)) + Math.max(0, 0.06 * (1 - (z / HZ) ** 2))
const FLOOR = S + 0.7 // floor of the inner building
export const NAOS_Y = F.y + FLOOR
const EAVE = S + COL + 1.35 + 1.345 + 0.6
const RISE = 3.75

function build() {
  const q = pile('marble', 'marbleBig', 'paint', 'marbleTiles', 'wood', 'gold', 'coffer', 'cofferWood', 'plain'), P = { ...q, big: q.marbleBig }
  for (const k of ['marble', 'marbleBig', 'paint', 'marbleTiles', 'coffer']) q[k].bend = bow
  const cols = [], st = {}
  const put = (name, mat, a, range) => { const k = name + mat; (st[k] ||= { name, material: { paint: paintedStatue, bronze: bronzeStatue, gold: goldIvory }[mat], at: [], range }).at.push(a) }
  inFrame(F, () => {
    const M = q.marble
    // foundation, showing on the south side where the rock falls away
    q.marble.box(-HX - 2.0, -HZ - 1.9, HX + 2.0, HZ + 1.9, -6, 0.02, '#D8C9A8', { solid: true })
    steps(M, HX, HZ, [0.516, 0.512, 0.552], 0.7, PENTELIC, { segs: 16 })
    // the ring of columns
    const col = (x, z) => { const corner = Math.abs(x) > 33 && Math.abs(z) > 14; columns(cols, 0, x, S + bow(x, z), z, { s: corner ? 1.022 : 1, r: 0.95 }) }
    for (const x of CX) { col(x, CZ[0]); col(x, CZ[7]) }
    for (const z of CZ.slice(1, 7)) { col(CX[0], z); col(CX[16], z) }
    const y = S + COL, eX = 33.75 + 0.885, eZ = 14.44 + 0.885
    const tx = triglyphs(CX, eX, 0.845), tz = triglyphs(CZ, eZ, 0.845), o = { lite: LITE }
    doric(P, 'x', -eX, eX, 14.44, 1, y, tx, o); doric(P, 'x', -eX, eX, -14.44, -1, y, tx, o)
    doric(P, 'z', -eZ, eZ, 33.75, 1, y, tz, o); doric(P, 'z', -eZ, eZ, -33.75, -1, y, tz, o)
    // metopes: Lapiths against centaurs on the south, Troy, Amazons, giants on the other sides
    const my = y + 1.36, r = rng(92), near = LITE ? 120 : 420
    for (let i = 0; i < tx.length - 1; i++) { const x = (tx[i] + tx[i + 1]) / 2; put(i % 3 === 1 ? 'duel' : 'centaur', 'paint', { ...placeStatue(x, my + 0.13, eZ - 0.09, 0.66, r() < 0.5 ? 0 : 0, 0.5), sx: r() < 0.5 ? 0.78 : -0.78 * -1 }, near); put(i % 4 ? 'duel' : 'fight_m', 'paint', placeStatue(x, my + 0.1, -eZ + 0.09, 0.66, 180, 0.5), near) }
    for (let i = 0; i < tz.length - 1; i++) { const z = (tz[i] + tz[i + 1]) / 2; put(i % 2 ? 'duel' : 'fight_m', 'paint', placeStatue(eX - 0.09, my + 0.1, z, 0.66, 90, 0.5), near); put(i % 3 ? 'duel' : 'team', 'paint', placeStatue(-eX + 0.09, my + 0.1, z, i % 3 ? 0.66 : 0.52, -90, 0.5), near) }
    const ROBE = ['#C08470', '#6F8296', '#D9CDB4', '#A9713F', '#8D4B3A', '#7C8560', '#CDB68A', '#5D6F92']; let ri = 0
    // pediments: the floor is the cornice, the back wall painted
    for (const s of [-1, 1]) {
      const X = s * (eX - 0.55), n = [s, 0, 0], W = eZ + 0.72, y0 = EAVE
      q.paint.wedge([X, y0 - 0.02, -W], [X, y0 - 0.02, W], [X, y0 + RISE - 0.1, 0], shade(BLUE, 0.85), n)
      // raking cornice
      for (const t of [-1, 1]) for (let k = 0; k < 6; k++) { const a = k / 6, b = (k + 1) / 6, A = [0, y0 + RISE * (1 - a), t * W * a], B = [0, y0 + RISE * (1 - b), t * W * b]; q.marble.beam([s * (eX + 0.2), A[1] + 0.1, A[2]], [s * (eX + 0.2), B[1] + 0.1, B[2]], 1.65, 0.34, PENTELIC); q.paint.beam([s * (eX + 1.04), A[1] + 0.14, A[2]], [s * (eX + 1.04), B[1] + 0.14, B[2]], 0.03, 0.12, k % 2 ? RED : RED, { ends: false }); q.marble.beam([s * (eX + 0.32), A[1] + 0.36, A[2]], [s * (eX + 0.32), B[1] + 0.36, B[2]], 1.75, 0.2, PENTELIC2) }
      palmette(q.marble, s * (eX + 0.35), y0 + RISE + 0.4, 0, 2.5, 'z', PENTELIC, '#E6D7B4'); for (const t of [-1, 1]) palmette(q.marble, s * (eX + 0.35), y0 + 0.4, t * (W - 0.5), 1.35, 'z', PENTELIC, '#E6D7B4')
      const f = (name, z, k = 1, dy = 0, flip = 1) => put(name, 'paint', { ...placeStatue(X + s * 0.62, y0 + dy, -s * z, k * 1.62, s * 90, 0.95), cloth: /team|horse/.test(name) ? '#DCCFB8' : ROBE[(ri++ * 7) % ROBE.length] }, 700)
      if (s > 0) { // east: the birth of Athena from the head of Zeus
        f('zeus', -0.9, 1.10); f('stride_f', 1.5, 1.06); f('stand_f', 3.3, 0.96); f('poseidon', -3.1, 0.90); f('stand_f', -4.7, 0.88); f('stride_f', 5.0, 0.82); f('sit_f', -6.4, 1.0); f('sit_f', 6.6, 1.0); f('sit_m', -7.9, 0.90); f('recline_m', 9.6, 0.95); f('recline_f', -9.9, 1.0); f('sit_f', 8.1, 0.82); f('horsehead', 13.0, 0.78, -1.25); f('horsehead', 12.1, 0.8, -1.15); f('horsehead', -12.7, 0.78, -1.2); f('horsehead', -13.4, 0.72, -1.2)
      } else { // west: Athena and Poseidon quarrel over the land
        f('stride_f', -1.15, 1.05); f('poseidon', 1.25, 0.98); f('team', -4.6, 0.80); f('team', 4.6, 0.80); f('stand_f', -6.6, 0.76); f('stand_f', 6.6, 0.76); f('sit_f', -8.1, 0.94); f('sit_f', 8.0, 0.94); f('sit_m', -9.6, 0.76); f('sit_f', 9.5, 0.76); f('recline_m', 11.8, 0.70); f('recline_m', -12.2, 0.66)
        q.wood.cyl(X + s * 0.9, y0, 0.1, 0.16, 0.1, 2.6, '#8A7A50', 6); for (let i = 0; i < 9; i++) q.plain.cyl(X + s * (0.7 + (i % 3) * 0.2), y0 + 2.0 + (i % 4) * 0.25, 0.1 + ((i * 37) % 11) / 8 - 0.6, 0.30, 0.03, 0.5, '#6E8A55', 6)
      }
    }
    // roof of marble tiles; palmettes along the eaves
    const E = eZ + 0.72
    for (let k = 0; k < 16; k++) { const a = -eX + (2 * eX * k) / 16, b = -eX + (2 * eX * (k + 1)) / 16; q.marbleTiles.gable(a, -E, b, E, EAVE + 0.12, RISE, 'x', PENTELIC, { thick: 0.12, under: '#8A6A48' }) }
    for (let i = 0; i < (LITE ? 34 : 98); i++) { const x = -eX + (2 * eX * (i + 0.5)) / (LITE ? 34 : 98); for (const s of [-1, 1]) if (LITE) q.marble.box(x - 0.13, s * E - 0.04, x + 0.13, s * E + 0.04, EAVE + 0.1, EAVE + 0.48, PENTELIC2, { solid: false }); else palmette(q.marble, x, EAVE + 0.08, s * E, 0.46, 'x', i % 2 ? PENTELIC : '#E2CDA2', '#C98A5A') }
    // ceiling of the walk round the temple
    const cy = S + COL + 1.35 + 1.3
    const ceil = (x0, z0, x1, z1) => { for (let x = x0; x < x1 - 0.1; x += 6) q.coffer.box(x, z0, Math.min(x + 6, x1), z1, cy, cy + 0.3, '#ffffff', { faces: 'b', solid: false }) }
    ceil(-eX + 1, -eZ + 1, eX - 1, -10.86); ceil(-eX + 1, 10.86, eX - 1, eZ - 1); ceil(-eX + 1, -10.86, -23, 10.86); ceil(23, -10.86, eX - 1, 10.86)

    // ---------- the inner building ----------
    const IX = 29.5, IZ = 10.86, y1 = FLOOR + 10.05, WALL = PENTELIC
    steps(M, IX, IZ, [0.35, 0.35], 0.42, PENTELIC2, { y0: S, segs: 12 })
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) columns(cols, 1, s * (IX - 0.98), FLOOR + bow(28, 0), (i - 2.5) * 3.98, { r: 0.82 })
    const wall = (x0, z0, x1, z1, y0, h, o = {}) => q.marble.box(x0, z0, x1, z1, y0, h, WALL, { faces: 'nsewtb', ...o })
    const xW = [-24.6, -22.6], xC = [-9.2, -8.2], xE = [21.7, 23.7], zi = 9.6
    for (const s of [-1, 1]) for (let k = 0; k < 12; k++) { const a = -26.4 + (52.8 * k) / 12, b = -26.4 + (52.8 * (k + 1)) / 12; wall(a, s > 0 ? zi : -IZ, b, s > 0 ? IZ : -zi, FLOOR, y1 + 0.1); wall(a, s > 0 ? zi - 0.0 : -IZ - 0.06, b, s > 0 ? IZ + 0.06 : -zi, FLOOR, FLOOR + 1.17, { solid: false }) }
    // end walls with their tall doors; two windows beside the east door
    const DW = 2.46, DH = 9.75
    for (const [a, b, win] of [[...xW, false], [...xE, true]]) {
      for (const s of [-1, 1]) {
        if (!win) wall(a, s > 0 ? DW : -zi, b, s > 0 ? zi : -DW, FLOOR, y1 + 2.4)
        else { const w0 = 5.3, w1 = 7.5; const z = (u, v) => (s > 0 ? [u, v] : [-v, -u]); for (const [u, v, h0, h1] of [[DW, w0, FLOOR, y1 + 2.4], [w1, zi, FLOOR, y1 + 2.4], [w0, w1, FLOOR, FLOOR + 3.6], [w0, w1, FLOOR + 6.6, y1 + 2.4]]) { const [p, r_] = z(u, v); wall(a, p, b, r_, h0, h1) } for (const [u, v] of [[w0 - 0.18, w0], [w1, w1 + 0.18]]) { const [p, r_] = z(u, v); q.marble.box(a - 0.05, p, b + 0.05, r_, FLOOR + 3.4, FLOOR + 6.8, PENTELIC2, { solid: false, faces: 'nsewtb' }) } for (const [h0, h1] of [[3.42, 3.6], [6.6, 6.8]]) { const [p, r_] = z(w0, w1); q.marble.box(a - 0.05, p, b + 0.05, r_, FLOOR + h0, FLOOR + h1, PENTELIC2, { solid: false, faces: 'nsewtb' }) } }
      }
      wall(a, -DW, b, DW, FLOOR + DH, y1 + 2.4)
      const out = win ? b : a, s = win ? 1 : -1, inn = win ? a : b
      for (const t of [-1, 1]) {
        q.marble.box(out - 0.02 * s, t * DW, out + 0.16 * s, t * (DW + 0.5), FLOOR, FLOOR + DH + 0.5, PENTELIC2, { solid: false })
        // bronze-studded wooden doors, standing open inwards
        const X0 = inn - s * 0.08, X1 = X0 - s * 2.3; q.wood.box(X0, t * (DW - 0.02), X1, t * (DW + 0.12), FLOOR, FLOOR + DH - 0.05, '#6B4426', { faces: 'nsewt' })
        for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) q.gold.cyl(X0 + (X1 - X0) * (0.18 + j * 0.32), FLOOR + 0.8 + i * 1.6, t * (DW - 0.05), 0.09, 0.02, 0.05, GOLD, 6); for (let i = 0; i < 6; i++) q.gold.box(X0, t * (DW - 0.05), X1, t * (DW - 0.02), FLOOR + 1.45 + i * 1.6, FLOOR + 1.6 + i * 1.6, GOLD, { solid: false })
      }
      q.marble.box(out - 0.02 * s, -DW - 0.5, out + 0.3 * s, DW + 0.5, FLOOR + DH, FLOOR + DH + 0.75, PENTELIC2, { solid: false, faces: 'nsewtb' })
    }
    wall(xC[0], -zi, xC[1], zi, FLOOR, y1 + 2.4)
    // beam over the inner columns and the frieze course round the whole block (160 m)
    for (const s of [-1, 1]) for (let k = 0; k < 12; k++) { const a = -IX + 0.1 + (2 * (IX - 0.1) * k) / 12, b = -IX + 0.1 + (2 * (IX - 0.1) * (k + 1)) / 12; q.marbleBig.box(a, s * IZ, b, s * (IZ - 1.2), y1, y1 + 2.25, PENTELIC, { solid: false, faces: 'nsewb' }); q.paint.box(a, s * (IZ + 0.05), b, s * (IZ - 0.02), y1 + 0.98, y1 + 1.06, RED, { solid: false, faces: 'nsb' }); q.paint.box(a, s * (IZ + 0.1), b, s * (IZ - 0.02), y1 + 2.09, y1 + 2.25, shade(BLUE, 1.1), { solid: false, faces: 'nsb' }) }
    for (const s of [-1, 1]) { q.marbleBig.box(s * (IX - 0.1), -IZ, s * (IX - 1.5), IZ, y1, y1 + 2.25, PENTELIC, { solid: false, faces: 'nsewb' }); q.paint.box(s * (IX - 0.05), -IZ, s * (IX - 0.12), IZ, y1 + 0.98, y1 + 1.06, RED, { solid: false, faces: 'ewb' }); q.paint.box(s * IX, -IZ, s * (IX - 0.12), IZ, y1 + 2.09, y1 + 2.25, shade(BLUE, 1.1), { solid: false, faces: 'ewb' }) }

    // ---------- the great room ----------
    const lx = Array.from({ length: 10 }, (_, i) => 19.2 - i * 2.61), hl = 7.1, zc = 4.95
    for (const s of [-1, 1]) for (const x of lx) { columns(cols, 2, x, FLOOR, s * zc, { r: 0.56 }); columns(cols, 3, x, FLOOR + hl + 0.95, s * zc, { solid: false }) }
    for (let i = 1; i < 4; i++) { const z = -zc + (2 * zc * i) / 4; columns(cols, 2, lx[9], FLOOR, z, { r: 0.56 }); columns(cols, 3, lx[9], FLOOR + hl + 0.95, z, { solid: false }) }
    const beam = (yy, h, t, k) => { for (const s of [-1, 1]) q.marble.box(lx[9] - t, s * zc - t, xE[0], s * zc + t, yy, yy + h, k, { solid: false, faces: 'nsewtb' }); q.marble.box(lx[9] - t, -zc, lx[9] + t, zc, yy, yy + h, k, { solid: false, faces: 'nsewtb' }) }
    beam(FLOOR + hl, 0.75, 0.46, PENTELIC); beam(FLOOR + hl + 0.75, 0.2, 0.56, PENTELIC2); beam(FLOOR + hl + 0.95 + 3.85, 0.65, 0.4, PENTELIC)
    for (const [yy, t, k] of [[FLOOR + hl + 0.62, 0.48, BLUE], [FLOOR + hl + 4.95, 0.42, RED]]) { for (const s of [-1, 1]) q.paint.box(lx[9] - t, s * zc - t, xE[0], s * zc + t, yy, yy + 0.1, k, { solid: false, faces: 'nsew' }); q.paint.box(lx[9] - t, -zc, lx[9] + t, zc, yy, yy + 0.1, k, { solid: false, faces: 'nsew' }) }
    const top = FLOOR + hl + 5.45
    q.cofferWood.box(xC[1], -zi, xE[0], zi, top, top + 0.2, '#ffffff', { solid: false, faces: 'b' }); q.cofferWood.box(xW[1], -zi, xC[0], zi, top, top + 0.2, '#ffffff', { solid: false, faces: 'b' })
    // painted band under the ceiling and a dado, both guesses in the manner of the time
    for (const s of [-1, 1]) for (const [x0, x1] of [[xC[1], xE[0]], [xW[1], xC[0]]]) { q.paint.box(x0, s * zi, x1, s * (zi - 0.03), top - 0.55, top, shade(BLUE, 0.9), { solid: false, faces: 'ns' }); q.gold.box(x0, s * zi, x1, s * (zi - 0.05), top - 0.62, top - 0.55, GOLD, { solid: false, faces: 'nsb' }) }
    // the pool that kept the air moist for the ivory (Pausanias 5.11.10), its rim one step high
    const B = [5.2, 14.4, 2.9]
    q.marble.box(B[0] - 0.55, -B[2] - 0.55, B[1] + 0.55, -B[2], FLOOR, FLOOR + 0.16, PENTELIC2); q.marble.box(B[0] - 0.55, B[2], B[1] + 0.55, B[2] + 0.55, FLOOR, FLOOR + 0.16, PENTELIC2); q.marble.box(B[0] - 0.55, -B[2], B[0], B[2], FLOOR, FLOOR + 0.16, PENTELIC2); q.marble.box(B[1], -B[2], B[1] + 0.55, B[2], FLOOR, FLOOR + 0.16, PENTELIC2); q.marble.box(B[0], -B[2], B[1], B[2], FLOOR - 0.01, FLOOR + 0.015, '#4A5560', { solid: false, faces: 't' })
    addSolid(B[0], -B[2], B[1], B[2], FLOOR, FLOOR + 3)
    // Athena Parthenos on her base, 11.5 m in all
    const ax = -1.4, bh = 1.25
    q.marble.box(ax - 2.04, -4.02, ax + 2.04, 4.02, FLOOR, FLOOR + 0.24, PENTELIC2); q.paint.box(ax - 1.9, -3.86, ax + 1.9, 3.86, FLOOR + 0.24, FLOOR + bh - 0.16, '#3A4250', { solid: false, faces: 'nsew' }); q.marble.box(ax - 2.04, -4.02, ax + 2.04, 4.02, FLOOR + bh - 0.16, FLOOR + bh, PENTELIC2)
    // Pandora and the gods on the base, gilded
    for (let i = 0; i < 9; i++) put(['stand_f', 'stride_f', 'stand_f', 'poseidon'][i % 4], 'gold', placeStatue(ax + 1.92, FLOOR + 0.27, -3.4 + i * 0.85, 0.42, 90, 0.35))
    const k = (11.5 - bh) / 2.17
    put('parthenos', 'gold', placeStatue(ax - 0.35, FLOOR + bh, 0.35, k, 90))
    // offerings round the room: tables, tripods, shields between the columns
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = 17.6 - i * 5.2, z = s * 8.7; q.wood.box(x - 0.8, z - 0.35, x + 0.8, z + 0.35, FLOOR + 0.78, FLOOR + 0.86, '#6B4426', { solid: true, faces: 'nsewtb' }); for (const [a, b] of [[-0.7, -0.28], [0.7, -0.28], [-0.7, 0.28], [0.7, 0.28]]) q.wood.cbox(x + a, FLOOR, z + b, 0.08, 0.8, 0.08, '#6B4426'); for (let j = 0; j < 4; j++) q.gold.lathe(x - 0.55 + j * 0.36, FLOOR + 0.86, z, [[0.05, 0], [0.06, 0.03], [0.02, 0.08], [0.09, 0.15], [0.11, 0.2]], j % 2 ? '#D9A441' : '#C9C6BC', 8) }
    for (const s of [-1, 1]) for (let i = 1; i < 9; i += 2) { const x = lx[i] + 1.3; tripod(q, x, FLOOR, s * 9.0, 1.35) }
    // ---------- the west room: the treasury ----------
    for (const x of [-19.2, -12.8]) for (const z of [-3.4, 3.4]) columns(cols, 4, x, FLOOR, z, { r: 0.62, turn: 90 })
    q.wood.box(-19.8, -3.9, -12.2, -2.9, FLOOR + 11.6, top, '#7A5230', { solid: false, faces: 'nsewb' }); q.wood.box(-19.8, 2.9, -12.2, 3.9, FLOOR + 11.6, top, '#7A5230', { solid: false, faces: 'nsewb' })
    const r2 = rng(8)
    for (let i = 0; i < 15; i++) { const s = i % 2 ? 1 : -1, x = -21.2 + (i % 8) * 1.55, z = s * (8.6 - r2() * 0.3); q.wood.box(x - 0.55, z - 0.35, x + 0.55, z + 0.35, FLOOR, FLOOR + 0.62, ['#7A5230', '#6B4426', '#5C3A22'][i % 3], { faces: 'nsewt' }); q.gold.box(x - 0.56, z - 0.36, x + 0.56, z + 0.36, FLOOR + 0.42, FLOOR + 0.47, '#B98A3C', { solid: false, faces: 'nsew' }) }
    for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, x = -21.4 + i * 1.25, X = [x, FLOOR + 2.7, s * (zi - 0.08)]; q.gold.cyl(X[0], X[1] - 0.45, X[2], 0.01, 0.45, 0.45, '#C08E44', 14, { cap: false }); q.gold.cyl(X[0], X[1], X[2], 0.45, 0.01, 0.45, '#C08E44', 14, { cap: false }) }
  })
  // the frieze: pictures laid along the top of the inner building
  const fr = new THREE.BufferGeometry(), pos = [], uv = [], nor = [], w = 6.15, y0 = F.y + FLOOR + 10.05 + 1.07, h = 1.02, row = 341 / 1024
  inFrame(F, () => {
    const IX = 29.5, IZ = 10.86, strip = (ax, az, bx, bz, rowOf, dir) => {
      const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / w)), nx = -(bz - az) / L, nz = (bx - ax) / L
      for (let i = 0; i < n; i++) {
        const c = (t) => { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; return [F.x + x * F.c - z * F.s, F.z + x * F.s + z * F.c, bow(x, z)] }
        const A = c(i / n), B = c((i + 1) / n), R = rowOf(i / n, i), v0 = 1 - row * (R + 1) + 0.002, v1 = 1 - row * R - 0.002, u0 = dir > 0 ? 0 : 1, u1 = dir > 0 ? 1 : 0, N = [nx * F.c - nz * F.s, 0, nx * F.s + nz * F.c]
        const V = [[A, 0, u0, v0], [B, 0, u1, v0], [B, 1, u1, v1], [A, 0, u0, v0], [B, 1, u1, v1], [A, 1, u0, v1]]
        for (const [p, t, u, v] of V) { pos.push(p[0], y0 + p[2] + t * h, p[1]); uv.push(u, v); nor.push(...N) }
      }
    }
    // everyone moves from the south-west corner and the west towards the east front
    strip(-IX, IZ + 0.01, IX, IZ + 0.01, (t) => (t < 0.62 ? 0 : 1), 1)
    strip(IX, -IZ - 0.01, -IX, -IZ - 0.01, (t) => (t > 0.38 ? 0 : 1), -1)
    strip(IX - 0.08, IZ, IX - 0.08, -IZ, (t, i) => (i === 1 || i === 2 ? 2 : 1), 1)
    strip(-IX + 0.08, -IZ, -IX + 0.08, IZ, () => 0, 1)
  })
  fr.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fr.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); fr.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  return { geo: Object.fromEntries(Object.entries(q).filter(([, b]) => b.n).map(([k2, b]) => [k2, b.geometry()])), cols, groups: Object.values(st), fr }
}
export function tripod(q, x, y, z, h, col = '#B9853B') {
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, X = Math.cos(a), Z = Math.sin(a); q.gold.beam([x + X * h * 0.24, y, z + Z * h * 0.24], [x + X * h * 0.2, y + h * 0.78, z + Z * h * 0.2], 0.045 * h, 0.03 * h, col) }
  q.gold.lathe(x, y + h * 0.6, z, [[0.03, 0], [0.18, 0.05], [0.25, 0.16], [0.24, 0.24], [0.27, 0.26]], col, 12, h)
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, X = x + Math.cos(a) * h * 0.24, Z = z + Math.sin(a) * h * 0.24; for (let k = 0; k < 8; k++) { const p = (t) => { const b = (t / 8) * 6.283; return [X + Math.cos(b) * 0.075 * h * -Math.sin(a), y + h * 0.96 + Math.sin(b) * 0.075 * h, Z + Math.cos(b) * 0.075 * h * Math.cos(a)] }; q.gold.beam(p(k), p(k + 1), 0.02 * h, 0.02 * h, col, { ends: false }) } }
}
const paintCap = { echinus: undefined, abacus: undefined }
const KINDS = [
  colKind({ h: COL, r0: 0.9525, r1: 0.7405, cap: 0.86, abacus: 2.0, seg: LITE ? 2 : 4, rings: 8, paint: paintCap }),
  colKind({ h: 10.05, r0: 0.825, r1: 0.64, cap: 0.80, abacus: 1.72, seg: LITE ? 2 : 3 }),
  colKind({ h: 7.1, r0: 0.557, r1: 0.42, cap: 0.5, abacus: 1.18, seg: 2 }),
  colKind({ h: 3.85, r0: 0.40, r1: 0.31, cap: 0.34, abacus: 0.86, seg: 2 }),
  colKind({ h: 11.6, r0: 0.62, r1: 0.52, cap: 0.95, order: 'ionic', flutes: 24, base: 0.55, seg: 2, paint: { gold: [0.86, 0.62, 0.26], blue: [0.22, 0.34, 0.62] } }),
]
const water = waterMaterial()

export function Parthenon() {
  const d = useMemo(build, []), lamp = useRef()
  const pool = useMemo(() => { const g = new THREE.PlaneGeometry(9.2, 5.8); g.rotateX(-Math.PI / 2); return g }, [])
  const at = useMemo(() => [F.x + 9.8 * F.c, F.y + FLOOR + 0.11, F.z + 9.8 * F.s], []), L = useMemo(() => [F.x + 4.5 * F.c, F.y + FLOOR + 8.2, F.z + 4.5 * F.s], [])
  useFrame(({ camera }) => {
    if (!lamp.current) return
    const [u, v] = toLocal(F, camera.position.x, camera.position.z), inn = u > -24 && u < 26 && Math.abs(v) < 11 && camera.position.y < F.y + 14
    lamp.current.intensity += ((inn ? 46 : 0) - lamp.current.intensity) * 0.06
  })
  return (
    <group>
      {Object.entries(d.geo).map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow receiveShadow />)}
      <Many kinds={KINDS} items={d.cols} material={shaft} near={LITE ? 90 : 420} radius={9} />
      <mesh geometry={d.fr} material={frieze} receiveShadow />
      <Statues groups={d.groups} />
      <mesh geometry={pool} material={water} position={at} rotation-y={(-F.a * Math.PI) / 180} />
      {!LITE && <pointLight ref={lamp} position={L} color="#FFE2B4" intensity={0} distance={34} decay={1.6} />}
    </group>
  )
}
