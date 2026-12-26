import { useCallback } from 'react'
import Button from '../../../components/common/Button.jsx'
import ErrorMessage from '../../../components/common/ErrorMessage.jsx'
import { useFormSubmit } from '../../../hooks/useFormSubmit.js'
import { useLoad } from '../../../hooks/useLoad.js'
import { formatNumber, t } from '../../../i18n/index.js'
import { getRow } from '../../../services/admin-service.js'
import { tableLabel } from './labels.js'

/** Says what a delete would remove, then asks. */
export default function DeleteRow({ table, row, onDelete, onCancel }) {
  const details = useLoad(useCallback(() => getRow(table.name, row.id), [table.name, row.id]))
  const { error, status, submit } = useFormSubmit()
  const pending = status === 'pending'
  const also = (details.data?.deletes ?? [])
    .map((other) => `${tableLabel(other)} (${formatNumber(other.count)})`)
    .join(', ')

  return (
    <div className="max-w-xl space-y-3 whitespace-normal">
      {!details.data && !details.error && <p role="status">{t('Loading…')}</p>}
      {details.error && <ErrorMessage>{t('This row could not be loaded.')}</ErrorMessage>}
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      {details.data?.protected && (
        <p>{t('Other entries use this one, so it cannot be deleted.')}</p>
      )}
      {details.data && !details.data.protected && (
        <>
          <p>{t('Delete {item}? This cannot be undone.', { item: row.label })}</p>
          {also && <p className="font-medium text-red-800">{t('Also deletes: {list}', { list: also })}</p>}
        </>
      )}
      <div className="flex gap-3">
        {details.data && !details.data.protected && (
          <Button variant="danger" disabled={pending} onClick={() => submit(onDelete)} autoFocus>
            {pending ? t('Deleting…') : t('Delete')}
          </Button>
        )}
        <Button variant="secondary" disabled={pending} onClick={onCancel}>
          {t('Go back')}
        </Button>
      </div>
    </div>
  )
}
