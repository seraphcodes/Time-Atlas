// The Acropolis round the Parthenon: the walls, the Propylaia as the builders
// left it in 432 BC, Athena Promachos, and the open sanctuaries. The marble
// temple of Athena Nike and the Erechtheion do not stand yet.
import { useMemo } from 'react'
import { inFrame, shade } from './build'
import { CIRCUIT, addSolid, LITE, PARTHENON, PROPYLAIA as F, RAMP, WALLED_AT, frame, heightAt, onRock, rng, toWorld } from './plan'
import { PENTELIC, PENTELIC2, POROS, RED, colKind, columns, doric, pile, placeStatue, triglyphs } from './greek'
import { MATS, shaft } from './materials'
import { bronzeStatue, paintedStatue, stoneStatue } from './figures'
import { Many } from './many'
import { Statues } from './Statues'
import { tripod } from './Parthenon'
import { treeKinds, treeMaterial } from './trees'

export function circuit(q, WALLC = '#BFB091') {
  // the wall follows the rim: cut limestone, about 1.2 m higher than the ground inside
  const n = CIRCUIT.length, r = rng(3)
  for (let i = 0; i < n; i++) {
    const [ax, az] = CIRCUIT[i], [bx, bz] = CIRCUIT[(i + 1) % n], L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(L / 7)), nx = (bz - az) / L, nz = -(bx - ax) / L
    if (ax < -128 && bx < -128 && az > -52) continue // the gate side
    for (let j = 0; j < k; j++) {
      const u = j / k, v = (j + 1) / k, x0 = ax + (bx - ax) * u, z0 = az + (bz - az) * u, x1 = ax + (bx - ax) * v, z1 = az + (bz - az) * v, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2
      const top = Math.max(heightAt(mx - nx * 2.6, mz - nz * 2.6), heightAt(mx + nx * -2.6, mz + nz * -2.6)) + 1.25, drop = WALLED_AT(mx, mz)
      const bot = top - 1.25 - drop - 5
      q.lime.wall(x0, z0, x1, z1, 2.3, bot, top, shade(WALLC, 0.96 + r() * 0.06), { over: 0.12, faces: 'nsewt' })
      q.lime.wall(x0, z0, x1, z1, 2.6, top - 0.02, top + 0.16, '#D6C8A6', { over: 0.12, solid: false, faces: 'nsewt' })
      if (drop > 6 && j % 2 === 0 && az > 0) { const a = [mx, mz]; inFrame(frame(a[0], a[1], (Math.atan2(bz - az, bx - ax) * 180) / Math.PI), () => q.lime.box(-1, -2.4, 1, 2.4, bot, top - 2.6, shade(WALLC, 0.92), { solid: false, faces: 'nsewt' })) }
    }
  }
  // drums and beams of the temples burnt by the Persians in 480, built into the north wall in plain sight
  const at = (t) => { const [ax, az] = CIRCUIT[2], [bx, bz] = CIRCUIT[3], d = Math.hypot(bx - ax, bz - az), m = [ax + (bx - ax) * t, az + (bz - az) * t]; return [m[0] + ((bz - az) / d) * 1.05, m[1] - ((bx - ax) / d) * 1.05] }
  for (let i = 0; i < 13; i++) { const [x, z] = at(0.06 + i * 0.07), y = heightAt(x + 3, z + 6) - 2.4; for (let k = 0; k < 2; k++) q.marble.cyl(x, y - k * 1.5, z, 0.95, 0.95, 1.45, '#D8CCB2', 14) }
}

