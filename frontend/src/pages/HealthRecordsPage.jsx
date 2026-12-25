import { Navigate, NavLink, useParams } from 'react-router'
import { RECORD_TYPES } from '../features/health-records/record-types.js'
import RecordSection from '../features/health-records/RecordSection.jsx'

const tabClass = ({ isActive }) =>
  `flex min-h-11 items-center border-b-2 px-1 font-medium ${
    isActive ? 'border-teal-800 text-teal-900' : 'border-transparent text-stone-600'
  }`

export default function HealthRecordsPage() {
  const { section } = useParams()
  const recordType = RECORD_TYPES.find(({ path }) => path === section)
  if (!recordType) return <Navigate to={`/health-records/${RECORD_TYPES[0].path}`} replace />
  return (
    <>
      <h1 className="text-3xl font-semibold">Health records</h1>
      <nav
        aria-label="Record types"
        className="my-6 flex flex-wrap gap-x-6 border-b border-stone-200"
      >
        {RECORD_TYPES.map(({ path, title }) => (
          <NavLink key={path} to={`/health-records/${path}`} className={tabClass}>
            {title}
          </NavLink>
        ))}
      </nav>
      <RecordSection key={recordType.type} recordType={recordType} />
    </>
  )
}
