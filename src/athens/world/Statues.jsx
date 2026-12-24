// Puts the sculpted statues in place once their file has arrived.
import { useEffect, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { loadStatues, loadPeople } from './meshes'
import { LITE } from './plan'

const q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)
// groups: [{ name, material, at: [placeStatue(...)], range }]
export function Statues({ groups }) {
  const [g, set] = useState(null)
  useEffect(() => { let on = true; Promise.all([loadStatues(), loadPeople()]).then(([a, b]) => on && set({ ...b, ...a })); return () => { on = false } }, [])
  const made = useMemo(() => {
    if (!g) return null
    const root = new THREE.Group(), list = []
    for (const { name, material, at, range = 1e9 } of groups) {
      if (!g[name]) { console.warn('no statue', name); continue }
      const pair = [name + '~', name].map((k) => { const im = new THREE.InstancedMesh(g[k] || g[name], material, at.length); im.castShadow = range > 500; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; if (at.some((a) => a.cloth)) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(at.length * 3), 3); root.add(im); return im })
      const k = new THREE.Color()
      list.push({ pair, range: LITE ? range * 0.5 : range, items: at.map((a) => ({ p: a.p, r: Math.max(4, a.s * 2), m: new THREE.Matrix4().compose(p.set(...a.p), q.setFromAxisAngle(Y, a.r), s.set(a.s * (a.sx || 1), a.s, a.s * a.flat)), c: k.set(a.cloth || '#C98A74').toArray() })) })
    }
    return { root, list, last: null }
  }, [g, groups])
  // near ones in full, the rest in a simple shape; refilled when the visitor has moved
  useFrame(({ camera }) => {
    if (!made) return
    for (let o = made.root; o; o = o.parent) if (!o.visible) return
    const c = camera.position
    if (made.last && made.last.distanceToSquared(c) < 4) return
    made.last = c.clone()
    for (const { pair, range, items } of made.list) {
      pair[0].count = pair[1].count = 0
      for (const it of items) {
        const d = Math.hypot(it.p[0] - c.x, it.p[1] - c.y, it.p[2] - c.z)
        if (d > range) continue
        const im = pair[d < it.r * (LITE ? 6 : 13) ? 1 : 0], i = im.count++
        im.setMatrixAt(i, it.m); if (im.instanceColor) im.instanceColor.set(it.c, i * 3)
      }
      for (const im of pair) { im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true }
    }
  })
  return made && <primitive object={made.root} />
}
