import { Link } from 'react-router'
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
    <div className="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1 break-words">
        <p className="font-medium text-teal-800">{STATUSES[requestStatus]}</p>
        <Link to={`/doctors/${doctor.id}`} className="font-semibold underline">
          {doctor.name}
        </Link>
        <p className="text-stone-700">
          {doctor.specialty.name}, {doctor.facility}, {doctor.city}
        </p>
        {consultation.preferred_date && (
          <p className="text-stone-700">
            Preferred date: {formatDate(consultation.preferred_date)}
          </p>
        )}
        {consultation.message && (
          <p className="whitespace-pre-line text-stone-700">{consultation.message}</p>
        )}
        <DirectoryStatus status={doctor.verification_status} />
        {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      </div>
      {CANCELLABLE.includes(requestStatus) && (
        <Button
          variant="secondary"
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
