// The basin of Athens: the Acropolis rock and the hills round it, the plain
// with its olives and fields, the mountains, and the sea to the south-west.
import { useMemo } from 'react'
import * as THREE from 'three'
import { NOISE_GLSL } from '../../design/glsl'
import { patchStandard } from '../../design/patch'
import { heightAt, LITE, CITY, ILISSOS, ERIDANOS, streetEdge, segDist, inside, clamp, acroIn, AGORA } from './plan'

// Grid lines at different spacings: [from, to, step]; then growing to the edge.
function lines(bands, end0, end1) {
  const out = [bands[0][0]]
  for (const [, b, s] of bands) { const a = out[out.length - 1], n = Math.max(1, Math.round((b - a) / s)); for (let i = 1; i <= n; i++) out.push(a + ((b - a) * i) / n) }
  let s = bands[bands.length - 1][2], v = out[out.length - 1]
  while (v < end1) { s = Math.min(s * (LITE ? 1.16 : 1.09), LITE ? 900 : 520); v += s; out.push(v) }
  s = bands[0][2]; v = out[0]
  while (v > end0) { s = Math.min(s * (LITE ? 1.16 : 1.09), LITE ? 900 : 520); v -= s; out.unshift(v) }
  return out
}
export function landGeometries() {
  const c = LITE ? 20 : 12, f = LITE ? 4.5 : 2.8, g = LITE ? 10 : 6.5
  const xs = lines([[-1180, -760, c], [-760, -290, g], [-290, 200, f], [200, 300, g], [300, 880, c]], -17000, 17500)
  const zs = lines([[-1150, -620, c], [-620, -130, g], [-130, 170, f], [170, 260, g], [260, 660, c]], -24000, 11500)
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), info = new Float32Array(nx * nz * 3)
  let p = 0
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j], near = Math.abs(x) < 2200 && Math.abs(z) < 2200
    pos[p] = x; pos[p + 1] = heightAt(x, z); pos[p + 2] = z
    info[p] = near ? clamp(Math.min(segDist(ILISSOS, x, z), segDist(ERIDANOS, x, z)), 0, 200) : 200
    info[p + 1] = near ? clamp(streetEdge(x, z), -5, 60) : 60
    info[p + 2] = near && inside(CITY, x, z) ? (acroIn(x, z) ? 2 : inside(AGORA, x, z) ? 1.5 : 1) : 0
    p += 3
  }
  // water courses: cut a shallow bed
  for (let i = 0; i < nx * nz; i++) if (info[i * 3] < 7) pos[i * 3 + 1] -= 2.4 * (1 - info[i * 3] / 7)
  const full = new THREE.BufferGeometry(), idx = new Uint32Array((nx - 1) * (nz - 1) * 6)
  let k = 0
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1; idx[k++] = a; idx[k++] = d; idx[k++] = b; idx[k++] = b; idx[k++] = d; idx[k++] = e }
  full.setAttribute('position', new THREE.BufferAttribute(pos, 3)); full.setAttribute('aInfo', new THREE.BufferAttribute(info, 3)); full.setIndex(new THREE.BufferAttribute(idx, 1)); full.computeVertexNormals()
  const T = LITE ? 4 : 6, out = [], v = new THREE.Vector3()
  for (let tj = 0; tj < T; tj++) for (let ti = 0; ti < T; ti++) {
    const i0 = Math.floor((ti * (nx - 1)) / T), i1 = Math.floor(((ti + 1) * (nx - 1)) / T), j0 = Math.floor((tj * (nz - 1)) / T), j1 = Math.floor(((tj + 1) * (nz - 1)) / T), ii = [], box = new THREE.Box3()
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1; ii.push(a, d, b, b, d, e) }
    for (const q of ii) box.expandByPoint(v.fromArray(pos, q * 3))
    const t = new THREE.BufferGeometry()
    for (const a of ['position', 'normal', 'aInfo']) t.setAttribute(a, full.attributes[a])
    t.setIndex(ii); t.boundingBox = box; t.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); out.push(t)
  }
  return out
}

