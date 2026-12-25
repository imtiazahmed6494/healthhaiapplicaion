import { Link, useLocation } from 'react-router'
import PageHeader from '../components/common/PageHeader.jsx'
import { useAuth } from '../context/auth-context.js'
import AuthForm from '../features/auth/AuthForm.jsx'
import { t } from '../i18n/index.js'
import LinkedText from '../components/common/LinkedText.jsx'

export default function LoginPage() {
  const { login } = useAuth()
  const { state } = useLocation()
  return (
    <>
      <PageHeader title={t('Log in')} />
      <AuthForm onSubmit={login} submitLabel={t('Log in')} pendingLabel={t('Logging in…')} />
      <p className="mt-6">
        <Link to="/forgot-password" className="text-link">
          {t('Forgot your password?')}
        </Link>
      </p>
      <p className="mt-3 text-muted">
        <LinkedText
          text={t('New here? [Create an account]')}
          links={[{ to: '/register', state }]}
        />
      </p>
    </>
  )
}
