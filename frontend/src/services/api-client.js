import axios from 'axios'
import { getLanguage } from '../i18n/index.js'
import { refreshTokenBody, setRefreshToken } from './refresh-token.js'
import { API_BASE_URL, SERVER_CAN_SLEEP } from './server.js'

/**
 * The access token is held in memory only. A page reload loses it, and the
 * refresh token is exchanged for a new one. That token is in an HttpOnly cookie, or see
 * refresh-token.js for the public site.
 */
let accessToken = null
let onSessionExpired = () => {}
let pendingRefresh = null

export const setAccessToken = (token) => {
  accessToken = token
}

/** Keeps the tokens of a new session. */
export function startSession({ access, refresh }) {
  setAccessToken(access)
  setRefreshToken(refresh)
}

export function clearSession() {
  setAccessToken(null)
  setRefreshToken(null)
}

export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler
}

const TIMEOUT_MS = SERVER_CAN_SLEEP ? 90_000 : 15_000

/** For endpoints that do not need an access token. */
export const publicClient = axios.create({ baseURL: API_BASE_URL, timeout: TIMEOUT_MS })

/** For everything else. Renews an expired access token once, then retries. */
export const apiClient = axios.create({ baseURL: API_BASE_URL, timeout: TIMEOUT_MS })

/** Concurrent callers share one request. */
export function refreshSession() {
  pendingRefresh ??= publicClient
    .post('/auth/refresh/', refreshTokenBody())
    .then(({ data }) => {
      setAccessToken(data.access)
      return data.user
    })
    .finally(() => {
      pendingRefresh = null
    })
  return pendingRefresh
}

/** Starts a sleeping public server early, so it is awake when someone logs in. */
export function wakeServer() {
  publicClient.get('/status/').catch(() => {}) // logging in reports a server problem
}

/** The server writes its messages in this language. */
function askForLanguage(config) {
  config.headers['Accept-Language'] = getLanguage()
  return config
}
publicClient.interceptors.request.use(askForLanguage)
apiClient.interceptors.request.use(askForLanguage)

apiClient.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

apiClient.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error
  if (response?.status !== 401 || config.retried) throw error
  try {
    await refreshSession()
  } catch (refreshError) {
    if (refreshError.response?.status === 401) {
      clearSession()
      onSessionExpired()
    }
    throw error
  }
  return apiClient({ ...config, retried: true })
})
