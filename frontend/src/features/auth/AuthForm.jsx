import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import TextField from '../../components/common/TextField.jsx'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { t } from '../../i18n/index.js'
import SlowServerNote from './SlowServerNote.jsx'

/** Email and password form shared by the sign-in and registration pages. */
export default function AuthForm({ onSubmit, submitLabel, pendingLabel, isNewAccount = false }) {
  const { error, status, submit, rejectField } = useFormSubmit()
  const pending = status === 'pending'

  function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = form.get('password')
    if (isNewAccount && password !== form.get('confirmPassword')) {
      rejectField('confirmPassword', t('The passwords do not match.'))
      return
    }
    submit(() => onSubmit({ email: form.get('email').trim(), password }))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      <TextField
        label={t('Email')}
        name="email"
        type="email"
        autoComplete="email"
        required
        error={error.fields.email}
      />
      <TextField
        label={t('Password')}
        name="password"
        type="password"
        autoComplete={isNewAccount ? 'new-password' : 'current-password'}
        minLength={isNewAccount ? 8 : undefined}
        hint={isNewAccount ? t('At least 8 characters, and not a common password.') : undefined}
        required
        error={error.fields.password}
      />
      {isNewAccount && (
        <TextField
          label={t('Confirm password')}
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          error={error.fields.confirmPassword}
        />
      )}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? pendingLabel : submitLabel}
      </Button>
      {pending && <SlowServerNote />}
    </form>
  )
}
