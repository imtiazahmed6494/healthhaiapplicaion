/**
 * On the public site the backend is on another site, where some browsers block its cookie. It then
 * sends the refresh token in the response instead. It is kept for this browser tab only, so a
 * reload stays signed in and closing the tab signs out. In local development the token is in an
 * HttpOnly cookie, never reaches this file, and nothing is stored.
 */
const STORAGE_KEY = 'refresh-token'
let token = readStored()

function readStored() {
  try {
    return sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null // the browser blocks storage
  }
}

export function setRefreshToken(next) {
  token = next ?? null
  try {
    if (token) sessionStorage.setItem(STORAGE_KEY, token)
    else sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // It then lasts until the page is reloaded.
  }
}

/** The body for requests that need the refresh token, or undefined when the cookie carries it. */
export const refreshTokenBody = () => (token ? { refresh: token } : undefined)
