import { Trash2 } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import SectionTitle from '../../components/common/SectionTitle.jsx'
import TextField from '../../components/common/TextField.jsx'
import { useAuth } from '../../context/auth-context.js'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { t } from '../../i18n/index.js'

export default function DeleteAccountForm() {
  const { deleteAccount } = useAuth()
  const { error, status, submit } = useFormSubmit()

  function handleSubmit(event) {
    event.preventDefault()
    const confirmation = Object.fromEntries(new FormData(event.currentTarget))
    submit(() => deleteAccount(confirmation))
  }

  return (
    <form onSubmit={handleSubmit} aria-labelledby="delete-account" className="card space-y-5">
      <SectionTitle id="delete-account" icon={Trash2}>
        {t('Delete account')}
      </SectionTitle>
      <p className="text-muted">
        {t(
          'This permanently deletes your account, profile and all health records. It cannot be undone.',
        )}
      </p>
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      <TextField
        label={t('Password')}
        name="current_password"
        type="password"
        autoComplete="current-password"
        required
        error={error.fields.current_password}
      />
      <Button type="submit" variant="danger" disabled={status === 'pending'}>
        {status === 'pending' ? t('Deleting…') : t('Delete my account and records')}
      </Button>
    </form>
  )
}
