import { Link } from 'react-router'
import { Database } from '../../components/common/icons.js'
import { tableLabel } from '../../features/admin/database/labels.js'
import TablesLoader from '../../features/admin/database/TablesLoader.jsx'
import { t } from '../../i18n/index.js'

export default function AdminDatabasePage() {
  return (
    <TablesLoader>
      {(tables) => (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {tables.map((table) => (
            <li key={table.name}>
              <Link
                to={`/admin-dashboard/database/${table.name}`}
                className="surface flex h-full items-center gap-4 rounded-2xl p-4 transition-colors hover:border-primary"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                  <Database aria-hidden="true" className="size-5.5" strokeWidth={1.75} />
                </span>
                {/* The spaces separate the parts for screen readers. */}
                <span className="min-w-0">
                  <span className="block font-semibold">{tableLabel(table)}</span>{' '}
                  <span className="block truncate text-sm text-muted">{table.name}</span>{' '}
                  <span className="block text-sm text-muted">
                    {t('{count} rows', { count: table.count })}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </TablesLoader>
  )
}
