// Olives, pines, cypresses, planes and vines. Near ones are built from small
// clusters of leaves; far ones are a few soft shapes.
import * as THREE from 'three'
import { Batch } from './build'
import { NOISE_GLSL, atmos } from '../../design/glsl'
import { LITE, rng } from './plan'

function leaves(b, r, blobs, n, size, cols, up = 0.25) {
  for (const [x, y, z, R, H = R * 0.8] of blobs) for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - u * u), d = 0.62 + 0.42 * Math.cbrt(r()), nx = s * Math.cos(a), ny = u, nz = s * Math.sin(a)
    if (ny < -0.75) continue
    const P = [x + nx * R * d, y + ny * H * d, z + nz * R * d], q = size * (0.7 + 0.7 * r()), b1 = r() * 6.283, ca = Math.cos(b1), sa = Math.sin(b1)
    const t = [ca, (r() - 0.3) * 0.9, sa], w = [-sa * 0.45, r() * 0.35, ca * 0.45], k = cols[Math.floor(r() * cols.length)], f = 0.55 + 0.55 * Math.max(0, d * (ny * 0.5 + 0.55)), c = k.map((v) => v * f), l = Math.hypot(nx, ny + up, nz), N = [nx / l, (ny + up) / l, nz / l]
    const A = (i2, j) => [0, 1, 2].map((m) => P[m] + (t[m] * i2 + w[m] * j) * q)
    b.quad(A(-1, 0), A(0, -1), A(1, 0), A(0, 1), c, N)
  }
}
function lump(b, x, y, z, R, H, col, seg = 7) {
  const rings = [[0.35, -0.9], [0.92, -0.35], [1, 0.12], [0.72, 0.68], [0, 1]]
  for (let i = 0; i < 4; i++) for (let s = 0; s < seg; s++) {
    const p = (k, t) => { const a = (t / seg) * 6.283, j = 1 + 0.13 * Math.sin(t * 5.1 + k * 2.3 + x); return [x + Math.cos(a) * rings[k][0] * R * j, y + rings[k][1] * H, z + Math.sin(a) * rings[k][0] * R * j] }
    const A = p(i, s), B = p(i, s + 1), C = p(i + 1, s + 1), D = p(i + 1, s), nn = (v) => { const n = [(v[0] - x) / R, (v[1] - y) / H + 0.2, (v[2] - z) / R], l = Math.hypot(...n) || 1; return n.map((q) => q / l) }, c = (v) => col.map((q) => q * (0.72 + 0.36 * ((v[1] - y) / H + 0.4)))
    for (const v of [B, A, D, B, D, C]) b.vert(v, nn(v), c(v))
  }
}
const TR = [0.27, 0.215, 0.165]
const OL = [[0.275, 0.315, 0.205], [0.335, 0.37, 0.265], [0.225, 0.265, 0.16], [0.40, 0.43, 0.33]], PI = [[0.13, 0.19, 0.075], [0.18, 0.245, 0.10], [0.10, 0.155, 0.065]], CY = [[0.075, 0.115, 0.055], [0.10, 0.15, 0.07]], PL = [[0.24, 0.33, 0.11], [0.30, 0.39, 0.15], [0.19, 0.27, 0.09]]
function make(kind, far) {
  const b = new Batch(), r = rng(kind.length * 31 + (far ? 1 : 0))
  if (kind === 'olive' || kind === 'olive2') {
    const v = kind === 'olive' ? 0 : 0.6, B = [[0.9, 3.0 + v, 0.2, 1.35], [-0.8, 3.2, 0.7, 1.3], [0.05, 3.9 + v, -0.6, 1.3], [-0.5, 2.9, -1.0, 1.05], [0.5, 3.5, 1.1, 1.0]]
    if (!far) for (const [x, y, z] of B) { b.beam([0.12 * x, 1.0, 0.12 * z], [x * 0.75, y - 0.5, z * 0.75], 0.17, 0.17, TR) }
    b.cyl(0, -0.4, 0, 0.42, 0.26, 1.7, TR, far ? 4 : 8); if (!far) { b.cyl(0.16, -0.3, 0.12, 0.26, 0.12, 1.3, TR, 6); b.cyl(-0.18, -0.3, -0.06, 0.24, 0.13, 1.1, [0.23, 0.185, 0.145], 6) }
    if (far) for (const [x, y, z, R] of [[0.35, 3.3 + v, 0.3, 1.9], [-0.7, 2.9, -0.3, 1.5]]) lump(b, x, y, z, R, R * 0.72, OL[1], 5); else leaves(b, r, B, LITE ? 78 : 170, LITE ? 0.34 : 0.215, OL)
  } else if (kind === 'pine') {
    const B = [[0, 8.2, 0, 2.7, 1.5], [1.7, 7.2, 0.8, 1.9, 1.1], [-1.6, 7.4, -0.7, 2.0, 1.1], [0.3, 6.8, -1.9, 1.6, 0.9]]
    b.beam([0, -0.4, 0], [0.35, 4.2, 0.1], 0.42, 0.42, [0.30, 0.20, 0.14]); b.beam([0.35, 4.1, 0.1], [0.05, 8.0, 0], 0.3, 0.3, [0.32, 0.22, 0.15])
    if (!far) for (const [x, y, z] of B.slice(1)) b.beam([0.25, 5.2, 0.05], [x, y - 0.4, z], 0.15, 0.15, [0.30, 0.20, 0.14])
    if (far) for (const [x, y, z, R, H] of B.slice(0, 3)) lump(b, x, y, z, R * 1.08, H * 1.05, PI[1], 7); else leaves(b, r, B, LITE ? 110 : 220, LITE ? 0.42 : 0.28, PI, 0.4)
  } else if (kind === 'cypress') {
    b.cyl(0, -0.4, 0, 0.18, 0.12, 1.6, TR, 5)
    if (far) { b.cyl(0, 0.8, 0, 0.75, 1.05, 2.4, CY[1], 6, { cap: false }); b.cyl(0, 3.2, 0, 1.05, 0.02, 7.4, CY[1], 6, { cap: false }) }
    else leaves(b, r, Array.from({ length: 9 }, (_, i) => [0, 1.6 + i * 1.02, 0, [0.85, 1.05, 1.1, 1.05, 0.95, 0.8, 0.62, 0.42, 0.22][i], 0.9]), 46, 0.34, CY, 0.15)
  } else if (kind === 'plane') {
    const B = [[0, 7.6, 0, 2.6, 2.0], [2.3, 6.4, 0.9, 2.1, 1.6], [-2.2, 6.6, 1.1, 2.1, 1.6], [0.5, 6.2, -2.4, 2.1, 1.5], [-1.4, 5.6, -1.6, 1.7, 1.2]]
    b.cyl(0, -0.4, 0, 0.5, 0.36, 3.6, [0.50, 0.46, 0.37], far ? 5 : 9); if (!far) for (const [x, y, z] of B) b.beam([0, 2.9, 0], [x * 0.8, y - 0.8, z * 0.8], 0.24, 0.24, [0.52, 0.48, 0.39])
    if (far) for (const [x, y, z, R, H] of B.slice(0, 4)) lump(b, x, y, z, R * 1.1, H * 1.08, PL[1], 7); else leaves(b, r, B, LITE ? 120 : 280, LITE ? 0.46 : 0.27, PL)
  }
  return b.geometry()
}
export const TREES = ['olive', 'olive2', 'pine', 'cypress', 'plane']
export const treeKinds = () => TREES.map((k) => ({ near: make(k, false), far: make(k, true) }))
export const treeMaterial = (() => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = atmos.uTime
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vL;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vL = position; float wv = smoothstep(1.5, 5.0, position.y); transformed.x += wv * 0.05 * sin(uTime * 1.3 + position.x * 1.7 + instanceMatrix[3].x); transformed.z += wv * 0.04 * sin(uTime * 1.7 + position.z * 1.9 + instanceMatrix[3].z);`)
    // leaves keep the light of the crown, whichever side they show
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL; ${NOISE_GLSL}`).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      normal = normalize(vNormal);`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.42 + 0.30 * vnoise(vL.xy * 3.1 + vL.z * 2.7);')
  }
  return m
})()
