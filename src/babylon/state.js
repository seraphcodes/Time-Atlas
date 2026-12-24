// Small switches the visitor can flip from a card.
// ?today opens on Babylon as it is now
const TODAY = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('today')
let state = { gardens: false, procession: false, now: TODAY }
// the imagined garden and the procession are never shown together with today's ruins
const APART = { gardens: ['now'], procession: ['now'], now: ['gardens', 'procession'] }
const listeners = new Set()
export const getState = () => state
export const subscribeState = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function toggle(key) {
  state = { ...state, [key]: !state[key] }
  if (state[key]) for (const k of APART[key] || []) state[k] = false
  if (typeof window !== 'undefined') window.__babylonState = state
  listeners.forEach((fn) => fn())
}
if (typeof window !== 'undefined') { window.__babylonState = state; window.__toggle = toggle }
