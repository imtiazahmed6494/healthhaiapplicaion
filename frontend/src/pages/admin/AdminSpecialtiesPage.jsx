import { SPECIALTY_TYPE } from '../../features/admin/directory-types.js'
import RecordSection from '../../features/health-records/RecordSection.jsx'

export default function AdminSpecialtiesPage() {
  return <RecordSection recordType={SPECIALTY_TYPE} />
}
