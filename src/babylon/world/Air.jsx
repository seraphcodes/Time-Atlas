// Smoke from kilns, ovens, altars and roofs, fire in the braziers, dust in the
// air near the ground, and birds over the river. All cheap: points moved by the
// graphics card.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { atmos } from '../../design/glsl'
import { KILNS, OVENS } from './Street'
import { FIRES } from './Palace'
import { LITE, heightAt, inKeep, riverEdge, rng } from './plan'

function smokeGeometry() {
  const r = rng(12), P = [], S = [], per = LITE ? 12 : 22
  const emit = (x, y, z, size, rise, dark) => { for (let i = 0; i < per; i++) { P.push(x, y, z); S.push(i / per + r() * 0.03, size, rise, dark) } }
  for (const [x, y, z] of KILNS) emit(x, y + 2.9, z, 2.0, 17, 0.75)
  for (const [x, y, z] of OVENS) emit(x, y + 1, z, 0.8, 8, 0.4)
  for (const [x, y, z] of [[150, 4.4, -6], [0, 4.4, 112], [-60, 4.4, -120], [0, 107.6, 0]]) emit(x, y, z, 0.9, 10, 0.2)
  for (let i = 0; i < 260 && P.length / 3 / per < (LITE ? 24 : 46); i++) { const x = -1200 + r() * 2500, z = -640 + r() * 1650; if (inKeep(x, z, x, z) || riverEdge(x, z) < 30) continue; emit(x, heightAt(x, z) + 5, z, 1.4 + r(), 16 + r() * 14, 0.35 + r() * 0.3) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 4))
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6)
  return g
}
const smokeMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uTime: atmos.uTime, uSunColor: atmos.uSunColor, uH: { value: 800 } },
  vertexShader: `attribute vec4 aS; uniform float uTime, uH; varying float vA; varying float vD; varying float vR;
    void main(){ float t = fract(aS.x + uTime * 0.045); vec3 p = position; float w = sin(uTime * 0.3 + position.x) * 0.15;
      p.y += t * aS.z; p.x += (0.42 + w) * t * t * aS.z * 0.75 + sin(t * 9.0 + position.z) * 0.22 * aS.y * t; p.z += 0.26 * t * t * aS.z * 0.75 + cos(t * 7.0 + position.x) * 0.22 * aS.y * t;
      vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float s = aS.y * (0.45 + 2.6 * t);
      gl_PointSize = clamp(s * uH * projectionMatrix[1][1] / max(1.0, -mv.z), 0.0, 220.0);
      vA = smoothstep(0.0, 0.08, t) * pow(1.0 - t, 1.6) * smoothstep(1800.0, 500.0, -mv.z) * smoothstep(1.0, 7.0, -mv.z); vD = aS.w; vR = aS.x * 40.0; }`,
  fragmentShader: `uniform vec3 uSunColor; varying float vA, vD, vR;
    void main(){ vec2 q = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR); q = mat2(c, -s, s, c) * q; float d = length(q * vec2(1.0, 1.0 + 0.35 * sin(vR))) * 2.0; float a = smoothstep(1.0, 0.05, d); a *= a * (0.75 + 0.25 * sin(q.x * 22.0 + vR) * sin(q.y * 19.0));
      vec3 k = mix(vec3(0.78, 0.74, 0.68), vec3(0.36, 0.32, 0.29), vD) * mix(vec3(1.0), uSunColor, 0.45);
      gl_FragColor = vec4(k, a * vA * 0.34); 
      #include <colorspace_fragment>
    }`,
})
function fireGeometry() {
  const P = [], S = []
  const at = [...FIRES.map((f) => [...f, 0.5]), ...KILNS.map(([x, y, z]) => [x + 2.3, y + 0.3, z, 0.55]), [-57, 4.25, 321, 0.42], [150, 4.35, -6, 0.6], [0, 4.35, 112, 0.5], [-60, 4.35, -120, 0.45], [OVENS[0][0], OVENS[0][1] + 0.95, OVENS[0][2], 0.25], [OVENS[1][0], OVENS[1][1] + 0.95, OVENS[1][2], 0.25]]
  at.forEach(([x, y, z, s], k) => { for (let i = 0; i < 9; i++) { P.push(x, y, z); S.push(i / 9 + k * 0.137, s) } })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 2)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6)
  return g
}
const fireMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: atmos.uTime, uH: { value: 800 } },
  vertexShader: `attribute vec2 aS; uniform float uTime, uH; varying float vT; void main(){ float t = fract(aS.x + uTime * 1.35); vec3 p = position; p.y += t * aS.y * 1.7; p.x += sin(aS.x * 40.0 + uTime * 5.0) * 0.12 * aS.y; p.z += cos(aS.x * 31.0 + uTime * 4.0) * 0.12 * aS.y; vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aS.y * (1.25 - t) * uH * projectionMatrix[1][1] / max(0.5, -mv.z) * 0.5; vT = t; }`,
  fragmentShader: `varying float vT; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.1, d); vec3 c = mix(vec3(1.0, 0.72, 0.28), vec3(0.95, 0.22, 0.04), vT); gl_FragColor = vec4(c * a * (1.0 - vT) * 0.75, 1.0); }`,
})
const DUST = LITE ? 160 : 420
function dustGeometry() {
  const r = rng(3), g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: DUST * 3 }, () => r()), 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6)
  return g
}
const dustMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: atmos.uTime, uSunDir: atmos.uSunDir, uSunColor: atmos.uSunColor, uH: { value: 800 }, uOn: { value: 1 } },
  vertexShader: `uniform float uTime, uH, uOn; uniform vec3 uSunDir; varying float vA; void main(){ vec3 box = vec3(26.0, 9.0, 26.0); vec3 p = position * box + vec3(0.34, 0.05, 0.22) * uTime * (0.5 + position.y) + vec3(sin(uTime * 0.5 + position.x * 30.0), sin(uTime * 0.4 + position.z * 30.0) * 0.6, 0.0) * 0.4; p = mod(p - cameraPosition, box) - box * 0.5 + cameraPosition; vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z; gl_PointSize = clamp(0.022 * uH / max(d, 0.4), 1.0, 7.0); vec3 V = normalize(p - cameraPosition); float g = pow(max(dot(V, uSunDir), 0.0), 4.0); vA = uOn * smoothstep(0.6, 2.0, d) * smoothstep(13.0, 7.0, d) * (0.10 + 0.55 * g); }`,
  fragmentShader: `uniform vec3 uSunColor; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uSunColor, smoothstep(1.0, 0.2, d) * vA); }`,
})
function birds() {
  const g = new THREE.BufferGeometry(), v = []
  // body and two wings; x = side, so the shader can flap them
  const T = (...p) => v.push(...p)
  T(0, 0, 0.42, 0.06, 0, 0, -0.06, 0, 0); T(-0.06, 0, 0, 0.06, 0, 0, 0, 0, -0.45); T(0.05, 0, 0.14, 0.75, 0, -0.05, 0.05, 0, -0.16); T(-0.05, 0, 0.14, -0.05, 0, -0.16, -0.75, 0, -0.05)
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  const n = LITE ? 26 : 60, r = rng(4), im = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uTime: atmos.uTime },
    vertexShader: `uniform float uTime; varying float vF; void main(){ vec4 s = instanceMatrix[0]; vec3 c = instanceMatrix[3].xyz; float t = uTime * s.x + s.y * 6.283; float R = s.z; float w = s.w;
      vec3 p = position; p.y += abs(p.x) * sin(uTime * (7.0 + s.y * 3.0) + s.y * 40.0) * (0.35 + 0.65 * step(0.0, sin(uTime * 0.35 + s.y * 20.0))) * 0.8;
      float a = t; vec3 o = c + vec3(cos(a) * R, sin(a * 1.7 + w) * 7.0, sin(a) * R * 0.7); float h = -a; vec3 q = vec3(p.x * cos(h) + p.z * sin(h), p.y, -p.x * sin(h) + p.z * cos(h));
      vF = 0.5 + p.y; gl_Position = projectionMatrix * viewMatrix * vec4(o + q * 1.15, 1.0); }`,
    fragmentShader: `varying float vF; void main(){ gl_FragColor = vec4(mix(vec3(0.10, 0.09, 0.085), vec3(0.42, 0.39, 0.35), clamp(vF, 0.0, 1.0)), 1.0); }`,
  }), n)
  const centres = [[20, 88, 20, 70], [-230, 22, 120, 90], [337, 52, -700, 60], [470, 34, -190, 60], [-300, 40, -1200, 120]], m = new THREE.Matrix4()
  for (let i = 0; i < n; i++) { const [x, y, z, R] = centres[i % centres.length], q = R * (0.5 + r() * 0.8); m.fromArray([(6 + r() * 3) / q, r(), q, r() * 6, 0, 1, 0, 0, 0, 0, 1, 0, x + (r() - 0.5) * 20, y + r() * 16, z + (r() - 0.5) * 20, 1]); im.setMatrixAt(i, m) }
  im.frustumCulled = false
  return im
}
export function Air() {
  const d = useMemo(() => ({ sg: smokeGeometry(), sm: smokeMat(), fg: fireGeometry(), fm: fireMat(), dg: dustGeometry(), dm: dustMat(), birds: birds() }), [])
  const light = useRef()
  useFrame(({ camera, gl, clock }) => {
    const h = gl.domElement.height
    d.sm.uniforms.uH.value = d.fm.uniforms.uH.value = d.dm.uniforms.uH.value = h
    const low = camera.position.y - heightAt(camera.position.x, camera.position.z)
    d.dm.uniforms.uOn.value = THREE.MathUtils.smoothstep(low, 60, 20)
    if (light.current) light.current.intensity = camera.position.distanceToSquared(light.current.position) < 3600 ? 60 * (1 + 0.12 * Math.sin(clock.elapsedTime * 9) + 0.08 * Math.sin(clock.elapsedTime * 23)) : 0
  })
  return (
    <group>
      <points geometry={d.sg} material={d.sm} renderOrder={3} />
      <points geometry={d.fg} material={d.fm} renderOrder={4} />
      <points geometry={d.dg} material={d.dm} renderOrder={5} />
      <primitive object={d.birds} />
      {!LITE && <pointLight ref={light} position={[152.5, 15.2, -545]} color="#FFA85A" distance={26} decay={1.6} />}
    </group>
  )
}
