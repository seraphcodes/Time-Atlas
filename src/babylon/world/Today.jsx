// Babylon as it is now: eroded mounds, the square water-filled trench of the
// ziggurat, the first Ishtar Gate's foundations, the 1980s walls of the palace.
// Built only when a visitor first asks for it. Shapes are simplified; what is
// approximate is said on the cards.
import { useMemo } from 'react'
import * as THREE from 'three'
import { batches, shade } from './build'
import { MATS } from './materials'
import { PALACE, ROADS_NOW, TEMPLES, LITE, buildNow, noise, palaceNorth, riverNowEdge, rng, todayHeight } from './plan'
import { Reliefs } from './Gate'
import { block } from './mass'
import { temple } from './Ziggurat'
import { Many } from './many'
import { palm, plantMaterial, tuft } from './City'
import { GHOST } from './era'
import { ghosts } from './ghosts'
import { landGeometries, landMaterial } from './Land'

function build() {
  const b = batches('baked', 'mud', 'plaster', 'glaze', 'wood', 'plain', 'gold'), r = rng(1987), R = { bull0: [], bull1: [], dragon0: [], dragon1: [] }
  const NEW = '#CDB086', OLD = '#A98463'
  // the rebuilt palace: rooms open to the sky between thick new walls
  const { x0, x1, zS } = PALACE, y = 9.08, courts = [[268, -648, 304, -587], [206, -640, 243, -603], [125, -624, 180, -563], [71, -606, 102, -573], [30, -608, 58, -573], [126.5, -557, 178.5, -539.5], [145, -563, 160, -557]]
  const holes = courts.slice()
  for (let x = x0 + 4; x < x1 - 12;) { const w = 7 + r() * 8; for (let z = zS - 4; z > palaceNorth(x) + 14;) { const d = 8 + r() * 9, q = [x, z - d, Math.min(x + w, x1 - 4), z]; if (q[1] > palaceNorth(x) + 4 && !courts.some((c) => q[2] > c[0] - 2.4 && q[0] < c[2] + 2.4 && q[3] > c[1] - 2.4 && q[1] < c[3] + 2.4)) holes.push(q); z -= d + 2.6 } x += w + 2.6 }
  const strips = 10, sw = (x1 - x0) / strips, pass = [[304, -619, 322, -615], [243, -619, 268, -615], [180, -615, 206, -611], [102, -592, 125, -588], [58, -592, 71, -588]]
  for (let i = 0; i < strips; i++) { const a = x0 + i * sw, c = a + sw, zN = palaceNorth(a + sw / 2), clip = (h) => [Math.max(h[0], a), h[1], Math.min(h[2], c), h[3]]; block(b.baked, [a, zN, c, zS], { y, h: 11, base: 2, color: NEW, roof: shade(NEW, 0.95), parapet: 0,  holes: [...holes, ...pass].filter((h) => h[2] > a && h[0] < c).map(clip), floor: '#B79F7A' }); b.baked.merlons(a, zN + 0.4, c, zN + 0.4, y + 11, NEW, { w: 1.6, h: 1.3, d: 0.6, gap: 1 }) }
  b.baked.merlons(x0, zS - 0.4, x1, zS - 0.4, y + 11, NEW, { w: 1.6, h: 1.3, d: 0.6, gap: 1 }); b.baked.merlons(x1 - 0.4, -711, x1 - 0.4, zS, y + 11, NEW, { w: 1.6, h: 1.3, d: 0.6, gap: 1 })
  // foundations of the first gate: broken piers of brick with unglazed animals
  const X = 337, piers = [[323, -742, 331.9, -729], [342.1, -742, 351, -729], [322, -725, 331.9, -692], [342.1, -725, 352, -692]]
  piers.forEach(([a, p, c, q], i) => {
    const n = Math.round((q - p) / 4.4)
    for (let k = 0; k < n; k++) { const za = p + ((q - p) * k) / n, zb = p + ((q - p) * (k + 1)) / n, top = 13.6 + noise(a + k * 3.1, i * 7.7) * 3.2; b.baked.box(a, za, c, zb, 1, top, shade(OLD, 0.94 + r() * 0.12), { top: shade(OLD, 1.1) }); b.baked.box(a + 1.5, za + 0.4, c - 1.5, zb - 0.4, top, top + 0.6 + r(), shade(OLD, 1), { solid: false }) }
    const inner = i % 2 ? a : c, dir = i % 2 ? -1 : 1
    for (let row = 0; row < 4; row++) for (let z = p + 2; z < q - 1.4; z += 3.4) if (r() < 0.9) R[(row % 2 ? 'bull' : 'dragon') + (dir > 0 ? 0 : 1)].push([inner + dir * 0.03, 4.4 + row * 2.15, z, dir > 0 ? Math.PI / 2 : -Math.PI / 2])
    if (i < 2) for (let row = 0; row < 4; row++) for (const x of [a + 2.4, c - 2.4]) R[(row % 2 ? 'bull' : 'dragon') + (i ? 0 : 1)].push([x, 4.4 + row * 2.15, p - 0.03, Math.PI])
  })
  // the street: low walls and patches of old brick paving
  for (const s of [-1, 1]) for (let z = -950; z < -796; z += 7) { const h = 1.2 + noise(z * 0.09, s * 5) * 3.4, xf = X + s * 10.6; b.baked.box(xf, z, xf + s * (2.4 + r()), z + 7, 6, 9 + h, shade(OLD, 0.95 + r() * 0.14), { top: '#B8956F' }) }
  for (let i = 0; i < 150; i++) { const x = X - 8 + r() * 16, z = -940 + r() * 142, w = 1 + r() * 2.6; b.baked.box(x, z, x + w, z + 1 + r() * 2, 8.6, 9.05 + r() * 0.05, shade('#8E7458', 0.85 + r() * 0.3), { solid: false }) }
  // the small blue copy of the gate at the entrance
  const cx = 470, cz = -1010, cy = todayHeight(cx, cz)
  for (const s of [-1, 1]) { b.glaze.box(cx + s * 2.2, cz - 1.6, cx + s * 6.2, cz + 1.6, cy - 1, cy + 9, '#1F5A9C'); b.glaze.crown(Math.min(cx + s * 2.2, cx + s * 6.2), cz - 1.6, Math.max(cx + s * 2.2, cx + s * 6.2), cz + 1.6, cy + 9, '#1F5A9C', { w: 0.9, h: 0.8, d: 0.35, gap: 0.45 }) }
  b.glaze.archWall('x', cx - 2.2, cx + 2.2, cz - 0.8, cz + 0.8, cy, cy + 7.6, cx, 2.8, 5.6, '#1F5A9C', { seg: 14 })
  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) R[(row % 2 ? 'bull' : 'dragon') + (s < 0 ? 1 : 0)].push([cx + s * 4.2, cy + 2.3 + row * 2, cz - 1.63, Math.PI])
  // the modern palace on its hill
  const hx = -118, hz = -590, hy = todayHeight(hx, hz) - 0.6, C = '#D8C9A8'
  b.plaster.box(hx - 30, hz - 24, hx + 30, hz + 24, hy - 6, hy + 5, C, { top: '#C8B898' }); b.plaster.box(hx - 24, hz - 18, hx + 24, hz + 18, hy + 5, hy + 11, C, { top: '#C8B898' }); b.plaster.box(hx - 15, hz - 12, hx + 15, hz + 12, hy + 11, hy + 17, C, { top: '#C8B898' })
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { b.wood.box(hx - 27 + i * 6, hz + s * 24, hx - 23.6 + i * 6, hz + s * 24.08, hy + 0.6, hy + 4, '#3E4B54', { solid: false, faces: 'nsewt' }); if (i < 7) b.wood.box(hx - 21 + i * 6, hz + s * 18, hx - 17.6 + i * 6, hz + s * 18.08, hy + 6, hy + 9.8, '#3E4B54', { solid: false, faces: 'nsewt' }) }
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.wood.box(hx + s * 30, hz - 21 + i * 6, hx + s * 30.08, hz - 17.6 + i * 6, hy + 0.6, hy + 4, '#3E4B54', { solid: false, faces: 'nsewt' })
  // rebuilt temples
  for (const [t, o] of [[TEMPLES.nabu, { side: 'e', court: [13.5, 9, 3, 3], h: 8 }], [TEMPLES.ishtar, { side: 's', court: [12, 12, 0, 1], h: 7.6 }], [TEMPLES.ninmah, { side: 'w', court: [20.4, 14, -4, 0], h: 7.4 }]]) temple(b, null, t, { ...o, y: 6, color: '#CDB48C', noAltar: true, dado: false })
  // the shrine on the mound of Amran, a few low houses of the village by the river
  const sy = todayHeight(30, 520); b.plaster.box(22, 512, 38, 528, sy - 3, sy + 5, '#D9CCAE'); b.plaster.lathe(30, sy + 5, 520, [[5, 0], [5.4, 2], [4.6, 5], [2.2, 7.6], [0, 8.6]], '#6E8E86', 14)
  for (let i = 0; i < 40; i++) { const x = -330 - r() * 60 + (r() < 0.5 ? 0 : 60), z = 640 + r() * 640, w = 9 + r() * 8, d = 8 + r() * 8; if (riverNowEdge(x, z) < 40) continue; const hy2 = todayHeight(x, z); b.plaster.box(x, z, x + w, z + d, hy2 - 2, hy2 + 3.4 + (r() < 0.3 ? 3.2 : 0), shade('#C9B796', 0.9 + r() * 0.2), { top: '#B7A788' }) }
  return { b, R }
}

