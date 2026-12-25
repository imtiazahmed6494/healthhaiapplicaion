import { useCallback, useState } from 'react'
import { CalendarClock } from '../../components/common/icons.js'
import EmptyState from '../../components/common/EmptyState.jsx'
import PagedListStatus from '../../components/common/PagedListStatus.jsx'
import SectionTitle from '../../components/common/SectionTitle.jsx'
import TextField from '../../components/common/TextField.jsx'
import AdminRequestItem from '../../features/admin/AdminRequestItem.jsx'
import { REQUEST_STATUSES } from '../../features/admin/request-statuses.js'
import { useAnnouncedList } from '../../features/admin/useAnnouncedList.js'
import { listRequests } from '../../services/admin-service.js'
import { t } from '../../i18n/index.js'

function Requests({ status }) {
  const { list, announcement, headingRef, change } = useAnnouncedList(
    useCallback((page) => listRequests(status, page), [status]),
  )
  return (
    <section aria-labelledby="requests">
      <SectionTitle id="requests" ref={headingRef} tabIndex={-1} icon={CalendarClock}>
        {t('Consultation requests')}
      </SectionTitle>
      <p role="status" className="my-4 min-h-6 text-muted">
        {announcement}
      </p>
      {list.status === 'ready' && list.count === 0 && (
        <EmptyState icon={CalendarClock}>{t('No requests here.')}</EmptyState>
      )}
      <ul className="card-list">
        {list.items.map((consultation) => (
          <li key={consultation.id}>
            <AdminRequestItem consultation={consultation} onChange={change} />
          </li>
        ))}
      </ul>
      <PagedListStatus list={list} />
    </section>
  )
}

export default function AdminRequestsPage() {
  const [status, setStatus] = useState('requested')
  return (
    <>
      <div className="mb-8 max-w-xs">
        <TextField
          label={t('Show')}
          as="select"
          options={[
            ...REQUEST_STATUSES.map(([value, label]) => [value, t(label)]),
            ['', t('All requests')],
          ]}
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        />
      </div>
      <Requests key={status} status={status} />
    </>
  )
}
