// A small picture of the sky and the dusty ground that glazed brick, water jars
// and gold can reflect. Redrawn only when the sun has moved.
import * as THREE from 'three'
import { atmos, SKY_GLSL } from '../../design/glsl'

let pmrem, env, target
let last = [999, 999]
export function skyEnvironment(gl, scene, sun) {
  const far = sun.moving ? 4 : 1 // on the flight in, only a few redraws
  if (Math.abs(sun.az - last[0]) < 6 * far && Math.abs(sun.el - last[1]) < 4 * far) return
  const settled = Math.abs(sun.want[0] - sun.az) < 6
  if (target && !settled) return // wait until the sun has arrived
  last = [sun.az, sun.el]
  if (!pmrem) {
    pmrem = new THREE.PMREMGenerator(gl)
    env = new THREE.Scene()
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { uSunDir: atmos.uSunDir, uSunColor: atmos.uSunColor, uZenith: atmos.uZenith, uHorizon: atmos.uHorizon, uGlow: atmos.uGlow },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `${SKY_GLSL} varying vec3 vD;
        void main(){
          vec3 d = normalize(vD);
          vec3 c = skyColor(d) * 1.05;
          float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(uSunDir.xz));
          vec3 ground = vec3(0.40, 0.29, 0.18) * mix(0.75, 0.42, side);
          c = mix(c, ground, smoothstep(0.03, -0.12, d.y));
          gl_FragColor = vec4(c, 1.0);
        }`,
    })
    env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), m))
  }
  const next = pmrem.fromScene(env, 0, 0.1, 100)
  scene.environment = next.texture
  scene.environmentIntensity = 0.55
  target?.dispose()
  target = next
}
