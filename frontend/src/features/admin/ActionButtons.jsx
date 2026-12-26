import { useState } from 'react'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { t } from '../../i18n/index.js'

/**
 * Buttons that change one list entry. `subject` names the entry for screen readers.
 * `actions` is a list of { label, icon, variant, run, question }. An action with a
 * `question` asks it before running.
 */
export default function ActionButtons({ subject, actions, className = 'sm:max-w-xs' }) {
  const [asking, setAsking] = useState(null)
  const { error, status, submit } = useFormSubmit()
  const pending = status === 'pending'

  return (
    <div className={`shrink-0 space-y-3 ${className}`}>
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      {asking && <p>{asking.question}</p>}
      <div className="flex flex-wrap gap-3">
        {asking ? (
          <>
            <Button variant="danger" disabled={pending} onClick={() => submit(asking.run)} autoFocus>
              {asking.label}
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => setAsking(null)}>
              {t('Go back')}
            </Button>
          </>
        ) : (
          actions.map((action) => (
            <Button
              key={action.label}
              variant={action.variant ?? 'secondary'}
              icon={action.icon}
              aria-label={`${action.label}: ${subject}`}
              disabled={pending}
              onClick={() => (action.question ? setAsking(action) : submit(action.run))}
            >
              {action.label}
            </Button>
          ))
        )}
      </div>
    </div>
  )
}
