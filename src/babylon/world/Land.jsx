// The river plain: earth, fields, gardens, the Euphrates, moats and canals.
// One flat sheet of water lies at river level; the land is cut away above it.
import { useMemo } from 'react'
import * as THREE from 'three'
import { NOISE_GLSL, SKY_GLSL, atmos } from '../../design/glsl'
import { patchStandard } from '../../design/patch'
import { heightAt, riverEdge, riverNowEdge, roadNowEdge, LITE, WATER_Y, CITY, PRECINCT, canalEdge, moatEdge, streetEdge, clamp, sunk } from './plan'

// Grid lines: close together over the city, further apart towards the horizon.
function lines(from, to, fine, end) {
  const out = []
  for (let v = from; v <= to; v += fine) out.push(v)
  let a = from, b = out[out.length - 1], s = fine
  while (a > -end || b < end) {
    s *= LITE ? 1.13 : 1.085
    a -= s; b += s
    if (a > -end * 1.4) out.push(a)
    if (b < end * 1.4) out.push(b)
  }
  return out.sort((x, y) => x - y)
}

export function landGeometries(height = heightAt, now = false) {
  const step = LITE ? 20 : 13
  const xs = lines(-1420, 1540, step, 15000), zs = lines(-1500, 1240, step, 15000)
  const nx = xs.length, nz = zs.length
  const pos = new Float32Array(nx * nz * 3), info = new Float32Array(nx * nz * 3)
  let p = 0
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j]
    pos[p] = x; pos[p + 1] = height(x, z) - (now ? 0 : sunk(x, z)); pos[p + 2] = z
    // how near is water, how near a street: read by the shader
    const w = now ? riverNowEdge(x, z) : Math.min(riverEdge(x, z), canalEdge(x, z), moatEdge(x, z))
    info[p] = clamp(w, -60, 240); info[p + 1] = now ? clamp(roadNowEdge(x, z), -5, 60) : clamp(streetEdge(x, z), -5, 60)
    info[p + 2] = now ? -200 : clamp(-Math.max(CITY.x0 - x, x - CITY.x1, CITY.z0 - z, z - CITY.z1), -200, 60)
    p += 3
  }
  // normals from the height field, then tiles so off-screen land is skipped
  const g = new THREE.BufferGeometry()
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6)
  let k = 0
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1
    idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('aInfo', new THREE.BufferAttribute(info, 3))
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  g.computeVertexNormals()
  const T = LITE ? 3 : 5, out = []
  for (let tj = 0; tj < T; tj++) for (let ti = 0; ti < T; ti++) {
    const i0 = Math.floor((ti * (nx - 1)) / T), i1 = Math.floor(((ti + 1) * (nx - 1)) / T), j0 = Math.floor((tj * (nz - 1)) / T), j1 = Math.floor(((tj + 1) * (nz - 1)) / T)
    const ii = []
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1
      ii.push(a, c, b, b, c, d)
    }
    const t = new THREE.BufferGeometry()
    t.setAttribute('position', g.attributes.position); t.setAttribute('normal', g.attributes.normal); t.setAttribute('aInfo', g.attributes.aInfo)
    t.setIndex(ii)
    const box = new THREE.Box3()
    const v = new THREE.Vector3()
    for (const q of ii) box.expandByPoint(v.fromArray(pos, q * 3))
    t.boundingBox = box
    t.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
    out.push(t)
  }
  return out
}

