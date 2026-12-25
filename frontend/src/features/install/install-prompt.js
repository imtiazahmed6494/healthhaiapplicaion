/*
 * Chrome and Edge offer installation through an event that can fire before any page has
 * rendered, so main.jsx imports this file early to keep it. Safari never sends the event.
 * Browsers only send it over https or on localhost.
 */
let prompt = null
const listeners = new Set()

function setPrompt(next) {
  prompt = next
  listeners.forEach((listener) => listener())
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault() // the app shows its own button on the More screen
  setPrompt(event)
})
window.addEventListener('appinstalled', () => setPrompt(null))

export const getPrompt = () => prompt

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Opens the browser's own question. Each event can be used only once. */
export function install() {
  prompt.prompt()
  setPrompt(null)
}
