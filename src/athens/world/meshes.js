// Reads the packed shapes made by tools/athens/ (people, animals, statues).
// Each file is one deflated block; the numbers are stored as small steps so
// they compress well.
import * as THREE from 'three'
import peopleBin from '../img/people.bin?url'
import people from '../img/people.json'
import statuesBin from '../img/statues.bin?url'
import statues from '../img/statues.json'

async function unpack(url, index) {
  const res = await fetch(url), buf = await new Response(res.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(), B = new Uint8Array(buf), out = {}
  for (const name in index) {
    const { o, v, i, lo, sc } = index[name], pos = new Float32Array(v * 3), nrm = new Int8Array(v * 4), info = new Uint8Array(v * 4)
    let p = o
    for (let a = 0; a < 3; a++) { let q = 0; for (let k = 0; k < v; k++) { q = (q + B[p + k] + B[p + v + k] * 256) & 65535; pos[k * 3 + a] = lo[a] + q * sc[a] } p += v * 2 }
    for (let a = 0; a < 3; a++) { let q = 0; for (let k = 0; k < v; k++) { q = (q + B[p + k]) & 255; nrm[k * 4 + a] = q > 127 ? q - 256 : q } p += v }
    for (let a = 0; a < 3; a++) { for (let k = 0; k < v; k++) info[k * 4 + a] = B[p + k]; p += v }
    const idx = v < 65536 ? new Uint16Array(i) : new Uint32Array(i)
    let q = 0
    for (let k = 0; k < i; k++) { q = (q + B[p + k] + B[p + i + k] * 256) & 65535; idx[k] = q }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 4, true)); g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4)) // role, limb, light in the folds
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere()
    out[name] = g
  }
  return out
}
let P, S
export const loadPeople = () => (P ||= unpack(peopleBin, people))
export const loadStatues = () => (S ||= unpack(statuesBin, statues))
