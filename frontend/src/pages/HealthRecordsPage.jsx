import { Navigate, NavLink, useParams } from 'react-router'
import PageHeader from '../components/common/PageHeader.jsx'
import { ICONS } from '../features/health-records/record-icons.js'
import { RECORD_TYPES } from '../features/health-records/record-types.js'
import RecordSection from '../features/health-records/RecordSection.jsx'

const tabClass = ({ isActive }) =>
  `flex min-h-11 items-center gap-2 rounded-xl px-2 font-medium sm:px-3 transition-colors ${
    isActive ? 'bg-primary text-white' : 'text-muted hover:bg-white/80 hover:text-ink'
  }`

export default function HealthRecordsPage() {
  const { section } = useParams()
  const recordType = RECORD_TYPES.find(({ path }) => path === section)
  if (!recordType) return <Navigate to={`/health-records/${RECORD_TYPES[0].path}`} replace />
  return (
    <>
      <PageHeader title="Health records" />
      <nav
        aria-label="Record types"
        className="glass mb-8 grid grid-cols-2 gap-1 rounded-2xl p-1.5 sm:flex sm:flex-wrap"
      >
        {RECORD_TYPES.map(({ path, type, title }) => {
          const Icon = ICONS[type]
          return (
            <NavLink key={path} to={`/health-records/${path}`} className={tabClass}>
              <Icon aria-hidden="true" className="size-4.5 shrink-0" strokeWidth={1.75} />
              {title}
            </NavLink>
          )
        })}
      </nav>
      <RecordSection key={recordType.type} recordType={recordType} />
    </>
  )
}
