// The people and animals. Everyone here is invented, except that Socrates did
// talk in the Agora; who does what, and where, follows what is known (see
// HISTORICAL_SOURCES.md). The scenes show an ordinary day. In fact Athens was
// at war, and in 430 BC a plague began to kill perhaps a quarter of its people.
import { useEffect, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Batch } from './build'
import { MATS } from './materials'
import { figureMaterial, vote } from './figures'
import { loadPeople } from './meshes'
import { AIAKEION, BASILEIOS, BOULEUTERION, FOUNDRY, FOUNTAIN, HEPHAISTEION, HOUSE, KERAMEIKOS, LITE, PANATHENAIC, PARTHENON, POIKILE, PROPYLAIA, RAMP, SCULPTOR, SIMON, STREETS, TAVERN, THEATRE, THOLOS, TWELVE, clamp, floorAt, frame, heightAt, inside, AGORA, lerp, onRock, rng, toWorld, world } from './plan'
import { F as PF, seats, speck } from './Pnyx'
import { benches } from './Theatre'
import { STALLS, pot } from './Agora'
import { WHEELS } from './Quarter'
import { getState, stage } from '../state'

const ROBES = ['#DCD2BC', '#D2C5A6', '#E2DACA', '#C9B791', '#B98F62', '#A6644A', '#8A4335', '#5C6E86', '#47597A', '#7C7D52', '#C79E4C', '#6E4A5A', '#D8CDB4', '#BFA57C', '#93745A', '#E4DCCB', '#7E5A44', '#D0BE98']
const TRIMS = ['#8A3B2E', '#3F5878', '#B98A3C', '#D9CDB4', '#6B3A44', '#5E6A3C', '#8E6238', '#2E4666']
const rgbOf = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b] }
const RB = ROBES.map(rgbOf), TB = TRIMS.map(rgbOf)
const BEASTS = ['horse', 'donkey', 'ox', 'goat', 'dog']

