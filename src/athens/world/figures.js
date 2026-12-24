// How the sculpted people, animals and statues are painted and moved. Every
// vertex knows its role (cloth, skin, hair ...), its limb, and how deep it lies
// in a fold (see tools/athens/sculpt.py), so the graphics card can dress them
// and make them walk.
import * as THREE from 'three'
import { NOISE_GLSL, atmos } from '../../design/glsl'

// roles: 0 cloth, 1 skin, 2 hair, 3 trim, 4 leather and basket, 5 bronze, 6 wood, 7 clay, 8 white, 9 rock
export const vote = { value: 0 } // how high the voters' hands are raised, 0 to 1
export function figureMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92 })
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = atmos.uTime
    s.uniforms.uVote = vote
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vCol; varying vec4 vFig; varying float vShine; attribute vec4 aInfo; attribute vec4 aVar; attribute vec3 aTrim; uniform float uTime, uVote;
      mat3 rx(float a){ float c = cos(a), s = sin(a); return mat3(1.0,0.0,0.0, 0.0,c,s, 0.0,-s,c); }
      mat3 ry(float a){ float c = cos(a), s = sin(a); return mat3(c,0.0,-s, 0.0,1.0,0.0, s,0.0,c); }`)
      .replace('#include <color_vertex>', `
      { float role = aInfo.x, ao = aInfo.z / 255.0; vec3 k = vec3(1.0); vShine = 0.0;
        vFig = vec4(position, role < 0.5 || (role > 2.5 && role < 3.5) ? aVar.x + 1.0 : 0.0);
        if (role < 0.5) k = instanceColor;
        else if (role < 1.5) k = mix(vec3(0.48, 0.29, 0.185), vec3(0.24, 0.135, 0.08), aVar.z);
        else if (role < 2.5) k = mix(vec3(0.045, 0.030, 0.022), vec3(0.46, 0.43, 0.39), aVar.w);
        else if (role < 3.5) k = aTrim;
        else if (role < 4.5) k = vec3(0.36, 0.23, 0.125);
        else if (role < 5.5) { k = vec3(0.60, 0.40, 0.17); vShine = 1.0; }
        else if (role < 6.5) k = vec3(0.24, 0.15, 0.085);
        else if (role < 7.5) k = vec3(0.46, 0.21, 0.115);
        else if (role < 8.5) k = vec3(0.60, 0.565, 0.50);
        else k = vec3(0.33, 0.30, 0.25);
        vCol = k * mix(0.34, 1.06, ao * ao); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float limb = aInfo.y, ph = uTime * (aVar.y > 0.0 ? 6.2 : 1.3) + aVar.x * 6.283, sw = sin(ph) * aVar.y;
      mat3 L = mat3(1.0); vec3 pv0 = vec3(0.0);
      if (limb > 0.5 && limb < 1.5) { L = rx(-sw * 0.5); pv0 = vec3(0.0, 0.88, 0.0); }
      else if (limb > 1.5 && limb < 2.5) { L = rx(sw * 0.5); pv0 = vec3(0.0, 0.88, 0.0); }
      else if (limb > 2.5 && limb < 3.5) { L = rx(sw * 0.42 + 0.05 * sin(ph * 0.7) * (1.0 - aVar.y)); pv0 = vec3(0.0, 1.37, 0.0); }
      else if (limb > 3.5 && limb < 4.5) { L = rx(-sw * 0.42 - 0.35 * max(0.0, sin(ph * 0.31 + aVar.x * 9.0)) * step(aVar.y, 0.01)); pv0 = vec3(0.0, 1.37, 0.0); }
      else if (limb > 6.5 && limb < 7.5) { L = rx(0.16 * sin(uTime * 2.6 + aVar.x * 6.283)); pv0 = vec3(0.0, 0.85, 0.0); }
      else if (limb > 10.5 && limb < 11.5) { float hv = clamp(uVote * 1.5 - aVar.x * 0.5, 0.0, 1.0) * step(aVar.z * 7.13 - floor(aVar.z * 7.13), 0.74); L = rx(mix(2.75, 0.08 * sin(uTime * 0.9 + aVar.x * 9.0), hv)); pv0 = vec3(0.0, 1.37, 0.0); }
      else if (limb > 11.5 && limb < 12.5) { float hv = clamp(uVote * 1.5 - aVar.x * 0.5, 0.0, 1.0) * step(aVar.z * 7.13 - floor(aVar.z * 7.13), 0.74); L = rx(mix(2.25, 0.06 * sin(uTime * 0.9 + aVar.x * 9.0), hv)); pv0 = vec3(0.0, 0.79, 0.0); }
      else if (limb > 9.5 && limb < 10.5) { L = rx(sw * 0.24); pv0 = vec3(0.0, 0.88, 0.0); }
      else if (limb > 8.5 && limb < 9.5) { L = rx(-sw * 0.24); pv0 = vec3(0.0, 0.88, 0.0); }
      else if (limb > 7.5 && limb < 8.5) { L = ry(0.32 * sin(uTime * 0.37 + aVar.x * 17.0) * (1.0 - 0.7 * min(1.0, aVar.y))); }
      objectNormal = L * objectNormal;`)
      .replace('#include <begin_vertex>', `vec3 transformed = L * (position - pv0) + pv0;
      if (limb > 4.5 && limb < 5.5) { float k = clamp(1.0 - position.y / 0.95, 0.0, 1.0); transformed.z += k * k * sw * 0.13 * sign(position.x + 0.0001) * smoothstep(0.0, 0.12, abs(position.x)); transformed.x += k * k * 0.02 * sin(uTime * 2.0 + aVar.x * 9.0); }
      transformed.y += abs(cos(ph)) * 0.035 * aVar.y;`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCol; varying vec4 vFig; varying float vShine; ${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `diffuseColor.rgb = vCol;
      if (vFig.w > 0.5) { float fp = fwidth(vFig.y); diffuseColor.rgb *= 0.90 + 0.18 * vnoise(vec2(atan(vFig.x, vFig.z) * 3.0 + vFig.w * 31.0, vFig.y * 2.2)); diffuseColor.rgb *= mix(1.0, 0.93 + 0.14 * vnoise(vFig.xy * 160.0), 1.0 - smoothstep(0.002, 0.006, fp)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.34, vShine);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.85, vShine);')
  }
  return m
}

