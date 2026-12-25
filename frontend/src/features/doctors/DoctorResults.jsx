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
    <section aria-label="Results" className="mt-6">
      {list.status === 'ready' && (
        <p role="status" className="text-stone-600">
          {list.count === 0
            ? 'No doctors match your search.'
            : `${list.count} ${list.count === 1 ? 'doctor' : 'doctors'}`}
        </p>
      )}
      <ul className="divide-y divide-stone-200">
        {list.items.map((doctor) => (
          <li key={doctor.id} className="py-5 break-words">
            <Link to={`/doctors/${doctor.id}`} className="font-semibold text-teal-800 underline">
              {doctor.name}
            </Link>
            <p className="mb-2 text-stone-700">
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
