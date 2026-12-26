import { useState } from 'react'
import TextField from '../../components/common/TextField.jsx'
import DocumentItem from '../../features/admin/DocumentItem.jsx'
import { DOCUMENT_TYPE } from '../../features/admin/document-type.js'
import SearchBar from '../../features/admin/SearchBar.jsx'
import RecordSection from '../../features/health-records/RecordSection.jsx'
import { msg, t } from '../../i18n/index.js'

const STATUSES = [
  ['', msg('All documents')],
  ['pending', msg('Waiting for review')],
  ['approved', msg('Approved')],
  ['rejected', msg('Rejected')],
]

export default function AdminDocumentsPage() {
  const [filters, setFilters] = useState({})
  return (
    <>
      <SearchBar label={t('Title contains')} onSearch={setFilters}>
        <TextField
          label={t('Review')}
          name="status"
          as="select"
          options={STATUSES.map(([value, label]) => [value, t(label)])}
        />
      </SearchBar>
      <RecordSection
        key={JSON.stringify(filters)}
        recordType={DOCUMENT_TYPE}
        filters={filters}
        Item={DocumentItem}
      />
    </>
  )
}