export const landMaterial = (now = false) => patchStandard(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), {
  vertexPars: 'attribute vec3 aInfo; varying vec3 vInfo; varying vec3 vNo;',
  vertexMain: 'vInfo = aInfo; vNo = normal;',
  uniforms: { uNow: { value: now ? 1 : 0 } },
  fragmentPars: `varying vec3 vInfo; varying vec3 vNo; uniform float uNow;\n${NOISE_GLSL}`,
  fragmentColor: /* glsl */ `
    vec2 P = vWPos.xz; vec3 N = normalize(vNo);
    float r = length(P), fw = max(fwidth(P.x), fwidth(P.y)), hgt = vWPos.y;
    float n1 = fbm(P * 0.013), n2 = fbm(P * 0.12), n3 = vnoise(P * 1.9);
    float near = 1.0 - smoothstep(0.05, 0.5, fw), mid = 1.0 - smoothstep(0.6, 5.0, fw), close_ = 1.0 - smoothstep(0.01, 0.09, fw);
    float steep = 1.0 - N.y;
    // pale dusty earth of Attica
    vec3 dirt = mix(vec3(0.38, 0.29, 0.19), vec3(0.54, 0.435, 0.30), smoothstep(0.3, 0.7, n1)); dirt *= 0.90 + 0.2 * fbm(P * 0.034 + 13.0);
    dirt *= 0.86 + 0.26 * n2; dirt *= mix(1.0, 0.86 + 0.24 * n3, near);
    float f1 = 1.0 - smoothstep(0.12, 0.45, fw * 13.0), f2 = 1.0 - smoothstep(0.12, 0.45, fw * 40.0);
    float g1 = mix(0.5, vnoise(P * 13.0), f1), g2 = mix(0.5, vnoise(P * 40.0 + 7.0), f2);
    dirt *= mix(1.0, 0.80 + 0.26 * g1 + 0.16 * g2, close_);
    vec2 pc = P * 5.2, pi = floor(pc); float pr = hash21(pi + 5.0);
    vec2 po = fract(pc) - 0.5 - 0.5 * (vec2(hash21(pi + 1.0), hash21(pi + 2.0)) - 0.5);
    float peb = step(0.45, pr) * (1.0 - smoothstep(0.02 + 0.12 * pr * pr * pr, 0.05 + 0.16 * pr * pr * pr, length(po * vec2(1.0, 0.7 + 0.7 * hash21(pi + 8.0))) + 0.09 * (vnoise(P * 31.0) - 0.5))) * (1.0 - smoothstep(0.10, 0.34, fw * 5.2));
    float m1 = vnoise(P * 0.55), m2 = vnoise(P * vec2(3.1, 3.7) + 5.0), weeds = smoothstep(0.58, 0.72, fbm(P * 0.33 + 60.0) + 0.10 * (m2 - 0.5)) * mid;
    dirt *= mix(1.0, 0.84 + 0.20 * m1 + 0.12 * m2, near);
    dirt = mix(dirt, mix(vec3(0.44, 0.385, 0.215), vec3(0.30, 0.30, 0.155), m2) * (0.8 + 0.4 * g1), weeds * 0.62 * smoothstep(1.0, 4.5, vInfo.y));
    dirt = mix(dirt, mix(vec3(0.40, 0.33, 0.25), vec3(0.76, 0.71, 0.61), hash21(pi + 13.0)), 0.7 * peb);
    // bare limestone: grey-white, warm where it is stained, cracked and hollowed by feet and rain
    float wx = N.x * N.x / (N.x * N.x + N.z * N.z + 1e-4), up = smoothstep(0.55, 0.8, N.y);
    vec2 side = mix(P, vec2(mix(P.x, P.y, wx), hgt), 1.0 - up);
    #define TRI(s, o) mix(mix(fbm(vec2(P.x, hgt) * s + o), fbm(vec2(P.y, hgt) * s + o), wx), fbm(P * s + o), up)
    float beds = mix(vnoise(vec2(side.x * 0.05, hgt * 0.75)), fbm(P * 0.22), up), ck = TRI(0.62, 3.0), ck2 = TRI(2.3, 11.0);
    float crack = (1.0 - smoothstep(0.0, 0.028 + fw * 0.35, abs(ck - 0.47))) * mid + 0.6 * (1.0 - smoothstep(0.0, 0.03 + fw, abs(ck2 - 0.5))) * near;
    vec3 stone = mix(vec3(0.50, 0.47, 0.42), vec3(0.70, 0.665, 0.60), beds * 0.6 + n2 * 0.4);
    stone = mix(stone, vec3(0.62, 0.47, 0.34), 0.42 * smoothstep(0.5, 0.75, fbm(vec2(dot(P, vec2(0.6, -0.8)) * 0.09, hgt * 0.05) + 5.0)) * smoothstep(0.25, 0.6, steep));
    stone *= (0.62 + 0.62 * ck) * mix(1.0, 0.84 + 0.3 * ck2, near) * (1.0 - 0.22 * crack);
    stone = mix(stone, stone * vec3(0.80, 0.84, 0.70), 0.5 * smoothstep(0.55, 0.75, n2) * (1.0 - smoothstep(0.3, 0.6, steep)));
    // dry summer grass, thyme and low scrub on the hills
    vec3 grass = mix(vec3(0.50, 0.43, 0.245), vec3(0.42, 0.40, 0.215), n1) * (0.82 + 0.32 * n2);
    float scrub = smoothstep(0.50, 0.66, fbm(P * 0.21 + 3.0)) * (0.55 + 0.45 * n3);
    vec3 hill = mix(grass, vec3(0.215, 0.235, 0.12), scrub * 0.8);
    hill *= mix(1.0, 0.76 + 0.30 * g1 + 0.18 * g2, close_);
    hill = mix(hill, stone, 0.75 * smoothstep(0.55, 0.68, fbm(P * 0.07 + 21.0) + steep * 0.9));
    // the plain: small plots of barley stubble, vines and olives with stone walls
    vec2 warp = P + 70.0 * (vec2(vnoise(P * 0.0023), vnoise(P * 0.0023 + 7.0)) - 0.5);
    float a = floor(hash21(floor(warp / 520.0)) * 5.0) * 0.5; vec2 F = mat2(cos(a), -sin(a), sin(a), cos(a)) * warp, cs = vec2(64.0, 88.0), cell = F / cs; cell.y += floor(cell.x) * 0.37;
    float crop = hash21(floor(cell) + 3.0), tone = hash21(floor(cell) + 19.0);
    vec3 stubble = mix(vec3(0.60, 0.49, 0.275), vec3(0.67, 0.565, 0.35), tone), vine = mix(vec3(0.28, 0.30, 0.13), vec3(0.36, 0.37, 0.18), tone), fallow = mix(vec3(0.47, 0.36, 0.24), vec3(0.55, 0.43, 0.29), tone);
    vec2 og = fract(F / 11.0) - 0.5, oi = floor(F / 11.0); og += 0.24 * (vec2(hash21(oi + 2.0), hash21(oi + 9.0)) - 0.5);
    float ol = (1.0 - smoothstep(2.0 - fw * 0.5, 2.6 + fw, length(og) * 11.0)) * step(0.12, hash21(oi)) ; ol = mix(ol, 0.15, smoothstep(5.0, 12.0, fw)) * smoothstep(1250.0, 1500.0, r);
    vec3 field = crop < 0.42 ? stubble : crop < 0.62 ? mix(fallow, vine, 0.35 + 0.65 * smoothstep(0.35, 0.6, abs(fract(F.x / 1.7) - 0.5) * 2.0) * (1.0 - smoothstep(0.4, 1.4, fw))) : fallow;
    field *= mix(1.0, 0.84 + 0.24 * (0.5 + 0.5 * sin(F.x * 3.4)), mid * (1.0 - smoothstep(0.35, 1.0, fw))); field *= 0.84 + 0.30 * fbm(P * 0.05); field *= mix(1.0, 0.74 + 0.32 * g1 + 0.2 * g2, close_);
    vec2 fc = fract(cell), e = min(fc, 1.0 - fc) * cs; float ed = min(e.x, e.y);
    field = mix(field, vec3(0.44, 0.405, 0.31), (1.0 - smoothstep(0.7, 1.4 + fw, ed)) * 0.7);
    if (crop > 0.30) field = mix(field, vec3(0.125, 0.15, 0.085) * (0.8 + 0.5 * hash21(oi + 4.0)), ol * 0.92);
    float hilly = max(smoothstep(0.035, 0.12, steep), smoothstep(190.0, 330.0, hgt));
    vec3 col = mix(field, hill, hilly);
    // the mountains: Hymettus, Pentelikon, Parnes, Aigaleos. Pine and scrub below, bare grey rock above.
    vec3 mt = mix(vec3(0.205, 0.235, 0.135), vec3(0.42, 0.395, 0.28), smoothstep(0.35, 0.62, fbm(P * 0.0031) + 0.25 * (n1 - 0.5)));
    mt = mix(mt, vec3(0.585, 0.56, 0.515), smoothstep(0.42, 0.75, fbm(P * 0.0017 + 9.0) + smoothstep(350.0, 1100.0, hgt) * 0.35 + steep * 0.4));
    col = mix(col, mt, smoothstep(1800.0, 3800.0, r) * smoothstep(120.0, 260.0, hgt + 60.0 * (n1 - 0.5)));
    // marble quarries scar the south side of Pentelikon
    float wd = vInfo.x;
    col = mix(col, mix(vec3(0.17, 0.215, 0.08), vec3(0.29, 0.32, 0.145), n2), (1.0 - smoothstep(6.0, 34.0, wd + 16.0 * (n1 - 0.5))) * 0.8 * (1.0 - step(0.5, vInfo.z) * 0.55));
    col = mix(col, vec3(0.32, 0.28, 0.215), 1.0 - smoothstep(1.5, 4.5, wd));
    // inside the walls
    float city = smoothstep(0.35, 0.65, vInfo.z);
    float bare = smoothstep(0.10, 0.24, steep + 0.12 * (n2 - 0.5));
    vec3 town = mix(dirt, hill, 0.55 * smoothstep(8.0, 26.0, vInfo.y) * smoothstep(0.03, 0.10, steep));
    if (uNow > 0.5) town = mix(town, hill * vec3(0.8, 0.9, 0.75), 0.65);
    col = mix(col, town, city);
    col = mix(col, stone, max(bare, smoothstep(1.75, 1.95, vInfo.z) * (0.35 + 0.6 * smoothstep(0.42, 0.58, fbm(P * 0.11 + 40.0)))));
    // streets: beaten earth and gravel
    col = mix(col, vec3(0.62, 0.525, 0.39) * (0.88 + 0.22 * n2) * mix(1.0, 0.84 + 0.2 * g1 + 0.12 * g2, close_), (1.0 - smoothstep(-0.6, 1.6, vInfo.y)) * 0.85 * (1.0 - smoothstep(0.35, 0.6, steep)));
    col = mix(col, vec3(0.74, 0.68, 0.53), smoothstep(2.6, 0.7, hgt) * step(2000.0, r));
    diffuseColor.rgb = col * 0.86;`,
  fragmentNormal: /* glsl */ `
    { float rk = smoothstep(0.08, 0.3, steep) * mid;
      float h = (n2 * 0.18 + n3 * 0.02 * near) * mid + close_ * (g1 * 0.012 + g2 * 0.004) + peb * 0.006 + rk * (ck * 1.1 + beds * 0.8 - crack * 0.12) + (0.2 + rk) * near * ck2 * 0.16;
      vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
      vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1);
      normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }`,
})

let tilesOnce
export const landTiles = () => (tilesOnce ||= landGeometries()) // both eras share the ground
export function Land() {
  const tiles = useMemo(landTiles, [])
  const mat = useMemo(() => landMaterial(), [])
  // only the steep middle (the Acropolis) throws a shadow worth drawing
  return <group>{tiles.map((g, i) => <mesh key={i} geometry={g} material={mat} receiveShadow castShadow={g.boundingSphere.radius < 900 && g.boundingBox.max.y - g.boundingBox.min.y > 38} />)}</group>
}
