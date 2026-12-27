import { useLayoutEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router'
import { LogOut, ShieldCheck } from '../common/icons.js'
import { useAuth } from '../../context/auth-context.js'
import Button from '../common/Button.jsx'
import ErrorMessage from '../common/ErrorMessage.jsx'
import SafetyNotice from '../common/SafetyNotice.jsx'
import Brand from './Brand.jsx'
import MobileTabBar from './MobileTabBar.jsx'
import MobileTopBar from './MobileTopBar.jsx'
import { PAGES, findScreen, workPages } from './screens.js'
import { t } from '../../i18n/index.js'
import LanguageSwitch from '../common/LanguageSwitch.jsx'

const navClass = ({ isActive }) =>
  `flex min-h-11 items-center gap-3 rounded-xl px-3 transition-colors ${
    isActive
      ? 'bg-white font-semibold text-navy'
      : 'text-white/85 hover:bg-white/10 hover:text-white'
  }`

export default function AppLayout() {
  const { user, logout } = useAuth()
  const [failed, setFailed] = useState(false)
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const screen = findScreen(pathname)

  // A new screen starts at the top. Going back keeps the position the browser restores.
  useLayoutEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [screen, navigationType])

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
      <MobileTopBar screen={screen} />
      <header className="on-dark sticky top-0 z-10 hidden h-dvh bg-navy lg:block">
        <div className="flex h-full flex-col overflow-y-auto px-4 py-6">
          <Link to="/dashboard" className="mb-8 min-w-0 rounded-xl px-1">
            <Brand onDark />
          </Link>
          <div className="flex flex-1 flex-col gap-4">
            <nav aria-label={t('Main')} className="grid gap-1">
              {[...PAGES, ...workPages(user)].map(([path, label, Icon]) => (
                <NavLink key={path} to={path} className={navClass}>
                  <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                  {t(label)}
                </NavLink>
              ))}
            </nav>
            <div className="mt-auto space-y-3 border-t border-white/20 pt-4">
              <div className="flex items-center gap-3 px-1">
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-mint font-bold text-navy uppercase"
                >
                  {user.email[0]}
                </span>
                <span className="min-w-0 truncate text-sm text-white/85" title={user.email}>
                  {user.email}
                </span>
              </div>
              <LanguageSwitch className="w-full" />
              <Button variant="onDark" icon={LogOut} onClick={handleLogout} className="w-full">
                {t('Log out')}
              </Button>
            </div>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col px-4 sm:px-6 lg:px-12">
        {failed && (
          <div className="mt-4 lg:mt-6">
            <ErrorMessage>
              {t(
                'You are still signed in because the server could not be reached. Try logging out again.',
              )}
            </ErrorMessage>
          </div>
        )}
        <main key={screen.path} className="screen-enter w-full flex-1 py-5 lg:py-12">
          <Outlet context={{ onLogout: handleLogout }} />
        </main>
        <footer className="mt-4 flex gap-3 border-t border-line pt-6 pb-[calc(var(--tab-bar-space)+5rem)] text-muted lg:py-8">
          <ShieldCheck
            aria-hidden="true"
            className="size-5 shrink-0 text-primary"
            strokeWidth={1.75}
          />
          <SafetyNotice className="max-w-2xl" />
        </footer>
      </div>
      <MobileTabBar activeTab={screen.tab} />
    </div>
  )
}
