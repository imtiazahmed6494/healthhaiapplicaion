import { Link } from 'react-router'
import { Bell, ClipboardList, MessageCircle, Stethoscope } from '../../components/common/icons.js'
import { msg, t } from '../../i18n/index.js'

const LINKS = [
  ['/assistant', msg('Ask the assistant'), msg('General health questions'), MessageCircle],
  ['/health-records', msg('Update your records'), msg('Conditions, medicines, reports'), ClipboardList],
  ['/reminders', msg('Set a reminder'), msg('Shown here every day'), Bell],
  ['/doctors', msg('Find a doctor'), msg('Search by specialty or city'), Stethoscope],
]

export default function QuickLinks() {
  return (
    <ul className="relative -mt-10 grid grid-cols-2 gap-3 px-3 sm:gap-4 sm:px-6 lg:-mt-12 xl:grid-cols-4">
      {LINKS.map(([path, title, description, Icon], index) => (
        <li key={path} className="rise" style={{ animationDelay: `${80 + index * 50}ms` }}>
          <Link
            to={path}
            className="surface group flex h-full flex-col items-start gap-3 rounded-2xl p-4 transition duration-150 hover:-translate-y-0.5 hover:border-primary sm:p-5 motion-reduce:transform-none"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-white">
              <Icon aria-hidden="true" className="size-5.5" strokeWidth={1.75} />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg leading-snug font-bold text-navy">{t(title)}</span>
              <span className="mt-1 hidden text-sm text-muted sm:block">{t(description)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
