import { Link } from 'react-router'
import PagedListStatus from '../components/common/PagedListStatus.jsx'
import TimelineList from '../features/timeline/TimelineList.jsx'
import { usePagedList } from '../hooks/usePagedList.js'
import { getTimeline } from '../services/health-service.js'

export default function TimelinePage() {
  const timeline = usePagedList(getTimeline)
  return (
    <>
      <h1 className="text-3xl font-semibold">Health timeline</h1>
      <p className="mt-2 mb-6 max-w-2xl text-stone-600">
        Your incidents, diagnoses, medication dates and reports, newest first. Records without a
        date are listed under{' '}
        <Link to="/health-records" className="font-medium text-teal-800 underline">
          Health records
        </Link>
        .
      </p>
      {timeline.status === 'ready' && timeline.count === 0 && (
        <p className="py-6 text-stone-600">Nothing on your timeline yet.</p>
      )}
      <TimelineList entries={timeline.items} />
      <PagedListStatus list={timeline} />
    </>
  )
}
