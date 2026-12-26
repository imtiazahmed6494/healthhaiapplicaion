import { RotateCw } from '../../../components/common/icons.js'
import Button from '../../../components/common/Button.jsx'
import ErrorMessage from '../../../components/common/ErrorMessage.jsx'
import { useLoad } from '../../../hooks/useLoad.js'
import { t } from '../../../i18n/index.js'
import { listTables } from '../../../services/admin-service.js'

/** Loads the descriptions of all tables and passes them to `children`, a function. */
export default function TablesLoader({ children }) {
  const { data, error, retry } = useLoad(listTables)
  if (data) return children(data)
  if (!error) return <p role="status">{t('Loading…')}</p>
  return (
    <div className="space-y-3">
      <ErrorMessage>{t('The tables could not be loaded.')}</ErrorMessage>
      <Button variant="secondary" icon={RotateCw} onClick={retry}>
        {t('Try again')}
      </Button>
    </div>
  )
}