class Path {
  constructor(pts, width, o = {}) {
    this.pts = pts; this.w = width; Object.assign(this, o)
    this.len = [0]
    for (let i = 1; i < pts.length; i++) this.len.push(this.len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    this.total = this.len[this.len.length - 1]
  }
  at(s, off, out) {
    let i = 0
    while (i < this.pts.length - 2 && s > this.len[i + 1]) i++
    const [ax, az] = this.pts[i], [bx, bz] = this.pts[i + 1], L = this.len[i + 1] - this.len[i], t = (s - this.len[i]) / L
    // round the corners a little: turn towards the next stretch near its start
    let dx = (bx - ax) / L, dz = (bz - az) / L
    const near = Math.min(6, L * 0.4), left = this.len[i + 1] - s
    if (left < near && i < this.pts.length - 2) { const [cx, cz] = this.pts[i + 2], M = this.len[i + 2] - this.len[i + 1], k = 0.5 * (1 - left / near); dx = lerp(dx, (cx - bx) / M, k); dz = lerp(dz, (cz - bz) / M, k) } else if (s - this.len[i] < near && i > 0) { const [cx, cz] = this.pts[i - 1], M = L ? this.len[i] - this.len[i - 1] : 1, k = 0.5 * (1 - (s - this.len[i]) / near); dx = lerp(dx, (ax - cx) / M, k); dz = lerp(dz, (az - cz) / M, k) }
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l
    out.x = lerp(ax, bx, t) - dz * off; out.z = lerp(az, bz, t) + dx * off; out.dx = dx; out.dz = dz
    return out
  }
}
const at = (f, x, z, yaw = 0) => [...toWorld(f, x, z), ((yaw - f.a) * Math.PI) / 180, f.y || undefined]
const PL = (px, py) => { const f = onRock(px, py); return [f.x, f.z] }

function cast() {
  const r = rng(604), pick = (a) => a[Math.floor(r() * a.length)], actors = []
  const look = () => ({ robe: pick(RB).map((v) => v * (0.80 + r() * 0.24)), trim: pick(TB), v: [r(), 0, 0.12 + r() * 0.62, r() < 0.16 ? 0.4 + r() * 0.5 : r() * 0.07], size: 0.94 + r() * 0.11 })
  const crowd = ['citizen', 'citizen', 'youth', 'worker', 'worker', 'elder', 'porter', 'woman', 'hydria', 'matron', 'child', 'citizen']
  const add = (kind, o) => {
    const l = look(), child = kind === 'child', a = { kind: child ? pick(['youth', 'woman']) : kind, ...l, y: null, ...o }
    if (child) { a.size *= 0.66; a.v = [a.v[0], a.v[1], a.v[2], 0] }
    if (kind === 'elder') a.v[3] = 0.6 + r() * 0.4
    if (['woman', 'hydria', 'matron', 'seatedwoman'].includes(kind)) { a.v[2] *= 0.45; a.size *= 0.95; a.v[3] *= 0.5 }
    if (kind === 'horse') { a.robe = pick([[0.34, 0.19, 0.10], [0.20, 0.12, 0.08], [0.62, 0.57, 0.50], [0.42, 0.27, 0.15]]); a.v[3] = 0 }
    if (kind === 'donkey') { a.robe = pick([[0.30, 0.26, 0.22], [0.36, 0.29, 0.22], [0.22, 0.18, 0.15]]); a.v[3] = 0 }
    if (kind === 'ox') { a.robe = pick([[0.58, 0.50, 0.40], [0.42, 0.27, 0.16], [0.66, 0.60, 0.52]]); a.v[3] = 0 }
    if (kind === 'goat') { a.robe = pick([[0.55, 0.48, 0.38], [0.20, 0.15, 0.11], [0.40, 0.28, 0.18]]); a.v[3] = 0 }
    if (kind === 'dog') { a.robe = pick([[0.42, 0.30, 0.18], [0.18, 0.14, 0.11], [0.60, 0.52, 0.42]]); a.v[3] = 0 }
    if (o.robeOf) a.robe = rgbOf(o.robeOf); if (o.trimOf) a.trim = rgbOf(o.trimOf)
    actors.push(a); return a
  }
  const walk = (path, kinds, n, o = {}) => {
    n = Math.round(n * (LITE ? 0.45 : 1))
    for (let i = 0; i < n; i++) {
      const kind = pick(kinds), dir = r() < 0.5 ? 1 : -1, slow = BEASTS.includes(kind) ? 0.85 : 1
      const off = path.oneway ? (r() - 0.5) * path.w * 2 : dir * (0.12 + r() * 0.88) * path.w
      const a = add(kind, { path, s: r() * path.total, dir: path.oneway || dir, off, speed: (0.85 + r() * 0.5) * slow * (kind === 'child' ? 1.4 : 1), ...o })
      a.v[1] = 0.8 + r() * 0.3
      if (kind === 'donkey' || kind === 'horse' || kind === 'ox') add(pick(['worker', 'worker', 'youth']), { path, s: clamp(a.s + a.dir * 1.9, 0, path.total), dir: a.dir, off: off + 0.55, speed: a.speed, v: [r(), 0.9, r() * 0.7, 0] })
      else if (r() < 0.26 && !path.solo) add(kind === 'woman' || kind === 'hydria' ? 'woman' : pick(['citizen', 'youth', 'citizen']), { path, s: clamp(a.s + 0.25, 0, path.total), dir: a.dir, off: off + 0.75, speed: a.speed, v: [r(), 0.9, r() * 0.7, 0] })
    }
  }
  const stand = (kind, x, z, yaw, o = {}) => add(kind, { x, z, yaw, ...o })
  const put = (f, kind, x, z, yaw = 0, o = {}) => { const [a, b, c, y] = at(f, x, z, yaw); return stand(kind, a, b, c, { y0: y !== undefined && o.h !== undefined ? y + o.h : undefined, ...o }) }
  const chat = (x, z, n = 2 + Math.floor(r() * 2.6), kinds = ['citizen', 'citizen', 'elder', 'youth', 'speaker'], o = {}) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r(), R = 0.55 + n * 0.09; stand(pick(kinds), x + Math.cos(a) * R, z + Math.sin(a) * R, Math.atan2(-Math.cos(a), -Math.sin(a)) + (r() - 0.5) * 0.3, o) } }

  // ---------- the Agora ----------
  const pan = new Path(PANATHENAIC.slice(1, 11), 3.6, { way: 1 })
  walk(pan, [...crowd, 'donkey', 'porter', 'ox'], 130)
  walk(new Path([...PANATHENAIC.slice(0, 2)].reverse(), 3.4), ['donkey', 'donkey', 'worker', 'porter', 'citizen', 'ox', 'horse'], 26)
  for (const [pts, n] of [[[[-368, -520], [-374, -470], [-384, -410], [-398, -345], [-402, -318]], 34], [[[-366, -500], [-330, -470], [-290, -430], [-240, -390]], 24], [[[-392, -400], [-340, -400], [-290, -372], [-236, -350]], 24], [[[-392, -350], [-340, -330], [-290, -300], [-254, -276]], 20], [[[-352, -520], [-310, -505], [-280, -488]], 18], [[[-346, -440], [-330, -380], [-318, -320], [-330, -290]], 18]]) walk(new Path(pts, 5.5), crowd, Math.round(n * 1.5))
  for (const [x, z, a, k] of STALLS) {
    const f = frame(x, z, a), y = heightAt(x, z), seller = { pots: 'worker', food: 'seatedwoman', fish: 'worker', cloth: 'citizen', bronze: 'worker' }[k]
    put(f, r() < 0.5 ? seller : pick(['woman', 'worker', 'citizen']), (r() - 0.5) * 1.2, -0.35, 0, { y0: y }); const n = Math.floor(r() * (LITE ? 2.2 : 4))
    for (let i = 0; i < n; i++) put(f, pick(['citizen', 'worker', 'youth', 'elder', 'woman', 'citizen', 'child']), -1.3 + i * 0.85 + r() * 0.3, 1.9 + r() * 0.8, 180 + (r() - 0.5) * 50, { y0: y })
  }
  for (const [x, z] of [[-356, -470], [-348, -452], [-338, -436], [-322, -446], [-312, -418], [-296, -394], [-306, -372], [-326, -404], [-344, -412], [-352, -388], [-280, -404], [-272, -380], [-262, -356], [-300, -330], [-332, -350], [-350, -340], [-366, -424], [-374, -388], [-372, -444], [-318, -492], [-300, -500], [-340, -500], [-356, -497], [-284, -460], [-250, -430], [-232, -408], [-220, -372], [-380, -372]]) if (!LITE || r() < 0.6) chat(x, z)
  // old soldiers and schoolboys under the plane trees; a Scythian archer of the city guard by the Tholos
  for (const [x, z] of [[-318, -428], [-300, -402], [-330, -392], [-286, -370]]) for (let i = 0; i < 4; i++) { const a = i * 1.5 + r(); stand(pick(['seated', 'seated', 'elder']), x + Math.cos(a) * 2, z + Math.sin(a) * 2, Math.atan2(Math.cos(a), Math.sin(a)) + 3.14 + 1) }
  put(THOLOS, 'hoplite', 10.4, -2.4, 90); put(THOLOS, 'hoplite', 10.4, 2.4, 90); for (let i = 0; i < 9; i++) { const a = 0.75 + (i / 9) * 4.9; put(THOLOS, 'seated', Math.cos(a) * 7.4, Math.sin(a) * 7.4, (Math.atan2(-Math.cos(a), -Math.sin(a)) * 180) / Math.PI, { h: 0.44 }) }
  // the council in session
  for (let i = 0; i < (LITE ? 26 : 70); i++) { const row = Math.floor(r() * 5), side = r(), u = 0.95 * row; const [x, z, yaw] = side < 0.4 ? [-11.2 + 0.5 + u, -10 + u + r() * (20 - 2 * u), 90] : side < 0.7 ? [-10 + u + r() * (15 - u), -11.2 + 0.55 + u, 0] : [-10 + u + r() * (15 - u), 11.2 - 0.55 - u, 180]; put(BOULEUTERION, 'seated', x, z, yaw, { h: 0.6 + 0.42 * (6 - row) - 0.32 }) }
  put(BOULEUTERION, 'speaker', 1.6, 0, -90, { h: 1.3 }); put(BOULEUTERION, 'seated', 3.4, 1.8, -90, { h: 0.6 }); put(BOULEUTERION, 'elder', 3.6, -2, -90, { h: 0.6 })
  // the king archon hears a case in his stoa; readers at the law slabs
  { const f = { ...frame(BASILEIOS.x, BASILEIOS.z, BASILEIOS.a - 90), y: BASILEIOS.y }; put(f, 'elder', 0, -2.3, 0, { h: 0.6, trimOf: '#8A3B2E' }); for (const x of [-2.4, -1.4, 1.5, 2.6]) put(f, 'seated', x, -2.75, 0, { h: 0.72 }); put(f, 'speaker', 0.6, 0.6, 180, { h: 0.6 }); put(f, 'citizen', -0.7, 0.9, 170, { h: 0.6 }); put(f, 'citizen', -6.2, 6.6, 180); put(f, 'youth', -4.9, 6.7, 170) }
  // idlers, a storyteller and teachers in the Painted Stoa
  { const f = { ...POIKILE }; for (let i = 0; i < (LITE ? 12 : 30); i++) put(f, pick(['citizen', 'elder', 'youth', 'citizen']), -20 + r() * 40, -2.8 + r() * 6, r() * 360, { h: 0.96 }); for (let i = 0; i < 14; i++) put(f, 'seated', -21 + i * 3.2, -5.35, 0, { h: 1.1 }); put(f, 'speaker', 8, 0.4, 0, { h: 0.96 }); for (let i = 0; i < 7; i++) put(f, pick(['youth', 'citizen', 'seated']), 5.6 + i * 0.8, 3.1 + (i % 2) * 0.7, 180, { h: 0.96 }) }
  // Socrates: about forty, bearded, snub-nosed, one old cloak, barefoot (Plato, Xenophon). With him youths, by the shoemaker's.
  { const f = SIMON; put(f, 'speaker', -3.4, -8.6, 150, { robeOf: '#8E7A5E', size: 0.96, soc: 1 }); for (const [x, z, a, k] of [[-4.7, -10.4, 40, 'youth'], [-3.2, -10.9, 0, 'youth'], [-1.7, -10.3, -40, 'citizen'], [-5.6, -9.0, 80, 'youth'], [-0.9, -8.9, -80, 'elder']]) put(f, k, x, z, a); put(f, 'craftsman', -2.9, -3.45, 180); put(f, 'seated', 2.4, -3.6, 200); put(f, 'child', 1.0, -7.4, 20) }
  // law court: jurors on benches, a speaker, the clock
  for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) if (j !== 4 && r() < (LITE ? 0.4 : 0.8)) for (const e of [-0.4, 0.45]) put(AIAKEION, 'seated', -8.75 + i * 2.2, -8.1 + j * 2.1 + e, -90, { h: 0.12 })
  put(AIAKEION, 'speaker', -11.6, 0.4, 90, { h: 0.6 }); put(AIAKEION, 'elder', -12.6, -3, 90); put(AIAKEION, 'worker', -11, 4.9, 90)
  // the fountain house: women and slaves with jars
  for (let i = 0; i < 5; i++) if (i !== 1) put(FOUNTAIN, pick(['woman', 'hydria', 'woman']), -2.8 + i * 1.4, 1.3, 0, { h: 0.35 }); for (let i = 0; i < 6; i++) put(FOUNTAIN, pick(['hydria', 'woman', 'hydria']), -4 + i * 1.5, -5 - r() * 2.2, r() * 360); walk(new Path([[-250, -268], [-262, -290], [-290, -318], [-340, -334], [-396, -322], [-416, -320]], 1.8), ['hydria', 'hydria', 'woman'], 16)
  for (let i = 0; i < 5; i++) { const a = i * 1.257; put(TWELVE, i % 2 ? 'citizen' : 'priest', Math.cos(a) * 2.9, Math.sin(a) * 2.6, (Math.atan2(-Math.cos(a), -Math.sin(a)) * 180) / Math.PI, { h: 0.18 }) }
  // builders on the Hephaisteion
  for (const [k, x, z, a, h] of [['worker', 9.2, 12.4, 200], ['worker', 11.8, 12.6, 160], ['craftsman', -6, 14.5, 30], ['craftsman', -10.6, 13.6, 90], ['porter', 2.4, 17, 270], ['worker', 6.5, 9, 180, 4.7], ['worker', 13, 8.8, 180, 7.0], ['worker', 9, 8.8, 180, 7.0], ['elder', 0, 11.2, 200], ['worker', -13.4, 18, 0]]) put(HEPHAISTEION, k, x, z, a, { h: h || 0 }); walk(new Path([toWorld(HEPHAISTEION, -14, 22), toWorld(HEPHAISTEION, 14, 21), toWorld(HEPHAISTEION, 20, 12)], 1.2, { solo: true }), ['porter', 'worker', 'worker'], 7)
  for (const [x, z, a, k] of [[-346, -478, 1, 'donkey'], [-286, -440, 2, 'donkey'], [-268, -372, 0.4, 'ox'], [-240, -442, 3, 'donkey'], [-330, -300, 2, 'dog'], [-362, -396, 0.7, 'dog'], [-306, -446, 4, 'dog'], [-296, -482, 2.2, 'horse']]) stand(k, x, z, a); for (let i = 0; i < 10; i++) stand('goat', -236 + r() * 7, -452 + r() * 6, r() * 6.28)

  // ---------- streets ----------
  STREETS.slice(1).forEach((s, i) => walk(new Path(s.pts, s.w * 0.34), [...crowd, 'donkey'], [34, 30, 44][i] || 20))
  // ---------- the house ----------
  put(HOUSE, 'woman', -8.6, -6.2, 180); put(HOUSE, 'seatedwoman', -8.2, -5.4, 100, { h: 0.12 }); put(HOUSE, 'seatedwoman', -6.5, -4.9, -40, { h: 0.12 }); put(HOUSE, 'woman', -5.4, -6.1, 180); put(HOUSE, 'matron', -7.2, -3.9, 160); put(HOUSE, 'seatedwoman', -1.2, -5.2, 90, { h: 0.12 }); put(HOUSE, 'woman', 5.4, -6.6, 180); put(HOUSE, 'hydria', -1.4, 4.2, -100); put(HOUSE, 'child', 2.6, 1.6, 200); put(HOUSE, 'child', 3.4, 2.2, 250); put(HOUSE, 'citizen', 1.05, 1.9, 0); put(HOUSE, 'worker', -7.0, 5.6, 200); put(HOUSE, 'donkey', -7.6, 6.2, 90); put(HOUSE, 'dog', 0.4, 6.4, 30)
  // ---------- potters ----------
  const K = KERAMEIKOS
  for (const [k, x, z, a, h] of [['craftsman', WHEELS[0][0], WHEELS[0][1] - 0.62, 0, 0.1], ['craftsman', WHEELS[1][0], WHEELS[1][1] - 0.62, 0, 0.1], ['craftsman', 10.4, -4.95, 0, 0.12], ['craftsman', 12.0, -4.95, 0, 0.12], ['seatedwoman', 13.6, -4.95, 0, 0.12], ['worker', -11.4, -6.4, 180], ['worker', -7.4, -7.6, 160], ['porter', -9, -5.8, 100], ['worker', -13.2, 8.2, 0], ['worker', -11.2, 5.2, 260], ['child', 2.9, -3.4, 200], ['citizen', 7, 9.6, 0], ['woman', 12.8, 10, 0], ['citizen', 5.2, 15.7, 180], ['citizen', 6.8, 15.9, 190], ['youth', 12.6, 15.8, 175], ['matron', 14, 16, 185], ['donkey', -0.8, 10.6, 60], ['worker', -2.4, 10.2, 90]]) put(K, k, x, z, a, { h: h || 0 }); walk(new Path([toWorld(K, -12.6, 11), toWorld(K, -9, 8), toWorld(K, -4, 2), toWorld(K, -2.6, -3)], 0.6, { solo: true }), ['porter', 'worker'], 4)
  // ---------- sculptors, founders, wine shop ----------
  for (const [k, x, z, a] of [['worker', -6.6, -4.3, 180], ['worker', 3.4, 4.4, 160], ['craftsman', 1.8, -4.2, 180], ['worker', 6.4, -4.4, 180], ['elder', -1.4, 1.2, 160], ['porter', -4.4, 5.6, 60], ['child', -2.4, 2.2, 100]]) put(SCULPTOR, k, x, z, a)
  for (const [k, x, z, a] of [['worker', -4.4, -3.6, 180], ['worker', -5.9, -5.4, 90], ['worker', 3.2, -2.6, 180], ['craftsman', -0.5, 0.5, 0], ['worker', 5.6, 4.4, 180], ['citizen', 3, 6, 200], ['speaker', 1.6, 5.6, 100]]) put(FOUNDRY, k, x, z, a)
  for (const [k, x, z, a, h] of [['worker', -4.2, -1.2, 0], ['woman', 3.6, -1.2, 0], ['seated', -4.8, 2.95, 0, 0.12], ['seated', -4, 4.65, 180, 0.12], ['seated', 0.3, 3.75, 0, 0.12], ['seated', 1, 5.45, 180, 0.12], ['seated', 4.5, 2.75, 0, 0.12], ['seated', 5.2, 4.45, 180, 0.12], ['citizen', -3.4, 1.4, 180], ['worker', 4.4, 1.5, 190], ['youth', 0.6, 8.8, 90]]) put(TAVERN, k, x, z, a, { h: h || 0 })

  // ---------- the Acropolis ----------
  const up = new Path([...RAMP.pts, toWorld(PROPYLAIA, -4, 0), toWorld(PROPYLAIA, 6, 0), toWorld(PROPYLAIA, 17, 1), PL(470, 332), PL(540, 336), PL(600, 326), PL(680, 326), PL(760, 336), PL(800, 356)], 2.6, { way: 1, acro: 1 })
  walk(new Path(up.pts, 1.5, { acro: 1 }), ['citizen', 'citizen', 'youth', 'elder', 'woman', 'matron', 'priest'], 64)
  for (const [x, y] of [[455, 330], [490, 340], [530, 325], [560, 340], [610, 332], [650, 322], [700, 326], [742, 340], [775, 372], [470, 350], [506, 300], [780, 340], [800, 380]]) chat(...PL(x, y), undefined, ['citizen', 'citizen', 'elder', 'youth', 'woman', 'matron'])
  const AL = { ...onRock(668, 300, -8) }; AL.y = heightAt(AL.x, AL.z)
  put(AL, 'priest', -4.2, 0.4, 90, { h: 0.7 }); put(AL, 'priest', -4.2, -1.6, 90, { h: 0.7 }); put(AL, 'aulos', -3.4, 3.0, 60, { h: 0.7 }); put(AL, 'matron', 4.4, 1, -90, { h: 0.7 }); put(AL, 'ox', -9, 2, 70); put(AL, 'worker', -8.2, 3.6, 100); put(AL, 'goat', -8.6, -2, 60); put(AL, 'goat', -9.6, -3, 90); put(AL, 'worker', -10, -1.4, 80); for (let i = 0; i < 9; i++) put(AL, pick(['citizen', 'woman', 'elder', 'youth']), -11 - r() * 4, -6 + i * 1.5, 90)
  const N = { ...PARTHENON, y: PARTHENON.y }
  for (const [k, x, z, a] of [['priest', 2.8, -1.2, -90], ['matron', 16.6, 1.2, -90], ['citizen', 17.4, -0.4, -90], ['woman', 18.4, 2.0, -90], ['citizen', 9, 7.6, -110], ['elder', 4, -7.4, -60], ['youth', 19.6, -1.9, -90]]) put(N, k, x, z, a, { h: 2.28 }); for (const [k, x, z, a] of [['citizen', 27.2, 1, -90], ['citizen', 27.8, -2, -90], ['hoplite', 24.7, 3.2, 90], ['hoplite', 24.7, -3.2, 90]]) put(N, k, x, z, a, { h: 2.28 })
  walk(new Path([[-35.8, -13.2], [35.8, -13.2], [36, 13.2], [-36, 13.2], [-35.8, -13.2]].map(([x, z]) => toWorld(PARTHENON, x * 0.9, z * 0.96)), 0.5, { oneway: 1, h: PARTHENON.y + 1.7 }), ['citizen', 'youth', 'elder', 'woman'], 15); for (let i = 0; i < 10; i++) put(PARTHENON, pick(['seated', 'citizen', 'youth']), 38.5 + r() * 9, -12 + r() * 24, 90 + (r() - 0.5) * 60, { y0: undefined })
  for (const s of [-1, 1]) put(PROPYLAIA, 'hoplite', -9.2, s * 3.6, -90, { h: 1.6 }); for (const [k, x, z, a] of [['elder', -6, -6.4, 90], ['citizen', -4.8, -6.6, -90], ['youth', -7, 6.6, 40], ['citizen', -5.9, 7.3, 200]]) put(PROPYLAIA, k, x, z, a, { h: 1.6 })
  for (let i = 0; i < 4; i++) { const f = onRock(513, 253, 14); f.y = heightAt(f.x, f.z); put(f, i < 2 ? 'child' : 'woman', -2 + i * 1.3, 4.2 + (i % 2), 180 + i * 40, { h: 0.2 }) }
  // ---------- the theatre: actors and chorus ----------
  const T = THEATRE
  put(T, 'actor', -1.8, 7.9, 150, { h: 0.45, stage: 1 }); put(T, 'actor', 2.0, 7.7, 210, { h: 0.45, stage: 1, robeOf: '#7A3B2C', trimOf: '#C9A650' }); put(T, 'aulos', 4.6, 1.6, 200, { stage: 1 })
  for (let i = 0; i < 15; i++) put(T, 'chorus', 0, 0, 0, { dance: i, robeOf: i % 2 ? '#C9A650' : '#D9CDB4', trimOf: '#6B3A44' })
  put(T, 'citizen', -11, 3, 120); put(T, 'citizen', -10, 4, 200); for (let i = 0; i < 11; i++) if (i !== 5) put(T, i % 3 ? 'seated' : 'priest', -6 + i * 1.2, -14.25, 0, { h: 0.14 })
  // ---------- the Pnyx: speaker, herald, presidents ----------
  put(PF, 'speaker', -0.6, 0.2, -90, { h: 0.82, lead: 1, robeOf: '#E2DACA' }); put(PF, 'elder', -2.55, 2.0, -100, { h: 0.82 }); put(PF, 'citizen', -1.6, -3.3, -60); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) put(PF, 'seated', -1.3, s * (4.9 + i * 1.7), -90, { y0: undefined, up: 0.16 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put(PF, 'worker', 2 + i * 14, s * (38 + i * 3), 90 - s * 90, { y0: undefined })
  // farmers, shepherds outside
  for (let i = 0; i < 18; i++) stand('goat', 420 + r() * 26, 620 + r() * 22, r() * 6.28); stand('worker', 416, 628, 1)

  // the festival procession and its watchers, shown on request
  const all = actors.slice(), take = (fn) => { const from = actors.length; fn(); return actors.splice(from) }
  const route = new Path([...PANATHENAIC.slice(2, 11), ...up.pts.slice(1, 9), toWorld(AL, -14, 6)], 3.4)
  const march = take(() => {
    let b = 0
    const row = (kind, n, wide, gap, o = {}) => { for (let i = 0; i < n; i++) { const c = i % wide; if (i && !c) b += gap; add(kind, { back: b + (r() - 0.5) * 0.3, off: (c - (wide - 1) / 2) * (o.w || 1.3) + (r() - 0.5) * 0.2, march: 1, ...o }) } b += gap + (o.after || 0.8) }
    row('elder', 3, 3, 1.6); row('woman', 12, 2, 1.5, { robeOf: '#E2DACA', trimOf: '#C9A650' }); row('aulos', 4, 2, 1.6, { robeOf: '#8A4335' }); row('matron', 6, 2, 1.6)
    { for (let i = 0; i < 6; i++) { add('ox', { back: b, off: i % 2 ? 1.1 : -1.1, march: 1 }); add('worker', { back: b - 1.5, off: i % 2 ? 2 : -2, march: 1 }); if (i % 2) b += 3.3 } }
    row('goat', 8, 3, 1.3); row('hydria', 8, 2, 1.6, { trimOf: '#8A3B2E' }); row('porter', 6, 2, 1.6, { robeOf: '#6E2F3A' }); row('priest', 6, 2, 1.6)
    b += 15; row('elder', 12, 3, 1.5, { robeOf: '#E2DACA' }); row('hoplite', LITE ? 12 : 24, 4, 1.7, { w: 1.15 })
    for (let i = 0; i < (LITE ? 6 : 12); i++) { add('horse', { back: b, off: i % 2 ? 1.2 : -1.2, march: 1 }); add('youth', { back: b - 1.2, off: i % 2 ? 2.1 : -2.1, march: 1 }); if (i % 2) b += 3.4 }
    for (let i = 0; i < (LITE ? 20 : 48); i++) add(pick(['citizen', 'youth', 'woman', 'elder', 'citizen']), { back: b + i * 0.62, off: (r() - 0.5) * 5, march: 1 })
  })
  const o = { x: 0, z: 0 }, line = take(() => { for (let s = 60; s < route.total - 60; s += LITE ? 3.4 : 1.6) for (const e of [-1, 1]) { route.at(s, e * (4.7 + r() * 1.6), o); if (!inside(AGORA, o.x, o.z) && r() < 0.6) continue; if (Math.hypot(o.x + 200, o.z + 20) < 118 && r() < 0.75) continue; add(pick(['citizen', 'citizen', 'woman', 'youth', 'elder', 'child', 'matron', 'worker']), { x: o.x, z: o.z, yaw: Math.atan2(o.dz * e, -o.dx * e) + (r() - 0.5) * 0.5 }) } })
  return { actors: all, march, line, route }
}

// the ship on wheels that carried Athena's new robe as its sail
function shipShape() {
  const q = new Batch(), n = 12, half = (t) => 1.05 * Math.sin(Math.PI * clamp(t * 0.9 + 0.07, 0, 1)) ** 0.6, lift = (t) => 1.5 * Math.abs(t - 0.45) ** 3 * 8, k = ['#7E5630', '#8A6238']
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = i / n, b = (i + 1) / n, Z = (t) => (t - 0.5) * 7.4, A = [0, 0.75 + lift(a), Z(a)], B = [0, 0.75 + lift(b), Z(b)], C = [s * half(b), 1.75 + lift(b), Z(b)], D = [s * half(a), 1.75 + lift(a), Z(a)]; q.quad(A, B, C, D, k[i % 2]); q.quad(D, C, B, A, '#5F3D24'); q.beam(D, C, 0.09, 0.12, '#8E4432') }
  q.box(-0.8, -2.6, 0.8, 2.6, 1.4, 1.46, '#95703F', { solid: false }); for (const [x, z] of [[-1.1, -1.9], [1.1, -1.9], [-1.1, 1.9], [1.1, 1.9]]) for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, b = ((i + 1) / 12) * 6.283, P = (t, r) => [x, 0.55 + Math.sin(t) * r, z + Math.cos(t) * r]; q.beam(P(a, 0.5), P(b, 0.5), 0.12, 0.1, '#5F3D24', { ends: false }); if (i % 3 === 0) q.beam(P(a, 0.5), P(a + 3.14, 0.5), 0.07, 0.07, '#7E5630') }
  q.box(-1.2, -2.0, 1.2, -1.8, 0.5, 0.62, '#5F3D24', { solid: false }); q.box(-1.2, 1.8, 1.2, 2.0, 0.5, 0.62, '#5F3D24', { solid: false }); q.cyl(0, 1.4, 0.2, 0.08, 0.05, 4.8, '#7E5630', 7); q.beam([-1.9, 5.9, 0.2], [1.9, 5.9, 0.2], 0.09, 0.09, '#7E5630')
  for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) { const X = (a) => -1.8 + (a / 8) * 3.6, Y = (b) => 2.5 + (b / 7) * 3.35, Z = (a, b) => 0.28 + Math.sin((a / 8) * 3.14) * Math.sin((b / 7) * 2.7 + 0.2) * 0.5, c = j === 0 || j === 6 || i === 0 || i === 7 ? '#5F3B78' : (i + j) % 2 ? '#D2A23F' : '#CB9836', P = [[X(i), Y(j), Z(i, j)], [X(i + 1), Y(j), Z(i + 1, j)], [X(i + 1), Y(j + 1), Z(i + 1, j + 1)], [X(i), Y(j + 1), Z(i, j + 1)]]; q.quad(...P, c); q.quad(P[3], P[2], P[1], P[0], c) }
  return q.geometry()
}
// two wheels turning, each with a pot growing on it
function wheelGroup() {
  const g = new THREE.Group()
  WHEELS.forEach(([x, z], i) => { const q = new Batch(), c = new Batch(); q.cyl(0, 0, 0, 0.42, 0.42, 0.07, '#7E5630', 18); for (let k = 0; k < 4; k++) q.cbox(Math.cos(k * 1.57) * 0.34, 0.07, Math.sin(k * 1.57) * 0.34, 0.06, 0.015, 0.06, '#5F3D24'); pot(c, 0, 0, 0, i ? 'hydria' : 'krater', 1, 4, 16); const w = new THREE.Group(), m = new THREE.Mesh(q.geometry(), MATS.wood), p = new THREE.Mesh(c.geometry(), MATS.basin || MATS.plain); m.castShadow = p.castShadow = true; m.receiveShadow = true; p.position.y = 0.07; w.add(m, p); const [a, b] = toWorld(KERAMEIKOS, x, z); w.position.set(a, KERAMEIKOS.y + 0.45, b); g.add(w) })
  return g
}

