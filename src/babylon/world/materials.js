// Babylon's building materials. Patterns are computed from the position in the
// city, in metres (bricks are 33 x 10 cm), so they stay sharp up close, fade
// out before they shimmer, and need no texture downloads. Only the relief
// animals and the painted ornament are pictures (tools/babylon/).
import * as THREE from 'three'
import { NOISE_GLSL, atmos } from '../../design/glsl'
import { patchStandard } from '../../design/patch'
import { WAY } from './plan'
import reliefColor from '../img/relief-color.webp'
import reliefNormal from '../img/relief-normal.webp'
import bandsUrl from '../img/bands.webp'
import throneUrl from '../img/throne.webp'

const COMMON = /* glsl */ `
varying vec3 vN;
${NOISE_GLSL}
vec2 wallUv(){ vec3 a = abs(vN); return a.y > 0.7 ? vWPos.xz : vec2(a.x > a.z ? vWPos.z : vWPos.x, vWPos.y); }
vec3 bumpN(vec3 n, float h){
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  float hx = dFdx(h), hy = dFdy(h);
  vec3 r1 = cross(dy, n), r2 = cross(n, dx);
  float det = dot(dx, r1);
  vec3 g = sign(det) * (hx * r1 + hy * r2);
  return normalize(abs(det) * n - g);
}
// bricks: x = distance to the joint (0..1), yz = cell
vec3 bricks(vec2 q, vec2 size){
  vec2 b = q / size; float row = floor(b.y); b.x += 0.5 * mod(row, 2.0);
  vec2 c = floor(b), f = fract(b) * size;
  float e = min(min(f.x, size.x - f.x), min(f.y, size.y - f.y));
  return vec3(e, c);
}
`
const VN = { vertexPars: 'varying vec3 vN;', vertexMain: `vN = normal;
#ifdef USE_INSTANCING
  vN = normalize(mat3(instanceMatrix) * normal);
#endif
#ifdef USE_BATCHING
  vN = normalize(mat3(batchingMatrix) * normal);
#endif
` }

function surface(params, { color = '', normal = '', rough = '', pars = '', uniforms = {} }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...params })
  patchStandard(m, { ...VN, uniforms, fragmentPars: COMMON + pars, fragmentColor: color, fragmentNormal: normal })
  const base = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => {
    base(s, r)
    if (rough) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
  }
  return m
}

// Mud plaster over mudbrick: smoothed by hand every year, streaked by winter
// rain, crumbling at the foot where the damp and salt get in.
const MUD_COLOR = /* glsl */ `
vec2 q = wallUv();
float mFw = max(fwidth(q.x), fwidth(q.y));
float mNear = 1.0 - smoothstep(0.02, 0.12, mFw), mMid = 1.0 - smoothstep(0.15, 0.9, mFw);
float mBig = fbm(q * 0.13 + vWPos.zx * 0.05), mHand = fbm(q * vec2(1.3, 2.1));
float wall = 1.0 - step(0.7, abs(vN.y));
diffuseColor.rgb *= 0.80 + 0.38 * mBig;
diffuseColor.rgb *= mix(1.0, 0.86 + 0.28 * mHand, mMid);
float streak = vnoise(vec2(q.x * 2.6, q.y * 0.16)) * vnoise(vec2(q.x * 0.7 + 9.0, 3.0));
diffuseColor.rgb *= 1.0 - 0.34 * wall * mMid * smoothstep(0.30, 0.62, streak);
// where the plaster has come away the bricks show
float bare = smoothstep(0.60, 0.68, fbm(q * 0.42 + 31.0)) * wall;
vec3 mb = bricks(q, vec2(0.36, 0.13));
float mJoint = 1.0 - smoothstep(0.004, 0.018, mb.x);
diffuseColor.rgb *= mix(1.0, (0.80 + 0.22 * hash21(mb.yz)) * (1.0 - 0.32 * mJoint), bare * mNear);
diffuseColor.rgb *= mix(1.0, 0.94 + 0.12 * vnoise(q * 34.0), mNear);
`
const MUD_NORMAL = /* glsl */ `
{ float h = mHand * 0.035 * mMid + vnoise(q * 21.0) * 0.0035 * mNear - bare * mNear * (0.010 + 0.012 * mJoint);
  normal = bumpN(normal, h); }
`
export const mud = surface({}, { color: MUD_COLOR, normal: MUD_NORMAL })
export const mudDouble = surface({ side: THREE.DoubleSide }, { color: MUD_COLOR, normal: MUD_NORMAL })