function propylaia(q, cols, put) {
  const M = q.marble
  inFrame(F, () => {
    // west flight of four steps, the lowest of darker stone
    const h0 = 1.6, front = -10.6, dw = 4.2, east = 12.6, HW = 10.1, L1 = h0 + 1.35
    q.lime.box(-12, -11, 14, 11, -9, 0.05, POROS, { solid: true })
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) q[i ? 'marble' : 'eleusis'].box(front - 1.05 - (3 - i) * 0.36, s * 1.95, dw - 1.4, s * 10.6, i * 0.4, (i + 1) * 0.4, i ? PENTELIC : '#5C646C', { solid: true, faces: 'nswt' })
    // the way for animals and carts through the middle, a plain ramp
    q.lime.quad([front - 2.2, 0, 1.95], [dw + 1, L1, 1.95], [dw + 1, L1, -1.95], [front - 2.2, 0, -1.95], '#CDBD9A'); import_ramp(front - 2.2, dw + 1, 0, L1)
    // west porch: six Doric columns, the middle span wider; behind them two rows of three Ionic ones
    const cz = [-9.05, -5.42, -2.70 - 0.0, 2.70, 5.42, 9.05].map((z) => z), H = 8.81
    for (const z of cz) columns(cols, 0, front + 0.8, h0, z, { r: 0.78 })
    const tz = triglyphs(cz, 9.95, 0.72), yW = h0 + H, D = { arch: 1.14, fr: 1.2, gei: 0.55, half: 0.8, tw: 0.72, proj: 0.62, metope: shade(PENTELIC, 0.94) }
    doric({ ...q, big: q.marbleBig }, 'z', -9.95, 9.95, front + 0.8, -1, yW, tz, D)
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) columns(cols, 1, front + 4.4 + i * 3.7, h0, s * 2.75, { r: 0.55, turn: 90 })
    const beamY = h0 + 10.25
    for (const s of [-1, 1]) q.marbleBig.box(front + 1.4, s * 2.35, dw, s * 3.15, beamY, beamY + 1.0, PENTELIC, { solid: false, faces: 'nsewb' })
    // side walls of the hall; lifting bosses were never cut away
    for (const s of [-1, 1]) {
      M.box(front + 0.2, s * 9.1, east, s * 10.2, h0, yW + 2.35, PENTELIC, { faces: 'nsewt' }); q.eleusis.box(front + 0.2, s * 9.06, dw, s * 9.1, h0, h0 + 1.17, '#5C646C', { solid: false, faces: 'ns' })
      const r = rng(41 + s); for (let i = 0; i < 24; i++) for (let j = 0; j < 6; j++) if (r() < 0.7) M.cbox(front + 1.2 + i * 0.96, h0 + 1.6 + j * 1.25, s * 10.27, 0.2, 0.16, 0.16, PENTELIC2)
    }
    // the wall with five doors, five steps up from the hall
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) q[i === 4 ? 'eleusis' : 'marble'].box(dw - 1.5 + i * 0.3, s * 1.95, dw + 0.6, s * 9.1, h0 + i * 0.27, h0 + (i + 1) * 0.27, i === 4 ? '#5C646C' : PENTELIC, { faces: 'nswt', solid: true })
    const doors = [[-7.9, -6.45], [-5.1, -2.8], [-2.1, 2.1], [2.8, 5.1], [6.45, 7.9]], hd = [3.4, 5.4, 7.4, 5.4, 3.4]
    let z = -9.1
    doors.forEach(([a, b], i) => {
      const y0 = i === 2 ? h0 - 1 : L1
      M.box(dw, z, dw + 1.3, a, y0 - 1, yW + 3.6, PENTELIC, { faces: 'nsewt' }); M.box(dw, a, dw + 1.3, b, L1 + hd[i], yW + 3.6, PENTELIC, { faces: 'nsewtb' }); z = b
      for (const s of [a - 0.22, b]) M.box(dw - 0.1, s, dw + 1.4, s + 0.22, y0, L1 + hd[i] + 0.3, PENTELIC2, { solid: false }); M.box(dw - 0.14, a - 0.3, dw + 1.44, b + 0.3, L1 + hd[i], L1 + hd[i] + 0.4, PENTELIC2, { solid: false, faces: 'nsewtb' })
      for (const s of [1, -1]) { const zz = s > 0 ? b - 0.1 : a; q.wood.box(dw + 1.35, zz, dw + 1.35 + (b - a) / 2, zz + 0.1, L1, L1 + hd[i], '#5F3D24', { faces: 'nsewt' }) }
    })
    M.box(dw, z, dw + 1.3, 9.1, L1 - 1, yW + 3.6, PENTELIC, { faces: 'nsewt' })
    // east porch, standing higher
    M.box(dw + 0.6, -10.2, east + 0.9, 10.2, -2, L1, PENTELIC, { solid: true }); M.box(east + 0.9, -10.6, east + 1.3, 10.6, -2, L1 - 0.32, PENTELIC2, { solid: true })
    for (const zz of cz) columns(cols, 0, east, L1, zz, { r: 0.78, sy: 8.53 / 8.81 })
    const yE = L1 + 8.53
    doric({ ...q, big: q.marbleBig }, 'z', -9.95, 9.95, east, 1, yE, tz, D)
    // gables without figures, roofs, the famous blue ceiling
    const eW = yW + 2.89, eE = yE + 2.89
    for (const [x, e, s, x2] of [[front + 0.2, eW, -1, dw + 0.4], [east + 0.6, eE, 1, dw + 0.4]]) {
      M.wedge([x, e, -10.4], [x, e, 10.4], [x, e + 2.45, 0], PENTELIC2, [s, 0, 0])
      q.marbleTiles.gable(Math.min(x + s * 0.62, x2), -10.6, Math.max(x + s * 0.62, x2), 10.6, e + 0.1, 2.5, 'x', PENTELIC, { thick: 0.3, in: 1.2 })
    }
    const blueC = (x0, x1, y) => q.coffer.box(x0, -9.1, x1, 9.1, y, y + 0.25, '#ffffff', { solid: false, faces: 'b' })
    blueC(front + 1.4, dw, beamY + 1.02); blueC(dw + 1.3, east - 0.4, yE + 2.4)
    for (let i = 0; i < 7; i++) for (const s of [-1, 0, 1]) M.box(front + 1.6 + i * 1.85, s ? s * 3.15 : -2.35, front + 2.2 + i * 1.85, s ? s * 9.1 : 2.35, beamY + 0.5, beamY + 1.02, PENTELIC, { solid: false, faces: 'nsewb' })

    // north-west wing: the room of the painted panels, with three columns between piers
    const wy = h0
    const wing = (s, x0, x1, zf, zb, room) => {
      q.lime.box(x0 - 0.9, s * (zf - 1.25), x1, s * zb, -17, 0.4, POROS, { solid: true }); for (let i = 0; i < 3; i++) M.box(x0 - 0.7 + i * 0.35, s * (zf - 0.7 + i * 0.35), x1, s * zb, 0.4 + i * 0.4, 0.8 + i * 0.4, PENTELIC, { solid: true })
      const Hc = 5.85, y = wy, n = 3, W = x1 - x0
      M.box(x0, s * zf, x0 + 0.9, s * zb, y, y + Hc + 1.5, PENTELIC); M.box(x0, s * (zb - 0.9), x1, s * zb, y, y + Hc + 1.5, PENTELIC); M.box(x1 - 0.9, s * zf, x1, s * zb, y, y + Hc + 1.5, PENTELIC)
      const cx = Array.from({ length: n }, (_, i) => x0 + 0.45 + ((i + 1) * (W - 0.9)) / (n + 1))
      for (const x of cx) columns(cols, 2, x, y, s * (zf + 0.5), { r: 0.5 })
      doric({ ...q, big: q.marble }, 'x', x0, x1, s * (zf + 0.5), -s, y + Hc, triglyphs([x0 + 0.4, ...cx, x1 - 0.4], 0, 0.5), { arch: 0.75, fr: 0.8, gei: 0.35, half: 0.5, tw: 0.5, proj: 0.42, metope: shade(PENTELIC, 0.94) })
      q.marbleTiles.gable(x0 - 0.45, Math.min(s * (zf - 0.45), s * (zb + 0.3)), x1 + 0.2, Math.max(s * (zf - 0.45), s * (zb + 0.3)), y + Hc + 1.98, 1.9, room ? 'z' : 'x', PENTELIC, { gable: PENTELIC2, thick: 0.2, in: 0.5 })
      if (room) {
        const zr = s * (zf + 4.4), d0 = x0 + 4.6, d1 = d0 + 2.3
        const wl = (a, b, h, f = y) => M.box(a, zr - 0.45, b, zr + 0.45, f, h, PENTELIC, { faces: 'nsewtb' }); wl(x0 + 0.9, d0, y + 7.3); wl(d1, x1 - 0.9, y + 7.3); wl(d0, d1, y + 7.3, y + 4.4)
        // couches and painted panels (the paintings seen by Pausanias 1.22.6; the pictures here are blank fields of colour)
        const r = rng(7)
        for (let i = 0; i < 6; i++) { q.wood.box(x0 + 1.1 + i * 1.6, s * (zb - 0.95), x0 + 2.5 + i * 1.6, s * (zb - 1.0), y + 1.9, y + 3.5, '#6B4426', { solid: false, faces: 'nsewtb' }); q.paint.box(x0 + 1.2 + i * 1.6, s * (zb - 1.0), x0 + 2.4 + i * 1.6, s * (zb - 1.03), y + 2.0, y + 3.4, ['#B78E5E', '#8E4B36', '#C9B78F', '#4F5F7A'][Math.floor(r() * 4)], { solid: false, faces: 'nsew' }) }
        for (let i = 0; i < 4; i++) { q.wood.box(x0 + 1.0, s * (zf + 5.4 + i * 1.9), x0 + 1.9, s * (zf + 7.1 + i * 1.9), y + 0.36, y + 0.44, '#7A4E2C', { solid: true }); q.cloth.box(x0 + 1.0, s * (zf + 5.4 + i * 1.9), x0 + 1.9, s * (zf + 7.1 + i * 1.9), y + 0.44, y + 0.56, ['#8A3B2E', '#3F5878'][i % 2], { solid: false }) }
      }
    }
    wing(-1, -22.2, -11.4, 11.0, 24.8, true); wing(1, -19.4, -11.4, 11.0, 17.6, false)
    // the bastion of Athena Nike with its older small shrine and altar
    q.lime.box(-31, 11.2, -19.6, 25, -20, -1.0, '#CDBB95', { solid: true }); q.lime.box(-31.2, 11, -19.4, 25.2, -1.0, -0.8, '#D9CBA9', { solid: true })
    q.lime.box(-28.2, 17.4, -24.4, 20.6, -0.8, -0.55, POROS); for (const s of [-1, 1]) q.lime.box(-28, 19 + s * 1.3, -24.6, 19 + s * 1.05, -0.55, 2.0, POROS); q.lime.box(-28, 17.7, -27.7, 20.3, -0.55, 2.0, POROS); q.tiles.gable(-28.5, 17.2, -24.2, 20.8, 2.0, 0.75, 'x', '#9E6C53', { gable: POROS, in: 0.4 })
    q.lime.box(-22.6, 18.2, -21.2, 19.8, -0.8, 0.4, POROS); put('stand_f', 'stone', placeStatue(-26.6, -0.5, 19, 0.85, 90))
    // equestrian statues on the piers beside the gate are later; a bronze four-horse chariot stood near by (Herodotus 5.77)
    q.lime.box(18.2, 6.6, 22.6, 11.4, 1.0, 4.4, '#8C8E90'); q.marble.box(18, 6.4, 22.8, 11.6, 4.4, 4.7, PENTELIC2, { solid: false }); put('team', 'bronze', placeStatue(20.6, 4.72, 9.0, 1.25, -90))
    // work left behind when the war stopped the builders
    const r = rng(19); for (let i = 0; i < 16; i++) { const x = 1 + r() * 13, z2 = 13 + r() * 7; M.box(x, z2, x + 0.9 + r() * 0.7, z2 + 0.7, 2.6, 3.1 + r() * 0.4, PENTELIC2, { solid: true }) }
  })
  function import_ramp(x0, x1, y0, y1) { q.lime.box(x0, -1.95, x1, 1.95, y0 - 1, y0 - 0.9, POROS, { solid: false }); addRamp(x0, -1.95, x1, 1.95, y0, y1) }
}
const addRamp = (x0, z0, x1, z1, y0, y1) => addSolid(x0, z0, x1, z1, y0 - 2, y1, ['x', y0, y1])

