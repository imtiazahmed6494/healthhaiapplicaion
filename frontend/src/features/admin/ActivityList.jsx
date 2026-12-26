import { formatDateTime } from '../../utils/dates.js'
import { msg, t } from '../../i18n/index.js'
import { MODEL_LABELS } from './database/labels.js'
import { directoryText } from '../../i18n/directory.js'

const TYPES = {
  consultation: msg('a consultation request'),
  user: msg('an account'),
  doctor: msg('the doctor'),
  specialty: msg('the specialty'),
  knowledgedocument: msg('the medical document'),
}

const ACTIONS = {
  added: msg('Added {target}'),
  changed: msg('Changed {target}'),
  deleted: msg('Deleted {target}'),
}

function describe({ action, type, name, detail }) {
  const target = [t(TYPES[type] ?? MODEL_LABELS[type] ?? msg('an entry')), directoryText(name)].filter(Boolean).join(' ')
  // The server stores details in English. Most are request or account statuses.
  return `${t(ACTIONS[action], { target })}${detail ? `: ${t(detail)}` : ''}`
}

export default function ActivityList({ entries }) {
  if (entries.length === 0) return <p className="text-muted">{t('No changes yet.')}</p>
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
