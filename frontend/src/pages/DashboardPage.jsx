import { Link } from 'react-router'
import { ClipboardList, History } from '../components/common/icons.js'
import EmptyState from '../components/common/EmptyState.jsx'
import PagedListStatus from '../components/common/PagedListStatus.jsx'
import StitchedPulse from '../components/common/StitchedPulse.jsx'
import SectionTitle from '../components/common/SectionTitle.jsx'
import { useAuth } from '../context/auth-context.js'
import QuickLinks from '../features/dashboard/QuickLinks.jsx'
import TodaysReminders from '../features/reminders/TodaysReminders.jsx'
import TimelineList from '../features/timeline/TimelineList.jsx'
import { usePagedList } from '../hooks/usePagedList.js'
import { getTimeline } from '../services/health-service.js'
import { formatDate, today } from '../utils/dates.js'
import { t } from '../i18n/index.js'
import LinkedText from '../components/common/LinkedText.jsx'

const RECENT = 3

export default function DashboardPage() {
  const { user } = useAuth()
  const timeline = usePagedList(getTimeline)
  const isEmpty = timeline.status === 'ready' && timeline.count === 0
  return (
    <div>
      <div className="rise on-dark relative overflow-hidden rounded-2xl bg-linear-to-r from-primary-dark to-primary px-6 pt-7 pb-18 sm:px-10 sm:pt-10 lg:pb-24">
        <StitchedPulse className="sew absolute top-6 right-0 h-36 text-mint max-xl:hidden" />
        <p className="font-mono text-sm">{formatDate(today())}</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-white sm:text-6xl">{t('Dashboard')}</h1>
        <p className="relative mt-3 break-words">{t('Signed in as {email}', { email: user.email })}</p>
      </div>
      <QuickLinks />
      <div className="mt-10 grid items-start gap-10 xl:grid-cols-[20rem_minmax(0,1fr)] xl:gap-8">
        <TodaysReminders />
        <section aria-labelledby="recent">
          <SectionTitle id="recent" icon={History}>
            {t('Recent health events')}
          </SectionTitle>
          <div className="mt-4">
            {isEmpty ? (
              <EmptyState icon={ClipboardList}>
                <LinkedText
                  text={t(
                    'Nothing here yet. Start with your [conditions], [allergies] or [medications].',
                  )}
                  links={[
                    { to: '/health-records/conditions' },
                    { to: '/health-records/allergies' },
                    { to: '/health-records/medications' },
                  ]}
                />
              </EmptyState>
            ) : (
              <TimelineList entries={timeline.items.slice(0, RECENT)} />
            )}
          </div>
          <PagedListStatus list={{ ...timeline, hasMore: false }} />
          {timeline.count > RECENT && (
            <Link to="/health-timeline" className="text-link mt-4 inline-block">
              {t('See all {count} events', { count: timeline.count })}
            </Link>
          )}
        </section>
      </div>
    </div>
  )
}
