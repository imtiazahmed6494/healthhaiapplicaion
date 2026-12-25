import { useCallback } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, RotateCw } from '../components/common/icons.js'
import Button from '../components/common/Button.jsx'
import ErrorMessage from '../components/common/ErrorMessage.jsx'
import ConsultationForm from '../features/consultations/ConsultationForm.jsx'
import DirectoryStatus from '../features/doctors/DirectoryStatus.jsx'
import { useLoad } from '../hooks/useLoad.js'
import { getDoctor } from '../services/doctor-service.js'
import { t } from '../i18n/index.js'
import { directoryText } from '../i18n/directory.js'

function DoctorDetails({ doctor }) {
  const rows = [
    [t('Specialty'), directoryText(doctor.specialty.name)],
    [t('About this specialty'), directoryText(doctor.specialty.description)],
    [t('Hospital or clinic'), directoryText(doctor.facility)],
    [t('City'), directoryText(doctor.city)],
    [t('Address'), doctor.address],
    [t('Contact'), doctor.contact_information],
  ].filter(([, value]) => value)
  return (
    <div className="card max-w-3xl">
      <h1 className="mb-3 text-2xl font-semibold tracking-tight break-words sm:text-3xl">
        {directoryText(doctor.name)}
      </h1>
      <DirectoryStatus status={doctor.verification_status} />
      <dl className="mt-6 divide-y divide-line border-t border-line">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-3.5 last:pb-0 sm:grid-cols-[12rem_1fr]">
            <dt className="text-muted">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default function DoctorPage() {
  const { id } = useParams()
  const { data, error, retry } = useLoad(useCallback(() => getDoctor(id), [id]))
  const missing = error?.response?.status === 404
  return (
    <>
      <Link to="/doctors" className="text-link mb-6 hidden min-h-11 items-center gap-2 lg:inline-flex">
        <ArrowLeft aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
        {t('All doctors')}
      </Link>
      {!data && !error && <p role="status">{t('Loading…')}</p>}
      {data && (
        <>
          <DoctorDetails doctor={data} />
          <ConsultationForm doctor={data} />
        </>
      )}
      {missing && (
        <h1 className="text-2xl font-semibold">{t('This doctor is not in the directory')}</h1>
      )}
      {error && !missing && (
        <div className="space-y-3">
          <ErrorMessage>{t('This page could not be loaded.')}</ErrorMessage>
          <Button variant="secondary" icon={RotateCw} onClick={retry}>
            {t('Try again')}
          </Button>
        </div>
      )}
    </>
  )
}
