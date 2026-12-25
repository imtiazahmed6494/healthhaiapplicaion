import { CalendarClock } from '../components/common/icons.js'
import EmptyState from '../components/common/EmptyState.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import PagedListStatus from '../components/common/PagedListStatus.jsx'
import ConsultationItem from '../features/consultations/ConsultationItem.jsx'
import { usePagedList } from '../hooks/usePagedList.js'
import { listConsultations } from '../services/consultation-service.js'
import { t } from '../i18n/index.js'
import LinkedText from '../components/common/LinkedText.jsx'

export default function ConsultationsPage() {
  const list = usePagedList(listConsultations)
  return (
    <>
      <PageHeader title={t('Consultation requests')} />
      {list.status === 'ready' && list.count === 0 && (
        <EmptyState icon={CalendarClock}>
          <LinkedText
            text={t('You have not requested a consultation. Start by [finding a doctor].')}
            links={[{ to: '/doctors' }]}
          />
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