// Lime-washed plaster of temples and palace rooms: the same hand, finer.
export const plaster = surface({ roughness: 0.92 }, {
  color: /* glsl */ `
vec2 q = wallUv();
float mFw = max(fwidth(q.x), fwidth(q.y));
float mNear = 1.0 - smoothstep(0.02, 0.12, mFw), mMid = 1.0 - smoothstep(0.15, 0.9, mFw);
float mHand = fbm(q * vec2(0.9, 1.5));
diffuseColor.rgb *= 0.90 + 0.18 * fbm(q * 0.16);
diffuseColor.rgb *= mix(1.0, 0.92 + 0.16 * mHand, mMid);
float streak = vnoise(vec2(q.x * 2.2, q.y * 0.12)) * vnoise(vec2(q.x * 0.6 + 9.0, 3.0));
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.68, 0.55), 0.7 * mMid * smoothstep(0.34, 0.7, streak) * (1.0 - step(0.7, abs(vN.y))));`,
  normal: 'normal = bumpN(normal, mHand * 0.022 * mMid + vnoise(q * 25.0) * 0.002 * mNear);',
})

// Baked brick in bitumen: sharper bricks, dark joints.
export const baked = surface({ roughness: 0.9 }, {
  color: /* glsl */ `
vec2 q = wallUv();
float mFw = max(fwidth(q.x), fwidth(q.y));
bool flr = abs(vN.y) > 0.7; float mNear = flr ? 1.0 - smoothstep(0.015, 0.085, mFw) : 1.0 - smoothstep(0.012, 0.06, mFw), mMid = 1.0 - smoothstep(0.1, 0.7, mFw);
vec3 bk = bricks(q, flr ? vec2(0.33) : vec2(0.33, 0.10));
float id = hash21(bk.yz + 7.0);
float bJ = 1.0 - smoothstep(0.003, 0.011, bk.x);
float big = fbm(q * 0.11 + 5.0);
diffuseColor.rgb *= 0.80 + 0.36 * big;
diffuseColor.rgb *= mix(1.0, (0.78 + 0.40 * id) * mix(1.0, 0.45, bJ), mNear);
diffuseColor.rgb *= mix(1.0, 0.90 + 0.18 * vnoise(q * 1.7), mMid);
// bands of repair and the layers of reed matting every few courses
if (!flr) { float lay = vnoise(vec2(q.x * 0.09, q.y * 1.15)); diffuseColor.rgb *= mix(1.0, 0.84 + 0.30 * lay, 1.0 - smoothstep(0.4, 1.6, mFw)); float mat = abs(fract(q.y / 0.95) - 0.5) * 0.95; diffuseColor.rgb *= 1.0 - 0.26 * (1.0 - smoothstep(0.03, 0.10, mat)) * (1.0 - smoothstep(0.08, 0.35, mFw)); diffuseColor.rgb *= 1.0 - 0.22 * smoothstep(0.35, 0.65, vnoise(vec2(q.x * 1.3, q.y * 0.07)) * vnoise(vec2(q.x * 0.45 + 9.0, 3.0)) * 1.6) * mMid; }
float bWear = vnoise(q * 9.0);
// floors: polished by feet, dusty in the corners
if (flr) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.40, 0.28), 0.4 * smoothstep(0.35, 0.7, fbm(q * 0.33 + 2.0)) * (1.0 - smoothstep(0.1, 0.5, mFw)));`,
  normal: 'normal = bumpN(normal, mNear * (-0.008 * bJ + 0.004 * id + 0.003 * bWear));',
})

// Glazed brick. Every brick took the kiln a little differently: the blue runs
// from ink to turquoise, each face tilts a hair, and the glaze has crazed and
// chipped. It shines like old ceramic, not like plastic.
const GLAZE_COLOR = /* glsl */ `
vec2 q = wallUv();
float mFw = max(fwidth(q.x), fwidth(q.y));
float mNear = 1.0 - smoothstep(0.02, 0.10, mFw);
vec3 bk = bricks(q, vec2(0.33, 0.10));
float id = hash21(bk.yz + 3.0), id2 = hash21(bk.yz + 41.0);
float bJ = 1.0 - smoothstep(0.003, 0.0095, bk.x);
float gN = vnoise(q * 14.0), gB = vnoise(q * 1.4);
vec3 glazeVar = mix(vec3(1.0), (0.70 + 0.60 * id) * (1.0 + (id2 - 0.5) * vec3(-0.20, 0.30, 0.22)), mix(0.35, 1.0, mNear));
diffuseColor.rgb *= glazeVar * (0.84 + 0.30 * gB);
diffuseColor.rgb *= mix(1.0, 0.90 + 0.18 * gN, mNear);
float chip = smoothstep(0.80, 0.93, gN * 0.55 + gB * 0.55 + id2 * 0.08) * mNear;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.23, 0.12), chip * 0.55);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.046, 0.035), bJ * 0.75 * mNear);
`
const GLAZE_NORMAL = /* glsl */ `
{ vec2 tilt = (vec2(id, id2) - 0.5) * 0.10 * mNear;
  normal = bumpN(normal, mNear * (-0.007 * bJ + 0.0016 * gN + 0.0010 * vnoise(q * 60.0) - chip * 0.004));
  normal = normalize(normal + vec3(tilt, 0.0)); }
`
const GLAZE_ROUGH = 'roughnessFactor = clamp(roughnessFactor + 0.16 * (id - 0.5) + 0.5 * chip + 0.45 * bJ * mNear + 0.12 * gB, 0.18, 1.0);'
export const glaze = surface({ roughness: 0.38, envMapIntensity: 1.25 }, { color: GLAZE_COLOR, normal: GLAZE_NORMAL, rough: GLAZE_ROUGH })

