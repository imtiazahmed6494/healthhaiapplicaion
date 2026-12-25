import { Link } from 'react-router'
import PagedListStatus from '../components/common/PagedListStatus.jsx'
import { useAuth } from '../context/auth-context.js'
import TodaysReminders from '../features/reminders/TodaysReminders.jsx'
import TimelineList from '../features/timeline/TimelineList.jsx'
import { usePagedList } from '../hooks/usePagedList.js'
import { getTimeline } from '../services/health-service.js'

const RECENT = 3
const linkClass = 'font-medium text-teal-800 underline'

export default function DashboardPage() {
  const { user } = useAuth()
  const timeline = usePagedList(getTimeline)
  const isEmpty = timeline.status === 'ready' && timeline.count === 0
  return (
    <div className="max-w-2xl space-y-12">
      <div>
        <h1 className="text-3xl font-semibold">Dashboard</h1>
        <p className="mt-2 break-words text-stone-600">Signed in as {user.email}</p>
      </div>
      <TodaysReminders />
      <section aria-labelledby="recent">
        <h2 id="recent" className="text-xl font-semibold">
          Recent health events
        </h2>
        {isEmpty ? (
          <p className="mt-3 text-stone-600">
            Nothing here yet. Start with your{' '}
            <Link to="/health-records/conditions" className={linkClass}>
              conditions
            </Link>
            ,{' '}
            <Link to="/health-records/allergies" className={linkClass}>
              allergies
            </Link>{' '}
            or{' '}
            <Link to="/health-records/medications" className={linkClass}>
              medications
            </Link>
            .
          </p>
        ) : (
          <TimelineList entries={timeline.items.slice(0, RECENT)} />
        )}
        <PagedListStatus list={{ ...timeline, hasMore: false }} />
        {timeline.count > RECENT && (
          <Link to="/health-timeline" className={linkClass}>
            See all {timeline.count} events
          </Link>
        )}
      </section>
      <p className="text-stone-600">The AI assistant is not available yet.</p>
    </div>
  )
}
