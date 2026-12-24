// Ambient sound made on the spot, no files: wind, water near the river, the
// murmur of a crowd in the streets, a potter's mallet, birds. Off until the
// visitor asks for it.
import { riverEdge, world } from './world/plan'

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
const BUSY = [[440, -192, 90, 1], [337, -300, 260, 0.35], [337, -820, 150, 0.4], [-140, 320, 110, 0.6], [152, -595, 60, 0.35], [152, -548, 40, 0.3], [130, 10, 200, 0.2], [630, -150, 70, 0.3]]
let wait = 0
export function updateSound(p, dt) {
  if (!on || !ctx || (wait -= dt) > 0) return
  wait = 0.15
  const T = ctx.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, T, 0.5), low = Math.max(0, 1 - Math.max(0, p.y - 12) / 130)
  const river = Math.exp(-Math.max(0, riverEdge(p.x, p.z)) / 45) * Math.max(0, 1 - Math.max(0, p.y - 4) / 90)
  let crowd = 0
  if (!world.now) for (const [x, z, r, v] of BUSY) crowd += v * Math.exp(-(((p.x - x) ** 2 + (p.z - z) ** 2) / (r * r)))
  crowd = Math.min(1, crowd + (world.now ? 0 : 0.08)) * low
  set(L.wind[0], 0.10 + 0.28 * Math.min(1, p.y / 300)); set(L.water[0], world.now ? 0 : 0.22 * river); set(L.water[1], world.now ? 0 : 0.05 * river)
  L.crowd.forEach((g, i) => set(g, crowd * [0.5, 0.62, 0.46, 0.3, 0.16][i]))
  if (!world.now && T > tapAt) { tapAt = T + 0.35 + Math.random() * 1.1; const d = Math.hypot(p.x - 630, p.z + 150); if (d < 90) blip(520 + Math.random() * 120, 0.07, 0.10 * (1 - d / 90), 'triangle', 0.6) }
  if (T > birdAt) { birdAt = T + 1.6 + Math.random() * 5; if (p.y < 160) { const f = 2400 + Math.random() * 1400; blip(f, 0.09, 0.022, 'sine', 1.25); setTimeout(() => on && blip(f * 1.1, 0.08, 0.018, 'sine', 0.8), 130) } }
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume() })
