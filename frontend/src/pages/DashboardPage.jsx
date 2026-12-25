import { Link } from 'react-router'
import { ClipboardList, HeartPulse, History, Info } from '../components/common/icons.js'
import EmptyState from '../components/common/EmptyState.jsx'
import PagedListStatus from '../components/common/PagedListStatus.jsx'
import SectionTitle from '../components/common/SectionTitle.jsx'
import { useAuth } from '../context/auth-context.js'
import QuickLinks from '../features/dashboard/QuickLinks.jsx'
import TodaysReminders from '../features/reminders/TodaysReminders.jsx'
import TimelineList from '../features/timeline/TimelineList.jsx'
import { usePagedList } from '../hooks/usePagedList.js'
import { getTimeline } from '../services/health-service.js'
import { formatDate, today } from '../utils/dates.js'

const RECENT = 3

export default function DashboardPage() {
  const { user } = useAuth()
  const timeline = usePagedList(getTimeline)
  const isEmpty = timeline.status === 'ready' && timeline.count === 0
  return (
    <div>
      <div className="relative mb-6 overflow-hidden rounded-2xl bg-linear-to-br from-primary to-primary-dark p-6 text-white shadow-glass sm:p-8">
        <HeartPulse
          aria-hidden="true"
          className="absolute -right-6 -bottom-12 size-48 opacity-10"
          strokeWidth={1}
        />
        <p className="text-sm">{formatDate(today())}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Dashboard</h1>
        <p className="mt-2 break-words">Signed in as {user.email}</p>
      </div>
      <QuickLinks />
      <div className="mt-10 grid items-start gap-10 xl:grid-cols-[20rem_minmax(0,1fr)] xl:gap-8">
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
      <div className="mt-10 flex gap-3 rounded-2xl border border-line bg-white/40 px-5 py-4 text-muted">
        <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} />
        <p>The AI assistant is not available yet.</p>
      </div>
    </div>
  )
}
