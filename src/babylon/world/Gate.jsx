// The Ishtar Gate (last, glazed stage) and the Processional Way north of it.
// Confirmed: a double gate 50 m long (front 28 x 13 m, main 22 x 33 m), doors
// 4.6 m wide, the glazed bulls and dragons, the lions on both street walls,
// the paving and the 3% ramp. Inferred: heights (about 14.5 and 20 m), rows on
// the lost upper part, arches, battlements. See HISTORICAL_SOURCES.md.
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { batches, fillInstances, shade } from './build'
import { MATS, bands, relief } from './materials'
import { GATE, LITE, WAY, wayY, addSolid } from './plan'
import { ghosts } from './ghosts'
import reliefs from '../img/reliefs.json'

export const BLUE = '#22547E', STREET_BLUE = '#255A82', BAKED = '#B59778', MUD = '#BEA587'
const X = WAY.x

// ---------- the animals ----------
function reliefGeometry(name, flip) {
  const r = reliefs[name], step = LITE ? r.gw : 2
  const nx = LITE ? 1 : Math.floor(r.gw / step), ny = LITE ? 1 : Math.floor(r.gh / step)
  const pos = [], uv = [], idx = []
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const gi = Math.round((i / nx) * r.gw), gj = Math.round((j / ny) * r.gh)
    const z = LITE ? 0 : r.z[gj * (r.gw + 1) + gi] / 1000
    const u = i / nx, v = 1 - j / ny
    pos.push(((flip ? 1 - u : u) - 0.5) * r.w, (v - 0.5) * r.h, z)
    uv.push(u, r.v0 + v * (r.v1 - r.v0))
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1
    if (flip) idx.push(a, b, c, b, d, c)
    else idx.push(a, c, b, b, c, d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}
// items: [x, y, z, facing] facing: angle the wall looks (0 = +z)
export function Reliefs({ name, flip, items, material = relief }) {
  const ref = useRef()
  const geo = useMemo(() => reliefGeometry(name, flip), [name, flip])
  useLayoutEffect(() => fillInstances(ref.current, items.map(([x, y, z, a]) => [x, y, z, 1, 1, 1, a])), [items])
  return <instancedMesh ref={ref} args={[geo, material, items.length]} receiveShadow />
}

// ---------- strips of painted ornament ----------
const V = { rosette: [0.5, 1, 0.5], stripe: [0.25, 0.5, 0.25], triangle: [0, 0.25, 0.25] } // v0, v1, height in metres
export class Strips {
  constructor() { this.pos = []; this.nrm = []; this.uv = [] }
  // from A along a wall to B at height y; n = outward normal; kind of band; h = height
  add(ax, az, bx, bz, y, n, kind, h, yb = y) {
    const [v0, v1] = V[kind], hh = h || V[kind][2], len = Math.hypot(bx - ax, bz - az)
    const reps = Math.max(0.2, Math.round((len / 2) * (V[kind][2] / hh) * 5) / 5)
    const e = 0.03, ox = n[0] * e, oz = n[1] * e
    const P = [[ax + ox, y, az + oz], [bx + ox, yb, bz + oz], [bx + ox, yb + hh, bz + oz], [ax + ox, y + hh, az + oz]], U = [[0, v0], [reps, v0], [reps, v1], [0, v1]]
    for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(...P[i]); this.nrm.push(n[0], 0, n[1]); this.uv.push(...U[i]) }
    return this
  }
  // upright strip
  up(x, z, y0, y1, w, n, kind = 'stripe') {
    const [v0, v1] = V[kind], e = 0.03, tx = -n[1], tz = n[0], reps = (y1 - y0) / 2
    const cx = x + n[0] * e, cz = z + n[1] * e
    const P = [[cx + (tx * w) / 2, y0, cz + (tz * w) / 2], [cx - (tx * w) / 2, y0, cz - (tz * w) / 2], [cx - (tx * w) / 2, y1, cz - (tz * w) / 2], [cx + (tx * w) / 2, y1, cz + (tz * w) / 2]]
    const U = [[0, v0], [0, v1], [reps, v1], [reps, v0]]
    for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(...P[i]); this.nrm.push(n[0], 0, n[1]); this.uv.push(...U[i]) }
    return this
  }
  // round an arch in a wall that faces +z or -z
  arch(cx, ys, r0, r1, z, dir, kind = 'rosette') {
    const [v0, v1] = V[kind], seg = 28, L = (Math.PI * (r0 + r1)) / 2 / (2 * ((r1 - r0) / V[kind][2])), zz = z + dir * 0.035
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI, b = ((i + 1) / seg) * Math.PI, s = dir
      const p = (t, r) => [cx + Math.cos(t) * r * s, ys + Math.sin(t) * r, zz]
      const P = [p(a, r0), p(a, r1), p(b, r1), p(b, r0)], U = [[(i / seg) * L, v0], [(i / seg) * L, v1], [((i + 1) / seg) * L, v1], [((i + 1) / seg) * L, v0]]
      for (const k of [0, 1, 2, 0, 2, 3]) { this.pos.push(...P[k]); this.nrm.push(0, 0, dir); this.uv.push(...U[k]) }
    }
    return this
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    return g
  }
}

