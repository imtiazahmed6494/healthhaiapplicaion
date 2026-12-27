import { Link } from 'react-router'
import { formatNumber } from '../../i18n/index.js'

/** One total that links to the page behind it. */
export default function StatCard({ to, icon: Icon, label, value, note }) {
  return (
    <Link to={to} className="card flex items-start gap-4 transition-colors hover:border-primary sm:p-6">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
        <Icon aria-hidden="true" className="size-5.5" strokeWidth={1.75} />
      </span>
      <span className="min-w-0">
        {/* The spaces separate the parts for screen readers. */}
        <span className="block text-sm font-medium text-muted">{label}</span>{' '}
        <span className="mt-1 block font-mono text-4xl font-bold tracking-tight text-navy">{formatNumber(value)}</span>{' '}
        <span className="mt-1 block text-sm text-muted">{note}</span>
      </span>
    </Link>
  )
}
