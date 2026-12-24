// Athens' building materials. Patterns are computed from the position in the
// city, in metres, and from the way a surface faces, so blocks and tiles run
// true on buildings that stand at any angle, stay sharp up close, and need no
// texture downloads. Only the frieze is a picture (tools/athens/frieze.py).
import * as THREE from 'three'
import { NOISE_GLSL, atmos } from '../../design/glsl'
import { patchStandard } from '../../design/patch'
import friezeColor from '../img/frieze-color.webp'
import paintingsUrl from '../img/paintings.webp'
import friezeNormal from '../img/frieze-normal.webp'

export const COMMON = /* glsl */ `
varying vec3 vN; varying float vRot;
${NOISE_GLSL}
// x along the surface, y up it (or down the slope of a roof)
vec2 wallUv(){
  vec3 n = normalize(vN); float a = abs(n.y);
  if (a > 0.975) { float c = cos(vRot), s = sin(vRot); return mat2(c, -s, s, c) * vWPos.xz; }
  vec2 d = normalize(n.xz);
  float u = dot(vWPos.xz, vec2(-d.y, d.x));
  return a < 0.3 ? vec2(u, vWPos.y) : vec2(u, dot(vWPos.xz, d) / max(a, 0.25));
}
vec3 bumpN(vec3 n, float h){
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  float hx = dFdx(h), hy = dFdy(h);
  vec3 r1 = cross(dy, n), r2 = cross(n, dx);
  float det = dot(dx, r1);
  vec3 g = sign(det) * (hx * r1 + hy * r2);
  return normalize(abs(det) * n - g);
}
// blocks: x = distance to the joint, yz = cell
vec3 bricks(vec2 q, vec2 size){
  vec2 b = q / size; float row = floor(b.y); b.x += 0.5 * mod(row, 2.0);
  vec2 c = floor(b), f = fract(b) * size;
  float e = min(min(f.x, size.x - f.x), min(f.y, size.y - f.y));
  return vec3(e, c);
}
`
const VN = { vertexPars: 'attribute float aRot; varying vec3 vN; varying float vRot;', vertexMain: `vN = normal; vRot = aRot;
#ifdef USE_INSTANCING
  vN = mat3(instanceMatrix) * normal;
#endif
vN = normalize(mat3(modelMatrix) * vN);
` }

export function surface(params, { color = '', normal = '', rough = '', pars = '', uniforms = {}, vertexPars = '', vertexMain = '' }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...params })
  patchStandard(m, { vertexPars: VN.vertexPars + vertexPars, vertexMain: VN.vertexMain + vertexMain, uniforms, fragmentPars: COMMON + pars, fragmentColor: color, fragmentNormal: normal })
  const base = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => {
    base(s, r)
    if (rough) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
  }
  return m
}
const FW = 'vec2 q = wallUv(); float fw = max(fwidth(q.x), fwidth(q.y)); bool flr = abs(normalize(vN).y) > 0.975; float nr = 1.0 - smoothstep(0.004, 0.03, fw), md = 1.0 - smoothstep(0.03, 0.22, fw), fa = 1.0 - smoothstep(0.2, 1.4, fw);'

