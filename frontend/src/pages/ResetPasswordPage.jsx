import { Link, useLocation } from 'react-router'
import Button from '../components/common/Button.jsx'
import ErrorMessage from '../components/common/ErrorMessage.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import TextField from '../components/common/TextField.jsx'
import { useAuth } from '../context/auth-context.js'
import { useFormSubmit } from '../hooks/useFormSubmit.js'
import { confirmPasswordReset } from '../services/auth-service.js'
import { t } from '../i18n/index.js'

/** Opened from an emailed link, which carries the uid and token after the "#". */
export default function ResetPasswordPage() {
  const { endSession } = useAuth()
  const { hash } = useLocation()
  const { error, status, submit, rejectField } = useFormSubmit()
  const { uid, token } = Object.fromEntries(new URLSearchParams(hash.slice(1)))

  function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    if (form.get('new_password') !== form.get('confirm_password')) {
      rejectField('confirm_password', t('The passwords do not match.'))
      return
    }
    submit(async () => {
      await confirmPasswordReset({ uid, token }, form.get('new_password'))
      endSession() // the server has just revoked it
    })
  }

  if (status === 'done') {
    return (
      <>
        <PageHeader title={t('Password changed')} />
        <Link to="/login" className="text-link">
          {t('Log in with your new password')}
        </Link>
      </>
    )
  }

  return (
    <>
      <PageHeader title={t('Choose a new password')} />
      {!uid || !token ? (
        <ErrorMessage>{t('This link is incomplete. Open it again from your email.')}</ErrorMessage>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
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
          <Button type="submit" disabled={status === 'pending'} className="w-full">
            {status === 'pending' ? t('Changing…') : t('Change password')}
          </Button>
        </form>
      )}
      <p className="mt-6">
        <Link to="/forgot-password" className="text-link">
          {t('Ask for a new link')}
        </Link>
      </p>
    </>
  )
}
