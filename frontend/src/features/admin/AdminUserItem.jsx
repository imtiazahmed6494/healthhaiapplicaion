import { Check, X } from '../../components/common/icons.js'
import { setUserActive } from '../../services/admin-service.js'
import { formatDateTime } from '../../utils/dates.js'
import ActionButtons from './ActionButtons.jsx'
import { t } from '../../i18n/index.js'

/** `onChange(request, message)` runs a change and reloads the list. */
export default function AdminUserItem({ account, onChange }) {
  const { id, email, is_active: isActive, is_staff: isStaff } = account
  const state = [isStaff && t('Administrator'), isActive ? t('Active') : t('Deactivated')]
  const action = isActive
    ? {
        label: t('Deactivate'),
        icon: X,
        question: t(
          'Deactivate this account? It is signed out and cannot log in until you activate it.',
        ),
        run: () => onChange(setUserActive(id, false), t('{email} deactivated.', { email })),
      }
    : {
        label: t('Activate'),
        icon: Check,
        run: () => onChange(setUserActive(id, true), t('{email} activated.', { email })),
      }
  return (
    <div className="flex flex-col gap-4 py-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1 break-words">
        <h3 className="font-semibold">{email}</h3>
        <p className="text-muted">{state.filter(Boolean).join(', ')}</p>
        <p className="text-sm text-muted">
          {t('Joined {time}', { time: formatDateTime(account.date_joined) })}
        </p>
      </div>
      {!isStaff && <ActionButtons key={String(isActive)} subject={email} actions={[action]} />}
    </div>
  )
}
