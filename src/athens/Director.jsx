// Runs once per frame: moves the journey on, places the camera, sets the sun,
// sky and dust haze, and works out where the markers are.
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { atmos } from '../design/glsl'
import { advance, cameraAt, journey, ORBIT_FROM } from './journey'
import { attachRig, applyOrbit, picking, framing, walk, sun as sunState, setSun } from './rig'
import { groundAt, LITE, PARTHENON, toLocal } from './world/plan'
import { MARKERS } from './content/athens'
import { skyEnvironment } from './world/skyEnv'
import { updateSound } from './sound'
import { getState } from './state'

const DEG = Math.PI / 180
// Phones get a smaller shadow map that is redrawn less often from high up.
const PHONE = LITE
const SHADOW_SIZE = PHONE ? 1024 : 2048
const SKY = {
  late: { zenith: '#2F66A6', horizon: '#CFCDC0', glow: '#F4D5A6', sun: '#FFE0BC', sunI: 3.7, amb: 0.95 },
  dawn: { zenith: '#3E5F94', horizon: '#DDB99A', glow: '#FFBE78', sun: '#FFB878', sunI: 3.1, amb: 0.8 },
  day: { zenith: '#3A73B4', horizon: '#C6D3DB', glow: '#EFE6D0', sun: '#FFF0D8', sunI: 3.2, amb: 0.78 },
}

// Marker world positions, worked out once.
export const markerPos = MARKERS.map((m) => new THREE.Vector3(...m.at))

const v3 = new THREE.Vector3()
const fwd = new THREE.Vector3()
const WHITE = new THREE.Color('#ffffff')
const JOURNEY_MARKERS = new Set(['parthenon', 'propylaia'])

function projectMarkers(camera, size, t, orbiting) {
  camera.getWorldDirection(fwd)
  const now = getState().now
  MARKERS.forEach((m, i) => {
    const slot = journey.hot[i] || (journey.hot[i] = { x: 0, y: 0, on: false, wanted: false })
    if ((m.era === 'now') !== now) {
      slot.on = slot.wanted = false
      return
    }
    const dist = camera.position.distanceTo(markerPos[i])
    // standing in a street, only what is near (or the street's own places) is labelled
    const wanted = orbiting ? dist < (walk.path ? Math.min(m.range, m.near || 120) : camera.position.y - groundAt(camera.position.x, camera.position.z) < 26 ? Math.min(m.range, (m.near || 120) * 1.6) : m.range) : JOURNEY_MARKERS.has(m.id) && t > 3.0 && t < ORBIT_FROM + 0.05
    slot.wanted = orbiting || wanted
    if (!wanted) {
      slot.on = false
      return
    }
    v3.copy(markerPos[i]).sub(camera.position)
    const ahead = v3.dot(fwd) > 1
    v3.copy(markerPos[i]).project(camera)
    slot.x = ((v3.x + 1) / 2) * size.width
    slot.y = ((1 - v3.y) / 2) * size.height
    slot.on = ahead && v3.x > -0.95 && v3.x < 0.95 && v3.y > -0.85 && v3.y < 0.8
    slot.d = dist
  })
}

const HALL = new THREE.Color('#FFDDAE')
const inNaos = (x, y, z) => { const [u, v] = toLocal(PARTHENON, x, z); return u > -11 && u < 21 && Math.abs(v) < 9.6 && y > PARTHENON.y && y < PARTHENON.y + 13 }
const calmSun = (s) => Math.abs(s.want[0] - s.az) < 0.01

