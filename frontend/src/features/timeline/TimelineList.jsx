import { Activity, FileText, HeartPulse, Pill } from '../../components/common/icons.js'
import Provenance from '../../components/common/Provenance.jsx'
import { formatDate } from '../../utils/dates.js'

const KINDS = {
  incident: ['Incident', Activity],
  condition: ['Diagnosed', HeartPulse],
  medication_started: ['Medication started', Pill],
  medication_ended: ['Medication end date', Pill],
  report: ['Report', FileText],
}

export default function TimelineList({ entries }) {
  return (
    <ol className="card-list">
      {entries.map((entry) => {
        const [label, Icon] = KINDS[entry.kind]
        return (
          <li key={`${entry.kind}-${entry.record_id}`} className="flex gap-4 py-6">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
              <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </span>
            <div className="grid min-w-0 flex-1 gap-1 break-words">
              <time dateTime={entry.date} className="text-sm text-muted">
                {formatDate(entry.date)}
              </time>
              <p className="text-sm font-medium text-primary">{label}</p>
              <p className="font-semibold whitespace-pre-line">{entry.title}</p>
              {entry.symptoms.length > 0 && (
                <p className="text-muted">Symptoms: {entry.symptoms.join(', ')}</p>
              )}
              <Provenance source={entry.source} verification={entry.verification} />
            </div>
          </li>
        )
      })}
    </ol>
  )
}