// Pentelic marble, new: warm white, a breath of grey-green veins, fine crystal
// glitter, blocks so tightly set that the joint is a hair. JOINT = [length, height].
const marbleOf = (len, high, o = {}) => surface({ roughness: 0.62, ...o.params }, {
  color: /* glsl */ `${FW}
vec3 bk = bricks(q + vec2(0.0, ${(o.y0 || 0).toFixed(3)}), flr ? vec2(1.3, 1.3) : vec2(${len.toFixed(3)}, ${high.toFixed(3)}));
float id = hash21(bk.yz + 7.0);
float jn = (1.0 - smoothstep(0.0015, 0.0065, bk.x)) * nr;
float jm = (1.0 - smoothstep(0.004, 0.02 + fw, bk.x)) * (1.0 - nr) * md;
float cloud = fbm(q * 0.55 + id * 7.0), vein = fbm(vec2(q.x * 0.7 + q.y * 1.9, q.y * 0.8 - q.x * 0.5) + id * 13.0);
float v2 = 1.0 - smoothstep(0.0, 0.05, abs(vein - 0.5));
diffuseColor.rgb *= 0.95 + 0.09 * cloud;
diffuseColor.rgb *= mix(1.0, 0.965 + 0.055 * id, md);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.86, 0.89, 0.86), 0.55 * v2 * md);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.03, 0.98, 0.90), 0.8 * smoothstep(0.45, 0.75, fbm(q * 0.21 + 3.0)));
diffuseColor.rgb *= 1.0 - 0.30 * jn - 0.075 * jm;
${flr_dust()}
float glit = vnoise(q * 210.0) * nr;`,
  normal: 'normal = bumpN(normal, nr * (-0.0022 * jn + 0.0004 * id + 0.0005 * vnoise(q * 55.0)) + md * 0.004 * cloud);',
  rough: 'roughnessFactor = clamp(roughnessFactor - 0.12 * glit + 0.18 * cloud, 0.3, 1.0);',
})
function flr_dust() { return 'if (flr) { float dst = smoothstep(0.35, 0.75, fbm(q * 0.33 + 2.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.58, 0.46), 0.30 * dst); diffuseColor.rgb *= 0.95 + 0.08 * vnoise(q * 7.0); }' }
export const marble = marbleOf(1.22, 0.522)
export const marbleBig = marbleOf(4.296, 1.35)
// columns: drums about a metre high, no upright joints
export const shaft = surface({ roughness: 0.62 }, {
  color: /* glsl */ `
float y_ = vWPos.y; float fw = fwidth(y_); float nr = 1.0 - smoothstep(0.004, 0.03, fw), md = 1.0 - smoothstep(0.03, 0.22, fw);
float dr = fract(y_ / 0.96 + 0.31); float jn = 1.0 - smoothstep(0.0018, 0.007, min(dr, 1.0 - dr) * 0.96);
vec2 q = vec2(vWPos.x + vWPos.z, y_); float id = hash21(vec2(floor(y_ / 0.96 + 0.31), floor(vWPos.x * 0.4) + 3.0));
float cloud = fbm(vec2(q.x * 1.2, q.y * 0.5) + id * 9.0), vein = fbm(vec2(q.x * 0.9 + q.y * 1.6, q.y * 0.7) + id * 5.0), v2 = 1.0 - smoothstep(0.0, 0.05, abs(vein - 0.5));
diffuseColor.rgb *= (0.955 + 0.08 * cloud) * mix(1.0, 0.965 + 0.06 * id, md);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.87, 0.90, 0.87), 0.45 * v2 * md);
diffuseColor.rgb *= 1.0 - 0.34 * jn * nr - 0.1 * (1.0 - nr) * md * (1.0 - smoothstep(0.0, 0.03, min(dr, 1.0 - dr) * 0.96));`,
  normal: 'normal = bumpN(normal, -0.0018 * jn * nr);',
})
// Poros and other limestones: yellow-grey, pitted, visible joints.
export const lime = surface({ roughness: 0.95 }, {
  color: /* glsl */ `${FW}
vec3 bk = bricks(q, flr ? vec2(1.1, 0.7) : vec2(1.25, 0.47));
float id = hash21(bk.yz + 7.0), jn = 1.0 - smoothstep(0.004, 0.016 + fw * 0.6, bk.x);
float big = fbm(q * 0.17 + 5.0), pit = vnoise(q * 17.0) * 0.6 + vnoise(q * 41.0) * 0.4;
diffuseColor.rgb *= (0.78 + 0.38 * big) * mix(1.0, 0.84 + 0.30 * id, md);
if (!flr) { float cs = vnoise(vec2(q.x * 0.09, q.y * 0.9)), pt = fbm(q * vec2(0.05, 0.22) + 8.0); diffuseColor.rgb *= (0.90 + 0.18 * cs) * (0.80 + 0.40 * pt); }
diffuseColor.rgb *= mix(1.0, 0.86 + 0.24 * pit, nr);
diffuseColor.rgb *= 1.0 - 0.45 * jn * md;
float drip = vnoise(vec2(q.x * 2.1, q.y * 0.14)) * vnoise(vec2(q.x * 0.55 + 9.0, 3.0));
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.66, 0.62, 0.56), flr ? 0.0 : 0.6 * md * smoothstep(0.32, 0.62, drip));
if (flr) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.47, 0.35), 0.45 * smoothstep(0.35, 0.7, fbm(q * 0.33 + 2.0)));`,
  normal: 'normal = bumpN(normal, nr * (0.0035 * pit) + md * (-0.010 * jn + 0.007 * id));',
})
// Lime plaster over mudbrick: town houses. Rubble or stone socle at the foot is
// given by its own shapes. Where plaster has fallen, bricks of 45 x 10 cm show.
export const plaster = surface({ roughness: 0.96 }, {
  // the stone footing of town houses is marked by its vertex colour (see City.jsx)
  vertexPars: 'varying float vSt;', vertexMain: 'vSt = 1.0 - step(0.012, abs(color.r - 0.62));', pars: 'varying float vSt;',
  color: /* glsl */ `${FW}
float hand = fbm(q * vec2(0.9, 1.5)), big = fbm(q * 0.16 + 3.0);
diffuseColor.rgb *= 0.86 + 0.24 * big;
diffuseColor.rgb *= mix(1.0, 0.91 + 0.17 * hand, md);
float drip = vnoise(vec2(q.x * 2.2, q.y * 0.12)) * vnoise(vec2(q.x * 0.6 + 9.0, 3.0));
if (!flr) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.76, 0.67, 0.56), 0.75 * md * smoothstep(0.3, 0.66, drip));
float bare = flr ? 0.0 : smoothstep(0.62, 0.66, fbm(q * 0.5 + 31.0)) * smoothstep(0.42, 0.55, big);
vec3 mb = bricks(q, vec2(0.45, 0.11)); float mj = 1.0 - smoothstep(0.004, 0.018, mb.x);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.30, 0.195) * (0.8 + 0.3 * hash21(mb.yz)) * (1.0 - 0.35 * mj * nr), bare * fa);
diffuseColor.rgb *= mix(1.0, 0.94 + 0.12 * vnoise(q * 34.0), nr);
vec2 rq = q + 0.10 * (vec2(vnoise(q * 2.3), vnoise(q * 2.3 + 9.0)) - 0.5); vec3 rb = bricks(rq, vec2(0.52, 0.255)); float rj = 1.0 - smoothstep(0.008, 0.035 + fw, rb.x), rid = hash21(rb.yz + 4.0);
vec3 rub = mix(vec3(0.36, 0.305, 0.225), vec3(0.54, 0.475, 0.37), rid) * (0.78 + 0.4 * vnoise(q * 9.0)) * (1.0 - 0.5 * rj);
if (flr) rub = vec3(0.46, 0.38, 0.27) * (0.8 + 0.3 * hand);
diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.44, 0.385, 0.295), rub, md), vSt);`,
  normal: 'normal = bumpN(normal, hand * 0.02 * md + vnoise(q * 25.0) * 0.0018 * nr - bare * nr * (0.008 + 0.01 * mj) * (1.0 - vSt) + vSt * md * (0.010 * rid - 0.014 * rj));',
})
// Roof tiles: rows of pans with cover tiles over the joints, laid down the slope.
const tilesOf = (w, l, o = {}) => surface({ roughness: o.rough ?? 0.92 }, {
  color: /* glsl */ `${FW}
vec2 tc = vec2(q.x / ${w.toFixed(3)}, q.y / ${l.toFixed(3)}); vec2 ti = floor(tc), tf = fract(tc);
float id = hash21(ti + 3.0), cov = 1.0 - smoothstep(0.10, 0.17, abs(tf.x - 0.5)), lap = 1.0 - smoothstep(0.0, 0.10, tf.y);
float vis = 1.0 - smoothstep(0.10, 0.42, fw), old = fbm(q * 0.23 + 4.0);
diffuseColor.rgb *= mix(1.0, 0.74 + 0.46 * id, vis * ${(o.vary ?? 1).toFixed(2)}) * (0.84 + 0.28 * old);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.74, 0.66), ${(o.moss ?? 0.5).toFixed(2)} * smoothstep(0.5, 0.75, old));
if (normalize(vN).y < -0.05) vis = 0.0;
float edge = smoothstep(0.17, 0.12, abs(tf.x - 0.5)) - smoothstep(0.12, 0.05, abs(tf.x - 0.5));
diffuseColor.rgb *= mix(0.93, 1.0 - 0.38 * edge - 0.30 * lap + 0.05 * cov, vis);`,
  normal: 'normal = bumpN(normal, vis * (0.055 * sqrt(max(0.0, cov * (1.0 - pow(abs(tf.x - 0.5) * 6.0, 2.0)))) + 0.018 * tf.y));',
})
export const tiles = tilesOf(0.46, 0.80)
export const marbleTiles = tilesOf(0.70, 1.05, { rough: 0.6, vary: 0.3, moss: 0.1 })

