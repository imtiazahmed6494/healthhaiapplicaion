import { BadgeCheck, Info } from '../../components/common/icons.js'
const LABELS = {
  sample: 'Sample entry, not a real doctor',
  unverified: 'Not verified',
  verified: 'Checked by an administrator',
}

export default function DirectoryStatus({ status }) {
  const tone =
    status === 'verified' ? 'bg-primary-soft text-primary-dark' : 'bg-amber-100 text-amber-950'
  const Icon = status === 'verified' ? BadgeCheck : Info
  return (
    <div className={`inline-flex gap-2 rounded-lg px-2.5 py-1 text-sm font-medium ${tone}`}>
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
      <p>{LABELS[status]}</p>
    </div>
  )
}
