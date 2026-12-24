// Small switches the visitor can flip from a card.
// ?today opens on Athens as it is now
const TODAY = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('today')
let state = { vote: false, procession: false, play: false, now: TODAY }
// the vote, the procession and the play are never shown together with today's ruins
const APART = { vote: ['now'], procession: ['now'], play: ['now'], now: ['vote', 'procession', 'play'] }
// what the staged assembly is doing: 1 while hands are up
export const stage = { hands: 0 }
const listeners = new Set()
export const getState = () => state
export const subscribeState = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function toggle(key) {
  state = { ...state, [key]: !state[key] }
  if (state[key]) for (const k of APART[key] || []) state[k] = false
  if (typeof window !== 'undefined') window.__athensState = state
  listeners.forEach((fn) => fn())
}
if (typeof window !== 'undefined') { window.__athensState = state; window.__toggle = toggle; window.__stage = stage }
