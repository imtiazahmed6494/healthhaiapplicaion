import { Link } from 'react-router'
import { Bell, ClipboardList, MessageCircle, Stethoscope } from '../../components/common/icons.js'

const LINKS = [
  ['/assistant', 'Ask the assistant', 'General health questions', MessageCircle],
  ['/health-records', 'Update your records', 'Conditions, medicines, reports', ClipboardList],
  ['/reminders', 'Set a reminder', 'Shown here every day', Bell],
  ['/doctors', 'Find a doctor', 'Search by specialty or city', Stethoscope],
]

export default function QuickLinks() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 2xl:grid-cols-4">
      {LINKS.map(([path, title, description, Icon]) => (
        <li key={path}>
          <Link
            to={path}
            className="glass group flex h-full flex-col items-start gap-3 rounded-2xl sm:flex-row sm:items-center sm:gap-4 p-4 transition hover:-translate-y-0.5 hover:bg-white motion-reduce:transform-none"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
              <Icon aria-hidden="true" className="size-5.5" strokeWidth={1.75} />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">{title}</span>
              <span className="hidden text-sm text-muted sm:block">{description}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
