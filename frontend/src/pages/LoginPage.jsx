import { Link, useLocation, useNavigate } from 'react-router'
import PageHeader from '../components/common/PageHeader.jsx'
import { useAuth } from '../context/auth-context.js'
import AuthForm from '../features/auth/AuthForm.jsx'
import RolePicker from '../features/auth/RolePicker.jsx'
import { readRole } from '../features/auth/login-roles.js'
import { t } from '../i18n/index.js'
import LinkedText from '../components/common/LinkedText.jsx'

export default function LoginPage() {
  const { login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { state } = location
  const role = readRole(location)
  // Kept in the address, so it survives a language change and can be bookmarked.
  const chooseRole = (value) => navigate(`/login?role=${value}`, { replace: true, state })

  return (
    <>
      <PageHeader title={t('Log in')} />
      <RolePicker role={role} onChange={chooseRole} />
      <AuthForm
        onSubmit={(credentials) => login({ ...credentials, role: role.value })}
        submitLabel={t('Log in')}
        pendingLabel={t('Logging in…')}
      />
      <p className="mt-6">
        <Link to="/forgot-password" className="text-link">
          {t('Forgot your password?')}
        </Link>
      </p>
      <p className="mt-3 text-muted">
        {role.value === 'admin' ? (
          t('Administrator accounts cannot be created here. Ask the person who runs this app.')
        ) : (
          <LinkedText
            text={
              role.value === 'doctor'
                ? t('New doctor? [Create an account], then ask an administrator to connect it to your name in the doctor directory.')
                : t('New here? [Create an account]')
            }
            links={[{ to: '/register', state }]}
          />
        )}
      </p>
    </>
  )
}
