import { Link, useLocation } from 'react-router'
import PageHeader from '../components/common/PageHeader.jsx'
import { useAuth } from '../context/auth-context.js'
import AuthForm from '../features/auth/AuthForm.jsx'

export default function RegisterPage() {
  const { register } = useAuth()
  const { state } = useLocation()
  return (
    <>
      <PageHeader title="Create an account" />
      <AuthForm
        onSubmit={register}
        submitLabel="Create account"
        pendingLabel="Creating account…"
        isNewAccount
      />
      <p className="mt-6 text-muted">
        Already registered?{' '}
        <Link to="/login" state={state} className="text-link">
          Log in
        </Link>
      </p>
    </>
  )
}
