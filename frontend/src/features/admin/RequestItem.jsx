import { Check, X } from '../../components/common/icons.js'
import { formatDate, formatDateTime } from '../../utils/dates.js'
import ActionButtons from './ActionButtons.jsx'
import { REQUEST_STATUSES } from './request-statuses.js'
import { t } from '../../i18n/index.js'
import { directoryText } from '../../i18n/directory.js'

const LABELS = Object.fromEntries(REQUEST_STATUSES)

/**
 * `answerRequest(id, status)` saves an answer. `onChange(request, message)` runs a change and
 * reloads the list. `showDoctor` names the doctor, for people who see more than one doctor's requests.
 */
export default function RequestItem({ consultation, answerRequest, onChange, showDoctor }) {
  const { id, user_email: email, doctor_name: doctor, request_status: status } = consultation
  const answer = (value, message) => () => onChange(answerRequest(id, value), message)
  const decline = {
    label: t('Decline'),
    icon: X,
    question: t('Decline this request? This cannot be undone.'),
    run: answer('declined', t('Request from {email} declined.', { email })),
  }
  const actions = {
    requested: [
      {
        label: t('Confirm'),
        icon: Check,
        variant: 'primary',
        run: answer('confirmed', t('Request from {email} confirmed.', { email })),
      },
      decline,
    ],
    confirmed: [
      {
        label: t('Mark completed'),
        icon: Check,
        question: t('Mark this consultation as completed? This cannot be undone.'),
        run: answer('completed', t('Consultation for {email} completed.', { email })),
      },
      decline,
    ],
  }[status]

  return (
    <div className="flex flex-col gap-4 py-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1 break-words">
        <p className="text-sm font-medium text-primary">{t(LABELS[status])}</p>
        <h3 className="font-semibold">{email}</h3>
        {showDoctor && (
          <p className="text-muted">
            {[doctor, consultation.specialty_name, consultation.facility].map(directoryText).join(', ')}
          </p>
        )}
        {consultation.preferred_date && (
          <p className="text-muted">
            {t('Preferred date: {date}', { date: formatDate(consultation.preferred_date) })}
          </p>
        )}
        {consultation.message && <p className="whitespace-pre-line">{consultation.message}</p>}
        <p className="text-sm text-muted">
          {t('Sent {time}', { time: formatDateTime(consultation.created_at) })}
        </p>
      </div>
      {/* The key drops an open question once the status changes. */}
      {actions && <ActionButtons key={status} subject={`${email}, ${directoryText(doctor)}`} actions={actions} />}
    </div>
  )
}
