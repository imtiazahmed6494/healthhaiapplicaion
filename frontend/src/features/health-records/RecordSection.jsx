import { useCallback, useRef, useState } from 'react'
import Button from '../../components/common/Button.jsx'
import PagedListStatus from '../../components/common/PagedListStatus.jsx'
import { usePagedList } from '../../hooks/usePagedList.js'
import {
  createRecord,
  deleteRecord,
  listRecords,
  updateRecord,
} from '../../services/health-service.js'
import RecordCard from './RecordCard.jsx'
import RecordForm from './RecordForm.jsx'

const NEW = 'new'

/** Lists one record type and lets the user add, edit and delete entries. */
export default function RecordSection({ recordType }) {
  const { type, title, singular } = recordType
  const list = usePagedList(useCallback((page) => listRecords(type, page), [type]))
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
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2
          id="record-section"
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-semibold outline-none"
        >
          {title}
        </h2>
        {editing !== NEW && <Button onClick={() => setEditing(NEW)}>Add {singular}</Button>}
      </div>
      {editing === NEW && (
        <RecordForm
          recordType={recordType}
          onSave={(values) => finish(createRecord(type, values))}
          onCancel={close}
        />
      )}
      {list.status === 'ready' && list.count === 0 && editing !== NEW && (
        <p className="py-6 text-stone-600">{recordType.empty}</p>
      )}
      <ul className="divide-y divide-stone-200">
        {list.items.map((record) => (
          <li key={record.id}>
            {editing === record.id ? (
              <div className="py-5">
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