export const landMaterial = (now = false) => patchStandard(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), {
  vertexPars: 'attribute vec3 aInfo; varying vec3 vInfo;',
  vertexMain: 'vInfo = aInfo;',
  uniforms: { uPre: { value: new THREE.Vector4(PRECINCT.x0, PRECINCT.z0, PRECINCT.x1, PRECINCT.z1) }, uNow: { value: now ? 1 : 0 } },
  fragmentPars: `varying vec3 vInfo; uniform vec4 uPre; uniform float uNow;\n${NOISE_GLSL}
    float lineGrid(float v, float w, float fw){ float f = abs(fract(v) - 0.5); return 1.0 - smoothstep(w - fw, w + fw, 0.5 - f); }`,
  fragmentColor: /* glsl */ `
    vec2 P = vWPos.xz;
    float r = length(P), fw = max(fwidth(P.x), fwidth(P.y));
    float n1 = fbm(P * 0.013), n2 = fbm(P * 0.12), n3 = vnoise(P * 1.9);
    float near = 1.0 - smoothstep(0.05, 0.5, fw), mid = 1.0 - smoothstep(0.6, 5.0, fw);
    // trodden city earth
    vec3 dirt = mix(vec3(0.40, 0.285, 0.175), vec3(0.52, 0.385, 0.245), n1);
    dirt *= 0.86 + 0.26 * n2;
    dirt *= mix(1.0, 0.86 + 0.24 * n3, near);
    dirt = mix(dirt, vec3(0.30, 0.21, 0.13), 0.35 * smoothstep(0.62, 0.72, fbm(P * 0.35 + 9.0)) * mid);
    // up close: grit, straw and trodden prints
    float close_ = 1.0 - smoothstep(0.01, 0.09, fw);
    float f1 = 1.0 - smoothstep(0.12, 0.45, fw * 13.0), f2 = 1.0 - smoothstep(0.12, 0.45, fw * 40.0), f3 = 1.0 - smoothstep(0.1, 0.35, fw * 24.0);
    float g1 = mix(0.5, vnoise(P * 13.0), f1), g2 = mix(0.5, vnoise(P * 40.0 + 7.0), f2), g3 = f3 * vnoise(P * vec2(24.0, 5.0) + n2 * 6.0);
    dirt *= mix(1.0, 0.80 + 0.26 * g1 + 0.16 * g2, close_);
    dirt = mix(dirt, vec3(0.62, 0.50, 0.32), close_ * 0.5 * smoothstep(0.78, 0.86, g3));
    dirt = mix(dirt, dirt * 0.62, f2 * 0.7 * smoothstep(0.80, 0.90, g2 * 0.6 + g1 * 0.45));
    // pebbles, sherds and droppings, one to a cell
    vec2 pc = P * 5.2, pi = floor(pc); float pr = hash21(pi + 5.0);
    vec2 po = fract(pc) - 0.5 - 0.5 * (vec2(hash21(pi + 1.0), hash21(pi + 2.0)) - 0.5);
    float peb = step(0.5, pr) * (1.0 - smoothstep(0.02 + 0.10 * pr * pr * pr, 0.05 + 0.14 * pr * pr * pr, length(po * vec2(1.0, 0.7 + 0.7 * hash21(pi + 8.0))) + 0.09 * (vnoise(P * 31.0) - 0.5))) * (1.0 - smoothstep(0.10, 0.34, fw * 5.2));
    vec3 pebC = mix(vec3(0.28, 0.20, 0.13), hash21(pi + 11.0) > 0.7 ? vec3(0.55, 0.27, 0.15) : vec3(0.62, 0.53, 0.40), step(0.3, hash21(pi + 13.0)));
    // soft footprints and hoof marks
    float prints = smoothstep(0.55, 0.80, vnoise(P * 3.4 + 40.0)) * (1.0 - smoothstep(0.1, 0.4, fw * 3.4));
    dirt *= 1.0 - 0.16 * prints; dirt = mix(dirt, pebC, 0.7 * peb);
    // farmland: long plots running down from the canals, each with its own crop.
    // Early summer: barley is stubble, the date gardens and sesame are green.
    vec2 warp = P + 60.0 * (vec2(vnoise(P * 0.0021), vnoise(P * 0.0021 + 7.0)) - 0.5);
    float a = floor(hash21(floor(warp / 760.0)) * 3.0) * 0.42 - 0.35;
    vec2 F = mat2(cos(a), -sin(a), sin(a), cos(a)) * warp;
    vec2 cell = F / vec2(46.0, 270.0); cell.y += floor(cell.x) * 0.37;
    float crop = hash21(floor(cell) + 3.0), tone = hash21(floor(cell) + 19.0);
    vec3 stubble = mix(vec3(0.50, 0.385, 0.20), vec3(0.58, 0.46, 0.26), tone);
    vec3 green = mix(vec3(0.20, 0.225, 0.095), vec3(0.30, 0.31, 0.14), tone);
    vec3 fallow = mix(vec3(0.38, 0.28, 0.17), vec3(0.47, 0.355, 0.22), tone);
    vec3 field = crop < 0.44 ? stubble : crop < 0.72 ? green : fallow;
    float furrow = 0.5 + 0.5 * sin(F.x * 3.4);
    field *= mix(1.0, 0.82 + 0.26 * furrow, mid * (1.0 - smoothstep(0.35, 1.0, fw)));
    field *= 0.84 + 0.30 * fbm(P * 0.05);
    field *= mix(1.0, 0.70 + 0.34 * g1 + 0.24 * g2, close_); field = mix(field, field * vec3(1.25, 1.18, 0.95), close_ * 0.6 * smoothstep(0.7, 0.84, g3));
    // dykes with a ditch between the plots
    vec2 fc = fract(cell); vec2 e = min(fc, 1.0 - fc) * vec2(46.0, 270.0);
    float ed = min(e.x, e.y);
    float dyke = 1.0 - smoothstep(1.2, 2.4 + fw, ed);
    field = mix(field, vec3(0.24, 0.245, 0.10), dyke * 0.75);
    float open = smoothstep(0.42, 0.62, fbm(P * 0.0013 + 3.0));
    vec3 steppe = mix(vec3(0.52, 0.41, 0.26), vec3(0.44, 0.385, 0.225), n1);
    field = mix(field, steppe, open * 0.55 * smoothstep(1500.0, 3200.0, r));
    field = mix(field, steppe * 1.02, smoothstep(6000.0, 11000.0, r));
    if (uNow > 0.5) {
      // today: bare, salty mounds with camel thorn; gardens only near the river
      float scrub = smoothstep(0.56, 0.72, fbm(P * 0.16 + 3.0)) * (0.5 + 0.5 * n3);
      vec3 mnd = mix(vec3(0.45, 0.35, 0.225), vec3(0.56, 0.45, 0.30), n1); mnd = mix(mnd, vec3(0.74, 0.70, 0.62), 0.5 * smoothstep(0.62, 0.8, fbm(P * 0.03 + 11.0)) * (1.0 - smoothstep(2.0, 7.0, vWPos.y)));
      mnd = mix(mnd, vec3(0.27, 0.275, 0.14), scrub * 0.8); mnd *= 0.86 + 0.24 * n2; mnd *= mix(1.0, 0.82 + 0.3 * vnoise(P * 9.0), near);
      field = mix(field, mnd, smoothstep(330.0, 470.0, vInfo.x + 120.0 * (n1 - 0.5)) * 0.0 + (P.x > -260.0 ? smoothstep(-260.0, -150.0, P.x + 90.0 * (n1 - 0.5)) : 0.0) * (1.0 - smoothstep(3300.0, 4200.0, r)));
    }
    // inside or outside the inner walls
    float city = smoothstep(-34.0, -6.0, vInfo.z);
    float skirts = smoothstep(-200.0, -40.0, vInfo.z);
    // bare trodden ground round the citadel and beside the roads
    vec2 cq = abs(P - vec2(300.0, -870.0)) - vec2(380.0, 140.0);
    float worn = 1.0 - smoothstep(0.0, 130.0, max(cq.x, cq.y) + 70.0 * (n1 - 0.5));
    worn = max(worn, 0.85 * (1.0 - smoothstep(2.0, 26.0, vInfo.y + 16.0 * (n2 - 0.5))));
    if (uNow > 0.5) worn = 0.0;
    vec3 col = mix(mix(field, dirt, max(skirts * 0.6, worn * 0.92)), dirt, city);
    // green and dark near water, wet mud at the edge
    float wd = vInfo.x;
    float bank = (1.0 - smoothstep(8.0, 70.0, wd + 26.0 * (n1 - 0.5))) * (1.0 - city * 0.55);
    vec3 lush = mix(vec3(0.15, 0.19, 0.065), vec3(0.27, 0.29, 0.12), n2);
    col = mix(col, lush, bank * 0.75 * smoothstep(0.25, 0.6, n2 + 0.2));
    col = mix(col, vec3(0.185, 0.135, 0.085), smoothstep(${(WATER_Y + 1.9).toFixed(1)}, ${(WATER_Y + 0.2).toFixed(1)}, vWPos.y));
    // streets are paler and beaten flat; the ziggurat court is paved with brick
    col = mix(col, vec3(0.565, 0.43, 0.285) * (0.9 + 0.2 * n2), (1.0 - smoothstep(-0.5, 2.5, vInfo.y)) * 0.75);
    if (uNow < 0.5 && P.x > uPre.x && P.x < uPre.z && P.y > uPre.y && P.y < uPre.w) {
      vec2 b = P / 0.5; float row = floor(b.y); b.x += 0.5 * mod(row, 2.0);
      vec2 f = fract(b); float j = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
      float id = hash21(floor(b));
      col = vec3(0.50, 0.375, 0.245) * (0.86 + 0.26 * n1 + 0.10 * n2) * mix(1.0, (0.88 + 0.22 * id) * (0.72 + 0.28 * smoothstep(0.02, 0.07, j)), near);
      // the paved way from the east gate to the foot of the great stair, dust drifts, worn tracks
      vec2 A = vec2(327.0, -6.0), B = vec2(16.0, 126.0), ab = B - A; float tw = clamp(dot(P - A, ab) / dot(ab, ab), 0.0, 1.0);
      float dW = length(P - (A + ab * tw)), dS = max(abs(P.x) - 9.0, 0.0) + max(abs(P.y - 160.0) - 74.0, 0.0);
      float way = 1.0 - smoothstep(6.6, 6.6 + 0.3 + fw, min(dW, dS)), rim = (1.0 - smoothstep(7.4, 7.4 + 0.3 + fw, min(dW, dS))) - way;
      col = mix(col, vec3(0.62, 0.52, 0.385) * (0.88 + 0.2 * n2) * mix(1.0, (0.92 + 0.14 * id) * (0.78 + 0.22 * smoothstep(0.02, 0.07, j)), near), way * 0.85);
      col = mix(col, vec3(0.36, 0.20, 0.13), rim * 0.7);
      col = mix(col, vec3(0.57, 0.44, 0.30), 0.55 * smoothstep(0.50, 0.72, fbm(P * 0.045 + 17.0)) * (1.0 - 0.6 * way));
      col *= 1.0 - 0.10 * smoothstep(0.45, 0.62, fbm(P * vec2(0.02, 0.06) + 5.0));
    }
    diffuseColor.rgb = col;`,
  fragmentNormal: /* glsl */ `
    { float h = (n2 * 0.22 + n3 * 0.02 * near) * mid + close_ * (g1 * 0.012 + g2 * 0.004) + peb * 0.006 - prints * 0.003;
      vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
      vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1);
      normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }`,
})

