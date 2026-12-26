import { Navigate, useParams } from 'react-router'
import PageHeader from '../components/common/PageHeader.jsx'
import TabNav from '../components/common/TabNav.jsx'
import { ICONS } from '../features/health-records/record-icons.js'
import { RECORD_TYPES } from '../features/health-records/record-types.js'
import RecordSection from '../features/health-records/RecordSection.jsx'
import { t } from '../i18n/index.js'

export default function HealthRecordsPage() {
  const { section } = useParams()
  const recordType = RECORD_TYPES.find(({ path }) => path === section)
  if (!recordType) return <Navigate to={`/health-records/${RECORD_TYPES[0].path}`} replace />
  const tabs = RECORD_TYPES.map(({ path, type, title }) => ({
    to: `/health-records/${path}`,
    label: t(title),
    icon: ICONS[type],
  }))
  return (
    <>
      <PageHeader title={t('Health records')}>
        {t('The administrators of this app can see and change the health records and chats you save.')}
      </PageHeader>
      <TabNav label={t('Record types')} tabs={tabs} />
      <RecordSection key={recordType.type} recordType={recordType} />
    </>
  )
}
