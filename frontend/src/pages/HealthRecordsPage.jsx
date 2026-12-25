import { Navigate, useParams } from 'react-router'
import PageHeader from '../components/common/PageHeader.jsx'
import TabNav from '../components/common/TabNav.jsx'
import { ICONS } from '../features/health-records/record-icons.js'
import { RECORD_TYPES } from '../features/health-records/record-types.js'
import RecordSection from '../features/health-records/RecordSection.jsx'

const TABS = RECORD_TYPES.map(({ path, type, title }) => ({
  to: `/health-records/${path}`,
  label: title,
  icon: ICONS[type],
}))

export default function HealthRecordsPage() {
  const { section } = useParams()
  const recordType = RECORD_TYPES.find(({ path }) => path === section)
  if (!recordType) return <Navigate to={`/health-records/${RECORD_TYPES[0].path}`} replace />
  return (
    <>
      <PageHeader title="Health records" />
      <TabNav label="Record types" tabs={TABS} />
      <RecordSection key={recordType.type} recordType={recordType} />
    </>
  )
}
