import { Link } from 'react-router'
import { X } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { cancelConsultation } from '../../services/consultation-service.js'
import { formatDate } from '../../utils/dates.js'
import DirectoryStatus from '../doctors/DirectoryStatus.jsx'

const STATUSES = {
  requested: 'Waiting for an answer',
  confirmed: 'Confirmed',
  declined: 'Declined',
  completed: 'Completed',
  cancelled: 'Cancelled by you',
}
const CANCELLABLE = ['requested', 'confirmed']

export default function ConsultationItem({ consultation, onChange }) {
  const { error, status, submit } = useFormSubmit()
  const { doctor, request_status: requestStatus } = consultation

  async function handleCancel() {
    if (await submit(() => cancelConsultation(consultation.id))) onChange()
  }

  return (
    <div className="flex flex-col gap-4 py-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1 break-words">
        <p
          className={`mb-2 w-fit rounded-lg px-2.5 py-1 text-sm font-medium ${
            CANCELLABLE.includes(requestStatus)
              ? 'bg-primary-soft text-primary-dark'
              : 'bg-slate-200/70 text-ink'
          }`}
        >
          {STATUSES[requestStatus]}
        </p>
        <Link to={`/doctors/${doctor.id}`} className="text-link font-semibold">
          {doctor.name}
        </Link>
        <p className="text-muted">
          {doctor.specialty.name}, {doctor.facility}, {doctor.city}
        </p>
        {consultation.preferred_date && (
          <p className="text-muted">Preferred date: {formatDate(consultation.preferred_date)}</p>
        )}
        {consultation.message && (
          <p className="whitespace-pre-line text-muted">{consultation.message}</p>
        )}
        <DirectoryStatus status={doctor.verification_status} />
        {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      </div>
      {CANCELLABLE.includes(requestStatus) && (
        <Button
          variant="secondary"
          icon={X}
          aria-label={`Cancel request for ${doctor.name}`}
          onClick={handleCancel}
          disabled={status === 'pending'}
          className="shrink-0"
        >
          Cancel request
        </Button>
      )}
    </div>
  )
}
