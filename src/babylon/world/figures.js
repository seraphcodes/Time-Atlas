// People and animals of Babylon as light, moving shapes. Every vertex knows
// which limb it belongs to, so the graphics card can make them walk.
// Dress after Herodotus 1.195 (linen tunic to the feet, wool over it, a cloak,
// long hair, a band round the head, a staff) and Neo-Babylonian reliefs. Women's
// dress is known only poorly. Colours are ours.
import * as THREE from 'three'
import { NOISE_GLSL, atmos } from '../../design/glsl'

export const ROLE = { robe: 0, skin: 1, hair: 2, trim: 3, prop: 4 }
class Fig {
  // lite: the shape seen from a distance, with fewer sides and no small parts
  constructor(lite) { this.lite = lite; this.p = []; this.n = []; this.c = []; this.r = [] }
  v(p, n, c, role, limb) { this.p.push(...p); this.n.push(...n); this.c.push(...c); this.r.push(role, limb) }
  // a tube through rings: [x, y, z, rx, rz]; closed ends
  tube(rings, role, limb = 0, o = {}) {
    if (this.lite && Math.max(...rings.map((q) => q[3])) < 0.024 && role !== 4) return this
    const seg = this.lite ? Math.min(5, o.seg || 8) : o.seg || 8, col = o.col || [1, 1, 1], R = []
    for (let i = 0; i < rings.length; i++) {
      const [x, y, z, rx, rz = rx] = rings[i], A = rings[Math.max(0, i - 1)], B = rings[Math.min(rings.length - 1, i + 1)]
      const ax = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize()
      const u = Math.abs(ax.y) > 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), w = new THREE.Vector3().crossVectors(ax, u).normalize(), k = new THREE.Vector3().crossVectors(w, ax).normalize()
      const ring = []
      for (let s = 0; s < seg; s++) {
        const a = (s / seg) * Math.PI * 2, f = o.fold ? 1 + o.fold * Math.cos(a * 4) * (1 - i / rings.length) : 1, ca = Math.cos(a), sa = Math.sin(a)
        const n = k.clone().multiplyScalar(ca * rz).add(w.clone().multiplyScalar(sa * rx))
        ring.push([[x + k.x * ca * rx * f + w.x * sa * rz * f, y + k.y * ca * rx * f + w.y * sa * rz * f, z + k.z * ca * rx * f + w.z * sa * rz * f], n.normalize().toArray()])
      }
      R.push(ring)
    }
    const c = (i) => (o.cols ? o.cols[Math.min(i, o.cols.length - 1)] : col)
    for (let i = 0; i < R.length - 1; i++) for (let s = 0; s < seg; s++) {
      const t = (s + 1) % seg, a = R[i][s], b = R[i][t], d = R[i + 1][s], e = R[i + 1][t]
      for (const [q, j] of [[a, i], [d, i + 1], [b, i], [b, i], [d, i + 1], [e, i + 1]]) this.v(q[0], q[1], c(j), role, limb)
    }
    for (const [ring, sgn, i] of [[R[0], -1, 0], [R[R.length - 1], 1, R.length - 1]]) {
      const m = rings[i].slice(0, 3), A = rings[i ? i - 1 : 0], B = rings[i ? i : 1], n = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize().multiplyScalar(sgn).toArray()
      for (let s = 0; s < seg; s++) { const a = ring[s][0], b = ring[(s + 1) % seg][0]; for (const q of sgn > 0 ? [m, b, a] : [m, a, b]) this.v(q, n, c(i), role, limb) }
    }
    return this
  }
  ball(x, y, z, rx, ry, rz, role, limb = 0, o = {}) {
    if (this.lite && Math.max(rx, ry, rz) < 0.05) return this
    const n = this.lite ? Math.min(3, o.n || 4) : o.n || 4, rings = []
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI, k = Math.max(0.12, Math.sin(a)); rings.push([x, y - Math.cos(a) * ry, z, rx * k, rz * k]) }
    return this.tube(rings, role, limb, { seg: o.seg || 8, col: o.col })
  }
  geometry() {
    const g = new THREE.BufferGeometry(), wind = this.p
    // make every triangle face the way its normals point
    for (let i = 0; i < wind.length; i += 9) {
      const a = wind.slice(i, i + 3), b = wind.slice(i + 3, i + 6), c = wind.slice(i + 6, i + 9), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k])
      const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], nn = [0, 1, 2].map((k) => this.n[i + k] + this.n[i + 3 + k] + this.n[i + 6 + k])
      if (f[0] * nn[0] + f[1] * nn[1] + f[2] * nn[2] < 0) for (const [arr, s, base] of [[this.p, 3, i], [this.n, 3, i], [this.c, 3, i], [this.r, 2, (i / 3) * 2]]) for (let k = 0; k < s; k++) { const t = arr[base + s + k]; arr[base + s + k] = arr[base + 2 * s + k]; arr[base + 2 * s + k] = t }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aRole', new THREE.Float32BufferAttribute(this.r, 2))
    return g
  }
}
// limbs: 1 left leg, 2 right leg, 3 left arm, 4 right arm (swinging), 5 robe hem,
// 6 arm raised to a load (still), 7 working arms, 8 head
function person(kind, lite) {
  const f = new Fig(lite), sit = kind === 'seated' || kind === 'matron', long = !['worker', 'porter', 'guard', 'boat'].includes(kind)
  if (sit) {
    // kneeling on a mat, robe spread round the knees
    f.tube([[0, 0.02, 0.12, 0.34, 0.36], [0, 0.18, 0.10, 0.33, 0.35], [0, 0.30, 0.0, 0.25, 0.22], [0, 0.55, -0.02, 0.165, 0.13], [0, 0.80, 0, 0.20, 0.13], [0, 0.90, 0, 0.09, 0.08]], 0, 0, { seg: 10, fold: 0.03 })
  } else if (long) {
    f.tube([[0, 0.05, 0, 0.23, 0.21], [0, 0.45, 0, 0.195, 0.17], [0, 0.88, 0, 0.165, 0.13], [0, 1.02, 0, 0.155, 0.115], [0, 1.28, 0, 0.195, 0.12], [0, 1.41, 0, 0.17, 0.10], [0, 1.47, 0, 0.07, 0.065]], 0, 5, { seg: 10, fold: 0.05, cols: [[0.8, 0.8, 0.8], [0.94, 0.94, 0.94], [1, 1, 1]] })
    f.tube([[0, 0.045, 0, 0.24, 0.22], [0, 0.10, 0, 0.236, 0.216]], 3, 5, { seg: 10 }) // fringe
    for (const s of [-1, 1]) f.tube([[s * 0.09, 0.03, -0.04, 0.045, 0.035], [s * 0.09, 0.03, 0.17, 0.035, 0.025]], 1, s < 0 ? 9 : 10, { seg: 5, col: [0.7, 0.7, 0.7] })
  } else {
    f.tube([[0, 0.52, 0, 0.205, 0.175], [0, 0.88, 0, 0.17, 0.135], [0, 1.02, 0, 0.16, 0.12], [0, 1.28, 0, 0.20, 0.125], [0, 1.41, 0, 0.17, 0.10], [0, 1.47, 0, 0.07, 0.065]], 0, 0, { seg: 10, fold: 0.04, cols: [[0.82, 0.82, 0.82], [1, 1, 1]] })
    for (const s of [-1, 1]) { f.tube([[s * 0.085, 0.62, 0, 0.075], [s * 0.09, 0.34, 0.01, 0.055], [s * 0.09, 0.08, 0, 0.038]], 1, s < 0 ? 1 : 2, { seg: 6 }); f.tube([[s * 0.09, 0.035, -0.05, 0.042, 0.03], [s * 0.09, 0.03, 0.16, 0.036, 0.022]], 1, s < 0 ? 1 : 2, { seg: 5 }) }
  }
  const S = (v) => (sit ? v - 0.57 : v)
  // belt and the wrapped shawl over one shoulder
  if (!sit) f.tube([[0, 0.99, 0, 0.168, 0.128], [0, 1.05, 0, 0.166, 0.126]], 3, 0, { seg: 10 })
  if (kind === 'man' || kind === 'staff') f.tube([[-0.15, 1.40, 0.0, 0.07, 0.13], [-0.03, 1.16, 0.075, 0.095, 0.085], [0.11, 0.92, 0.07, 0.10, 0.10], [0.15, 0.62, 0.03, 0.075, 0.14]], 3, 5, { seg: 7 })
  // neck, head, face
  f.tube([[0, S(1.44), 0, 0.055], [0, S(1.53), 0.008, 0.052]], 1, 8, { seg: 7 })
  f.tube([[0, S(1.515), 0.022, 0.034, 0.03], [0, S(1.535), 0.024, 0.056, 0.058], [0, S(1.565), 0.016, 0.068, 0.078], [0, S(1.61), 0.008, 0.077, 0.089], [0, S(1.66), 0.0, 0.080, 0.096], [0, S(1.705), -0.008, 0.070, 0.086], [0, S(1.735), -0.012, 0.042, 0.054], [0, S(1.745), -0.012, 0.012, 0.016]], 1, 8, { seg: 11 })
  f.tube([[0, S(1.652), 0.090, 0.009, 0.007], [0, S(1.62), 0.104, 0.012, 0.012], [0, S(1.598), 0.108, 0.016, 0.014], [0, S(1.590), 0.096, 0.012, 0.010]], 1, 8, { seg: 6, col: [1.08, 1.06, 1.05] })
  f.tube([[-0.021, S(1.566), 0.088, 0.006], [0, S(1.567), 0.096, 0.009], [0.021, S(1.566), 0.088, 0.006]], 1, 8, { seg: 5, col: [0.82, 0.55, 0.5] })
  for (const s of [-1, 1]) {
    f.ball(s * 0.031, S(1.640), 0.081, 0.015, 0.009, 0.010, 4, 8, { n: 3, seg: 6, col: [0.72, 0.68, 0.62] })
    f.ball(s * 0.031, S(1.640), 0.0885, 0.0065, 0.0075, 0.005, 2, 8, { n: 2, seg: 5, col: [0.5, 0.5, 0.5] })
    f.tube([[s * 0.013, S(1.660), 0.092, 0.0045], [s * 0.032, S(1.664), 0.089, 0.0055], [s * 0.052, S(1.656), 0.074, 0.004]], 2, 8, { seg: 4 })
    f.ball(s * 0.080, S(1.625), -0.004, 0.009, 0.026, 0.017, 1, 8, { n: 3, seg: 5, col: [0.9, 0.88, 0.86] })
  }
  const bald = kind === 'priest'
  if (kind === 'woman' || kind === 'jarwoman' || kind === 'matron') f.tube([[0, S(1.20), -0.05, 0.185, 0.125], [0, S(1.44), -0.03, 0.16, 0.12], [0, S(1.58), -0.022, 0.107, 0.106], [0, S(1.70), -0.016, 0.096, 0.10], [0, S(1.757), -0.01, 0.04, 0.05]], 3, 8, { seg: 10 })
  else if (kind === 'guard') { f.tube([[0, S(1.64), 0, 0.10, 0.112], [0, S(1.72), -0.005, 0.094, 0.104], [0, S(1.82), -0.01, 0.055, 0.06], [0, S(1.92), -0.012, 0.012]], 4, 8, { seg: 9, col: [0.62, 0.47, 0.24] }); f.tube([[0, S(1.46), -0.075, 0.075, 0.035], [0, S(1.64), -0.06, 0.085, 0.045]], 2, 8, { seg: 7 }) }
  else if (!bald) {
    f.tube([[0, S(1.60), -0.045, 0.093, 0.075], [0, S(1.68), -0.018, 0.098, 0.103], [0, S(1.735), -0.01, 0.068, 0.076], [0, S(1.752), -0.008, 0.02]], 2, 8, { seg: 9 })
    if (['man', 'staff', 'seated'].includes(kind)) { f.ball(0, S(1.50), -0.085, 0.10, 0.07, 0.05, 2, 8, { n: 4, seg: 7 }); f.tube([[0, S(1.655), 0.004, 0.099, 0.110], [0, S(1.678), 0.004, 0.099, 0.110]], 3, 8, { seg: 10 }) }
  }
  if (['man', 'staff', 'guard', 'seated', 'boat'].includes(kind)) { f.tube([[0, S(1.600), 0.020, 0.077, 0.078], [0, S(1.560), 0.034, 0.071, 0.074], [0, S(1.528), 0.050, 0.060, 0.056], [0, S(1.49), 0.066, 0.052, 0.042], [0, S(1.44), 0.074, 0.040, 0.030], [0, S(1.40), 0.076, 0.016, 0.012]], 2, 8, { seg: 9, fold: 0.06 }); f.tube([[-0.026, S(1.580), 0.094, 0.006], [0, S(1.583), 0.103, 0.008], [0.026, S(1.580), 0.094, 0.006]], 2, 8, { seg: 5 }); f.tube([[-0.021, S(1.566), 0.094, 0.005], [0, S(1.567), 0.101, 0.007], [0.021, S(1.566), 0.094, 0.005]], 1, 8, { seg: 5, col: [0.82, 0.55, 0.5] }) }
  // arms: sleeve, forearm, hand
  const arm = (s, limb, pts, short) => { const [a, e, h] = pts; f.ball(a[0] * 0.93, a[1] - 0.012, a[2], 0.072, 0.066, 0.068, 0, limb, { n: 4, seg: 7 }); f.tube([[...a, 0.062], [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2, 0.056], [...e, short ? 0.048 : 0.052]], 0, limb, { seg: 6 }); f.tube([[...e, 0.042], [...h, 0.030]], 1, limb, { seg: 6 }); const hd = [h[0] - e[0], h[1] - e[1], h[2] - e[2]].map((v) => v / 4.2); f.tube([[...h, 0.028, 0.022], [h[0] + hd[0] * 0.8, h[1] + hd[1] * 0.8, h[2] + hd[2] * 0.8, 0.036, 0.019], [h[0] + hd[0] * 1.9, h[1] + hd[1] * 1.9, h[2] + hd[2] * 1.9, 0.026, 0.013]], 1, limb, { seg: 6 }); f.tube([[h[0] - s * 0.012, h[1], h[2] + 0.018, 0.011], [h[0] - s * 0.018 + hd[0], h[1] + hd[1], h[2] + 0.034 + hd[2], 0.009]], 1, limb, { seg: 4 }) }
  const rest = (s) => [[s * 0.20, S(1.38), 0], [s * 0.245, S(1.12), -0.01], [s * 0.235, S(0.90), 0.07]]
  const up = (s) => [[s * 0.19, S(1.38), 0], [s * 0.36, S(1.40), 0.06], [s * 0.24, S(1.66), 0.05]]
  const fwd = (s) => [[s * 0.19, S(1.37), 0], [s * 0.23, S(1.12), 0.12], [s * 0.10, S(1.08), 0.38]]
  if (sit) { arm(-1, 7, fwd(-1)); arm(1, 7, fwd(1)) }
  else if (kind === 'porter') { arm(-1, 6, up(-1), 1); arm(1, 6, up(1), 1); f.tube([[0, 1.76, 0, 0.20, 0.20], [0, 1.95, 0, 0.29, 0.29], [0, 2.0, 0, 0.30, 0.30]], 4, 8, { seg: 10, col: [0.55, 0.42, 0.24] }); f.ball(0, 2.0, 0, 0.27, 0.10, 0.27, 4, 8, { n: 3, seg: 9, col: [0.32, 0.17, 0.09] }) }
  else if (kind === 'jarwoman') { arm(-1, 3, rest(-1)); arm(1, 6, up(1)); f.tube([[0.13, 1.72, -0.02, 0.07], [0.13, 1.84, -0.02, 0.155], [0.13, 1.98, -0.02, 0.15], [0.13, 2.08, -0.02, 0.06], [0.13, 2.14, -0.02, 0.085]], 4, 8, { seg: 9, col: [0.42, 0.24, 0.14] }) }
  else if (kind === 'guard') { arm(-1, 0, fwd(-1), 1); arm(1, 0, [[0.19, 1.38, 0], [0.31, 1.18, 0.06], [0.33, 1.25, 0.26]], 1); f.tube([[0.33, 0.02, 0.28, 0.016], [0.33, 2.15, 0.28, 0.014]], 4, 0, { seg: 5, col: [0.28, 0.18, 0.10] }); f.tube([[0.33, 2.13, 0.28, 0.035, 0.012], [0.33, 2.24, 0.28, 0.045, 0.012], [0.33, 2.42, 0.28, 0.003]], 4, 0, { seg: 5, col: [0.55, 0.42, 0.22] }); f.tube([[-0.16, 1.12, 0.36, 0.33], [-0.16, 1.12, 0.42, 0.27], [-0.16, 1.12, 0.46, 0.06]], 4, 0, { seg: 14, col: [0.52, 0.36, 0.18] }) }
  else if (kind === 'priest') { arm(-1, 0, fwd(-1)); arm(1, 0, fwd(1)); f.tube([[0, 1.07, 0.38, 0.05], [0, 1.13, 0.38, 0.13], [0, 1.16, 0.38, 0.14]], 4, 0, { seg: 9, col: [0.60, 0.44, 0.20] }) }
  else if (kind === 'boat') { arm(-1, 7, fwd(-1), 1); arm(1, 7, fwd(1), 1); f.tube([[0.10, 0.25, 0.75, 0.05, 0.02], [0.09, 0.55, 0.62, 0.02], [0.05, 1.55, 0.18, 0.018]], 4, 7, { seg: 5, col: [0.34, 0.23, 0.13] }) }
  else if (kind === 'staff') { arm(-1, 3, rest(-1)); arm(1, 0, [[0.20, 1.38, 0], [0.30, 1.14, 0.08], [0.30, 1.10, 0.30]]); f.tube([[0.31, 0.02, 0.33, 0.014], [0.31, 1.32, 0.31, 0.016]], 4, 0, { seg: 5, col: [0.30, 0.19, 0.10] }); f.ball(0.31, 1.36, 0.31, 0.04, 0.045, 0.04, 4, 0, { n: 3, seg: 6, col: [0.55, 0.40, 0.18] }) }
  else { arm(-1, 3, rest(-1), !long); arm(1, 4, rest(1), !long) }
  return f.geometry()
}

