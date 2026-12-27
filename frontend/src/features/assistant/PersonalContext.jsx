import { Link } from 'react-router'
import { ClipboardList } from '../../components/common/icons.js'
import Provenance from '../../components/common/Provenance.jsx'
import { msg, t } from '../../i18n/index.js'
import { formatDate } from '../../utils/dates.js'

const KINDS = {
  profile: [msg('Your profile'), '/profile'],
  condition: [msg('Condition'), '/health-records/conditions'],
  allergy: [msg('Allergy'), '/health-records/allergies'],
  medication: [msg('Medication'), '/health-records/medications'],
  incident: [msg('Incident'), '/health-records/incidents'],
}

/** The user's own records that were sent to the AI for an answer, and where each came from. */
export default function PersonalContext({ records }) {
  return (
    <details className="surface rounded-2xl px-4 py-1">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-medium text-primary">
        <ClipboardList aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
        {t('Your records it read ({count})', { count: records.length })}
      </summary>
      <ul className="divide-y divide-line border-t border-line">
        {records.map((record) => {
          const [label, path] = KINDS[record.kind]
          return (
            <li key={`${record.kind}-${record.id}`} className="py-3 text-sm">
              <Link to={path} className="text-link">
                {t(label)}
              </Link>
              {record.date && <span className="text-muted"> · {formatDate(record.date)}</span>}
              <p className="mt-1 break-words">
                {record.title || t('Your age and blood group, if filled in')}
              </p>
              <Provenance source={record.source_type} verification={record.verification_status} />
            </li>
          )
        })}
      </ul>
    </details>
  )
}
