import Provenance from '../../components/common/Provenance.jsx'
import { formatDate } from '../../utils/dates.js'

const KINDS = {
  incident: 'Incident',
  condition: 'Diagnosed',
  medication_started: 'Medication started',
  medication_ended: 'Medication end date',
  report: 'Report',
}

export default function TimelineList({ entries }) {
  return (
    <ol className="divide-y divide-stone-200">
      {entries.map((entry) => (
        <li
          key={`${entry.kind}-${entry.record_id}`}
          className="grid gap-1 py-5 sm:grid-cols-[11rem_1fr] sm:gap-6"
        >
          <time dateTime={entry.date} className="text-stone-600">
            {formatDate(entry.date)}
          </time>
          <div className="min-w-0 break-words">
            <p className="text-sm font-medium text-teal-800">{KINDS[entry.kind]}</p>
            <p className="font-semibold whitespace-pre-line">{entry.title}</p>
            {entry.symptoms.length > 0 && (
              <p className="text-stone-700">Symptoms: {entry.symptoms.join(', ')}</p>
            )}
            <Provenance source={entry.source} verification={entry.verification} />
          </div>
        </li>
      ))}
    </ol>
  )
}
