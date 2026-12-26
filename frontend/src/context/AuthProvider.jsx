import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  clearSession,
  refreshSession,
  setSessionExpiredHandler,
  wakeServer,
} from '../services/api-client.js'
import * as authService from '../services/auth-service.js'
import { refreshTokenBody } from '../services/refresh-token.js'
import { SERVER_CAN_SLEEP } from '../services/server.js'
import { AuthContext } from './auth-context.js'

const SIGNED_OUT = { status: 'signed-out', user: null }
const WAKE_LIMIT_MS = 120_000
const WAKE_RETRY_MS = 3_000

/** On the public site the token is in this tab, so without one there is nothing to ask the server. */
const mayHaveSession = () => !SERVER_CAN_SLEEP || refreshTokenBody() !== undefined

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Like refreshSession, but keeps trying while a sleeping server starts. */
async function restoreSession() {
  const deadline = Date.now() + WAKE_LIMIT_MS
  for (;;) {
    try {
      return await refreshSession()
    } catch (error) {
      const starting = !error.response || error.response.status >= 500
      if (!SERVER_CAN_SLEEP || !starting || Date.now() > deadline) throw error
    }
    await pause(WAKE_RETRY_MS)
  }
}

/** status: 'loading' | 'signed-in' | 'signed-out' | 'unreachable' */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() =>
    mayHaveSession() ? { status: 'loading', user: null } : SIGNED_OUT,
  )

  const restore = useCallback(
    () =>
      restoreSession().then(
        (user) => setSession({ status: 'signed-in', user }),
        // Only a 401 means "not signed in". Anything else is a server problem.
        (error) =>
          setSession(
            error.response?.status === 401 ? SIGNED_OUT : { status: 'unreachable', user: null },
          ),
      ),
    [],
  )

  useEffect(() => {
    setSessionExpiredHandler(() => setSession(SIGNED_OUT))
    if (mayHaveSession()) restore()
    else wakeServer()
  }, [restore])

  const value = useMemo(
    () => ({
      ...session,
      retry: () => {
        setSession({ status: 'loading', user: null })
        return restore()
      },
      login: async (credentials) =>
        setSession({ status: 'signed-in', user: await authService.login(credentials) }),
      logout: async () => {
        await authService.logout()
        setSession(SIGNED_OUT)
      },
      /** Forgets a session that the server has already ended. */
      endSession: () => {
        clearSession()
        setSession(SIGNED_OUT)
      },
      deleteAccount: async (confirmation) => {
        await authService.deleteAccount(confirmation)
        setSession(SIGNED_OUT)
      },
    }),
    [session, restore],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