function beast(kind, lite) {
  const f = new Fig(lite), legs = (xs, zs, y, r0, r1, role = 0) => { let k = 0; for (const z of zs) for (const x of xs) { f.tube([[x, y, z, r0], [x, y * 0.5, z + (z > 0 ? 0.02 : -0.03), r1 * 1.15], [x, 0.05, z, r1], [x, 0, z + 0.02, r1 * 1.25]], role, (k + (z > 0 ? 0 : 1)) % 2 ? 1 : 2, { seg: 5, cols: [[1, 1, 1], [0.9, 0.9, 0.9], [0.55, 0.5, 0.45]] }); k++ } }
  if (kind === 'donkey') {
    f.tube([[0, 0.92, -0.56, 0.12], [0, 0.90, -0.42, 0.21, 0.22], [0, 0.86, 0, 0.22, 0.25], [0, 0.90, 0.36, 0.19, 0.22], [0, 1.0, 0.52, 0.12, 0.15]], 0, 0, { seg: 9, cols: [[1, 1, 1]] })
    legs([-0.12, 0.12], [-0.42, 0.36], 0.82, 0.085, 0.035)
    f.tube([[0, 0.98, 0.44, 0.10, 0.14], [0, 1.22, 0.66, 0.075, 0.10], [0, 1.33, 0.76, 0.075, 0.09]], 0, 8, { seg: 7 }); f.tube([[0, 1.36, 0.70, 0.085], [0, 1.28, 0.90, 0.07], [0, 1.18, 1.06, 0.05], [0, 1.15, 1.11, 0.04]], 0, 8, { seg: 7, cols: [[1, 1, 1], [1, 1, 1], [1.5, 1.45, 1.35], [1.6, 1.5, 1.4]] })
    for (const s of [-1, 1]) f.tube([[s * 0.045, 1.40, 0.70, 0.026], [s * 0.075, 1.53, 0.66, 0.034, 0.015], [s * 0.09, 1.64, 0.64, 0.006]], 0, 8, { seg: 5, col: [0.8, 0.8, 0.8] })
    f.tube([[0, 1.12, 0.46, 0.02, 0.05], [0, 1.40, 0.68, 0.018, 0.04]], 2, 8, { seg: 5 }); f.tube([[0, 0.95, -0.62, 0.025], [0, 0.62, -0.70, 0.02], [0, 0.45, -0.70, 0.04]], 2, 0, { seg: 5 })
    // panniers of reed and a cloth
    f.tube([[0, 1.06, -0.30, 0.24, 0.10], [0, 1.09, 0.0, 0.25, 0.11], [0, 1.06, 0.26, 0.23, 0.10]], 3, 0, { seg: 8 })
    for (const s of [-1, 1]) { f.tube([[s * 0.33, 0.62, 0, 0.13, 0.22], [s * 0.35, 0.95, 0, 0.16, 0.27], [s * 0.35, 1.0, 0, 0.15, 0.26]], 4, 0, { seg: 9, col: [0.46, 0.35, 0.19] }); f.ball(s * 0.35, 1.0, 0, 0.13, 0.09, 0.23, 4, 0, { n: 3, seg: 8, col: s < 0 ? [0.62, 0.46, 0.22] : [0.30, 0.17, 0.09] }) }
  } else if (kind === 'sheep') {
    f.tube([[0, 0.52, -0.36, 0.10], [0, 0.53, -0.24, 0.19], [0, 0.52, 0, 0.21, 0.22], [0, 0.55, 0.24, 0.18], [0, 0.60, 0.34, 0.09]], 0, 0, { seg: 9, fold: 0.05 }); legs([-0.09, 0.09], [-0.24, 0.22], 0.42, 0.045, 0.022, 2)
    f.tube([[0, 0.62, 0.30, 0.075], [0, 0.72, 0.42, 0.06], [0, 0.66, 0.56, 0.035]], 2, 8, { seg: 6 }); for (const s of [-1, 1]) f.tube([[s * 0.05, 0.75, 0.40, 0.02], [s * 0.12, 0.72, 0.38, 0.012]], 2, 8, { seg: 4 }); f.ball(0, 0.46, -0.38, 0.08, 0.12, 0.05, 0, 0, { n: 3, seg: 6 })
  } else if (kind === 'ox') {
    f.tube([[0, 1.12, -0.86, 0.14], [0, 1.08, -0.66, 0.29, 0.30], [0, 1.02, -0.1, 0.33, 0.38], [0, 1.10, 0.46, 0.27, 0.36], [0, 1.18, 0.72, 0.17, 0.24]], 0, 0, { seg: 10 }); legs([-0.17, 0.17], [-0.66, 0.46], 0.95, 0.12, 0.05)
    f.tube([[0, 1.18, 0.62, 0.15, 0.22], [0, 1.26, 0.92, 0.12, 0.16], [0, 1.28, 1.05, 0.12]], 0, 8, { seg: 7 }); f.tube([[0, 1.33, 1.0, 0.13], [0, 1.18, 1.22, 0.095], [0, 1.04, 1.38, 0.075]], 0, 8, { seg: 7 })
    for (const s of [-1, 1]) { f.tube([[s * 0.09, 1.42, 1.0, 0.032], [s * 0.26, 1.50, 1.04, 0.024], [s * 0.34, 1.66, 1.10, 0.005]], 4, 8, { seg: 5, col: [0.62, 0.55, 0.42] }); f.tube([[s * 0.12, 1.36, 0.98, 0.03], [s * 0.27, 1.32, 0.94, 0.015]], 0, 8, { seg: 5 }) }
    f.tube([[0, 1.15, -0.92, 0.03], [0, 0.75, -1.02, 0.02], [0, 0.52, -1.0, 0.045]], 2, 0, { seg: 5 })
  }
  return f.geometry()
}

