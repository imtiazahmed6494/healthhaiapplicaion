import { Link, useLocation } from 'react-router'
import PageHeader from '../components/common/PageHeader.jsx'
import { useAuth } from '../context/auth-context.js'
import AuthForm from '../features/auth/AuthForm.jsx'

export default function LoginPage() {
  const { login } = useAuth()
  const { state } = useLocation()
  return (
    <>
      <PageHeader title="Log in" />
      <AuthForm onSubmit={login} submitLabel="Log in" pendingLabel="Logging in…" />
      <p className="mt-6">
        <Link to="/forgot-password" className="text-link">
          Forgot your password?
        </Link>
      </p>
      <p className="mt-3 text-muted">
        New here?{' '}
        <Link to="/register" state={state} className="text-link">
          Create an account
        </Link>
      </p>
    </>
  )
}
