import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import {
  Bell,
  ChartColumn,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Stethoscope,
  UserRound,
  X,
} from '../common/icons.js'
import { useAuth } from '../../context/auth-context.js'
import Button from '../common/Button.jsx'
import ErrorMessage from '../common/ErrorMessage.jsx'
import SafetyNotice from '../common/SafetyNotice.jsx'
import Brand from './Brand.jsx'

const PAGES = [
  ['/dashboard', 'Dashboard', LayoutDashboard],
  ['/health-records', 'Health records', ClipboardList],
  ['/health-timeline', 'Timeline', History],
  ['/health-trends', 'Trends', ChartColumn],
  ['/reminders', 'Reminders', Bell],
  ['/doctors', 'Doctors', Stethoscope],
  ['/profile', 'Profile', UserRound],
  ['/settings', 'Settings', Settings],
]
const STAFF_PAGES = [...PAGES, ['/admin-dashboard', 'Admin', ShieldCheck]]

const navClass = ({ isActive }) =>
  `flex min-h-11 items-center gap-3 rounded-xl px-3 transition-colors ${
    isActive
      ? 'bg-primary font-medium text-white shadow-sm'
      : 'text-muted hover:bg-white/80 hover:text-ink'
  }`

export default function AppLayout() {
  const { user, logout } = useAuth()
  const [failed, setFailed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false) // small screens only

  async function handleLogout() {
    setFailed(false)
    try {
      await logout()
    } catch {
      // The session is still active, so do not pretend otherwise.
      setFailed(true)
    }
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <header className="sticky top-0 z-10 p-3 lg:h-dvh lg:p-4 lg:pr-0">
        <div className="glass glass-blur flex max-h-[calc(100dvh-1.5rem)] flex-col overflow-y-auto rounded-2xl p-3 lg:h-full lg:max-h-none lg:p-4">
          <div className="flex items-center justify-between gap-2">
            <Link to="/dashboard" className="min-w-0 rounded-xl lg:mb-6">
              <Brand />
            </Link>
            <Button
              variant="secondary"
              icon={menuOpen ? X : Menu}
              aria-expanded={menuOpen}
              aria-controls="main-menu"
              onClick={() => setMenuOpen(!menuOpen)}
              className="shrink-0 lg:hidden"
            >
              Menu
            </Button>
          </div>
          <div
            id="main-menu"
            className={`${menuOpen ? 'flex' : 'hidden'} mt-3 flex-1 flex-col gap-4 lg:mt-0 lg:flex`}
          >
            <nav aria-label="Main" className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
              {(user.is_staff ? STAFF_PAGES : PAGES).map(([path, label, Icon]) => (
                <NavLink
                  key={path}
                  to={path}
                  className={navClass}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                  {label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-auto space-y-3 border-t border-line pt-4">
              <div className="flex items-center gap-3 px-1">
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary-dark uppercase"
                >
                  {user.email[0]}
                </span>
                <span className="min-w-0 truncate text-sm text-muted" title={user.email}>
                  {user.email}
                </span>
              </div>
              <Button variant="secondary" icon={LogOut} onClick={handleLogout} className="w-full">
                Log out
              </Button>
            </div>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col px-4 sm:px-6 lg:px-10">
        {failed && (
          <div className="mt-4 lg:mt-6">
            <ErrorMessage>
              You are still signed in because the server could not be reached. Try logging out
              again.
            </ErrorMessage>
          </div>
        )}
        <main className="w-full flex-1 py-6 lg:py-10">
          <Outlet />
        </main>
        <footer className="mt-4 flex gap-3 border-t border-line py-8 text-muted">
          <ShieldCheck
            aria-hidden="true"
            className="size-5 shrink-0 text-primary"
            strokeWidth={1.75}
          />
          <SafetyNotice className="max-w-2xl" />
        </footer>
      </div>
    </div>
  )
}