const loader = new THREE.TextureLoader()
const tex = (url, srgb, repeat) => {
  const t = loader.load(url)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}
// The relief animals: colour, normals, and real thickness from the height grid.
export const relief = new THREE.MeshStandardMaterial({
  map: tex(reliefColor, true), normalMap: tex(reliefNormal, false), normalScale: new THREE.Vector2(1.25, 1.25), roughness: 0.42, envMapIntensity: 1.2,
})
// Painted ornament on glazed brick: the picture times the brick pattern.
const ornament = (url) => surface({ vertexColors: false, map: tex(url, true, true), roughness: 0.4, envMapIntensity: 1.1 }, { color: GLAZE_COLOR.replace('vec3 glazeVar', 'glazeAmt = 0.45; vec3 glazeVar').replace('mix(0.35, 1.0, mNear))', 'glazeAmt * mix(0.35, 1.0, mNear))'), pars: 'float glazeAmt = 1.0;', normal: GLAZE_NORMAL, rough: GLAZE_ROUGH })
export const bands = ornament(bandsUrl)
export const throne = ornament(throneUrl)

// Paving of the Processional Way: white limestone slabs of 1.05 m down the
// middle, red breccia of 0.66 m beside them, brick on bitumen to the walls.
export const paving = surface({ roughness: 0.85 }, {
  uniforms: { uWay: { value: WAY.x } },
  pars: 'uniform float uWay;',
  color: /* glsl */ `
vec2 q = vWPos.xz;
float mFw = max(fwidth(q.x), fwidth(q.y));
float mNear = 1.0 - smoothstep(0.03, 0.22, mFw);
float dx = abs(q.x - uWay);
vec2 sz = dx < 3.15 ? vec2(1.05) : dx < 5.13 ? vec2(0.66) : vec2(0.33);
vec3 bk = bricks(vec2(q.y, q.x - uWay), sz);
float id = hash21(bk.yz + 11.0);
float bJ = 1.0 - smoothstep(0.006, 0.022, bk.x);
float vein = vnoise(q * 5.0 + id * 40.0), gr = fbm(q * 0.5);
vec3 lime = mix(vec3(0.60, 0.51, 0.385), vec3(0.72, 0.63, 0.49), id);
vec3 brec = mix(vec3(0.40, 0.17, 0.11), vec3(0.58, 0.33, 0.24), smoothstep(0.35, 0.75, vein));
brec = mix(brec, vec3(0.60, 0.45, 0.35), 0.75 * smoothstep(0.66, 0.90, vnoise(q * 9.0 + id * 9.0) * 0.75 + 0.3 * vnoise(q * 27.0)));
vec3 brk = mix(vec3(0.44, 0.31, 0.19), vec3(0.55, 0.40, 0.25), id);
vec3 pv = dx < 3.15 ? lime * (0.92 + 0.14 * vein) : dx < 5.13 ? brec * (0.85 + 0.3 * id) : brk;
pv *= 1.0 - 0.5 * bJ * mNear;
// dust blown against the walls and trodden along the middle
float dust = clamp(smoothstep(6.0, 10.5, dx) * 0.75 + smoothstep(0.42, 0.75, gr) * 0.6, 0.0, 0.85);
pv = mix(pv, vec3(0.56, 0.43, 0.29), dust);
diffuseColor.rgb = pv * (0.9 + 0.2 * vnoise(q * 0.9));`,
  normal: 'normal = bumpN(normal, mNear * (-0.012 * bJ * (1.0 - dust) + 0.006 * id * (1.0 - dust) + 0.004 * vein));',
  rough: 'roughnessFactor = mix(dx < 5.13 ? 0.62 : 0.88, 1.0, dust);',
})

export const wood = surface({ roughness: 0.85 }, {
  color: `vec3 wp = vWPos * vec3(9.0, 1.4, 9.0); float g = vnoise(wp.xy + wp.zz) * 0.6 + vnoise(wp.zy * 2.0) * 0.4; diffuseColor.rgb *= 0.72 + 0.5 * g;`,
})
export const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })
export const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
export const gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.85 })
export const MATS = { mud, mudDouble, plaster, baked, glaze, wood, cloth, plain, gold, paving, relief }

// Cloth that moves: awnings and banners. The free edge is dark-to-light in the
// vertex colour's place, so sway grows with the height below y = uTop... kept simple:
// a travelling wave, strongest at instance ends.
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
