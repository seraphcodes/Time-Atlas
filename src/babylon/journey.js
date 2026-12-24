// The Babylon journey: one number (t) says where the visitor is.
// 0-1 high over the fields and palm groves north-west of the city, 1-2 across
// the Euphrates towards the citadel, 2-3 down over the North Palace into the
// Processional Way, 3-3.4 standing before the Ishtar Gate. Then the visitor
// takes the camera (free exploration).
import * as THREE from 'three'
import { calm } from '../design/calm'
import { babylon } from './content/babylon'

export const T_END = 3.6
export const ORBIT_FROM = 3.35
export const SCREENS_PER_SCENE = 2.4

export function track(keys) {
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1]
    const last = keys[keys.length - 1]
    if (t >= last[0]) return last[1]
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i]
      const [t1, v1] = keys[i + 1]
      if (t <= t1) {
        let f = (t - t0) / (t1 - t0)
        f = f * f * (3 - 2 * f)
        return v0 + (v1 - v0) * f
      }
    }
    return last[1]
  }
}

// The camera rail: positions and look-at points, smoothed with a spline.
const KEYS = [
  [0.0, [-1850, 640, -2750], [150, 0, -150]],
  [0.7, [-1500, 520, -2050], [140, 10, -100]],
  [1.2, [-1000, 350, -1500], [130, 20, -60]],
  [1.7, [-420, 210, -1220], [150, 30, -120]],
  [2.15, [60, 135, -1190], [240, 24, -420]],
  [2.6, [300, 62, -1085], [330, 24, -640]],
  [2.95, [337, 19.5, -905], [337, 24, -742]],
  [3.35, [337, 17.2, -806], [337, 23.2, -742]],
  [3.6, [337, 17.0, -794], [337, 23.4, -742]],
]
const posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[1])), false, 'centripetal')
const lookCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[2])), false, 'centripetal')
// t → curve parameter, so the spline passes each key at its time.
const toU = track(KEYS.map((k, i) => [k[0], i / (KEYS.length - 1)]))
export function cameraAt(t, pos, look) {
  const u = toU(t)
  posCurve.getPoint(u, pos)
  lookCurve.getPoint(u, look)
}

const tracks = {
  day: track([[0, 0], [1.4, 0.55], [3, 1]]),
  fog: track([[0, 0.000088], [1.2, 0.00009], [3, 0.0001]]),
  fov: track([[0, 40], [1.1, 42], [2.6, 50], [3.05, 52], [3.6, 52]]),
  orbit: track([[ORBIT_FROM, 0], [T_END, 1]]),
}

export const journey = {
  hot: [],
  target: 0,
  p: 0,
  t: 0,
  v: {},
  view: { scene: 0, hero: true, caption: -1, orbit: false },
  debugT: null,
}

const listeners = new Set()
export const subscribe = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export const getView = () => journey.view

export function advance(dt) {
  const k = 1 - Math.exp(-(calm ? 14 : 3.0) * dt)
  journey.p += (journey.target - journey.p) * k
  journey.t = journey.debugT ?? journey.p * T_END
  const t = journey.t
  for (const key in tracks) journey.v[key] = tracks[key](t)

  const scene = Math.min(3, Math.floor(t))
  const hero = t < 0.3
  let caption = -1
  babylon.captions.forEach((c, i) => {
    if (t > c.at[0] && t < c.at[1]) caption = i
  })
  const orbit = journey.v.orbit > 0.5
  const view = journey.view
  if (view.scene !== scene || view.hero !== hero || view.caption !== caption || view.orbit !== orbit) {
    journey.view = { scene, hero, caption, orbit }
    listeners.forEach((fn) => fn())
  }
}

advance(0)

if (typeof window !== 'undefined') {
  const q = new URLSearchParams(window.location.search).get('t')
  if (q !== null && !Number.isNaN(parseFloat(q))) journey.debugT = parseFloat(q)
  const cam = new URLSearchParams(window.location.search).get('cam')
  if (cam) journey.debugCam = cam.split(',').map(Number)
  window.__journey = journey
}
