import { t } from '../../i18n/index.js'
import { SERVER_CAN_SLEEP } from '../../services/server.js'

/** Explains a long wait on the public site. */
export default function SlowServerNote() {
  if (!SERVER_CAN_SLEEP) return null
  return (
    <p className="mx-auto max-w-xs text-center text-sm text-muted">
      {t('If nobody has used the site for a while, this can take about a minute.')}
    </p>
  )
}