const CAP = LITE ? 150 : 340, tmp = { d: new THREE.Vector3() }
function meshFor(g, mat, cap, shadow = true) {
  const geo = g.clone(), im = new THREE.InstancedMesh(geo, mat, cap)
  im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3)
  geo.setAttribute('aVar', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4)); geo.setAttribute('aTrim', new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3))
  for (const a of [im.instanceMatrix, im.instanceColor, geo.attributes.aVar, geo.attributes.aTrim]) a.setUsage(THREE.DynamicDrawUsage)
  im.count = 0; im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = true
  return im
}
const pushTo = (im, a, x, y, z, yaw) => {
  const i = im.count
  if (i >= im.instanceMatrix.count) return
  im.count++
  const s = a.size, c = Math.cos(yaw) * s, sn = Math.sin(yaw) * s, A = im.instanceMatrix.array, j = i * 16
  A[j] = c; A[j + 1] = 0; A[j + 2] = -sn; A[j + 3] = 0; A[j + 4] = 0; A[j + 5] = s; A[j + 6] = 0; A[j + 7] = 0; A[j + 8] = sn; A[j + 9] = 0; A[j + 10] = c; A[j + 11] = 0; A[j + 12] = x; A[j + 13] = y; A[j + 14] = z; A[j + 15] = 1
  im.instanceColor.array.set(a.robe, i * 3); im.geometry.attributes.aVar.array.set(a.v, i * 4); im.geometry.attributes.aTrim.array.set(a.trim, i * 3)
}
const flush = (im) => { const n = im.count; im.visible = n > 0; for (const [a, s] of [[im.instanceMatrix, 16], [im.instanceColor, 3], [im.geometry.attributes.aVar, 4], [im.geometry.attributes.aTrim, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * s); a.needsUpdate = true } }

// big seated crowds that stay in place: refilled only when the camera moves
function crowdOf(P, mat, spots, kind, o) {
  const r = rng(o.seed), n = spots.length, people = spots.map(([x, y, z, yaw]) => ({ x, y, z, yaw: yaw + (r() - 0.5) * 0.35, robe: RB[Math.floor(r() * RB.length)].map((v) => v * (0.8 + r() * 0.24)), trim: TB[Math.floor(r() * 8)], v: [r(), 0, 0.12 + r() * 0.62, r() < 0.3 ? 0.4 + r() * 0.5 : r() * 0.07], size: 0.95 + r() * 0.1, k: r() }))
  const m = [meshFor(P[kind], mat, LITE ? 60 : 220), meshFor(P[kind + '~'], mat, LITE ? 170 : 700), meshFor(o.far, mat, n)], c = spots.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[2] / n], [0, 0])
  let last = null, share = -1
  return { meshes: m, update(cp, part) {
    const d = Math.hypot(cp.x - c[0], cp.z - c[1])
    if (d > (LITE ? 520 : 1500)) { if (last !== 'off') { m.forEach((q) => { q.count = 0; q.visible = false }); last = 'off' } return }
    if (last && last !== 'off' && share === part && cp.distanceToSquared(last) < (d < 90 ? 1.5 : 60)) return
    last = cp.clone(); share = part; m.forEach((q) => (q.count = 0))
    m[2].castShadow = d < 260 && !LITE
    const a = LITE ? 8 : 15, b = LITE ? 26 : 56
    for (const p of people) { if (p.k > part) continue; const e = Math.hypot(p.x - cp.x, p.y - cp.y, p.z - cp.z), i = e < a && m[0].count < m[0].instanceMatrix.count ? 0 : e < b && m[1].count < m[1].instanceMatrix.count ? 1 : 2; if (e < 1.3) continue; pushTo(m[i], p, p.x, p.y, p.z, p.yaw) }
    m.forEach(flush)
  } }
}

