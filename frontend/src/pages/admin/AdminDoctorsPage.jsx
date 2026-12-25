import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { RotateCw, Tags } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import { doctorType } from '../../features/admin/directory-types.js'
import SearchBar from '../../features/admin/SearchBar.jsx'
import RecordSection from '../../features/health-records/RecordSection.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { getSpecialties } from '../../services/doctor-service.js'

function Directory({ specialties }) {
  const [filters, setFilters] = useState({})
  const recordType = useMemo(() => doctorType(specialties), [specialties])
  return (
    <>
      <SearchBar label="Name or hospital" onSearch={setFilters} />
      <RecordSection key={filters.search} recordType={recordType} filters={filters} />
    </>
  )
}

export default function AdminDoctorsPage() {
  const { data, error, retry } = useLoad(getSpecialties)
  if (error) {
    return (
      <div className="space-y-3">
        <ErrorMessage>The specialties could not be loaded.</ErrorMessage>
        <Button variant="secondary" icon={RotateCw} onClick={retry}>
          Try again
        </Button>
      </div>
    )
  }
  if (!data) return <p role="status">Loading…</p>
  if (data.length === 0) {
    return (
      <EmptyState icon={Tags}>
        Every doctor needs a specialty.{' '}
        <Link to="/admin-dashboard/specialties" className="text-link">
          Add a specialty
        </Link>{' '}
        first.
      </EmptyState>
    )
  }
  return <Directory specialties={data} />
}