export const KINDS = ['man', 'woman', 'worker', 'porter', 'jarwoman', 'guard', 'priest', 'seated', 'matron', 'staff', 'boat']
export const BEASTS = ['donkey', 'sheep', 'ox']
export const makeFigure = (k, lite) => (BEASTS.includes(k) ? beast(k, lite) : person(k, lite))

// instance attributes: colour = robe; aVar = phase, stride (0 standing), skin, hair;
// aTrim = second colour
export function figureMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = atmos.uTime
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec4 vFig; attribute vec2 aRole; attribute vec4 aVar; attribute vec3 aTrim; uniform float uTime;
      mat3 rx(float a){ float c = cos(a), s = sin(a); return mat3(1.0,0.0,0.0, 0.0,c,s, 0.0,-s,c); }
      mat3 ry(float a){ float c = cos(a), s = sin(a); return mat3(c,0.0,-s, 0.0,1.0,0.0, s,0.0,c); }`)
      .replace('#include <color_vertex>', `
      vColor = vec4(color, 1.0); vFig = vec4(position, aRole.x < 0.5 || (aRole.x > 2.5 && aRole.x < 3.5) ? aVar.x + 1.0 : 0.0);
      { float role = aRole.x;
        if (role < 0.5) vColor.rgb *= instanceColor;
        else if (role < 1.5) vColor.rgb *= mix(vec3(0.36, 0.205, 0.125), vec3(0.19, 0.105, 0.062), aVar.z);
        else if (role < 2.5) vColor.rgb *= mix(vec3(0.030, 0.022, 0.018), vec3(0.34, 0.31, 0.28), aVar.w);
        else if (role < 3.5) vColor.rgb *= aTrim; }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float limb = aRole.y, ph = uTime * (aVar.y > 0.0 ? 6.2 : 1.3) + aVar.x * 6.283, sw = sin(ph) * aVar.y;
      mat3 L = mat3(1.0); vec3 pv0 = vec3(0.0); vec3 sh = vec3(0.0);
      if (limb > 0.5 && limb < 1.5) { L = rx(-sw * 0.5); pv0 = vec3(0.0, 0.88, 0.0); }
      else if (limb > 1.5 && limb < 2.5) { L = rx(sw * 0.5); pv0 = vec3(0.0, 0.88, 0.0); }
      else if (limb > 2.5 && limb < 3.5) { L = rx(sw * 0.42 + 0.05 * sin(ph * 0.7) * (1.0 - aVar.y)); pv0 = vec3(0.0, 1.37, 0.0); }
      else if (limb > 3.5 && limb < 4.5) { L = rx(-sw * 0.42 - 0.35 * max(0.0, sin(ph * 0.31 + aVar.x * 9.0)) * step(aVar.y, 0.01)); pv0 = vec3(0.0, 1.37, 0.0); }
      else if (limb > 6.5 && limb < 7.5) { L = rx(0.16 * sin(uTime * 2.6 + aVar.x * 6.283)); pv0 = vec3(0.0, 0.85, 0.0); }
      else if (limb > 9.5) { L = rx(sw * 0.24); pv0 = vec3(0.0, 0.88, 0.0); }
      else if (limb > 8.5) { L = rx(-sw * 0.24); pv0 = vec3(0.0, 0.88, 0.0); }
      else if (limb > 7.5) { L = ry(0.32 * sin(uTime * 0.37 + aVar.x * 17.0) * (1.0 - 0.7 * min(1.0, aVar.y))); }
      objectNormal = L * objectNormal;`)
      .replace('#include <begin_vertex>', `vec3 transformed = L * (position - pv0) + pv0;
      if (aRole.y > 4.5 && aRole.y < 5.5) { float k = clamp(1.0 - position.y / 0.95, 0.0, 1.0); transformed.z += k * k * sw * 0.13 * sign(position.x + 0.0001) * smoothstep(0.0, 0.12, abs(position.x)); transformed.x += k * k * 0.02 * sin(uTime * 2.0 + aVar.x * 9.0); }
      transformed.y += abs(cos(ph)) * 0.035 * aVar.y;`)
    // folds and weave in the cloth
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vFig; ${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float fold = 0.0;
      if (vFig.w > 0.5) { float a = atan(vFig.x, vFig.z); fold = vnoise(vec2(a * 5.5 + vFig.w * 50.0, vFig.y * 1.6)) * 0.7 + vnoise(vec2(a * 12.0 + vFig.y * 2.0, vFig.y * 2.5 + vFig.w * 9.0)) * 0.3;
        fold *= smoothstep(1.45, 1.0, vFig.y); diffuseColor.rgb *= 0.72 + 0.46 * fold; float fp = fwidth(vFig.y); diffuseColor.rgb *= mix(1.0, 0.93 + 0.14 * vnoise(vFig.xy * 160.0), 1.0 - smoothstep(0.002, 0.006, fp)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (vFig.w > 0.5) { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); float hh = fold * 0.035;
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2)); }`)
  }
  return m
}
