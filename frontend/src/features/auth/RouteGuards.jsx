import { Navigate, Outlet, useLocation } from 'react-router'
import { RotateCw } from '../../components/common/icons.js'
import Brand from '../../components/layout/Brand.jsx'
import Button from '../../components/common/Button.jsx'
import { useAuth } from '../../context/auth-context.js'
import { t } from '../../i18n/index.js'
import { SERVER_CAN_SLEEP } from '../../services/server.js'
import SlowServerNote from './SlowServerNote.jsx'
import { homeAfterLogin, readRole } from './login-roles.js'

/** Shown while a page's code or the session is loading. */
export function PageLoading({ children }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="grid justify-items-center gap-4">
        <Brand />
        <p role="status" className="text-muted">
          {t('Loading…')}
        </p>
        {children}
      </div>
    </main>
  )
}

function SessionPending() {
  const { status, retry } = useAuth()
  if (status === 'loading') {
    return (
      <PageLoading>
        <SlowServerNote />
      </PageLoading>
    )
  }
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div role="alert" className="card max-w-sm space-y-4">
        <h1 className="text-xl font-semibold">{t('We could not reach the server')}</h1>
        <p className="text-muted">
          {SERVER_CAN_SLEEP
            ? t('We could not reach the server. Try again in a moment.')
            : t('Check that the backend is running, then try again.')}
        </p>
        <Button icon={RotateCw} onClick={retry}>
          {t('Try again')}
        </Button>
      </div>
    </main>
  )
}

/** Improves navigation only. The backend checks every request itself. */
export function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'signed-in') return <Outlet />
  if (status === 'signed-out') return <Navigate to="/login" replace state={{ from: location }} />
  return <SessionPending />
}

/** For pages inside ProtectedRoute that only administrators use. */
export function StaffRoute() {
  const { user } = useAuth()
  return user.is_staff ? <Outlet /> : <Navigate to="/dashboard" replace />
}

/** For pages inside ProtectedRoute that only doctors use. */
export function DoctorRoute() {
  const { user } = useAuth()
  return user.doctor_name ? <Outlet /> : <Navigate to="/dashboard" replace />
}

/** For pages inside StaffRoute that show the whole database. */
export function SuperuserRoute() {
  const { user } = useAuth()
  return user.is_superuser ? <Outlet /> : <Navigate to="/admin-dashboard" replace />
}

/** Sends signed-in users to the page they first asked for, or to the home of the role they chose. */
export function GuestRoute() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'signed-out') return <Outlet />
  if (status === 'signed-in') {
    return <Navigate to={homeAfterLogin(readRole(location), location.state?.from)} replace />
  }
  return <SessionPending />
}