const NEAR = LITE ? 170 : 480
export function Life() {
  const [P, setP] = useState(null)
  useEffect(() => { let on = true; loadPeople().then((p) => on && setP(p)); return () => { on = false } }, [])
  const d = useMemo(() => {
    if (!P) return null
    const mat = figureMaterial(), group = new THREE.Group(), meshes = {}, c = cast()
    for (const name in P) { const im = meshFor(P[name], mat, CAP); meshes[name] = im; group.add(im) }
    const pnyx = crowdOf(P, mat, seats(LITE ? 1100 : 3600), 'sitvoter', { seed: 6, far: speck(true, true) }), all = benches(), aud = crowdOf(P, mat, LITE ? all.filter((_, i) => i % 2) : all, 'seated', { seed: 9, far: speck(true, false) })
    group.add(...pnyx.meshes, ...aud.meshes)
    const ship = new THREE.Mesh(shipShape(), MATS.plain); ship.castShadow = true; ship.visible = false; group.add(ship)
    const wheels = wheelGroup(); group.add(wheels)
    if (typeof window !== 'undefined') { window.__actors = c.actors.length + pnyx.meshes[2].instanceMatrix.count + aud.meshes[2].instanceMatrix.count; window.__crowd = c.actors }
    let shipBack = 0; for (const a of c.march) if (a.kind === 'hoplite') { shipBack = a.back; break }
    return { ...c, group, meshes, pnyx, aud, ship, wheels, shipBack: shipBack - 15, head: 0, on: false, t: 0 }
  }, [P])
  useFrame(({ camera }, dt0) => {
    if (!d || world.now) return
    const dt = Math.min(dt0, 0.1), cp = camera.position, o = { x: 0, z: 0, dx: 0, dz: 0 }, far = LITE ? 150 : 300, dir = camera.getWorldDirection(tmp.d), st = getState()
    d.t += dt
    vote.value += ((st.vote ? stage.hands : 0) - vote.value) * (1 - Math.exp(-2.4 * dt))
    d.pnyx.update(cp, Math.hypot(cp.x - PF.x, cp.z - PF.z) > 340 ? 0.5 : 1); d.aud.update(cp, st.play ? 0.97 : 0.4)
    d.wheels.children.forEach((w, i) => { w.rotation.y = -d.t * (5.2 + i); const g = 0.62 + 0.38 * Math.sin(d.t * 0.22 + i * 2); w.children[1].scale.set(1.15 - g * 0.15, g, 1.15 - g * 0.15) })
    for (const k in d.meshes) d.meshes[k].count = 0
    const push = (a, x, y, z, yaw) => pushTo(d.meshes[(x - cp.x) ** 2 + (z - cp.z) ** 2 < NEAR ? a.kind : a.kind + '~'], a, x, y, z, yaw)
    const show = st.procession
    if (show !== d.on) { d.on = show; d.head = 500; d.ship.visible = show }
    if (show) {
      d.head += 1.05 * dt
      if (d.head > d.route.total + 190) d.head = 40
      for (const a of d.march) {
        const s = d.head - a.back
        if (s < 2 || s > d.route.total - 2) continue
        d.route.at(s, a.off, o); a.v[1] = 0.85
        const dd = (o.x - cp.x) ** 2 + (o.z - cp.z) ** 2
        if (dd > far * far * 1.6) { a.y = null; continue }
        a.y = a.y === null || a.y === undefined ? floorAt(o.x, o.z, heightAt(o.x, o.z) + 0.8) : lerp(a.y, floorAt(o.x, o.z, a.y + 0.2), 0.3)
        push(a, o.x, a.y + 0.02, o.z, Math.atan2(o.dx, o.dz))
      }
      const s = Math.min(d.head - d.shipBack, 900); d.ship.visible = s > 4
      if (s > 4) { d.route.at(s, 0, o); d.ship.position.set(o.x, heightAt(o.x, o.z), o.z); d.ship.rotation.y = Math.atan2(o.dx, o.dz) }
      for (const a of d.line) { const dd = (a.x - cp.x) ** 2 + (a.z - cp.z) ** 2; if (dd < far * far && dd > 5) { a.y ??= heightAt(a.x, a.z); push(a, a.x, a.y, a.z, a.yaw) } }
    }
    const low = cp.y - heightAt(cp.x, cp.z)
    if (low < 330) for (const a of d.actors) {
      if (show && a.path?.way) continue
      let yaw = a.yaw
      if (a.dance !== undefined) {
        // fifteen dancers in a ring that breathes, then files that cross
        const t = d.t * (st.play ? 0.42 : 0.2), i = a.dance, ring = 0.5 + 0.5 * Math.sin(t * 0.22), k = ring * ring * (3 - 2 * ring), an = (i / 15) * 6.283 + t * 0.55, R = 5.6 + 0.8 * Math.sin(t * 1.3)
        const lx = lerp((i % 5 - 2) * 1.9 + Math.sin(t * 0.8) * 2.2, Math.cos(an) * R, k), lz = lerp((Math.floor(i / 5) - 1) * 1.9 - 0.6, Math.sin(an) * R * 0.9 - 0.8, k), w = toWorld(THEATRE, lx, lz)
        a.x = w[0]; a.z = w[1]; a.y0 = THEATRE.y + 0.03 + Math.abs(Math.sin(t * 4.2 + (i % 2) * 1.57)) * (st.play ? 0.13 : 0.05); a.set = false; a.v[1] = st.play ? 0.6 : 0.28
        yaw = lerp(Math.PI, -an, k)
      } else if (a.path) {
        a.s += a.dir * a.speed * dt
        if (a.s > a.path.total) { if (a.path.oneway) a.s -= a.path.total; else { a.s = a.path.total; a.dir = -1; a.off = -a.off } } else if (a.s < 0) { a.s = 0; a.dir = 1; a.off = -a.off }
        a.path.at(a.s, a.off, o)
        a.x = o.x; a.z = o.z
        const want = Math.atan2(o.dx * a.dir, o.dz * a.dir)
        if (a.yaw === undefined) a.yaw = want
        let q = want - a.yaw
        q -= Math.round(q / 6.28318) * 6.28318
        a.yaw += q * Math.min(1, dt * 5); yaw = a.yaw
      }
      const dx = a.x - cp.x, dz = a.z - cp.z, dd = dx * dx + dz * dz
      if (dd > far * far || (dd > 900 && dx * dir.x + dz * dir.z < 0)) { if (dd > far * far) { a.y = null; a.set = false } continue }
      if (a.y === null) a.y = a.y0 ?? (a.path?.h || heightAt(a.x, a.z) + (a.path?.acro ? 0.8 : 0.3))
      if (a.path) a.y = a.path.h ? floorAt(a.x, a.z, a.path.h) : lerp(a.y, floorAt(a.x, a.z, a.y + 0.1), 0.35)
      else if (!a.set) { a.y = a.y0 ?? floorAt(a.x, a.z, a.y) + (a.up || 0); a.set = true }
      // nobody stands in the visitor's face: people right in front step aside
      let px = a.x, pz = a.z
      if (dd < 24 && Math.abs(a.y - cp.y) < 3) {
        const fl = Math.hypot(dir.x, dir.z) || 1, fx = dir.x / fl, fz = dir.z / fl
        const ahead = dx * fx + dz * fz, side = dx * -fz + dz * fx
        if (ahead > -0.6) {
          const need = 1.7 * (1 - THREE.MathUtils.smoothstep(ahead, 2.0, 4.4)), lack = need - Math.abs(side)
          if (lack > 0) { const q = side < 0 ? -lack : lack; px += -fz * q; pz += fx * q }
        }
      }
      push(a, px, a.y + 0.02, pz, yaw)
    }
    for (const k in d.meshes) flush(d.meshes[k])
  })
  return d && <primitive object={d.group} />
}
