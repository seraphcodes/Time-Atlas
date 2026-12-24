// Thousands of houses or trees in one draw call. Each object is skipped when it
// is off screen, and swaps to a simpler shape when it is far away.
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0)

// kinds: [{ near: geometry, far: geometry }]; items: [x, y, z, sx, sy, sz, rot, colour, kind]
export function Many({ kinds, items, material, near = 260, cast = true, receive = true, farShadows = true }) {
  const mesh = useMemo(() => {
    const geos = kinds.flatMap((k) => [k.near, k.far]).map((g) => (g.index ? g : withIndex(g)))
    const nv = geos.reduce((a, g) => a + g.attributes.position.count, 0), ni = geos.reduce((a, g) => a + g.index.count, 0)
    const bm = new THREE.BatchedMesh(items.length, nv, ni, material)
    bm.sortObjects = false
    const ids = geos.map((g) => bm.addGeometry(g))
    items.forEach((it) => {
      const id = bm.addInstance(ids[it[8] * 2 + 1])
      bm.setMatrixAt(id, m.compose(p.set(it[0], it[1], it[2]), q.setFromAxisAngle(Y, it[6] || 0), s.set(it[3], it[4], it[5])))
      const k = it[7] || '#ffffff'
      bm.setColorAt(id, Array.isArray(k) ? c.setRGB(...k) : c.set(k))
    })
    bm.userData = { ids, state: new Uint8Array(items.length), at: 0 }
    bm.castShadow = cast
    bm.receiveShadow = receive
    bm.computeBoundingSphere()
    return bm
  }, [items, kinds, material])
  useEffect(() => () => mesh.dispose(), [mesh])
  // a slice of the list is checked each frame
  useFrame(({ camera }) => {
    const { ids, state } = mesh.userData, n = items.length, step = Math.ceil(n / 8), x = camera.position.x, y = camera.position.y, z = camera.position.z
    let i = mesh.userData.at
    for (let k = 0; k < step; k++) {
      if (i >= n) i = 0
      const it = items[i], dx = it[0] - x, dz = it[2] - z, dy = it[1] - y, d = dx * dx + dz * dz + dy * dy
      const want = d < near * near * (state[i] ? 1.15 : 1) ? 1 : 0
      if (want !== state[i]) { state[i] = want; mesh.setGeometryIdAt(i, ids[it[8] * 2 + (want ? 0 : 1)]) }
      i++
    }
    mesh.userData.at = i
  })
  return <primitive object={mesh} />
}
function withIndex(g) {
  const n = g.attributes.position.count, idx = n > 65535 ? new Uint32Array(n) : new Uint16Array(n)
  for (let i = 0; i < n; i++) idx[i] = i
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  return g
}