// the way up from the west: a paved ramp between low walls, and fallen rock under the cliffs
function approach(q, trees) {
  const r = rng(566), P = RAMP.pts
  for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 5), nx = -(bz - az) / L, nz = (bx - ax) / L, w = RAMP.w - 4.4
    for (let k = 0; k < n; k++) { const p = (t, s) => [ax + (bx - ax) * t + nx * s, az + (bz - az) * t + nz * s], u = k / n, v = (k + 1) / n; if (i || k > 2) for (const s of [-1, 1]) { const a = p(u, s * w), b = p(v, s * w), y = Math.max(heightAt(...a), heightAt(...b)); q.lime.wall(...a, ...b, 0.9, y - 5, y + 0.55, shade('#BFB091', 0.94 + r() * 0.1), { over: 0.05 }) }
      // cross ribs cut for the feet of animals
      const a = p((u + v) / 2, -w + 1.2), b = p((u + v) / 2, w - 1.2), ya = heightAt(...a), yb = heightAt(...b); q.lime.beam([a[0], ya + 0.01, a[1]], [b[0], yb + 0.01, b[1]], 0.45, 0.07, '#C2B294', {}) } }
  for (let i = 0; i < (LITE ? 150 : 420); i++) { const a = r() * 6.283, n = CIRCUIT.length, j = Math.floor(r() * n), [px, pz] = CIRCUIT[j], [qx, qz] = CIRCUIT[(j + 1) % n], t = r(), L = Math.hypot(qx - px, qz - pz), d = 9 + r() ** 1.6 * 34, x = px + (qx - px) * t + ((qz - pz) / L) * d, z = pz + (qz - pz) * t - ((qx - px) / L) * d; if (x < -128 && Math.abs(z + 8) < 34) continue; if (Math.hypot(x - 100, z - 128) < 50 || Math.hypot(x - 179, z - 102) < 55) continue; const s = 0.4 + r() ** 3 * 2.6; q.rock.lathe(x, heightAt(x, z) - s * 0.4, z, [[s, 0], [s * 1.02, s * 0.35], [s * 0.72, s * 0.8], [s * 0.2, s * 1.0]], ['#A9A294', '#B8B0A0', '#988F80'][i % 3], 5 + (i % 3), 1, '#B8B0A0'); if (i % 5 === 0) trees.push([x + 2, heightAt(x + 2, z) - 0.1, z, 0.5 + r() * 0.4, 0.45 + r() * 0.3, 0.5 + r() * 0.4, a, '#ffffff', [0, 1, 3][i % 3]]) }
}

