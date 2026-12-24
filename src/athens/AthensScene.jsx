// The 3D world of Athens and its quality ladder, loaded after the title is up.
import { Suspense, lazy, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { walk } from './rig'
import { calm } from '../design/calm'
import { Canvas, useFrame } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Director } from './Director'
import { Land } from './world/Land'
import { waterMaterial } from './world/water'
import { Acropolis } from './world/Acropolis'
import { Agora } from './world/Agora'
import { City } from './world/City'
import { Quarter } from './world/Quarter'
import { Pnyx } from './world/Pnyx'
import { Theatre } from './world/Theatre'
import { Life } from './world/Life'
import { Air } from './world/Air'
import { Parthenon } from './world/Parthenon'
import { Picks } from './world/Picks'
import { useNow } from './world/era'
import { WATER_Y, world } from './world/plan'
import { Sky } from '../world/Sky'


const Today = lazy(() => import('./world/Today').then((m) => ({ default: m.Today })))

const COARSE = window.matchMedia('(pointer: coarse)').matches
const FORCED = ['high', 'low'].find((q) => q === new URLSearchParams(window.location.search).get('q'))
const TOP = Math.min(window.devicePixelRatio || 1, COARSE ? 1.5 : 1.75)
const LADDER = []
for (let d = TOP; d >= 1; d -= 0.25) LADDER.push(d)
if (LADDER[LADDER.length - 1] > 1) LADDER.push(1)
const START = FORCED === 'low' ? Math.min(1, LADDER.length - 1) : 0

// A soft ring on the ground where a tap has sent the walker.
function DestRing() {
  const ref = useRef()
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#F2EBDD', transparent: true, opacity: 0.8, depthWrite: false }), [])
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m) return
    m.visible = !!walk.dest
    if (!walk.dest) return
    const [x, z] = walk.dest
    m.position.set(x, walk.f + 0.08, z)
    m.scale.setScalar(calm ? 1 : 1 + 0.12 * Math.sin(clock.elapsedTime * 5))
  })
  return (
    <mesh ref={ref} material={mat} rotation-x={-Math.PI / 2} visible={false} renderOrder={3}>
      <ringGeometry args={[0.55, 0.8, 32]} />
    </mesh>
  )
}

function Ready({ onReady }) {
  const n = useRef(0)
  useFrame(() => {
    if (n.current < 0) return
    if (++n.current > 20) {
      n.current = -1
      onReady()
    }
  })
  return null
}

export default function AthensScene({ onReady }) {
  const [step, setStep] = useState(START)
  const last = useRef(0)
  const water = useMemo(waterMaterial, [])
  const now = useNow()
  const [seenNow, setSeen] = useState(now)
  if (now && !seenNow) setSeen(true)
  // heights and walls to bump into follow the era on show
  useLayoutEffect(() => { world.now = now }, [now])
  const move = (by) => {
    const now = performance.now()
    if (FORCED || now - last.current < 5000) return
    last.current = now
    setStep((s) => Math.min(LADDER.length - 1, Math.max(START, s + by)))
  }
  return (
    <Canvas
      shadows="percentage"
      dpr={LADDER[step]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl: r }) => { r.debug.checkShaderErrors = import.meta.env.DEV }} // checking makes the page wait for the graphics card
      camera={{ fov: 42, near: 2, far: 60000, position: [-1010, 152, 470] }}
    >
      <PerformanceMonitor flipflops={3} onDecline={() => move(1)} onIncline={() => move(-1)} />
      <Director />
      <Sky />
      <mesh position={[-6000, WATER_Y, 7000]} rotation-x={-Math.PI / 2} material={water}><planeGeometry args={[70000, 50000]} /></mesh>
      <group visible={!now}>
        <Land />
        <Parthenon />
        <Acropolis />
        <Agora />
        <City />
        <Quarter />
        <Pnyx />
        <Theatre />
        <Life />
        <Air />
      </group>
      {seenNow && <group visible={now}><Suspense fallback={null}><Today /></Suspense></group>}
      <Picks />
      <DestRing />
      <Ready onReady={onReady} />
    </Canvas>
  )
}