// Statues: the same shapes in stone, bronze, or gold and ivory. `roles` gives a
// colour (and metal, roughness) for each role that differs from the first.
export function statueMaterial({ base = '#E9E2D2', rough = 0.6, metal = 0, roles = {}, env = 1 }) {
  const n = 10, col = Array.from({ length: n }, (_, i) => new THREE.Color(roles[i]?.color || base)), pbr = Array.from({ length: n }, (_, i) => new THREE.Vector2(roles[i]?.rough ?? rough, roles[i]?.metal ?? metal))
  const m = new THREE.MeshStandardMaterial({ roughness: rough, metalness: metal, envMapIntensity: env })
  m.onBeforeCompile = (s) => {
    s.uniforms.uCol = { value: col }; s.uniforms.uPbr = { value: pbr }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aInfo; uniform vec3 uCol[${n}]; uniform vec2 uPbr[${n}]; varying vec3 vCol; varying vec2 vPbr; varying vec3 vP;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n{ int r = int(aInfo.x + 0.5); float ao = aInfo.z / 255.0; vCol = uCol[r];
        #ifdef USE_INSTANCING_COLOR
        if (r == 0) vCol = instanceColor;
        #endif
        vCol *= mix(0.32, 1.04, ao * ao); vPbr = uPbr[r]; vP = position; }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCol; varying vec2 vPbr; varying vec3 vP; ${NOISE_GLSL}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vCol * (0.94 + 0.12 * fbm(vP.xy * 7.0 + vP.z * 5.0));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vPbr.x + 0.12 * (vnoise(vP.xy * 40.0) - 0.5), 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vPbr.y;')
  }
  m.customProgramCacheKey = () => 'athens-statue'
  return m
}
export const stoneStatue = statueMaterial({ roles: { 2: { color: '#A8703C' }, 3: { color: '#3F69A0' }, 5: { color: '#B8893C', metal: 0.8, rough: 0.35 }, 0: { color: '#EFE8D9' }, 1: { color: '#E8D3BB' }, 6: { color: '#7A4A2C' }, 7: { color: '#B0563C' } } })
export const paintedStatue = statueMaterial({ roles: { 0: { color: '#C98A74' }, 1: { color: '#E6CBB0' }, 2: { color: '#6E3F24' }, 3: { color: '#33598F' }, 5: { color: '#C79A46', metal: 0.85, rough: 0.32 }, 6: { color: '#7A4A2C' }, 7: { color: '#A8493A' }, 8: { color: '#F2ECDF' } } })
export const bronzeStatue = statueMaterial({ base: '#B07A3E', metal: 0.85, rough: 0.36, env: 1.2, roles: { 2: { color: '#7E5328' }, 7: { color: '#A24B2E' }, 8: { color: '#E8DFCB', metal: 0, rough: 0.5 } } })
export const goldIvory = statueMaterial({ base: '#E2AC46', metal: 0.92, rough: 0.30, env: 1.7, roles: { 0: { color: '#E6B452' }, 1: { color: '#F0DFBF', metal: 0, rough: 0.42 }, 2: { color: '#D79C38' }, 3: { color: '#2E4F96', metal: 0, rough: 0.4 }, 4: { color: '#C98F35' }, 5: { color: '#F0BE5A' }, 6: { color: '#C98F35' }, 7: { color: '#B0523C', metal: 0, rough: 0.6 }, 8: { color: '#F3E6CC', metal: 0, rough: 0.4 } } })
