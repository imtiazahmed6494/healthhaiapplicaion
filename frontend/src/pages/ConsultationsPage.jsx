import { Link } from 'react-router'
import PagedListStatus from '../components/common/PagedListStatus.jsx'
import ConsultationItem from '../features/consultations/ConsultationItem.jsx'
import { usePagedList } from '../hooks/usePagedList.js'
import { listConsultations } from '../services/consultation-service.js'

export default function ConsultationsPage() {
  const list = usePagedList(listConsultations)
  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold">Consultation requests</h1>
      {list.status === 'ready' && list.count === 0 && (
        <p className="text-stone-600">
          You have not requested a consultation. Start by{' '}
          <Link to="/doctors" className="font-medium text-teal-800 underline">
            finding a doctor
          </Link>
          .
        </p>
      )}
      <ul className="divide-y divide-stone-200">
        {list.items.map((consultation) => (
          <li key={consultation.id}>
            <ConsultationItem consultation={consultation} onChange={list.reload} />
          </li>
        ))}
      </ul>
      <PagedListStatus list={list} />
    </>
  )
}
