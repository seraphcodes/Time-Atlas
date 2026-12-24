// Puts the sculpted statues in place once their file has arrived.
import { useEffect, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { loadStatues, loadPeople } from './meshes'
import { LITE } from './plan'

const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)
// groups: [{ name, material, at: [placeStatue(...)], range }]
export function Statues({ groups }) {
  const [g, set] = useState(null)
  useEffect(() => { let on = true; Promise.all([loadStatues(), loadPeople()]).then(([a, b]) => on && set({ ...b, ...a })); return () => { on = false } }, [])
  const made = useMemo(() => {
    if (!g) return null
    const root = new THREE.Group()
    for (const { name, material, at, range = 1e9 } of groups) {
      if (!g[name]) { console.warn('no statue', name); continue }
      const im = new THREE.InstancedMesh(g[name], material, at.length)
      at.forEach((a, i) => im.setMatrixAt(i, m.compose(p.set(...a.p), q.setFromAxisAngle(Y, a.r), s.set(a.s * (a.sx || 1), a.s, a.s * a.flat))))
      if (at.some((a) => a.cloth)) { const k = new THREE.Color(); at.forEach((a, i) => im.setColorAt(i, k.set(a.cloth || '#C98A74'))) }
      im.castShadow = range > 500; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.range = LITE ? range * 0.5 : range
      root.add(im)
    }
    return root
  }, [g, groups])
  useFrame(({ camera }) => { if (made) for (const c of made.children) c.visible = c.boundingSphere.center.distanceTo(camera.position) < c.userData.range + c.boundingSphere.radius })
  return made && <primitive object={made} />
}