export function Director() {
  const { camera, scene, gl, size } = useThree()
  const sun = useRef()
  const hemi = useRef()
  const k = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), focus: new THREE.Vector3(), sunFlat: new THREE.Vector2(), shadowTick: 99 }), [])
  const pal = useMemo(() => {
    const c = (o) => Object.fromEntries(Object.entries(o).map(([n, v]) => [n, typeof v === 'string' ? new THREE.Color(v) : v]))
    return { dawn: c(SKY.dawn), late: c(SKY.late), early: c(SKY.late), day: c(SKY.day) }
  }, [])

  useLayoutEffect(() => {
    scene.fog = new THREE.FogExp2('#D7BFA0', 0.00004)
    gl.toneMappingExposure = 1.02
    camera.near = 2
    camera.far = 60000
    camera.updateProjectionMatrix()
    scene.add(sun.current.target)
    picking.camera = camera
    return attachRig()
  }, [])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    advance(dt)
    // on the way in, the hour of the day follows the scroll
    if (journey.v.orbit < 0.02 && !journey.debugCam) {
      sunState.az = journey.v.sunAz
      sunState.el = journey.v.sunEl
      sunState.want = [sunState.az, sunState.el]
      sunState.moving = true
    } else {
      if (sunState.moving) { sunState.moving = false; setSun() }
      const e = 1 - Math.exp(-(calmSun(sunState) ? 9 : 1.6) * dt)
      sunState.az += (sunState.want[0] - sunState.az) * e
      sunState.el += (sunState.want[1] - sunState.el) * e
    }
    atmos.uTime.value += dt
    const { t, v } = journey
    const { pos, look, focus } = k

    cameraAt(t, pos, look)
    // On a tall phone screen the camera stands a little further back.
    const aspect = size.width / size.height
    if (aspect < 1) pos.addScaledVector(v3.copy(pos).sub(look).normalize(), 160 * (1 - aspect) * THREE.MathUtils.smoothstep(t, 0.1, 0.6) * (1 - THREE.MathUtils.smoothstep(t, 2, 2.9)))
    applyOrbit(dt, v.orbit, pos, look)
    // never below the roofs, except when standing in a street
    pos.y = Math.max(pos.y, groundAt(pos.x, pos.z) + 1.2)
    if (journey.debugCam) {
      const c = journey.debugCam
      pos.set(c[0], c[1], c[2]); look.set(c[3], c[4], c[5])
      if (c[6]) v.fov = c[6]
      if (c[7] !== undefined) { sunState.az = sunState.want[0] = c[7]; sunState.el = c[8]; sunState.want = [c[7], c[8]] }
    }
    camera.position.copy(pos)
    camera.lookAt(look)
    const widen = aspect < 1.2 ? Math.min(1.7, Math.pow(1.2 / aspect, 0.55)) : 1
    const fov = (2 * Math.atan(Math.tan((v.fov * DEG) / 2) * widen)) / DEG
    // at street level a wall can be a metre away: bring the near plane in
    const low = pos.y - groundAt(pos.x, pos.z) < 45
    const near = walk.path || low ? 0.3 : 2
    if (Math.abs(camera.fov - fov) > 0.01 || camera.near !== near) {
      camera.fov = fov
      camera.near = near
      camera.updateProjectionMatrix()
    }
    // Slide the picture away from an open card.
    const ease = 1 - Math.exp(-4 * dt)
    framing.x += (framing.wantX - framing.x) * ease
    framing.y += (framing.wantY - framing.y) * ease
    if (Math.abs(framing.x) > 0.001 || Math.abs(framing.y) > 0.001) {
      camera.setViewOffset(size.width, size.height, size.width * framing.x, size.height * framing.y, size.width, size.height)
    } else if (camera.view?.enabled) camera.clearViewOffset()
    camera.updateMatrixWorld()
    projectMarkers(camera, size, t, v.orbit > 0.5)
    window.__camera = camera
    window.__gl = gl
    window.__scene = scene

    // Sun, sky and haze.
    const el = sunState.el * DEG, az = sunState.az * DEG
    atmos.uSunDir.value.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az))
    const d = THREE.MathUtils.smoothstep(sunState.el, 25, 36)
    // a low sun colours everything: blend towards dawn under about 18 degrees
    const lowSun = 1 - THREE.MathUtils.smoothstep(sunState.el, 8, 20)
    const above = pos.y - groundAt(pos.x, pos.z)
    for (const n of ['zenith', 'horizon', 'glow', 'sun']) pal.early[n].lerpColors(pal.late[n], pal.dawn[n], lowSun)
    for (const n of ['sunI', 'amb']) pal.early[n] = THREE.MathUtils.lerp(pal.late[n], pal.dawn[n], lowSun)
    atmos.uZenith.value.lerpColors(pal.early.zenith, pal.day.zenith, d)
    atmos.uHorizon.value.lerpColors(pal.early.horizon, pal.day.horizon, d)
    atmos.uGlow.value.lerpColors(pal.early.glow, pal.day.glow, d)
    atmos.uSunColor.value.lerpColors(pal.early.sun, pal.day.sun, d)
    camera.getWorldDirection(fwd)
    k.sunFlat.set(atmos.uSunDir.value.x, atmos.uSunDir.value.z).normalize()
    const flat = Math.hypot(fwd.x, fwd.z) || 1
    const toSun = Math.max((fwd.x * k.sunFlat.x + fwd.z * k.sunFlat.y) / flat, 0)
    atmos.uFogColor.value.copy(atmos.uHorizon.value).lerp(atmos.uGlow.value, Math.pow(toSun, 4) * 0.7)
    // Less haze when close to the ground, so the streets stay crisp.
    const fog = v.fog * THREE.MathUtils.lerp(0.75, 1, THREE.MathUtils.smoothstep(above, 40, 600))
    atmos.uFogDensity.value = fog
    scene.fog.color.copy(atmos.uFogColor.value)
    scene.fog.density = fog

    sun.current.color.copy(atmos.uSunColor.value)
    sun.current.intensity = THREE.MathUtils.lerp(pal.early.sunI, pal.day.sunI, d)
    hemi.current.intensity = THREE.MathUtils.lerp(pal.early.amb, pal.day.amb, d)
    // inside the Parthenon the marble and the gold pass the daylight on
    const inHall = inNaos(pos.x, pos.y, pos.z)
    k.hall = THREE.MathUtils.lerp(k.hall ?? 0, inHall ? 1 : 0, 1 - Math.exp(-3 * dt))
    hemi.current.color.copy(atmos.uZenith.value).lerp(WHITE, 0.45)
    hemi.current.groundColor.set('#B3A68C')
    if (k.hall > 0.01) { hemi.current.intensity *= 1 - (PHONE ? 0.1 : 0.48) * k.hall; scene.environmentIntensity = 0.55 - 0.2 * k.hall; hemi.current.color.lerp(HALL, 0.7 * k.hall); hemi.current.groundColor.lerp(HALL, 0.6 * k.hall) }
    skyEnvironment(gl, scene, sunState)
    updateSound(pos, dt)

    // Shadows follow what the camera looks at: wide from high up, sharp near the ground.
    focus.copy(look)
    const height = Math.max(8, pos.y - groundAt(pos.x, pos.z))
    const far = Math.min(pos.distanceTo(look), 1600)
    let s = THREE.MathUtils.clamp(Math.max(height * 1.6, far * 0.8), 46, 1400)
    if (height < 40) {
      // near the ground: sharp shadows round what is in front of the visitor
      camera.getWorldDirection(fwd)
      const fl = Math.hypot(fwd.x, fwd.z) || 1
      s = THREE.MathUtils.clamp(Math.max(height * 2.4, 46), 46, 95)
      focus.set(pos.x + (fwd.x / fl) * s * 0.72, 0, pos.z + (fwd.z / fl) * s * 0.72)
    }
    // move in whole shadow texels, so edges do not crawl
    const texel = (2 * s) / SHADOW_SIZE
    focus.x = Math.round(focus.x / texel) * texel
    focus.z = Math.round(focus.z / texel) * texel
    focus.y = height < 40 ? pos.y - height : groundAt(look.x, look.z)
    // From high up on a phone the shadow map is redrawn every few frames, camera and
    // map together, so the shadows stay in place and only lag a little.
    const every = !PHONE || s <= 95 ? 1 : height > 300 ? 4 : height > 90 ? 2 : 1
    const sh = sun.current.shadow
    sh.autoUpdate = false
    if (++k.shadowTick >= every) {
      k.shadowTick = 0
      sh.needsUpdate = true
      sun.current.position.copy(focus).addScaledVector(atmos.uSunDir.value, 3000)
      sun.current.target.position.copy(focus)
      sun.current.target.updateMatrixWorld()
      const sc = sh.camera
      sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s
      sc.near = 100; sc.far = 6500
      sc.updateProjectionMatrix()
      sh.normalBias = 1.2 * ((2 * s) / sh.mapSize.x)
    }
  })

  return (
    <>
      <hemisphereLight ref={hemi} groundColor="#A39174" />
      <directionalLight ref={sun} castShadow shadow-mapSize={[SHADOW_SIZE, SHADOW_SIZE]} shadow-bias={-0.0004} />
    </>
  )
}