function sanctuaries(q, cols, put, trees) {
  const G = (x, z) => heightAt(x, z), here = (px, py, a = -8) => { const f = onRock(px, py, a); f.y = G(f.x, f.z); return f }, r = rng(55)
  // Athena Promachos, bronze, some nine metres (Pheidias, about 456 BC). Her look is known from coins.
  const pf = here(497, 318)
  inFrame(pf, () => { q.lime.box(-3.2, -3.2, 3.2, 3.2, -1, 0.3, POROS); q.marble.box(-2.7, -2.7, 2.7, 2.7, 0.3, 1.5, PENTELIC2); q.marble.box(-2.95, -2.95, 2.95, 2.95, 1.5, 1.72, PENTELIC); put('promachos', 'bronze', placeStatue(0, 1.72, 0, 4.25, -90)) })
  // foundations of the old temple of Athena, burnt in 480
  const of = here(586, 297, -8)
  inFrame({ ...of, y: of.y - 0.3 }, () => {
    for (const s of [-1, 1]) q.lime.box(-21.5, s * 10.6, 21.5, s * 9.0, -1.5, 0.75, '#B9A684'); for (const s of [-1, 1]) q.lime.box(s * 21.5, -10.6, s * 19.9, 10.6, -1.5, 0.75, '#B9A684')
    for (const s of [-1, 1]) q.lime.box(-17, s * 5.4, 17, s * 4.3, -1.5, 0.95, '#C2AF8B'); for (const x of [-17, -9.5, -4.5, 6.5, 16]) q.lime.box(x, -4.3, x + 1.1, 4.3, -1.5, 0.9, '#C2AF8B')
    // the west room may have been patched up to keep the sacred treasures
    for (const [a, b, c, d] of [[-17, -5.4, -4.4, -4.5], [-17, 4.5, -4.4, 5.4], [-5.3, -4.5, -4.4, 4.5], [-17, -4.5, -16.1, -1.3], [-17, 1.3, -16.1, 4.5]]) q.lime.box(a, b, c, d, 0.9, 5.6, '#C6B490', { faces: 'nsewt' })
    q.lime.box(-17, -1.3, -16.1, 1.3, 4.1, 5.6, '#C6B490', { solid: false, faces: 'nsewtb' }); q.tiles.gable(-17.6, -6.1, -3.8, 6.1, 5.7, 1.9, 'x', '#96654E', { gable: '#C6B490' })
    for (let i = 0; i < 18; i++) q.lime.box(-2 + r() * 18, -3.6 + r() * 7, -1.2 + r() * 18, -2.9 + r() * 7, -0.4, 0.2 + r() * 0.5, '#BDAA87', { solid: false })
  })
  // the great altar of Athena, east of the old temple
  const af = here(668, 300, -8)
  inFrame(af, () => { q.lime.box(-6.5, -4.2, 6.5, 4.2, -1, 0.35, POROS); q.lime.box(-5.6, -3.4, 5.6, 3.4, 0.35, 0.7, POROS); q.lime.box(-2.6, -2.8, 3.2, 2.8, 0.7, 1.9, '#D3C39E'); q.marble.box(-2.8, -3.0, 3.4, 3.0, 1.9, 2.15, PENTELIC2); q.plain.box(-1.6, -1.9, 2.2, 1.9, 2.15, 2.3, '#4A443C', { solid: false }) ; for (let i = 0; i < 14; i++) q.wood.beam([-1.2 + r() * 3, 2.35, -1.5 + r() * 3], [-1.2 + r() * 3, 2.5, -1.5 + r() * 3], 0.12, 0.12, '#2A211B') })
  // the precinct of Pandrosos with the sacred olive, and the tomb of Kekrops: walls only
  const kf = here(557, 268, -8)
  const yard = (hx, hz, h, gate, col = '#C6B490') => { for (const [a, b, c, d, s] of [[-hx, -hz, hx, -hz + 0.6, 'n'], [-hx, hz - 0.6, hx, hz, 's'], [-hx, -hz, -hx + 0.6, hz, 'w'], [hx - 0.6, -hz, hx, hz, 'e']]) { if (s !== gate) q.lime.box(a, b, c, d, -2, h, col); else if (s === 'n' || s === 's') { q.lime.box(a, b, -1.2, d, -2, h, col); q.lime.box(1.2, b, c, d, -2, h, col) } else { q.lime.box(a, b, c, -1.2, -2, h, col); q.lime.box(a, 1.2, c, d, -2, h, col) } } }
  inFrame(kf, () => { yard(8.5, 8, 2.1, 'e'); q.lime.box(-3, -2, -1.8, -0.8, -0.5, 1.0, POROS); q.marble.box(3.2, 3.4, 4.2, 4.2, -0.5, 1.1, PENTELIC2) })
  { const [x, z] = toWorld(kf, -0.4, 2.0); trees.push([x, G(x, z), z, 1.15, 1.15, 1.15, 0.6, '#ffffff', 0]) }
  // a small open shrine for the old wooden image of Athena while no temple stood for her: our guess
  // house of the arrhephoroi with its court; two girls lived here in Athena's service (Pausanias 1.27.3)
  const hf = here(513, 253, 14)
  inFrame(hf, () => { q.lime.box(-6.1, -6.1, 6.1, 6.1, -4, 0.2, POROS); for (const [a, b, c, d] of [[-6, -6, 6, -5.4], [-6, -6, -5.4, 6], [5.4, -6, 6, 6], [-6, 0.6, -1.2, 1.2], [1.2, 0.6, 6, 1.2]]) q.lime.box(a, b, c, d, 0.2, 4.6, '#CDBB95'); for (const x of [-2, 2]) columns(cols, 2, x, 0.2, 5.6, { r: 0.4, sy: 0.76, s: 0.8, col: POROS }); q.lime.box(-6, 5.2, 6, 6, 4.65, 5.3, '#D3C39E', { solid: false, faces: 'nsewtb' }); q.tiles.gable(-6.6, -6.6, 6.6, 6.6, 5.3, 2.0, 'x', '#9E6C53', { gable: '#CDBB95' }); q.lime.box(6, -6, 18, -5.5, -3, 2.0, POROS); q.lime.box(17.5, -6, 18, 6, -3, 2.0, POROS) })
  // Zeus Polieus: a fenced court with a tiny temple, and grain laid out for the ox ritual (Pausanias 1.24.4)
  const zf = here(726, 296, -4)
  inFrame(zf, () => { yard(10.5, 8.5, 1.5, 'w', '#BDAA87'); q.lime.box(-2.4, -2.2, 2.6, 2.2, -1, 0.35, POROS); for (const s of [-1, 1]) q.lime.box(-1.8, s * 1.9, 2.4, s * 1.5, 0.35, 3.2, '#CDBB95'); q.lime.box(2.0, -1.9, 2.4, 1.9, 0.35, 3.2, '#CDBB95'); q.tiles.gable(-2.6, -2.4, 2.8, 2.4, 3.2, 1.0, 'x', '#9E6C53', { gable: '#CDBB95' }); q.lime.box(-6.6, -1.2, -5.0, 1.2, -0.5, 1.0, POROS) })
  // the shrine of Pandion at the south-east corner
  inFrame(here(838, 340, 12), () => { yard(16, 9, 2.3, 'w', '#C2AF8B'); q.lime.box(-0.4, -9, 0.4, 9, -2, 2.3, '#C2AF8B'); q.marble.box(6, -1, 7.6, 1, -1, 1.1, PENTELIC2); put('stand_f', 'stone', placeStatue(12, 0, 0, 1.3, -90)) })
  // Artemis Brauronia: a court with porches south of the way
  inFrame(here(480, 385, -13), () => { yard(18, 10.5, 2.6, 'n'); for (let i = 0; i < 7; i++) columns(cols, 2, -14.4 + i * 4.8, 0, 5.4, { r: 0.4, sy: 0.68, s: 0.75, col: POROS }); q.lime.box(-17.4, 5.0, 17.4, 5.8, 4.0, 4.6, '#D3C39E', { solid: false, faces: 'nsewtb' }); q.lime.box(-17.6, 10, 17.6, 10.5, 2, 5.6, '#CDBB95', { solid: false }); q.tiles.shed(-18, 4.6, 18, 10.9, 4.6, 6.0, 's', '#9E6C53'); q.marble.box(-8, -4, -6.6, -2.6, -0.5, 1.0, PENTELIC2); put('stand_f', 'paint', placeStatue(-7.3, 1.0, -3.3, 1.25, 180)) })
  // offerings along the way: statues on bases, columns with birds and figures, stone slabs with treaties
  const way = [[430, 338], [470, 330], [520, 330], [575, 332], [640, 330], [700, 330], [745, 335]].map(([a, b]) => { const f = onRock(a, b); return [f.x, f.z] })
  for (let i = 0; i < way.length - 1; i++) for (let k = 0; k < 9; k++) {
    const t = (k + r() * 0.6) / 9, s = r() < 0.5 ? -1 : 1, dx = way[i + 1][0] - way[i][0], dz = way[i + 1][1] - way[i][1], L = Math.hypot(dx, dz), off = s * (4.6 + r() * 4.2), x = way[i][0] + dx * t - (dz / L) * off, z = way[i][1] + dz * t + (dx / L) * off
    const [lx, lz] = [x - PARTHENON.x, z - PARTHENON.z]; if (Math.abs(lx * 0.974 - lz * 0.225) < 39 && Math.abs(lx * 0.225 + lz * 0.974) < 20) continue; if (lx * 0.974 - lz * 0.225 > 36 && Math.abs(lx * 0.225 + lz * 0.974) < 9) continue
    if (Math.hypot(x - pf.x, z - pf.z) < 7 || Math.hypot(x - of.x, z - of.z) < 15) continue
    const f = frame(x, z, r() * 40 - 20, G(x, z)), kind = r(), face = s > 0 ? 180 : 0
    inFrame(f, () => {
      if (kind < 0.42) { const h = 0.7 + r() * 0.7; q.marble.box(-0.5, -0.5, 0.5, 0.5, -0.8, h, PENTELIC2); put(['stand_f', 'fight_m', 'poseidon', 'stand_f'][Math.floor(r() * 4)], r() < 0.55 ? 'bronze' : 'paint', { ...placeStatue(0, h, 0, 1.0 + r() * 0.25, face), cloth: ['#A6705A', '#6F8296', '#D9CDB4', '#8D4B3A'][Math.floor(r() * 4)] }) }
      else if (kind < 0.62) { const h = 2.2 + r() * 1.6; q.marble.cyl(0, -0.6, 0, 0.22, 0.17, h + 0.6, PENTELIC2, 14, { solid: true }); q.marble.box(-0.34, -0.34, 0.34, 0.34, h, h + 0.16, PENTELIC, { solid: false, faces: 'nsewtb' }); put('stand_f', 'paint', { ...placeStatue(0, h + 0.16, 0, 0.62, face), cloth: '#8D4B3A' }) }
      else if (kind < 0.9) { const h = 1.3 + r() * 1.1, w = 0.5 + r() * 0.25; q.marble.box(-w, -0.1, w, 0.1, -0.6, h, PENTELIC, {}); q.marble.box(-w - 0.06, -0.14, w + 0.06, 0.14, h, h + 0.12, PENTELIC2, { solid: false }); for (let j = 0; j < 12; j++) q.paint.box(-w * 0.86, s > 0 ? -0.102 : 0.102, w * (0.6 + 0.26 * r()), s > 0 ? -0.105 : 0.105, h - 0.24 - j * 0.075, h - 0.215 - j * 0.075, RED, { solid: false, faces: 'ns' }) }
      else tripod(q, 0, 0, 0, 1.5)
    })
  }
}

