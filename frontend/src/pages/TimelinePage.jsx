import { Link } from 'react-router'
import { History } from '../components/common/icons.js'
import EmptyState from '../components/common/EmptyState.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import PagedListStatus from '../components/common/PagedListStatus.jsx'
import TimelineList from '../features/timeline/TimelineList.jsx'
import { usePagedList } from '../hooks/usePagedList.js'
import { getTimeline } from '../services/health-service.js'

export default function TimelinePage() {
  const timeline = usePagedList(getTimeline)
  return (
    <>
      <PageHeader title="Health timeline">
        Your incidents, diagnoses, medication dates and reports, newest first. Records without a
        date are listed under{' '}
        <Link to="/health-records" className="text-link">
          Health records
        </Link>
        .
      </PageHeader>
      {timeline.status === 'ready' && timeline.count === 0 && (
        <EmptyState icon={History}>Nothing on your timeline yet.</EmptyState>
      )}
      <TimelineList entries={timeline.items} />
      <PagedListStatus list={timeline} />
    </>
  )
}
