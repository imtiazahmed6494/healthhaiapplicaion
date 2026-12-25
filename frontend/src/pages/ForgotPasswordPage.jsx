import { useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/common/Button.jsx'
import ErrorMessage from '../components/common/ErrorMessage.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import TextField from '../components/common/TextField.jsx'
import { useFormSubmit } from '../hooks/useFormSubmit.js'
import { requestPasswordReset } from '../services/auth-service.js'
import { t } from '../i18n/index.js'

export default function ForgotPasswordPage() {
  const { error, status, submit } = useFormSubmit()
  const [email, setEmail] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    submit(() => requestPasswordReset(email.trim()))
  }

  return (
    <>
      <PageHeader title={t('Reset your password')} />
      {status === 'done' ? (
        <p role="status">
          {t(
            'If {email} has an account, we sent it a link. The link works for one hour. Check your spam folder if you do not see it.',
            { email: email.trim() },
          )}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <p className="text-muted">{t('We will email you a link to choose a new password.')}</p>
          {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
          <TextField
            label={t('Email')}
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={error.fields.email}
          />
          <Button type="submit" disabled={status === 'pending'} className="w-full">
            {status === 'pending' ? t('Sending…') : t('Send link')}
          </Button>
        </form>
      )}
      <p className="mt-6">
        <Link to="/login" className="text-link">
          {t('Back to log in')}
        </Link>
      </p>
    </>
  )
}
