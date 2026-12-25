import { useMemo, useState } from 'react'
import { RotateCw, Tags } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import { doctorType } from '../../features/admin/directory-types.js'
import SearchBar from '../../features/admin/SearchBar.jsx'
import RecordSection from '../../features/health-records/RecordSection.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { getSpecialties } from '../../services/doctor-service.js'
import { withEnglishSearch } from '../../i18n/directory.js'
import { t } from '../../i18n/index.js'
import LinkedText from '../../components/common/LinkedText.jsx'

function Directory({ specialties }) {
  const [filters, setFilters] = useState({})
  const recordType = useMemo(() => doctorType(specialties), [specialties])
  return (
    <>
      <SearchBar label={t('Name or hospital')} onSearch={({ search }) => setFilters(withEnglishSearch(search))} />
      <RecordSection key={filters.search} recordType={recordType} filters={filters} />
    </>
  )
}

export default function AdminDoctorsPage() {
  const { data, error, retry } = useLoad(getSpecialties)
  if (error) {
    return (
      <div className="space-y-3">
        <ErrorMessage>{t('The specialties could not be loaded.')}</ErrorMessage>
        <Button variant="secondary" icon={RotateCw} onClick={retry}>
          {t('Try again')}
        </Button>
      </div>
    )
  }
  if (!data) return <p role="status">{t('Loading…')}</p>
  if (data.length === 0) {
    return (
      <EmptyState icon={Tags}>
        <LinkedText
          text={t('Every doctor needs a specialty. [Add a specialty] first.')}
          links={[{ to: '/admin-dashboard/specialties' }]}
        />
      </EmptyState>
    )
  }
  return <Directory specialties={data} />
}
