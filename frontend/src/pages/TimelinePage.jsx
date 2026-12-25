import { History } from '../components/common/icons.js'
import EmptyState from '../components/common/EmptyState.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import PagedListStatus from '../components/common/PagedListStatus.jsx'
import TimelineList from '../features/timeline/TimelineList.jsx'
import { usePagedList } from '../hooks/usePagedList.js'
import { getTimeline } from '../services/health-service.js'
import { t } from '../i18n/index.js'
import LinkedText from '../components/common/LinkedText.jsx'

export default function TimelinePage() {
  const timeline = usePagedList(getTimeline)
  return (
    <>
      <PageHeader title={t('Health timeline')}>
        <LinkedText
          text={t(
            'Your incidents, diagnoses, medication dates and reports, newest first. Records without a date are listed under [Health records].',
          )}
          links={[{ to: '/health-records' }]}
        />
      </PageHeader>
      {timeline.status === 'ready' && timeline.count === 0 && (
        <EmptyState icon={History}>{t('Nothing on your timeline yet.')}</EmptyState>
      )}
      <TimelineList entries={timeline.items} />
      <PagedListStatus list={timeline} />
    </>
  )
}
