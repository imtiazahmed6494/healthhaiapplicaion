import { t } from '../../i18n/index.js'
import { LOGIN_ROLES } from './login-roles.js'

/** Chooses which kind of account to log in with. `role` is an entry of LOGIN_ROLES. */
export default function RolePicker({ role, onChange }) {
  return (
    <fieldset className="mb-6">
      <legend className="mb-1.5 text-sm font-medium">{t('Log in as')}</legend>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {LOGIN_ROLES.map(({ value, label, icon: Icon }) => (
          <label
            key={value}
            className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-control bg-white px-1 py-3 text-center text-sm font-medium transition-colors hover:border-primary has-checked:border-primary has-checked:bg-primary has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              name="role"
              value={value}
              checked={value === role.value}
              onChange={() => onChange(value)}
              className="sr-only"
            />
            <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
            {t(label)}
          </label>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">{t(role.hint)}</p>
    </fieldset>
  )
}