function plants() {
  const r = rng(33), palms = [], reeds = []
  for (let i = 0; i < 9000 && palms.length < (LITE ? 700 : 2200); i++) {
    const z = -3200 + r() * 6000, x = -1500 + r() * 2300, e = riverNowEdge(x, z)
    if (e < 8 || e > 330 || r() > Math.exp(-e / 130) * 1.2 || (x > -200 && z > -1000 && z < 300) || noise(x * 0.008, z * 0.008) < 0.4) continue
    const g = 0.8 + r() * 0.3
    palms.push([x, todayHeight(x, z) - 0.1, z, 0.8 + r() * 0.4, 0.8 + r() * 0.45, 0.8 + r() * 0.4, r() * 6.28, [g * 0.95, g, g * 0.9], Math.floor(r() * 2)])
  }
  for (let i = 0; i < 500 && i < (LITE ? 180 : 500); i++) {
    // a few palms and tamarisks planted along the paths of the site
    const a = ROADS_NOW[Math.floor(r() * ROADS_NOW.length)], k = Math.floor(r() * (a.length - 1)), t = r(), x = a[k][0] + (a[k + 1][0] - a[k][0]) * t + (r() < 0.5 ? -1 : 1) * (9 + r() * r() * 60), z = a[k][1] + (a[k + 1][1] - a[k][1]) * t + (r() - 0.5) * 20
    if ((x > PALACE.x0 - 8 && x < 362 && z > -960 && z < -512) || Math.hypot(x, z - 20) < 72) continue
    palms.push([x, todayHeight(x, z) - 0.1, z, 0.7 + r() * 0.5, 0.7 + r() * 0.5, 0.7 + r() * 0.5, r() * 6.28, [0.8, 0.86, 0.76], Math.floor(r() * 2)])
  }
  for (let i = 0; i < (LITE ? 260 : 800); i++) {
    const side = Math.floor(r() * 4), t = -46 + r() * 92, q = 43 + r() * 5, inn = r() < 0.4 ? 33 + r() * 3 : q
    let [x, z] = side === 0 ? [t, -inn] : side === 1 ? [t, inn] : side === 2 ? [-inn, t] : [inn, t]
    if (r() < 0.2) { x = (r() < 0.5 ? -1 : 1) * (6.5 + r() * 2); z = 46 + r() * 50 }
    const y = todayHeight(x, z)
    reeds.push([x, Math.max(-0.7, y) - 0.15, z, 0.7 + r() * 0.6, 0.6 + r() * 0.5, 0.7 + r() * 0.6, r() * 3, [0.85, 0.9, 0.75], 0])
  }
  return { palms, reeds }
}
// Unglazed reliefs: the same animals in bare brick.
const bare = () => { const m = MATS.relief.clone(); m.map = null; m.color = new THREE.Color('#B08B68'); m.normalScale = new THREE.Vector2(2.2, 2.2); m.roughness = 0.95; m.envMapIntensity = 0.3; return m }

