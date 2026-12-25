import { Check, X } from '../../components/common/icons.js'
import { answerRequest } from '../../services/admin-service.js'
import { formatDate, formatDateTime } from '../../utils/dates.js'
import ActionButtons from './ActionButtons.jsx'
import { REQUEST_STATUSES } from './request-statuses.js'

const LABELS = Object.fromEntries(REQUEST_STATUSES)

/** `onChange(request, message)` runs a change and reloads the list. */
export default function AdminRequestItem({ consultation, onChange }) {
  const { id, user_email: email, doctor_name: doctor, request_status: status } = consultation
  const answer = (value, message) => () => onChange(answerRequest(id, value), message)
  const decline = {
    label: 'Decline',
    icon: X,
    question: 'Decline this request? This cannot be undone.',
    run: answer('declined', `Request from ${email} declined.`),
  }
  const actions = {
    requested: [
      {
        label: 'Confirm',
        icon: Check,
        variant: 'primary',
        run: answer('confirmed', `Request from ${email} confirmed.`),
      },
      decline,
    ],
    confirmed: [
      {
        label: 'Mark completed',
        icon: Check,
        question: 'Mark this consultation as completed? This cannot be undone.',
        run: answer('completed', `Consultation for ${email} completed.`),
      },
      decline,
    ],
  }[status]

  return (
    <div className="flex flex-col gap-4 py-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1 break-words">
        <p className="text-sm font-medium text-primary">{LABELS[status]}</p>
        <h3 className="font-semibold">{email}</h3>
        <p className="text-muted">
          {doctor}, {consultation.specialty_name}, {consultation.facility}
        </p>
        {consultation.preferred_date && (
          <p className="text-muted">Preferred date: {formatDate(consultation.preferred_date)}</p>
        )}
        {consultation.message && <p className="whitespace-pre-line">{consultation.message}</p>}
        <p className="text-sm text-muted">Sent {formatDateTime(consultation.created_at)}</p>
      </div>
      {/* The key drops an open question once the status changes. */}
      {actions && <ActionButtons key={status} subject={`${email}, ${doctor}`} actions={actions} />}
    </div>
  )
}
