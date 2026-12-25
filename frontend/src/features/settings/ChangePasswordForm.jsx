import { Lock } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import SectionTitle from '../../components/common/SectionTitle.jsx'
import TextField from '../../components/common/TextField.jsx'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { changePassword } from '../../services/auth-service.js'
import { t } from '../../i18n/index.js'

export default function ChangePasswordForm() {
  const { error, status, submit, rejectField } = useFormSubmit()

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const { confirm_password: confirmation, ...passwords } = Object.fromEntries(new FormData(form))
    if (passwords.new_password !== confirmation) {
      rejectField('confirm_password', t('The passwords do not match.'))
      return
    }
    if (await submit(() => changePassword(passwords))) form.reset()
  }

  return (
    <form onSubmit={handleSubmit} aria-labelledby="change-password" className="card space-y-5">
      <SectionTitle id="change-password" icon={Lock}>
        {t('Change password')}
      </SectionTitle>
      <p className="text-muted">{t('This signs you out on your other devices.')}</p>
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      <TextField
        label={t('Current password')}
        name="current_password"
        type="password"
        autoComplete="current-password"
        required
        error={error.fields.current_password}
      />
      <TextField
        label={t('New password')}
        name="new_password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        hint={t('At least 8 characters, and not a common password.')}
        required
        error={error.fields.new_password}
      />
      <TextField
        label={t('Confirm new password')}
        name="confirm_password"
        type="password"
        autoComplete="new-password"
        required
        error={error.fields.confirm_password}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={status === 'pending'}>
          {status === 'pending' ? t('Changing…') : t('Change password')}
        </Button>
        <p role="status" className="text-primary">
          {status === 'done' && t('Password changed')}
        </p>
      </div>
    </form>
  )
}
