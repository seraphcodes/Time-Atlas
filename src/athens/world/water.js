// Water with the sky and the sun in it: the Saronic Gulf, fountains, basins.
import * as THREE from 'three'
import { NOISE_GLSL, SKY_GLSL, atmos } from '../../design/glsl'

export function waterMaterial() {
  const m = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uDeep: { value: new THREE.Color('#123B52') }, uSilt: { value: new THREE.Color('#2E6A78') } }]),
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

