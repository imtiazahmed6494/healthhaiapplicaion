import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router'

const tabClass = ({ isActive }) =>
  `flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 font-medium transition-colors ${
    isActive ? 'bg-navy text-white' : 'text-muted hover:bg-primary-soft hover:text-ink'
  }`

/** Links between sibling pages, in one row that scrolls sideways on phones. `tabs` is a list of { to, label, icon, end }. */
export default function TabNav({ label, tabs }) {
  const navRef = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const nav = navRef.current
    const active = nav.querySelector('[aria-current="page"]')
    if (active) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2
  }, [pathname])

  return (
    <nav
      ref={navRef}
      aria-label={label}
      className="surface relative mb-6 flex gap-1 overflow-x-auto rounded-2xl p-1.5 [scrollbar-width:none] lg:mb-8 lg:flex-wrap"
    >
      {tabs.map(({ to, label: text, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={tabClass}>
          <Icon aria-hidden="true" className="size-4.5 shrink-0" strokeWidth={1.75} />
          {text}
        </NavLink>
      ))}
    </nav>
  )
}
