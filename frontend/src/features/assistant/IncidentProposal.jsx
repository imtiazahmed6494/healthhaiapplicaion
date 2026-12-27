import { useState } from 'react'
import { Check, ClipboardList } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import TextField from '../../components/common/TextField.jsx'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { saveIncident } from '../../services/assistant-service.js'
import { today } from '../../utils/dates.js'
import { t } from '../../i18n/index.js'
import LinkedText from '../../components/common/LinkedText.jsx'
import { severityLabel } from '../health-records/record-types.js'

/** An incident the assistant prepared. Nothing is saved until the user presses the button. */
export default function IncidentProposal({ message }) {
  const proposal = message.incident_proposal
  const [date, setDate] = useState(proposal.incident_date ?? today())
  const { error, status, submit } = useFormSubmit()

  if (message.incident_saved || status === 'done') {
    return (
      <p role="status" className="surface flex items-center gap-2 rounded-2xl px-4 py-3">
        <Check aria-hidden="true" className="size-5 shrink-0 text-primary" strokeWidth={1.75} />
        <span>
          <LinkedText
            text={t('Saved in your [health records].')}
            links={[{ to: '/health-records/incidents' }]}
          />
        </span>
      </p>
    )
  }

  const details = [
    [t('Symptoms'), proposal.symptoms.join(', ')],
    [t('Duration'), proposal.duration],
    [t('Severity'), severityLabel(proposal.user_reported_severity)],
  ].filter(([, value]) => value)

  function handleSubmit(event) {
    event.preventDefault()
    submit(() => saveIncident(message.id, date))
  }

  return (
    <form onSubmit={handleSubmit} className="surface space-y-4 rounded-2xl p-4 sm:p-5">
      <div>
        <h2 className="flex items-center gap-2 font-semibold">
          <ClipboardList
            aria-hidden="true"
            className="size-5 shrink-0 text-primary"
            strokeWidth={1.75}
          />
          {t('Save this to your health records?')}
        </h2>
        <p className="mt-1 text-sm text-muted">{t('Not saved yet. Check it first.')}</p>
      </div>
      <p className="break-words whitespace-pre-line">{proposal.description}</p>
      {details.length > 0 && (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
          {details.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <TextField
        label={t('Date it happened')}
        type="date"
        required
        max={today()}
        value={date}
        onChange={(event) => setDate(event.target.value)}
        error={error.fields.incident_date}
      />
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      <Button type="submit" icon={Check} disabled={status === 'pending'}>
        {t('Save to my records')}
      </Button>
    </form>
  )
}