export const wood = surface({ roughness: 0.85 }, {
  color: `vec3 wp = vWPos * vec3(9.0, 1.4, 9.0); float g = vnoise(wp.xy + wp.zz) * 0.6 + vnoise(wp.zy * 2.0) * 0.4; diffuseColor.rgb *= 0.72 + 0.5 * g;`,
})
// Paint on marble: Egyptian blue, red ochre, gilding by the vertex colour.
export const paint = surface({ roughness: 0.72 }, {
  color: `${FW} diffuseColor.rgb *= 0.90 + 0.16 * fbm(q * 2.3); diffuseColor.rgb *= mix(1.0, 0.95 + 0.09 * vnoise(q * 60.0), nr);`,
})
export const rock = surface({ roughness: 1 }, {
  color: /* glsl */ `${FW} float r1 = fbm(vWPos.xy * 0.6 + vWPos.z * 0.37), r2 = fbm(vWPos.zy * 1.7 + vWPos.x * 0.8), crack = 1.0 - smoothstep(0.0, 0.03 + fw * 0.4, abs(fbm(vWPos.xz * 0.5 + vWPos.y * 0.7) - 0.5));
diffuseColor.rgb *= (0.72 + 0.5 * r1) * (0.84 + 0.3 * r2) * (1.0 - 0.3 * crack * md);`,
  normal: 'normal = bumpN(normal, r1 * 0.16 * fa + r2 * 0.05 * md - crack * 0.02 * md);',
})
// Coffered ceilings: square panels with a stepped frame, blue with a gold star.
const cofferOf = (size, frame, field, star) => surface({ roughness: 0.75 }, {
  color: /* glsl */ `${FW}
vec2 cf = abs(fract(q / ${size.toFixed(2)}) - 0.5) * 2.0; float cd = max(cf.x, cf.y);
float s1 = smoothstep(0.80, 0.78, cd), s2 = smoothstep(0.64, 0.62, cd);
vec2 sp = (fract(q / ${size.toFixed(2)}) - 0.5) * 2.0; float an = atan(sp.y, sp.x), st = smoothstep(0.03, 0.0, length(sp) - 0.34 * (0.62 + 0.38 * cos(an * 8.0)));
vec3 fr = vec3(${frame}); fr = mix(fr, vec3(0.42, 0.12, 0.09), s1 * (1.0 - s2) * 0.55);
diffuseColor.rgb = mix(mix(fr, vec3(${field}), s2), vec3(${star}), st * s2) * (0.88 + 0.2 * fbm(q * 0.7)); diffuseColor.rgb *= 1.0 - 0.35 * s1 * (1.0 - s2);`,
  normal: 'normal = bumpN(normal, md * (0.05 * s1 + 0.05 * s2));',
})
export const coffer = cofferOf(1.18, '0.80, 0.75, 0.66', '0.075, 0.155, 0.36', '0.86, 0.62, 0.22')
export const cofferWood = cofferOf(1.55, '0.36, 0.22, 0.12', '0.075, 0.13, 0.29', '0.86, 0.62, 0.22')
// Dark blue-grey limestone of Eleusis
export const eleusis = surface({ roughness: 0.6 }, { color: `${FW} vec3 bk = bricks(q, vec2(1.8, 1.17)); float jn = 1.0 - smoothstep(0.002, 0.008 + fw * 0.6, bk.x); diffuseColor.rgb *= (0.85 + 0.3 * fbm(q * 1.1)) * (1.0 - 0.4 * jn * md); diffuseColor.rgb += 0.10 * (1.0 - smoothstep(0.0, 0.03, abs(fbm(q * 1.6 + 5.0) - 0.5))) * nr;` })
export const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })
export const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
export const bronze = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.9 })
export const gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.30, metalness: 0.92, envMapIntensity: 1.5 })
export const MATS = { coffer, cofferWood, eleusis, marble, marbleBig, shaft, lime, plaster, tiles, marbleTiles, wood, paint, rock, cloth, plain, bronze, gold }

