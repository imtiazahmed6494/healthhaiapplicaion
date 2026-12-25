import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { useAuth } from '../../context/auth-context.js'
import Button from '../common/Button.jsx'
import SafetyNotice from '../common/SafetyNotice.jsx'

const PAGES = [
  ['/dashboard', 'Dashboard'],
  ['/health-records', 'Health records'],
  ['/health-timeline', 'Timeline'],
  ['/health-trends', 'Trends'],
  ['/reminders', 'Reminders'],
  ['/doctors', 'Doctors'],
  ['/profile', 'Profile'],
  ['/settings', 'Settings'],
]

const navClass = ({ isActive }) =>
  `flex min-h-11 items-center ${isActive ? 'font-semibold text-teal-900' : 'text-stone-700'}`

export default function AppLayout() {
  const { user, logout } = useAuth()
  const [failed, setFailed] = useState(false)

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
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3">
          <Link to="/dashboard" className="font-semibold text-teal-900">
            SwasthoBondhu AI
          </Link>
          <div className="flex min-w-0 items-center gap-4">
            <span className="hidden truncate text-sm text-stone-600 sm:block">{user.email}</span>
            <Button variant="secondary" onClick={handleLogout} className="shrink-0">
              Log out
            </Button>
          </div>
        </div>
        <nav aria-label="Main" className="mx-auto flex max-w-5xl flex-wrap gap-x-6 px-6">
          {PAGES.map(([path, label]) => (
            <NavLink key={path} to={path} className={navClass}>
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      {failed && (
        <p role="alert" className="bg-red-50 px-6 py-3 text-center text-sm text-red-800">
          You are still signed in because the server could not be reached. Try logging out again.
        </p>
      )}
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <Outlet />
      </main>
      <footer className="mx-auto w-full max-w-5xl px-6 py-8 text-stone-600">
        <SafetyNotice className="max-w-2xl" />
      </footer>
    </div>
  )
}
