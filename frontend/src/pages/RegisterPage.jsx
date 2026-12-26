import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import PageHeader from '../components/common/PageHeader.jsx'
import AuthForm from '../features/auth/AuthForm.jsx'
import { t } from '../i18n/index.js'
import LinkedText from '../components/common/LinkedText.jsx'
import { register } from '../services/auth-service.js'

export default function RegisterPage() {
  const { state } = useLocation()
  const [email, setEmail] = useState(null)

  async function createAccount(credentials) {
    await register(credentials)
    setEmail(credentials.email)
  }

  if (email) {
    return (
      <>
        <PageHeader title={t('Waiting for approval')} />
        <p role="status">
          {t(
            'Your account {email} was created. An administrator must approve it before you can log in. Try again later.',
            { email },
          )}
        </p>
        <p className="mt-6">
          <Link to="/login" state={state} className="text-link">
            {t('Back to log in')}
          </Link>
        </p>
      </>
    )
  }
  return (
    <>
      <PageHeader title={t('Create an account')} />
      <AuthForm
        onSubmit={createAccount}
        submitLabel={t('Create account')}
        pendingLabel={t('Creating account…')}
        isNewAccount
      />
      <p className="mt-6 text-sm text-muted">
        {t('An administrator must approve a new account before you can log in.')}
      </p>
      <p className="mt-3 text-sm text-muted">
        {t('The administrators of this app can see and change the health records and chats you save.')}
      </p>
      <p className="mt-6 text-muted">
        <LinkedText text={t('Already registered? [Log in]')} links={[{ to: '/login', state }]} />
      </p>
    </>
  )
}
