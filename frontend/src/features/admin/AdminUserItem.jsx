import { Check, X } from '../../components/common/icons.js'
import { setUserActive } from '../../services/admin-service.js'
import { formatDateTime } from '../../utils/dates.js'
import ActionButtons from './ActionButtons.jsx'
import { t } from '../../i18n/index.js'

function actionsFor({ id, email, is_active: isActive, awaiting_approval: isWaiting }, onChange) {
  const activate = (label, message) => ({
    label,
    icon: Check,
    run: () => onChange(setUserActive(id, true), message),
  })
  const deactivate = (label, question, message) => ({
    label,
    icon: X,
    question,
    run: () => onChange(setUserActive(id, false), message),
  })
  if (isWaiting) {
    return [
      { ...activate(t('Approve'), t('{email} approved.', { email })), variant: 'primary' },
      deactivate(
        t('Reject'),
        t('Reject this account? It cannot log in, but you can still activate it later.'),
        t('{email} rejected.', { email }),
      ),
    ]
  }
  if (!isActive) return [activate(t('Activate'), t('{email} activated.', { email }))]
  return [
    deactivate(
      t('Deactivate'),
      t('Deactivate this account? It is signed out and cannot log in until you activate it.'),
      t('{email} deactivated.', { email }),
    ),
  ]
}

function stateOf({ is_active: isActive, awaiting_approval: isWaiting }) {
  if (isWaiting) return t('Waiting for approval')
  return isActive ? t('Active') : t('Deactivated')
}

/** `onChange(request, message)` runs a change and reloads the list. */
export default function AdminUserItem({ account, onChange }) {
  const { email, is_staff: isStaff } = account
  const state = stateOf(account)
  return (
    <div className="flex flex-col gap-4 py-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1 break-words">
        <h3 className="font-semibold">{email}</h3>
        <p className="text-muted">{isStaff ? `${t('Administrator')}, ${state}` : state}</p>
        <p className="text-sm text-muted">
          {t('Joined {time}', { time: formatDateTime(account.date_joined) })}
        </p>
      </div>
      {!isStaff && (
        <ActionButtons key={state} subject={email} actions={actionsFor(account, onChange)} />
      )}
    </div>
  )
}
