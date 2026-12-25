import axios from 'axios'
import { getLanguage } from '../i18n/index.js'

/**
 * The access token is held in memory only. A page reload loses it, and the
 * HttpOnly refresh cookie, which scripts cannot read, is exchanged for a new one.
 */
let accessToken = null
let onSessionExpired = () => {}
let pendingRefresh = null

export const setAccessToken = (token) => {
  accessToken = token
}

export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler
}

const TIMEOUT_MS = 15_000

/** For endpoints that do not need an access token. */
export const publicClient = axios.create({ baseURL: '/api', timeout: TIMEOUT_MS })

/** For everything else. Renews an expired access token once, then retries. */
export const apiClient = axios.create({ baseURL: '/api', timeout: TIMEOUT_MS })

/** Concurrent callers share one request. */
export function refreshSession() {
  pendingRefresh ??= publicClient
    .post('/auth/refresh/')
    .then(({ data }) => {
      setAccessToken(data.access)
      return data.user
    })
    .finally(() => {
      pendingRefresh = null
    })
  return pendingRefresh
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
      setAccessToken(null)
      onSessionExpired()
    }
    throw error
  }
  return apiClient({ ...config, retried: true })
})
