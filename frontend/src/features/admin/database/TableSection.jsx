import { useCallback, useMemo, useState } from 'react'
import { Database, Plus } from '../../../components/common/icons.js'
import Button from '../../../components/common/Button.jsx'
import EmptyState from '../../../components/common/EmptyState.jsx'
import PagedListStatus from '../../../components/common/PagedListStatus.jsx'
import SectionTitle from '../../../components/common/SectionTitle.jsx'
import { useHistoryState } from '../../../hooks/useHistoryState.js'
import { t } from '../../../i18n/index.js'
import { rowsPath } from '../../../services/admin-service.js'
import {
  createRecord,
  deleteRecord,
  listRecords,
  updateRecord,
} from '../../../services/health-service.js'
import FormPanel from '../../health-records/FormPanel.jsx'
import { useAnnouncedList } from '../useAnnouncedList.js'
import { tableLabel } from './labels.js'
import RowForm from './RowForm.jsx'
import RowTable from './RowTable.jsx'

const NEW = 'new'

/** One table: its rows, and a form that adds or edits one. */
export default function TableSection({ table, search }) {
  const path = rowsPath(table.name)
  const { list, announcement, headingRef, change } = useAnnouncedList(
    useCallback((page) => listRecords(path, page, { search }), [path, search]),
  )
  const [editing, openForm, closeForm] = useHistoryState('editing') // null, NEW or a row id
  // Kept apart from the list, which starts again at page one after a change.
  const [opened, setOpened] = useState(null)
  const row = useMemo(
    () => list.items.find(({ id }) => id === editing) ?? (opened?.id === editing ? opened : null),
    [list.items, editing, opened],
  )
  const title = tableLabel(table)

  async function save(values) {
    const request = row ? updateRecord(path, row.id, values) : createRecord(path, values)
    await request
    closeForm()
    await change(request, t('Saved.'))
  }

  return (
    <section aria-labelledby="table">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle id="table" ref={headingRef} tabIndex={-1} icon={Database}>
          {title}
        </SectionTitle>
        {table.can_add && editing !== NEW && (
          <Button icon={Plus} onClick={() => openForm(NEW)}>
            {t('Add row')}
          </Button>
        )}
      </div>
      <p role="status" className="my-3 min-h-6 text-muted">
        {announcement}
      </p>
      {(editing === NEW || row) && (
        <FormPanel
          key={editing}
          title={row ? t('Edit {item}', { item: row.label }) : t('Add row')}
          inlineClass="lg:card lg:mb-6"
          onClose={closeForm}
        >
          <RowForm table={table} row={row} onSave={save} onCancel={closeForm} />
        </FormPanel>
      )}
      {list.status === 'ready' && list.count === 0 && (
        <EmptyState icon={Database}>{t('No rows found.')}</EmptyState>
      )}
      {list.items.length > 0 && (
        <RowTable
          table={table}
          rows={list.items}
          onEdit={(next) => {
            setOpened(next)
            openForm(next.id)
          }}
          onDelete={(old) => change(deleteRecord(path, old.id), t('Deleted.'))}
        />
      )}
      <PagedListStatus list={list} />
    </section>
  )
}
