// The Pnyx in its first form: a bare hillside. The people sat on the rock and
// looked down, towards the city, at a simple platform. The great curved wall
// and the rock-cut speaker's stand that visitors see today belong to later
// rebuildings (about 400 and 340 BC).
import { useMemo } from 'react'
import { inFrame } from './build'
import { PNYX, frame, heightAt, rng, toWorld } from './plan'
import { PENTELIC2, POROS, pile } from './greek'
import { MATS } from './materials'
import { Batch } from './build'

export const F = { ...frame(PNYX.x, PNYX.z, PNYX.a), y: PNYX.y }
// where people sit: rows curving round the speaker, up the slope
export function seats(n, seed = 460) {
  const r = rng(seed), out = []
  for (let row = 0; out.length < n && row < 60; row++) { const R = 10.5 + row * 1.02, k = Math.floor((R * 2.0) / 0.92); for (let i = 0; i <= k; i++) { if (r() < 0.10 + row * 0.004) continue; const a = (i / k - 0.5) * 2.0 + (r() - 0.5) * 0.02, u = Math.cos(a) * R + (r() - 0.5) * 0.45, v = Math.sin(a) * R + (r() - 0.5) * 0.3; if (Math.abs(v) > 50 || Math.abs((a + 1) % 0.72 - 0.36) < 0.9 / R) continue; out.push([u, v, a]) } }
  return out.slice(0, n).map(([u, v, a]) => { const [x, z] = toWorld(F, u, v); return [x, heightAt(x, z), z, Math.atan2(F.x - x, F.z - z), r()] })
}
export function Pnyx() {
  const geo = useMemo(() => {
    const q = pile('lime', 'wood', 'plain', 'marble', 'rock', 'cloth'), r = rng(8), H = (u, v) => heightAt(...toWorld(F, u, v)) - F.y
    inFrame(F, () => {
      // platform: a low step of rock and squared blocks with a wooden floor
      q.lime.box(-3.4, -2.6, 0.4, 2.6, -2.5, 0.75, '#C2B294'); q.lime.box(0.4, -1.1, 0.95, 1.1, -1, 0.38, '#B8A88A'); q.wood.box(-3.2, -2.4, 0.2, 2.4, 0.75, 0.82, '#8A6238', { solid: false })
      q.lime.box(-6.6, -1, -5.2, 1, -2, 0.9, POROS); q.marble.box(-6.7, -1.1, -5.1, 1.1, 0.9, 1.02, PENTELIC2, { solid: false }); q.plain.cyl(-5.9, 1.02, 0, 0.3, 0.26, 0.05, '#3A342D', 12) // altar
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) q.wood.box(-1.5 + i * 0.05, s * (4.2 + i * 1.7), -0.9 + i * 0.05, s * (5.6 + i * 1.7), H(-1.2, s * (4.9 + i * 1.7)) - 0.3, H(-1.2, s * (4.9 + i * 1.7)) + 0.45, '#7A4E2C') // benches for the presidents of the day
      // the water clock timed law-court speeches; here a stand for the herald and the secretary
      q.wood.box(-2.9, 3.0, -2.2, 3.7, 0, 0.85, '#7A4E2C')
      // a low wall holds the fill behind the platform
      for (let i = 0; i < 16; i++) { const v = -32 + i * 4, y = H(-9, v + 2); q.lime.box(-9.6 + Math.abs(v + 2) * 0.05, v, -8.9 + Math.abs(v + 2) * 0.05, v + 4.05, y - 2, y + 0.55, ['#BFB091', '#B8A88A'][i % 2]) }
      // outcrops
      for (let i = 0; i < 120; i++) { const u = 12 + r() * 52, v = (r() - 0.5) * 100, s = 0.3 + r() * 0.9, y = H(u, v); q.rock.lathe(u, y - 0.25 * s, v, [[s, 0], [s * 0.9, 0.18 * s + 0.08], [s * 0.5, 0.3 * s + 0.1]], ['#A79F8F', '#B5AC9A', '#989080'][i % 3], 5 + (i % 3), 1, '#B5AC9A') }
    })
    return Object.entries(q).filter(([, b]) => b.n).map(([k, b]) => [k, b.geometry()])
  }, [])
  return <group>{geo.map(([k, g]) => <mesh key={k} geometry={g} material={MATS[k]} castShadow receiveShadow />)}</group>
}
// A person seen from far away: a few triangles, with the same moving arm.
export function speck(sit, arm) {
  const b = new Batch(), d = sit ? -0.58 : 0, info = [], tag = (role, limb) => { while (info.length < b.n * 4) info.push(role, limb, 235, 0) }
  if (sit) { b.cyl(0, 0.0, 0.12, 0.27, 0.22, 0.46, '#fff', 6, {}); b.beam([-0.1, 0.42, 0.05], [-0.12, 0.46, 0.38], 0.2, 0.16, '#fff'); b.beam([0.1, 0.42, 0.05], [0.12, 0.46, 0.38], 0.2, 0.16, '#fff'); b.cyl(0, 0.36, 0, 0.2, 0.18, 0.5, '#fff', 6, {}) } else b.cyl(0, 0.03, 0, 0.22, 0.17, 1.4, '#fff', 6, {}); tag(0, 0)
  b.cyl(0, 1.38 + d, 0, 0.12, 0.05, 0.1, '#fff', 5, {}); b.cyl(0, 1.48 + d, 0, 0.075, 0.09, 0.13, '#fff', 5, { cap: false }); tag(1, 0); b.cyl(0, 1.61 + d, -0.01, 0.1, 0.05, 0.14, '#fff', 5, {}); tag(2, 0)
  if (arm) { b.beam([-0.19, 1.39 + d, 0], [-0.22, 1.95 + d, 0.05], 0.075, 0.075, '#fff'); tag(1, sit ? 12 : 11) }
  const g = b.geometry(); g.deleteAttribute('color'); g.deleteAttribute('aRot'); g.setAttribute('aInfo', new (g.attributes.position.constructor)(new Float32Array(info), 4)); return g
}
