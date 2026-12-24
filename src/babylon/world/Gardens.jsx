// The Hanging Gardens, imagined. Off unless the visitor switches it on from the
// card, which explains why nobody knows whether it existed. The form follows
// Diodorus and Strabo: rising terraces on vaults, a wall behind, trees on top,
// water lifted from the river. Invented from top to bottom.
import { useMemo, useState, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { batches, shade } from './build'
import { MATS, bands } from './materials'
import { BAKED, STREET_BLUE, Strips } from './Gate'
import { LITE, rng } from './plan'
import { cover, minus } from './mass'
import { palm, plantMaterial, tuft } from './City'
import { Many } from './many'
import { getState, subscribeState } from '../state'

const G = { x0: 50, x1: 142, z0: -948, z1: -768, y: 15 }
function build() {
  const b = batches('baked', 'glaze', 'plain', 'mud'), s = new Strips(), r = rng(280), palms = [], shrubs = [], trees = []
  const O = { solid: false }, levels = 5, water = []
  for (let i = 0; i < levels; i++) {
    // terraces step up from the river side towards the east
    const x0 = G.x0 + i * 14, y1 = G.y + 4 + i * 5, x1 = G.x1, z0 = G.z0 + i * 5, z1 = G.z1 - i * 5
    b.baked.box(x0, z0, x1, z1, G.y - 1, y1, shade(BAKED, 1.03), { ...O, top: '#5B5F38' })
    // vault mouths along the front
    const n = Math.floor((z1 - z0) / 7.4)
    for (let k = 0; k < n; k++) { const z = z0 + (k + 0.5) * ((z1 - z0) / n), yb = y1 - 4.2, w = 1.9; for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI, c = ((q + 1) / 8) * Math.PI; b.plain.tri([x0 - 0.05, yb + 1.8, z], [x0 - 0.05, yb + 1.8 + Math.sin(a) * w * 0.9, z + Math.cos(a) * w], [x0 - 0.05, yb + 1.8 + Math.sin(c) * w * 0.9, z + Math.cos(c) * w], '#2A1D12', [-1, 0, 0]) } b.plain.quad([x0 - 0.05, yb, z - w], [x0 - 0.05, yb, z + w], [x0 - 0.05, yb + 1.8, z + w], [x0 - 0.05, yb + 1.8, z - w], '#2A1D12', [-1, 0, 0]) }
    b.baked.box(x0 - 0.3, z0 - 0.3, x0 + 0.5, z1 + 0.3, y1, y1 + 0.9, shade(BAKED, 1.08), O); b.baked.box(x0, z0 - 0.3, x1, z0 + 0.5, y1, y1 + 0.9, shade(BAKED, 1.08), O); b.baked.box(x0, z1 - 0.5, x1, z1 + 0.3, y1, y1 + 0.9, shade(BAKED, 1.08), O)
    s.add(x0 - 0.3, z0, x0 - 0.3, z1, y1 + 0.2, [-1, 0], 'rosette', 0.6)
    // a channel of water along each terrace, falling to the next
    water.push([x0 + 11.6, y1 + 0.12, (z0 + z1) / 2, 1.5, z1 - z0 - 8])
    const count = LITE ? 34 : 88
    for (let k = 0; k < count; k++) { const x = x0 + 2 + r() * 8.5, z = z0 + 3 + r() * (z1 - z0 - 6), g = 0.8 + r() * 0.3; if (r() < 0.3) palms.push([x, y1 - 0.2, z, 0.5 + r() * 0.25, 0.5 + r() * 0.3, 0.5 + r() * 0.25, r() * 6, [g, g, g], Math.floor(r() * 2)]); else trees.push([x, y1 - 0.1, z, 0.9 + r() * 0.8, 0.85 + r() * 0.9, 0.9 + r() * 0.8, r() * 6, [g * (0.8 + r() * 0.4), g, g * 0.8], Math.floor(r() * 2)]) }
    for (let k = 0; k < (LITE ? 90 : 300); k++) shrubs.push([x0 + 0.7 + r() * 10, y1 - 0.1, z0 + 1 + r() * (z1 - z0 - 2), 0.4 + r() * 0.5, 0.25 + r() * 0.3, 0.4 + r() * 0.5, r() * 3, [0.7 + r() * 0.5, 0.95, 0.6 + r() * 0.3], 0])
    // plants hanging over the edge
    for (let k = 0; k < (LITE ? 50 : 230); k++) { const z = z0 + r() * (z1 - z0), L = 0.8 + r() * 2.6, w = 0.25 + r() * 0.5, c = shade(['#4C6A30', '#5E7A38', '#3F5C2C', '#7A8A44'][Math.floor(r() * 4)], 0.8 + r() * 0.4); b.plain.quad([x0 - 0.42, y1 + 0.9 - L, z - w * 0.4], [x0 - 0.42, y1 + 0.9 - L, z + w * 0.4], [x0 - 0.36, y1 + 0.95, z + w], [x0 - 0.36, y1 + 0.95, z - w], c) }
  }
  b.glaze.crown(G.x1 - 8, G.z0 + 22, G.x1, G.z1 - 22, G.y + 24, STREET_BLUE, { w: 1.6, h: 1.4, d: 0.5, gap: 0.8 })
  return { geos: Object.entries(b).filter(([, v]) => v.n).map(([k, v]) => [k, v.geometry()]), strips: s.geometry(), palms, shrubs, trees, water }
}
// a leafy tree: a trunk and clumps of small leaves on crossed cards
function tree(seed, near) {
  const r = rng(seed), pos = [], nrm = [], uv = [], col = []
  const put = (P, N, C) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P[i]); nrm.push(...N); uv.push(...[[0.53, 0.2], [0.98, 0.2], [0.98, 0.62], [0.53, 0.62]][i]); col.push(...C) } }
  const tw = (P, N, C) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P[i]); nrm.push(...N); uv.push(0.5, 0.05); col.push(...C) } }
  for (let k = 0; k < 4; k++) { const a = k * 1.571, c = a + 1.571, q = 0.16; tw([[Math.cos(c) * q, 0, Math.sin(c) * q], [Math.cos(a) * q, 0, Math.sin(a) * q], [Math.cos(a) * 0.1, 2.6, Math.sin(a) * 0.1], [Math.cos(c) * 0.1, 2.6, Math.sin(c) * 0.1]], [Math.cos(a + 0.78), 0, Math.sin(a + 0.78)], [0.28, 0.2, 0.13]) }
  for (let k = 0; k < (near ? 46 : 14); k++) { const a = r() * 6.283, e = r() * 2 - 0.6, R = 1.25 * Math.sqrt(1 - Math.min(1, e * e * 0.35)), x = Math.cos(a) * R * r(), z = Math.sin(a) * R * r(), y = 3.2 + e * 1.1, w = near ? 0.75 : 1.2, t = r() * 6.283, dx = Math.cos(t) * w, dz = Math.sin(t) * w, l = 0.7 + r() * 0.5; put([[x - dx, y - w * 0.7, z - dz], [x + dx, y - w * 0.7, z + dz], [x + dx, y + w * 0.7, z + dz], [x - dx, y + w * 0.7, z - dz]], [x * 0.5, 0.75, z * 0.5], [0.26 * l, 0.42 * l, 0.16 * l]) }
  const g = new THREE.BufferGeometry()
  for (const [k, a, n] of [['position', pos, 3], ['normal', nrm, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
  return g
}
function Garden({ water }) {
  const d = useMemo(build, [])
  const kinds = useMemo(() => ({ palms: [2, 6].map((s) => ({ near: palm(s, true), far: palm(s, false) })), trees: [4, 9].map((s) => ({ near: tree(s, true), far: tree(s, false) })), shrubs: [{ near: tuft('reed', 2.4, 2.4), far: tuft('reed', 2.4, 2.4) }] }), [])
  return (
    <group>
      {d.geos.map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow receiveShadow />)}
      <mesh geometry={d.strips} material={bands} receiveShadow />
      {d.water.map(([x, y, z, w, l], i) => <mesh key={i} position={[x, y, z]} rotation-x={-Math.PI / 2} material={water}><planeGeometry args={[w, l]} /></mesh>)}
      <Many kinds={kinds.palms} items={d.palms} material={plantMaterial} near={220} radius={8} />
      <Many kinds={kinds.trees} items={d.trees} material={plantMaterial} near={240} radius={5} />
      <Many kinds={kinds.shrubs} items={d.shrubs} material={plantMaterial} near={90} max={700} radius={3} cast={false} />
    </group>
  )
}
// What stands on this side of the terrace while the garden is off: a plain wing
// of the North Palace round two courts (inferred from the size of the terrace).
function Wing() {
  const geos = useMemo(() => {
    const b = batches('plaster', 'baked', 'glaze'), W = '#D9C6A4', R = [56, -938, 134, -778], H = [[74, -918, 116, -880], [80, -846, 112, -806], [92, -880, 97, -846, 1]]
    for (const [a, p, c, q] of minus(R, H)) b.plaster.box(a, p, c, q, 14, 23, W, { ...{ top: '#B39A74' }, solid: false })
    for (const h of H) b.baked.box(h[0], h[1], h[2], h[3], 14, 15.05, '#A88862', { faces: 't', solid: false })
    cover(b.plaster, H[2].slice(0, 4), 15, 4.5, 23, W, '#B39A74')
    for (const [sd, c, a0, a1] of [['w', R[0], R[1], R[3]], ['e', R[2], R[1], R[3]], ['n', R[1], R[0], R[2]], ['s', R[3], R[0], R[2]], ['s', H[0][1], H[0][0], H[0][2]], ['e', H[0][0], H[0][1], H[0][3]], ['w', H[0][2], H[0][1], H[0][3]], ['s', H[1][1], H[1][0], H[1][2]]]) b.plaster.pilasters(sd, c, a0 + 1, a1 - 1, 15, 22.4, W, { pitch: 6, w: 2.8, d: 0.5, rib: 0.18 })
    b.glaze.crown(...R, 23, STREET_BLUE, { w: 1.7, h: 1.4, d: 0.5, gap: 1 })
    b.plaster.box(78, -874, 112, -852, 23, 26.5, W, { top: '#B39A74', solid: false })
    return Object.entries(b).map(([k, v]) => [k, v.geometry()])
  }, [])
  return geos.map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow receiveShadow />)
}

export function Gardens(props) {
  const on = useSyncExternalStore(subscribeState, () => getState().gardens)
  // built once, then only shown or hidden, so switching never leaves anything behind
  const [seen, setSeen] = useState(on)
  if (on && !seen) setSeen(true)
  return (
    <>
      <group visible={!on}><Wing /></group>
      {seen && <group visible={on}><Garden {...props} /></group>}
    </>
  )
}