// ---------- the build ----------
function build() {
  const b = batches('glaze', 'baked', 'mud', 'paving', 'wood', 'gold')
  const s = new Strips()
  const R = { lion0: [], lion1: [], bull0: [], bull1: [], dragon0: [], dragon1: [] }
  const beast = (row) => (row % 2 ? 'bull' : 'dragon')
  const top = '#A9906B'
  // rows of animals on a wall. n = outward normal, from a to b along the wall.
  // `to`: which way they walk along the wall (+1 towards b).
  const rows = (axis, c, a, bb, count, y, nRows, dir, to, pitch = 1.95, first = 0) => {
    for (let r = 0; r < nRows; r++) for (let i = 0; i < count; i++) {
      const t = a + ((i + 0.5) / count) * (bb - a), yy = y + r * pitch
      // facing angle of the wall and whether the default (rightward) picture is mirrored
      const ang = axis === 'z' ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? Math.PI / 2 : -Math.PI / 2
      const rightIsPlus = axis === 'z' ? dir > 0 : dir < 0
      const flip = rightIsPlus === to > 0 ? 0 : 1
      const p = axis === 'z' ? [t, yy, c + dir * 0.02, ang] : [c + dir * 0.02, yy, t, ang]
      R[beast(r + first) + flip].push(p)
    }
  }

  // one gate building: two towers and an arched wall between them, on both faces
  const gate = (z0, z1, w, yS, wallH, towerH, doorH, towerW, inset, rowsN) => {
    const x0 = X - w / 2, x1 = X + w / 2, f = yS - 4, yT = yS + towerH, yW = yS + wallH
    for (const [ta, tb, side] of [[x0, x0 + towerW, -1], [x1 - towerW, x1, 1]]) {
      b.glaze.box(ta, z0, tb, z1, f, yT, BLUE, { top })
      b.glaze.crown(ta, z0, tb, z1, yT, BLUE, { w: 1.65, h: 1.7, d: 0.55, gap: 0.75, steps: 3 })
      for (const [zc, dir] of [[z0, -1], [z1, 1]]) {
        const n = [0, dir]
        s.add(dir > 0 ? ta : tb, zc, dir > 0 ? tb : ta, zc, yS + 0.75, n, 'rosette', 0.46)
        s.add(dir > 0 ? ta : tb, zc, dir > 0 ? tb : ta, zc, yT - 0.85, n, 'rosette', 0.5)
        s.add(dir > 0 ? ta : tb, zc, dir > 0 ? tb : ta, zc, yT - 0.32, n, 'triangle', 0.3)
        s.up(ta + 0.2, zc, yS + 1.21, yT - 0.85, 0.26, n); s.up(tb - 0.2, zc, yS + 1.21, yT - 0.85, 0.26, n)
        rows('z', zc, ta + 0.35, tb - 0.35, 3, yS + 2.35, rowsN, dir, -side)
        // the sides of the tower beside the door
        const xi = side < 0 ? tb : ta, zi = zc - dir * inset
        const m = [-side, 0], za = Math.min(zc, zi), zb = Math.max(zc, zi)
        s.add(xi, side < 0 ? zb : za, xi, side < 0 ? za : zb, yS + 0.75, m, 'rosette', 0.46)
        s.add(xi, side < 0 ? zb : za, xi, side < 0 ? za : zb, yT - 0.85, m, 'rosette', 0.5)
        rows('x', xi, za, zb, 1, yS + 2.35, rowsN, -side, -dir)
      }
    }
    const a0 = x0 + towerW, a1 = x1 - towerW
    b.glaze.archWall('x', a0, a1, z0 + inset, z1 - inset, yS, yW, X, 4.6, doorH, BLUE, { top, seg: 18 })
    b.glaze.merlons(a0, z0 + inset + 0.3, a1, z0 + inset + 0.3, yW, BLUE, { w: 1.65, h: 1.5, d: 0.55, gap: 0.7, steps: 3 })
    b.glaze.merlons(a0, z1 - inset - 0.3, a1, z1 - inset - 0.3, yW, BLUE, { w: 1.65, h: 1.5, d: 0.55, gap: 0.7, steps: 3 })
    const ys = yS + doorH - 2.3
    for (const [zc, dir] of [[z0 + inset, -1], [z1 - inset, 1]]) {
      const n = [0, dir], L = (p, q, y, k, h) => s.add(dir > 0 ? p : q, zc, dir > 0 ? q : p, zc, y, n, k, h)
      s.arch(X, ys, 2.3, 2.85, zc, dir)
      s.up(X - 2.575, zc, yS + 0.05, ys, 0.52, n, 'rosette'); s.up(X + 2.575, zc, yS + 0.05, ys, 0.52, n, 'rosette')
      L(a0, X - 2.85, yS + 0.75, 'rosette', 0.46); L(X + 2.85, a1, yS + 0.75, 'rosette', 0.46)
      L(a0, a1, yW - 0.85, 'rosette', 0.5); L(a0, a1, yW - 0.32, 'triangle', 0.3)
      const r = Math.min(rowsN, Math.floor((doorH - 3) / 1.95) + 1)
      if (a1 - a0 > 8.6) { rows('z', zc, a0 - 0.05, X - 2.75, 1, yS + 2.35, r, dir, 1); rows('z', zc, X + 2.75, a1 + 0.05, 1, yS + 2.35, r, dir, -1) }
    }
    // the passage walls
    const zp0 = z0 + inset, zp1 = z1 - inset, L = zp1 - zp0, count = Math.floor(L / 2.6)
    for (const side of [-1, 1]) {
      const xw = X + side * 2.3, m = [-side, 0]
      s.add(xw, side < 0 ? zp1 : zp0, xw, side < 0 ? zp0 : zp1, yS + 0.75, m, 'rosette', 0.46)
      rows('x', xw, zp0, zp1, count, yS + 2.35, Math.min(4, Math.floor((doorH - 4) / 1.95)), -side, -1)
    }
  }
  const yF = wayY(-742), yM = 15
  gate(GATE.front[0], GATE.front[1], 28, yF, 13.2, 15, 9.6, 8.9, 2.6, 6)
  gate(GATE.main[0], GATE.main[1], 30, yM, 18.4, 21, 11, 9.9, 3.2, 9)
  // side walls closing the 4 m court between the two gates
  for (const side of [-1, 1]) {
    const xa = X + side * 9, xb = X + side * 14
    b.glaze.box(xa, GATE.front[1], xb, GATE.main[0], yF - 3, yF + 13, BLUE, { top })
  }
  // cedar doors sheathed in bronze, standing open against the passage walls
  for (const [z, y] of [[GATE.front[0] + 3.2, yF], [GATE.main[0] + 4, yM], [GATE.main[1] - 6.4, yM]]) for (const side of [-1, 1]) {
    const x = X + side * 2.12
    b.wood.box(x - 0.09, z, x + 0.09, z + 2.2, y + 0.05, y + 7.6, '#4A2E1B', { solid: false })
    for (let k = 0; k < 6; k++) b.gold.box(x - 0.12, z + 0.02, x + 0.12, z + 2.18, y + 0.5 + k * 1.3, y + 0.72 + k * 1.3, '#9A6B35', { solid: false })
  }
  // bronze bulls and dragons are said to have stood in the gateways: plain pedestals were found
  for (const side of [-1, 1]) for (const z of [-746.5]) b.baked.box(X + side * 4.2 - 0.9, z - 1.3, X + side * 4.2 + 0.9, z + 1.3, yF - 1, yF + 1.0, BAKED)

  // ---------- the street and its lion walls ----------
  const zN = -917, zS = GATE.front[0] // North Gate to front gate
  const seg = 60
  for (let i = 0; i < seg; i++) {
    const za = zN - 30 + ((zS - zN + 30) * i) / seg, zb = zN - 30 + ((zS - zN + 30) * (i + 1)) / seg, ya = wayY(za), yb = wayY(zb)
    b.paving.quad([X - 14, ya, za], [X - 14, yb, zb], [X + 14, yb, zb], [X + 14, ya, za], '#ffffff')
  }
  const topY = 24.5
  const panels = 15, pl = (zS - zN) / panels
  for (const side of [-1, 1]) {
    const xf = X + side * WAY.half, n = [-side, 0], out = X + side * (WAY.half + 7)
    b.mud.box(xf + side * 0.02, zN, out, zS, 1, topY, MUD, { top: '#B89368', faces: side < 0 ? 'nswet' : 'nswet' })
    b.glaze.merlons(xf + side * 0.45, zN, xf + side * 0.45, zS, topY, STREET_BLUE, { w: 1.6, h: 1.5, d: 0.55, gap: 0.8, steps: 3 })
    b.mud.merlons(out - side * 0.4, zN, out - side * 0.4, zS, topY, MUD, { w: 1.6, h: 1.4, d: 0.6, gap: 0.9 })
    for (let p = 0; p < panels; p++) {
      const za = zN + p * pl, zb = za + pl, y = wayY(za + pl / 2)
      // the glazed zone steps up with the street, panel by panel
      const xg = xf - side * 0.12
      b.baked.box(xf, za, xg - side * 0.1, zb, y - 1.2, y + 1.05, BAKED, { faces: 'nsewt', solid: false })
      b.glaze.box(xf, za + 0.05, xg, zb - 0.05, y + 1.05, y + 3.5, STREET_BLUE, { faces: side < 0 ? 'nset' : 'nswt', solid: false, top: BLUE })
      const A = side < 0 ? zb - 0.05 : za + 0.05, B = side < 0 ? za + 0.05 : zb - 0.05
      s.add(xg, A, xg, B, y + 1.12, n, 'rosette', 0.46); s.add(xg, A, xg, B, y + 2.98, n, 'rosette', 0.46)
      for (let k = 0; k < 4; k++) {
        const z = za + ((k + 0.5) / 4) * pl
        R['lion' + (side < 0 ? 0 : 1)].push([xg - side * 0.02, y + 2.28, z, side < 0 ? Math.PI / 2 : -Math.PI / 2])
      }
      // a tower on every other panel, rising above the wall
      if (p % 2 === 0) {
        const za1 = za + pl * 0.12, zb1 = zb - pl * 0.12
        b.mud.box(xf - side * 0.06, za1, out + side * 1.8, zb1, y + 3.5, topY + 3.6, MUD, { top: '#B89368', solid: false })
        b.glaze.crown(Math.min(xf - side * 0.06, out + side * 1.8), za1, Math.max(xf - side * 0.06, out + side * 1.8), zb1, topY + 3.6, STREET_BLUE, { w: 1.5, h: 1.5, d: 0.55, gap: 0.75, steps: 3 })
        s.add(xf - side * 0.06, side < 0 ? zb1 : za1, xf - side * 0.06, side < 0 ? za1 : zb1, topY + 2.6, n, 'rosette', 0.5)
      }
      // tall shallow recesses give the wall its Babylonian rhythm
      if (p % 2 === 1) for (let k = 0; k < 4; k++) {
        const z = za + ((k + 0.5) / 4) * pl
        b.mud.box(xf, z - 0.9, xf - side * 0.1, z + 0.9, y + 3.5, topY - 1.2, shade(MUD, 1.04), { faces: side < 0 ? 'nset' : 'nswt', solid: false })
      }
    }
  }
  // ---------- the North Gate (found 1981): 30 m long, door 4.6 m ----------
  const yN = wayY(-940)
  for (const [ta, tb] of [[X - 17, X - 6.5], [X + 6.5, X + 17]]) {
    b.baked.box(ta, -947, tb, -917, 0, yN + 15.5, BAKED, { top })
    b.glaze.crown(ta, -947, tb, -917, yN + 15.5, STREET_BLUE, { w: 1.6, h: 1.6, d: 0.55, gap: 0.8, steps: 3 })
    s.add(tb, -947, ta, -947, yN + 14.4, [0, -1], 'rosette', 0.5)
    b.baked.pilasters('n', -947, ta + 0.6, tb - 0.6, yN - 2, yN + 13.6, BAKED, { pitch: 3.1, w: 1.7, d: 0.35, rib: 0.12 })
  }
  b.baked.archWall('x', X - 6.5, X + 6.5, -943, -921, yN, yN + 12.5, X, 4.6, 8.5, BAKED, { top, seg: 16 })
  b.glaze.merlons(X - 6.5, -942.6, X + 6.5, -942.6, yN + 12.5, STREET_BLUE, { w: 1.6, h: 1.5, d: 0.55, gap: 0.8, steps: 3 })
  s.arch(X, yN + 6.2, 2.3, 2.8, -943, -1); s.arch(X, yN + 6.2, 2.3, 2.8, -921, 1)
  // the road outside, falling to the plain
  for (let i = 0; i < 20; i++) {
    const za = -947 - (i + 1) * 11, zb = -947 - i * 11
    b.paving.quad([X - 9, wayY(za) + 0.03, za], [X - 9, wayY(zb) + 0.03, zb], [X + 9, wayY(zb) + 0.03, zb], [X + 9, wayY(za) + 0.03, za], '#ffffff')
  }
  // ---------- south of the gate: down past the palace to the precinct ----------
  for (let i = 0; i < 130; i++) {
    const za = GATE.front[1] - 14 + i * 7.15, zb = za + 7.15
    if (za > 222) break
    b.paving.quad([X - 10, wayY(za) + 0.04, za], [X - 10, wayY(zb) + 0.04, zb], [X + 10, wayY(zb) + 0.04, zb], [X + 10, wayY(za) + 0.04, za], '#ffffff')
  }
  // floor inside the gates
  addSolid(X - 2.3, GATE.front[0], X + 2.3, GATE.main[1], 0, yM - 0.3)
  return { b, strips: s.geometry(), R, count: Object.values(R).reduce((a, l) => a + l.length, 0) }
}

export function Gate() {
  const d = useMemo(build, [])
  const geos = useMemo(() => Object.entries(d.b).map(([k, v]) => [k, v.geometry()]), [d])
  if (!ghosts.gate) { ghosts.gate = true; ghosts.push(geos.find(([k]) => k === 'glaze')[1]) }
  if (typeof window !== 'undefined') window.__gateAnimals = d.count
  return (
    <group>
      {geos.map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow={k !== 'paving'} receiveShadow />)}
      <mesh geometry={d.strips} material={bands} receiveShadow />
      {Object.entries(d.R).map(([k, items]) => items.length > 0 && <Reliefs key={k} name={k.slice(0, -1)} flip={k.endsWith('1')} items={items} />)}
    </group>
  )
}
