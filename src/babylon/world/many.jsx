// Thousands of houses or trees with few draw calls and no special browser
// features: one instanced mesh per shape and detail level. The lists are
// refilled when the camera has moved: near things get the full shape, far ones
// a simple one, and what lies outside the view (with a margin) is left out.
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0)
const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), dir = new THREE.Vector3()

// kinds: [{ near, far }] geometries; items: [x, y, z, sx, sy, sz, rot, colour, kind]
export function Many({ kinds, items, material, near = 260, max = 1e9, radius = 24, cast = true, farCast = cast, receive = true }) {
  const d = useMemo(() => {
    const n = items.length, mats = new Float32Array(n * 16), cols = new Float32Array(n * 3), count = kinds.map(() => 0)
    items.forEach((it, i) => {
      m.compose(p.set(it[0], it[1], it[2]), q.setFromAxisAngle(Y, it[6] || 0), s.set(it[3], it[4], it[5])).toArray(mats, i * 16)
      const k = it[7] || '#ffffff'
      ;(Array.isArray(k) ? c.setRGB(...k) : c.set(k)).toArray(cols, i * 3)
      count[it[8] || 0]++
    })
    const make = (g, cap, sh) => {
      const im = new THREE.InstancedMesh(g, material, Math.max(1, cap))
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, cap) * 3), 3).setUsage(THREE.DynamicDrawUsage)
      im.count = 0
      im.frustumCulled = false
      im.castShadow = sh
      im.receiveShadow = receive
      return im
    }
    const nearCap = (cnt) => Math.min(cnt, 1600)
    const meshes = kinds.map((k, i) => [make(k.far, count[i], farCast), make(k.near, nearCap(count[i]), cast)])
    const group = new THREE.Group()
    meshes.forEach((a) => group.add(...a))
    return { n, mats, cols, meshes, group, last: null }
  }, [items, kinds, material]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => d.meshes.flat().forEach((x) => x.dispose()), [d])
  useFrame(({ camera }) => {
    for (let g = d.group; g; g = g.parent) if (!g.visible) return
    const cp = camera.position
    camera.getWorldDirection(dir)
    const l = d.last
    if (l && l.fov === camera.fov && Math.abs(l.asp - camera.aspect) < 0.01 && cp.distanceToSquared(l.p) < Math.max(4, l.step * l.step) && dir.dot(l.d) > 0.9985) return
    d.last = { p: cp.clone(), d: dir.clone(), fov: camera.fov, asp: camera.aspect, step: Math.max(2, near * 0.02) }
    camera.updateMatrixWorld()
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(pv)
    const P = frustum.planes, { mats, cols, meshes } = d
    for (const a of meshes) a[0].count = a[1].count = 0
    for (let i = 0; i < d.n; i++) {
      const it = items[i], x = it[0], y = it[1], z = it[2]
      const dx = x - cp.x, dy = y - cp.y, dz = z - cp.z, dd = dx * dx + dy * dy + dz * dz
      if (dd > max * max) continue
      const dist = Math.sqrt(dd), R = radius + (dist < 220 ? 70 : 12 + dist * 0.05)
      let out = false
      if (dist > 60) for (let k = 0; k < 4; k++) { const pl = P[k]; if (pl.normal.x * x + pl.normal.y * y + pl.normal.z * z + pl.constant < -R) { out = true; break } }
      if (out) continue
      const pair = meshes[it[8] || 0]
      let im = pair[dist < near ? 1 : 0]
      if (im.count >= im.instanceMatrix.count) im = pair[0]
      const j = im.count++, A = im.instanceMatrix.array, C = im.instanceColor.array
      for (let k = 0, a = i * 16, b = j * 16; k < 16; k++) A[b + k] = mats[a + k]
      C[j * 3] = cols[i * 3]; C[j * 3 + 1] = cols[i * 3 + 1]; C[j * 3 + 2] = cols[i * 3 + 2]
    }
    for (const a of meshes) for (const im of a) {
      im.visible = im.count > 0
      im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, im.count * 16); im.instanceMatrix.needsUpdate = true
      im.instanceColor.clearUpdateRanges(); im.instanceColor.addUpdateRange(0, im.count * 3); im.instanceColor.needsUpdate = true
    }
  })
  return <primitive object={d.group} />
}
