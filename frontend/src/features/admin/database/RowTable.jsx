import { Fragment, useState } from 'react'
import { Pencil, Trash2 } from '../../../components/common/icons.js'
import { t } from '../../../i18n/index.js'
import DeleteRow from './DeleteRow.jsx'
import { formatCell } from './format-cell.js'
import { columnLabel, tableLabel } from './labels.js'

const iconButton =
  'grid size-11 cursor-pointer place-items-center rounded-xl transition-colors hover:bg-primary/10'

/** The rows as a table that scrolls sideways when it is too wide. */
export default function RowTable({ table, rows, onEdit, onDelete }) {
  const [deleting, setDeleting] = useState(null) // a row id
  const columns = table.columns.map((name) => table.fields.find((field) => field.name === name))
  return (
    <div
      role="region"
      aria-label={tableLabel(table)}
      tabIndex={0}
      // `relative` keeps the hidden heading inside, so that phones do not scroll the page sideways.
      className="surface relative overflow-x-auto rounded-2xl"
    >
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-muted">
          <tr>
            {columns.map(({ name }) => (
              <th key={name} scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                {columnLabel(name)}
              </th>
            ))}
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">{t('Actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <Fragment key={row.id}>
              <tr className="hover:bg-primary-soft">
                {columns.map((field) => (
                  <td key={field.name} className="max-w-64 truncate px-4 py-2">
                    {formatCell(row, field)}
                  </td>
                ))}
                <td className="px-2 py-1">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      aria-label={t('Edit {item}', { item: row.label })}
                      onClick={() => onEdit(row)}
                      className={`${iconButton} text-primary`}
                    >
                      <Pencil aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      aria-label={t('Delete {item}', { item: row.label })}
                      onClick={() => setDeleting(row.id)}
                      className={`${iconButton} text-red-800`}
                    >
                      <Trash2 aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </td>
              </tr>
              {deleting === row.id && (
                <tr className="bg-red-50">
                  <td colSpan={columns.length + 1} className="px-4 py-4">
                    <DeleteRow
                      table={table}
                      row={row}
                      onDelete={() => onDelete(row)}
                      onCancel={() => setDeleting(null)}
                    />
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}
