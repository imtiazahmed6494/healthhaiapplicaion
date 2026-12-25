import { Link } from 'react-router'
import { CalendarClock } from '../components/common/icons.js'
import EmptyState from '../components/common/EmptyState.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import PagedListStatus from '../components/common/PagedListStatus.jsx'
import ConsultationItem from '../features/consultations/ConsultationItem.jsx'
import { usePagedList } from '../hooks/usePagedList.js'
import { listConsultations } from '../services/consultation-service.js'

export default function ConsultationsPage() {
  const list = usePagedList(listConsultations)
  return (
    <>
      <PageHeader title="Consultation requests" />
      {list.status === 'ready' && list.count === 0 && (
        <EmptyState icon={CalendarClock}>
          You have not requested a consultation. Start by{' '}
          <Link to="/doctors" className="text-link">
            finding a doctor
          </Link>
          .
        </EmptyState>
      )}
      <ul className="card-list">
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
