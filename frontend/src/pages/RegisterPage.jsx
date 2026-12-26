import { useLocation } from 'react-router'
import PageHeader from '../components/common/PageHeader.jsx'
import { useAuth } from '../context/auth-context.js'
import AuthForm from '../features/auth/AuthForm.jsx'
import { t } from '../i18n/index.js'
import LinkedText from '../components/common/LinkedText.jsx'

export default function RegisterPage() {
  const { register } = useAuth()
  const { state } = useLocation()
  return (
    <>
      <PageHeader title={t('Create an account')} />
      <AuthForm
        onSubmit={register}
        submitLabel={t('Create account')}
        pendingLabel={t('Creating account…')}
        isNewAccount
      />
      <p className="mt-6 text-sm text-muted">
        {t('The administrators of this app can see and change the health records and chats you save.')}
      </p>
      <p className="mt-6 text-muted">
        <LinkedText text={t('Already registered? [Log in]')} links={[{ to: '/login', state }]} />
      </p>
    </>
  )
}
