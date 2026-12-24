// Invisible boxes round each building with a marker, so a tap on the
// building itself opens it (not only a tap on the small marker).
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useNow } from './era'
import { MARKERS } from '../content/babylon'
import { picking } from '../rig'

export function Picks() {
  const group = useRef()
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ visible: false }), [])
  const boxes = useMemo(
    () =>
      MARKERS.map((m) => {
        const [w, h, d] = m.pick || [8, 6, 8], [x, y, z] = m.box || m.at
        return { id: m.id, era: m.era, x, y: m.box ? y : y - h / 2, z, w, h, d, rot: 0 }
      }),
    [],
  )
  // only the tap targets of the era on show answer a tap
  const now = useNow()
  useLayoutEffect(() => {
    group.current.updateMatrixWorld(true)
    picking.objects = group.current.children.filter((c) => (c.userData.era === 'now') === now)
  }, [now])
  return (
    <group ref={group}>
      {boxes.map((b) => (
        <mesh key={b.id} position={[b.x, b.y, b.z]} rotation-y={b.rot} material={mat} userData={{ place: b.id, era: b.era }}>
          <boxGeometry args={[b.w, b.h, b.d]} />
        </mesh>
      ))}
    </group>
  )
}
