import { Activity, FileText, HeartPulse, Pill } from '../../components/common/icons.js'
import Provenance from '../../components/common/Provenance.jsx'
import { formatDate } from '../../utils/dates.js'
import { msg, t } from '../../i18n/index.js'

const KINDS = {
  incident: [msg('Incident'), Activity],
  condition: [msg('Diagnosed'), HeartPulse],
  medication_started: [msg('Medication started'), Pill],
  medication_ended: [msg('Medication end date'), Pill],
  report: [msg('Report'), FileText],
}

export default function TimelineList({ entries }) {
  return (
    <ol className="surface rounded-2xl px-5 py-6 empty:hidden sm:px-7">
      {entries.map((entry) => {
        const [label, Icon] = KINDS[entry.kind]
        return (
          <li key={`${entry.kind}-${entry.record_id}`} className="group relative flex gap-4 pb-8 last:pb-0">
            {/* The thread to the next, earlier event. */}
            <span
              aria-hidden="true"
              className="stitch-y absolute top-12 bottom-2 left-[1.1875rem] text-leaf group-last:hidden"
            />
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-white">
              <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </span>
            <div className="grid min-w-0 flex-1 gap-1 break-words">
              <time dateTime={entry.date} className="font-mono text-sm text-muted">
                {formatDate(entry.date)}
              </time>
              <p className="text-sm font-semibold text-primary">{t(label)}</p>
              <p className="text-lg leading-snug font-semibold whitespace-pre-line">{entry.title}</p>
              {entry.symptoms.length > 0 && (
                <p className="text-muted">
                  {t('Symptoms: {list}', { list: entry.symptoms.join(', ') })}
                </p>
              )}
              <Provenance source={entry.source} verification={entry.verification} />
            </div>
          </li>
        )
      })}
    </ol>
  )
}
