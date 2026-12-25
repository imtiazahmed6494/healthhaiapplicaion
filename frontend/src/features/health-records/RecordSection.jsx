import { useCallback, useRef, useState } from 'react'
import { Plus } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import PagedListStatus from '../../components/common/PagedListStatus.jsx'
import SectionTitle from '../../components/common/SectionTitle.jsx'
import { usePagedList } from '../../hooks/usePagedList.js'
import {
  createRecord,
  deleteRecord,
  listRecords,
  updateRecord,
} from '../../services/health-service.js'
import RecordCard from './RecordCard.jsx'
import RecordForm from './RecordForm.jsx'
import { ICONS } from './record-icons.js'

const NEW = 'new'

/**
 * Lists one record type and lets the user add, edit and delete entries.
 * `filters` narrows the list and must keep the same identity between renders.
 */
export default function RecordSection({ recordType, filters }) {
  const { type, title, singular } = recordType
  const list = usePagedList(
    useCallback((page) => listRecords(type, page, filters), [type, filters]),
  )
  const [editing, setEditing] = useState(null) // null, NEW or a record id
  const headingRef = useRef(null)

  function close() {
    setEditing(null)
    headingRef.current.focus() // the control that had focus is gone
  }

  /** Reloads after every change, because the server decides the order. */
  async function finish(change) {
    await change
    close()
    await list.reload()
  }

  return (
    <section aria-labelledby="record-section">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <SectionTitle id="record-section" ref={headingRef} tabIndex={-1} icon={ICONS[type]}>
          {title}
        </SectionTitle>
        {editing !== NEW && (
          <Button icon={Plus} onClick={() => setEditing(NEW)} className="shrink-0">
            Add {singular}
          </Button>
        )}
      </div>
      {editing === NEW && (
        <div className="card mb-6">
          <RecordForm
            recordType={recordType}
            onSave={(values) => finish(createRecord(type, values))}
            onCancel={close}
          />
        </div>
      )}
      {list.status === 'ready' && list.count === 0 && editing !== NEW && (
        <EmptyState icon={ICONS[type]}>{recordType.empty}</EmptyState>
      )}
      <ul className="card-list">
        {list.items.map((record) => (
          <li key={record.id}>
            {editing === record.id ? (
              <div className="py-6">
                <RecordForm
                  recordType={recordType}
                  record={record}
                  onSave={(values) => finish(updateRecord(type, record.id, values))}
                  onCancel={close}
                />
              </div>
            ) : (
              <RecordCard
                recordType={recordType}
                record={record}
                onEdit={() => setEditing(record.id)}
                onDelete={() => finish(deleteRecord(type, record.id))}
              />
            )}
          </li>
        ))}
      </ul>
      <PagedListStatus list={list} />
    </section>
  )
}