// Water: silty green-brown, with the sky and the low sun in it and a slow drift
// downstream. Edges fade over the bank, so there is no hard line.
export function waterMaterial() {
  const m = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uDeep: { value: new THREE.Color('#3C4A34') }, uSilt: { value: new THREE.Color('#7C6E4A') } }]),
    vertexShader: /* glsl */ `
#include <fog_pars_vertex>
varying vec3 vW;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
  vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,
    fragmentShader: /* glsl */ `
#include <common>
#include <fog_pars_fragment>
${NOISE_GLSL}
${SKY_GLSL}
uniform vec3 uDeep, uSilt;
uniform float uTime;
varying vec3 vW;
float wave(vec2 p, float t){
  return vnoise(p * vec2(0.55, 0.21) + vec2(0.0, -t * 0.42)) * 0.55 + vnoise(p * vec2(1.7, 0.8) + vec2(t * 0.2, -t * 0.9)) * 0.28 + vnoise(p * vec2(4.6, 2.9) + vec2(-t * 0.5, -t * 1.5)) * 0.12;
}
void main(){
  vec2 P = vW.xz;
  vec3 V = normalize(cameraPosition - vW);
  float dist = length(cameraPosition - vW);
  float e = 0.06 + dist * 0.0016;
  float amp = 0.42 * exp(-dist * 0.0016) + 0.035;
  float h0 = wave(P, uTime), hx = wave(P + vec2(e, 0.0), uTime), hz = wave(P + vec2(0.0, e), uTime);
  // gusts roughen some reaches and leave others like glass
  float gust = smoothstep(0.32, 0.7, fbm(P * 0.006 + vec2(uTime * 0.006, 0.0)));
  vec3 n = normalize(vec3(-(hx - h0) / e * amp * (0.35 + 0.8 * gust), 1.0, -(hz - h0) / e * amp * (0.35 + 0.8 * gust)));
  float fres = 0.03 + 0.97 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
  vec3 R = reflect(-V, n); R.y = abs(R.y) + 0.02;
  float silt = fbm(P * vec2(0.02, 0.006) + 4.0);
  vec3 body = mix(uDeep, uSilt, 0.25 + 0.6 * silt) * (0.55 + 0.35 * max(uSunDir.y, 0.0));
  vec3 col = mix(body, skyColor(R) * 0.92, fres * (0.94 - 0.18 * gust));
  float s = max(dot(normalize(R), uSunDir), 0.0);
  col += uSunColor * (pow(s, 420.0) * 3.2 + pow(s, 48.0) * 0.16);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`,
  })
  Object.assign(m.uniforms, { uSunDir: atmos.uSunDir, uSunColor: atmos.uSunColor, uHorizon: atmos.uHorizon, uZenith: atmos.uZenith, uGlow: atmos.uGlow, uTime: atmos.uTime })
  return m
}

export function Land() {
  const tiles = useMemo(() => landGeometries(), [])
  const mat = useMemo(() => landMaterial(), [])
  return <group>{tiles.map((g, i) => <mesh key={i} geometry={g} material={mat} receiveShadow />)}</group>
}
