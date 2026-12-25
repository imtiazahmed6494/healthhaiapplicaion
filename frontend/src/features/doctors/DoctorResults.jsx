import { useCallback } from 'react'
import { Link } from 'react-router'
import PagedListStatus from '../../components/common/PagedListStatus.jsx'
import { usePagedList } from '../../hooks/usePagedList.js'
import { searchDoctors } from '../../services/doctor-service.js'
import DirectoryStatus from './DirectoryStatus.jsx'

export default function DoctorResults({ search, specialty, city }) {
  const list = usePagedList(
    useCallback(
      (page) => searchDoctors({ search, specialty, city }, page),
      [search, specialty, city],
    ),
  )
  return (
    <section aria-label="Results" className="mt-8">
      {list.status === 'ready' && (
        <p role="status" className="text-muted">
          {list.count === 0
            ? 'No doctors match your search.'
            : `${list.count} ${list.count === 1 ? 'doctor' : 'doctors'}`}
        </p>
      )}
      <ul className="mt-4 grid gap-4 xl:grid-cols-2">
        {list.items.map((doctor) => (
          <li key={doctor.id} className="card break-words sm:p-6">
            <Link to={`/doctors/${doctor.id}`} className="text-link font-semibold">
              {doctor.name}
            </Link>
            <p className="mt-1 mb-4 text-muted">
              {doctor.specialty.name}, {doctor.facility}, {doctor.city}
            </p>
            <DirectoryStatus status={doctor.verification_status} />
          </li>
        ))}
      </ul>
      <PagedListStatus list={list} />
    </section>
  )
}