export function Today({ water }) {
  const d = useMemo(() => buildNow(() => {
    const { b, R } = build()
    return { geos: Object.entries(b).filter(([, v]) => v.n).map(([k, v]) => [k, v.geometry()]), R, land: landGeometries(todayHeight, true), mat: landMaterial(true), ...plants(), bare: bare() }
  }), [])
  const trees = useMemo(() => [3, 8].map((s) => ({ near: palm(s, true), far: palm(s, false) })), [])
  const reedKind = useMemo(() => [{ near: tuft('reed', 2.6, 2.4), far: tuft('reed', 2.6, 2.4) }], [])
  return (
    <group>
      {d.land.map((g, i) => <mesh key={i} geometry={g} material={d.mat} receiveShadow />)}
      {d.geos.map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow receiveShadow />)}
      {Object.entries(d.R).map(([k, items]) => items.length > 0 && <Reliefs key={k} name={k.slice(0, -1)} flip={k.endsWith('1')} items={items} material={d.bare} />)}
      <Many kinds={trees} items={d.palms} material={plantMaterial} near={LITE ? 70 : 160} radius={12} cast={!LITE} />
      <Many kinds={reedKind} items={d.reeds} material={plantMaterial} near={90} max={900} radius={4} cast={false} />
      <mesh position={[0, -0.6, 20]} rotation-x={-Math.PI / 2} material={water}><planeGeometry args={[96, 160]} /></mesh>
      {ghosts.map((g, i) => <mesh key={i} geometry={g} material={GHOST} renderOrder={2} />)}
    </group>
  )
}