export const ACRO_KINDS = [
  colKind({ h: 8.81, r0: 0.78, r1: 0.605, cap: 0.72, abacus: 1.68, seg: LITE ? 2 : 3 }),
  colKind({ h: 10.25, r0: 0.52, r1: 0.44, cap: 0.8, order: 'ionic', flutes: 24, base: 0.42, seg: 2, paint: { gold: [0.86, 0.62, 0.26], blue: [0.22, 0.34, 0.62] } }),
  colKind({ h: 5.85, r0: 0.53, r1: 0.41, cap: 0.5, abacus: 1.14, seg: 2 }),
]
export function Acropolis() {
  const d = useMemo(() => {
    const q = pile('marble', 'marbleBig', 'paint', 'marbleTiles', 'tiles', 'wood', 'gold', 'bronze', 'coffer', 'plain', 'lime', 'eleusis', 'cloth', 'rock'), cols = [], st = {}, trees = []
    const put = (name, mat, a) => { const k = name + mat; (st[k] ||= { name, material: { paint: paintedStatue, bronze: bronzeStatue, stone: stoneStatue }[mat], at: [], range: 900 }).at.push(a) }
    circuit(q); propylaia(q, cols, put); sanctuaries(q, cols, put, trees); approach(q, trees)
    return { geo: Object.entries(q).filter(([, b]) => b.n).map(([k, b]) => [k, b.geometry()]), cols, groups: Object.values(st), trees }
  }, [])
  const kinds = useMemo(treeKinds, [])
  return (
    <group>
      {d.geo.map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow receiveShadow />)}
      <Many kinds={ACRO_KINDS} items={d.cols} material={shaft} near={LITE ? 80 : 300} radius={8} />
      <Many kinds={kinds} items={d.trees} material={treeMaterial} near={300} />
      <Statues groups={d.groups} />
    </group>
  )
}
