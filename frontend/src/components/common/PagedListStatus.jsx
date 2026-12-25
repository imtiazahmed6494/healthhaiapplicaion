import { RotateCw } from './icons.js'
import Button from './Button.jsx'
import ErrorMessage from './ErrorMessage.jsx'
import { t } from '../../i18n/index.js'

/** Loading, error and "show more" controls for a list from usePagedList. */
export default function PagedListStatus({ list }) {
  if (list.status === 'loading') {
    return (
      <p role="status" className="py-6 text-muted">
        {t('Loading…')}
      </p>
    )
  }
  if (list.status === 'error') {
    return (
      <div className="space-y-3 py-6">
        <ErrorMessage>{t('This list could not be loaded.')}</ErrorMessage>
        <Button variant="secondary" icon={RotateCw} onClick={list.retry}>
          {t('Try again')}
        </Button>
      </div>
    )
  }
  if (!list.hasMore) return null
  return (
    <div className="flex flex-wrap items-center gap-4 py-6">
      <Button variant="secondary" onClick={list.loadMore}>
        {t('Show more')}
      </Button>
      <p className="text-sm text-muted">
        {t('Showing {shown} of {total}', { shown: list.items.length, total: list.count })}
      </p>
    </div>
  )
}
