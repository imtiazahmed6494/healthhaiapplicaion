import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  refreshSession,
  setAccessToken,
  setSessionExpiredHandler,
} from '../services/api-client.js'
import * as authService from '../services/auth-service.js'
import { AuthContext } from './auth-context.js'

const SIGNED_OUT = { status: 'signed-out', user: null }

/** status: 'loading' | 'signed-in' | 'signed-out' | 'unreachable' */
export function AuthProvider({ children }) {
  const [session, setSession] = useState({ status: 'loading', user: null })

  const restore = useCallback(
    () =>
      refreshSession().then(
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
    restore()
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
      register: async (credentials) =>
        setSession({ status: 'signed-in', user: await authService.register(credentials) }),
      logout: async () => {
        await authService.logout()
        setSession(SIGNED_OUT)
      },
      /** Forgets a session that the server has already ended. */
      endSession: () => {
        setAccessToken(null)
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
