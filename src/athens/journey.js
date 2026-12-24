// The way in: one number (t) says where the visitor is. The rock at first light,
// back over the Long Walls and the sea, in again over the city, round the Acropolis, down to the
// Sacred Way and up to the gate. Then the visitor takes the camera.
import * as THREE from 'three'
import { calm } from '../design/calm'
import { athens } from './content/athens'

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
  [0.0, [-1010, 152, 470], [10, 158, -40]],
  [0.5, [-2050, 285, 1230], [-150, 110, 60]],
  [0.9, [-1330, 250, 720], [-60, 140, 0]],
  [1.3, [-560, 262, 560], [0, 146, 10]],
  [1.7, [330, 236, 330], [10, 148, 0]],
  [2.1, [300, 240, -420], [-60, 130, -60]],
  [2.45, [-250, 190, -640], [-150, 118, -150]],
  [2.8, [-420, 146, -190], [-70, 152, -20]],
  [3.1, [-304, 134, -4], [-100, 156, -8]],
  [3.35, [-262, 125.5, 8], [-96, 153, -11]],
  [3.6, [-252, 124.6, 4], [-96, 152, -11]],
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
  fog: track([[0, 0.00005], [1.0, 0.000045], [3, 0.00006]]),
  fov: track([[0, 21], [0.5, 42], [1.4, 44], [2.6, 50], [3.05, 52], [3.6, 52]]),
  // the sun: azimuth in the model (0 east, 90 south, 180 west) and height
  sunAz: track([[0, -8], [0.6, 20], [1.2, 60], [1.9, 120], [2.6, 176], [3.1, 196]]),
  sunEl: track([[0, 8], [0.6, 17], [1.2, 44], [1.9, 54], [2.6, 40], [3.1, 30]]),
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
  athens.captions.forEach((c, i) => {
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
