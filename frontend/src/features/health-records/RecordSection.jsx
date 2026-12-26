import { useCallback, useEffect, useRef, useState } from 'react'
import { Plus } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import PagedListStatus from '../../components/common/PagedListStatus.jsx'
import SectionTitle from '../../components/common/SectionTitle.jsx'
import { useHistoryState } from '../../hooks/useHistoryState.js'
import { usePagedList } from '../../hooks/usePagedList.js'
import {
  createRecord,
  deleteRecord,
  listRecords,
  updateRecord,
} from '../../services/health-service.js'
import FormPanel from './FormPanel.jsx'
import RecordCard from './RecordCard.jsx'
import RecordForm from './RecordForm.jsx'
import { ICONS } from './record-icons.js'
import { t } from '../../i18n/index.js'

const NEW = 'new'

/**
 * Lists one record type and lets the user add, edit and delete entries.
 * `filters` narrows the list and must keep the same identity between renders.
 * `Item` replaces the card of an entry. It also gets `onChange(request, describe)`, which
 * waits for a change, announces `describe(result)` and reloads the list.
 */
export default function RecordSection({ recordType, filters, Item = RecordCard }) {
  const { type, title, singular, timeout } = recordType
  const [announcement, setAnnouncement] = useState('')
  const list = usePagedList(
    useCallback((page) => listRecords(type, page, filters), [type, filters]),
  )
  const [editing, openForm, closeForm] = useHistoryState('editing') // null, NEW or a record id
  const headingRef = useRef(null)

  // When a form closes, the control that had focus is gone.
  useEffect(() => {
    if (editing === null) return
    const heading = headingRef.current
    return () => heading.focus()
  }, [editing])

  /** Reloads after every change, because the server decides the order. */
  async function finish(change) {
    await change
    if (editing === null) headingRef.current.focus() // a deleted card had focus
    closeForm()
    await list.reload()
  }

  async function change(request, describe) {
    setAnnouncement('')
    const result = await request
    setAnnouncement(describe(result))
    headingRef.current.focus() // the button that had focus may be gone
    await list.reload()
  }

  return (
    <section aria-labelledby="record-section">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <SectionTitle id="record-section" ref={headingRef} tabIndex={-1} icon={ICONS[type]}>
          {t(title)}
        </SectionTitle>
        {editing !== NEW && (
          <Button
            icon={Plus}
            onClick={() => openForm(NEW)}
            className="shrink-0 max-lg:fixed max-lg:right-4 max-lg:bottom-[calc(var(--tab-bar-space)+1rem)] max-lg:z-10 max-lg:min-h-14 max-lg:rounded-full max-lg:px-5 max-lg:shadow-lg"
          >
            {t('Add {item}', { item: t(singular) })}
          </Button>
        )}
      </div>
      <p role="status" className={announcement && 'mb-4 text-muted'}>
        {announcement}
      </p>
      {editing === NEW && (
        <FormPanel 
          title={t('Add {item}', { item: t(singular) })}
          inlineClass="lg:card lg:mb-6"
          onClose={closeForm}
        >
          <RecordForm
            recordType={recordType}
            onSave={(values) => finish(createRecord(type, values, timeout))}
            onCancel={closeForm}
          />
        </FormPanel>
      )}
      {list.status === 'ready' && list.count === 0 && editing !== NEW && (
        <EmptyState icon={ICONS[type]}>{t(recordType.empty)}</EmptyState>
      )}
      <ul className="card-list">
        {list.items.map((record) => (
          <li key={record.id}>
            {editing === record.id ? (
              <FormPanel 
                title={t('Edit {item}', { item: t(singular) })}
                inlineClass="lg:py-6"
                onClose={closeForm}
              >
                <RecordForm
                  recordType={recordType}
                  record={record}
                  onSave={(values) => finish(updateRecord(type, record.id, values, timeout))}
                  onCancel={closeForm}
                />
              </FormPanel>
            ) : (
              <Item
                recordType={recordType}
                record={record}
                onEdit={() => openForm(record.id)}
                onDelete={() => finish(deleteRecord(type, record.id))}
                onChange={change}
              />
            )}
          </li>
        ))}
      </ul>
      <PagedListStatus list={list} />
    </section>
  )
}
