// Ambient sound made on the spot, no files: wind on the rock, the murmur of the
// Agora and the assembly, hammers and chisels, cicadas, birds, a fountain, and
// a double pipe by the theatre (the tune is ours: none survives from this time).
// Off until the visitor asks for it.
import { FOUNTAIN, groundAt, world } from './world/plan'

const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
export const soundSupported = !!AC
let ctx, master, L = null, on = false, tapAt = 0, birdAt = 0
export const soundOn = () => on

function noiseLoop(seconds) {
  const n = ctx.sampleRate * seconds, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0)
  let last = 0
  for (let i = 0; i < n; i++) { last = last * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = last * 6 }
  for (let i = 0; i < 2000; i++) d[i] = d[i] * (i / 2000) + d[n - 2000 + i] * (1 - i / 2000)
  const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = seconds - 2000 / ctx.sampleRate
  return s
}
function layer(type, freq, q, lfo, depth) {
  const s = noiseLoop(5 + Math.random() * 3), f = ctx.createBiquadFilter(), g = ctx.createGain(), w = ctx.createGain(), o = ctx.createOscillator(), od = ctx.createGain()
  f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; w.gain.value = 1
  o.frequency.value = lfo; od.gain.value = depth; o.connect(od).connect(w.gain); o.start()
  s.connect(f).connect(w).connect(g).connect(master); s.start()
  return g
}
export function setSound(want) {
  if (!AC) return false
  on = want
  if (want && !ctx) {
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination)
    // voices: several narrow bands that swell at the pace of talking
    L = { wind: [layer('lowpass', 420, 0.3, 0.09, 0.4)], water: [layer('bandpass', 900, 0.5, 0.23, 0.3), layer('highpass', 2600, 0.3, 0.9, 0.35)], crowd: [[280, 3.1], [420, 2.3], [610, 3.7], [860, 2.9], [1250, 4.3]].map(([f, r]) => layer('bandpass', f, 7, r, 0.75)) }
  }
  if (!ctx) return false
  if (want) ctx.resume()
  master.gain.setTargetAtTime(want ? 0.55 : 0, ctx.currentTime, 0.4)
  return on
}
function blip(freq, len, vol, type, slide = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + len)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.02)
}
// people per place: [x, z, reach, loudness]
const BUSY = [[-330, -440, 110, 1], [-340, -520, 60, 0.5], [-430, -170, 80, 0.4], [-590, -20, 75, 1], [-420, -340, 40, 0.4], [-560, -650, 90, 0.5], [100, 120, 60, 0.5], [-200, 0, 80, 0.2]]
const HAMMER = [[-462, -475, 80, 900], [-405, -215, 60, 640], [-505, -420, 60, 1400]]
const TUNE = [0, 1, 3, 5, 3, 1, 0, -2, 0, 3, 5, 7, 5, 3, 1, 0], MODE = 220
let wait = 0, noteAt = 0, note = 0, cicada = null
function pipe(f, len, vol) {
  const T = ctx.currentTime, g = ctx.createGain(), b = ctx.createBiquadFilter()
  b.type = 'bandpass'; b.frequency.value = f * 3.2; b.Q.value = 0.9
  for (const [k, v] of [[1, 1], [0.5, 0.35]]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f * k; e.gain.value = v; o.connect(e).connect(b); o.start(T); o.stop(T + len + 0.1) }
  g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol, T + 0.05); g.gain.setTargetAtTime(0.0001, T + len * 0.8, 0.05)
  b.connect(g).connect(master)
}
export function updateSound(p, dt) {
  if (!on || !ctx || (wait -= dt) > 0) return
  wait = 0.15
  const T = ctx.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, T, 0.5), up = Math.max(0, p.y - groundAt(p.x, p.z)), low = Math.max(0, 1 - Math.max(0, up - 12) / 130)
  const spring = world.now ? 0 : Math.exp(-Math.hypot(p.x - FOUNTAIN.x, p.z - FOUNTAIN.z) / 16) * low
  let crowd = 0
  if (!world.now) for (const [x, z, r, v] of BUSY) crowd += v * Math.exp(-(((p.x - x) ** 2 + (p.z - z) ** 2) / (r * r)))
  crowd = Math.min(1, crowd + (world.now ? 0 : 0.06)) * low
  set(L.wind[0], 0.10 + 0.28 * Math.min(1, (up + Math.max(0, p.y - 90)) / 260)); set(L.water[0], 0.2 * spring); set(L.water[1], 0.07 * spring)
  L.crowd.forEach((g, i) => set(g, crowd * [0.5, 0.62, 0.46, 0.3, 0.16][i]))
  if (!cicada) { cicada = layer('bandpass', 4600, 9, 7.5, 0.9) }
  set(cicada, 0.05 * low * (1 - 0.7 * crowd))
  if (!world.now && T > tapAt) { tapAt = T + 0.32 + Math.random() * 0.9; for (const [x, z, r, f] of HAMMER) { const d = Math.hypot(p.x - x, p.z - z); if (d < r && Math.random() < 0.7) blip(f + Math.random() * 90, 0.06, 0.09 * (1 - d / r), 'triangle', 0.7) } }
  if (!world.now && T > noteAt) { const d = Math.hypot(p.x - 100, p.z - 128); const len = [0.32, 0.32, 0.64, 0.48][note % 4]; noteAt = T + len; if (d < 150) { const s = TUNE[(note * 5 + (note >> 3)) % TUNE.length]; pipe(MODE * 2 ** (s / 12), len * 0.95, 0.07 * (1 - d / 150)) } note++ }
  if (T > birdAt) { birdAt = T + 1.6 + Math.random() * 5; if (up < 160) { const f = 2400 + Math.random() * 1400; blip(f, 0.09, 0.022, 'sine', 1.25); setTimeout(() => on && blip(f * 1.1, 0.08, 0.018, 'sine', 0.8), 130) } }
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume() })
