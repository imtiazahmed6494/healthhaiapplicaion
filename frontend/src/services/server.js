/**
 * Where the backend is. Empty means the same address as this page, as in local development.
 * The public site sets VITE_API_URL when it is built. See documentation/hosting.md.
 */
const SERVER_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

export const API_BASE_URL = `${SERVER_URL}/api`

/** The free public server sleeps when nobody uses it, and needs about a minute to start. */
export const SERVER_CAN_SLEEP = SERVER_URL !== ''
