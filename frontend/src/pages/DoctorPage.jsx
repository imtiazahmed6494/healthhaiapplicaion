import { useCallback } from 'react'
import { Link, useParams } from 'react-router'
import Button from '../components/common/Button.jsx'
import ErrorMessage from '../components/common/ErrorMessage.jsx'
import ConsultationForm from '../features/consultations/ConsultationForm.jsx'
import DirectoryStatus from '../features/doctors/DirectoryStatus.jsx'
import { useLoad } from '../hooks/useLoad.js'
import { getDoctor } from '../services/doctor-service.js'

function DoctorDetails({ doctor }) {
  const rows = [
    ['Specialty', doctor.specialty.name],
    ['About this specialty', doctor.specialty.description],
    ['Hospital or clinic', doctor.facility],
    ['City', doctor.city],
    ['Address', doctor.address],
    ['Contact', doctor.contact_information],
  ].filter(([, value]) => value)
  return (
    <>
      <h1 className="mb-3 text-3xl font-semibold break-words">{doctor.name}</h1>
      <DirectoryStatus status={doctor.verification_status} />
      <dl className="mt-6 max-w-2xl divide-y divide-stone-200 border-y border-stone-200">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr]">
            <dt className="text-stone-600">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

export default function DoctorPage() {
  const { id } = useParams()
  const { data, error, retry } = useLoad(useCallback(() => getDoctor(id), [id]))
  const missing = error?.response?.status === 404
  return (
    <>
      <Link to="/doctors" className="mb-6 inline-block font-medium text-teal-800 underline">
        All doctors
      </Link>
      {!data && !error && <p role="status">Loading…</p>}
      {data && (
        <>
          <DoctorDetails doctor={data} />
          <ConsultationForm doctor={data} />
        </>
      )}
      {missing && <h1 className="text-2xl font-semibold">This doctor is not in the directory</h1>}
      {error && !missing && (
        <div className="space-y-3">
          <ErrorMessage>This page could not be loaded.</ErrorMessage>
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
        </div>
      )}
    </>
  )
}