export const basin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0, envMapIntensity: 1.6 })
const loader = new THREE.TextureLoader()
const tex = (url, srgb) => { const t = loader.load(url); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t }
export const frieze = new THREE.MeshStandardMaterial({ map: tex(friezeColor, true), normalMap: tex(friezeNormal, false), normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.75 })

export const pictures = new THREE.MeshStandardMaterial({ map: tex(paintingsUrl, true), roughness: 0.85 })

export const swayCloth = (() => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = atmos.uTime
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float wv = sin(uTime * 1.7 + position.x * 0.9 + position.z * 1.1) + 0.5 * sin(uTime * 2.9 + position.z * 2.3);
      transformed.y += wv * 0.035; transformed.x += wv * 0.02;`)
  }
  return m
})()
// beaten earth of courts and yards
export const earth = surface({ roughness: 1 }, { color: `${FW} float e1 = fbm(q * 0.45), e2 = vnoise(q * 3.3), e3 = vnoise(q * 23.0), e4 = vnoise(q * 71.0); diffuseColor.rgb *= (0.78 + 0.36 * e1) * mix(1.0, 0.86 + 0.2 * e2, md) * mix(1.0, 0.82 + 0.22 * e3 + 0.14 * e4, nr + 0.6 * (1.0 - nr) * md);
vec2 pc = q * 4.4, pi_ = floor(pc); float pr = hash21(pi_ + 5.0); vec2 po = fract(pc) - 0.5 - 0.5 * (vec2(hash21(pi_ + 1.0), hash21(pi_ + 2.0)) - 0.5); float peb = step(0.62, pr) * (1.0 - smoothstep(0.05, 0.10 + 0.06 * pr, length(po) + 0.06 * (e3 - 0.5))) * md; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(0.72, 1.35, hash21(pi_ + 9.0)), peb * 0.8);`, normal: 'normal = bumpN(normal, md * (e2 * 0.012 + peb * 0.008) + nr * (e3 * 0.006 + e4 * 0.002));' })
const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
Object.assign(MATS, { sway: swayCloth, water: basin, glow, earth })
