import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft } from '../../components/common/icons.js'
import SearchBar from '../../features/admin/SearchBar.jsx'
import TablesLoader from '../../features/admin/database/TablesLoader.jsx'
import TableSection from '../../features/admin/database/TableSection.jsx'
import { t } from '../../i18n/index.js'

function TableView({ table }) {
  const [search, setSearch] = useState('')
  return (
    <>
      <SearchBar label={t('Search rows')} onSearch={(values) => setSearch(values.search)} />
      <TableSection key={search} table={table} search={search} />
    </>
  )
}

export default function AdminTablePage() {
  const { table: name } = useParams()
  return (
    <>
      <Link
        to="/admin-dashboard/database"
        className="text-link mb-4 inline-flex min-h-11 items-center gap-2"
      >
        <ArrowLeft aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
        {t('All tables')}
      </Link>
      <TablesLoader>
        {(tables) => {
          const table = tables.find((candidate) => candidate.name === name)
          return table ? (
            <TableView key={name} table={table} />
          ) : (
            <p>{t('This table does not exist.')}</p>
          )
        }}
      </TablesLoader>
    </>
  )
}
