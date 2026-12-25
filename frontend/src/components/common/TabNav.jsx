import { NavLink } from 'react-router'

const tabClass = ({ isActive }) =>
  `flex min-h-11 items-center gap-2 rounded-xl px-2 font-medium sm:px-3 transition-colors ${
    isActive ? 'bg-primary text-white' : 'text-muted hover:bg-white/80 hover:text-ink'
  }`

/** Links between sibling pages. `tabs` is a list of { to, label, icon, end }. */
export default function TabNav({ label, tabs }) {
  return (
    <nav
      aria-label={label}
      className="glass mb-8 grid grid-cols-2 gap-1 rounded-2xl p-1.5 sm:flex sm:flex-wrap"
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
