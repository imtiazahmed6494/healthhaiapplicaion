import { formatDateTime } from '../../utils/dates.js'

const TYPES = {
  consultation: 'a consultation request',
  user: 'an account',
  doctor: 'the doctor',
  specialty: 'the specialty',
}

function describe({ action, type, name, detail }) {
  const verb = action.charAt(0).toUpperCase() + action.slice(1)
  const target = [TYPES[type] ?? 'an entry', name].filter(Boolean).join(' ')
  return `${verb} ${target}${detail ? `: ${detail}` : ''}`
}

export default function ActivityList({ entries }) {
  if (entries.length === 0) return <p className="text-muted">No changes yet.</p>
  return (
    <ul className="divide-y divide-line">
      {entries.map((entry) => (
        <li key={entry.id} className="py-3 break-words first:pt-0 last:pb-0">
          <p>{describe(entry)}</p>
          <p className="text-sm text-muted">
            {entry.admin}, {formatDateTime(entry.time)}
          </p>
        </li>
      ))}
    </ul>
  )
}
