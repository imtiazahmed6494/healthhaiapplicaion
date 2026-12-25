import { Link } from 'react-router'
import { ClipboardList, History } from '../components/common/icons.js'
import EmptyState from '../components/common/EmptyState.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import PagedListStatus from '../components/common/PagedListStatus.jsx'
import SectionTitle from '../components/common/SectionTitle.jsx'
import { useAuth } from '../context/auth-context.js'
import TodaysReminders from '../features/reminders/TodaysReminders.jsx'
import TimelineList from '../features/timeline/TimelineList.jsx'
import { usePagedList } from '../hooks/usePagedList.js'
import { getTimeline } from '../services/health-service.js'

const RECENT = 3

export default function DashboardPage() {
  const { user } = useAuth()
  const timeline = usePagedList(getTimeline)
  const isEmpty = timeline.status === 'ready' && timeline.count === 0
  return (
    <div>
      <PageHeader title="Dashboard">Signed in as {user.email}</PageHeader>
      <div className="grid items-start gap-10 xl:grid-cols-[20rem_minmax(0,1fr)] xl:gap-8">
        <TodaysReminders />
        <section aria-labelledby="recent">
          <SectionTitle id="recent" icon={History}>
            Recent health events
          </SectionTitle>
          <div className="mt-4">
            {isEmpty ? (
              <EmptyState icon={ClipboardList}>
                Nothing here yet. Start with your{' '}
                <Link to="/health-records/conditions" className="text-link">
                  conditions
                </Link>
                ,{' '}
                <Link to="/health-records/allergies" className="text-link">
                  allergies
                </Link>{' '}
                or{' '}
                <Link to="/health-records/medications" className="text-link">
                  medications
                </Link>
                .
              </EmptyState>
            ) : (
              <TimelineList entries={timeline.items.slice(0, RECENT)} />
            )}
          </div>
          <PagedListStatus list={{ ...timeline, hasMore: false }} />
          {timeline.count > RECENT && (
            <Link to="/health-timeline" className="text-link mt-4 inline-block">
              See all {timeline.count} events
            </Link>
          )}
        </section>
      </div>
      <p className="mt-10 text-muted">The AI assistant is not available yet.</p>
    </div>
  )
}
