// Small switches the visitor can flip from a card.
// ?today opens on Babylon as it is now
const TODAY = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('today')
let state = { gardens: false, now: TODAY }
// the imagined gardens and the ruins of today are never shown together
const APART = { gardens: 'now', now: 'gardens' }
const listeners = new Set()
export const getState = () => state
export const subscribeState = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function toggle(key) {
  state = { ...state, [key]: !state[key] }
  if (state[key] && APART[key]) state[APART[key]] = false
  if (typeof window !== 'undefined') window.__babylonState = state
  listeners.forEach((fn) => fn())
}
if (typeof window !== 'undefined') window.__babylonState = state
