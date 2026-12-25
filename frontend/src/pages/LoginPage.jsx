import { Link, useLocation } from 'react-router'
import { useAuth } from '../context/auth-context.js'
import AuthForm from '../features/auth/AuthForm.jsx'

export default function LoginPage() {
  const { login } = useAuth()
  const { state } = useLocation()
  return (
    <>
      <h1 className="mb-8 text-3xl font-semibold">Log in</h1>
      <AuthForm onSubmit={login} submitLabel="Log in" pendingLabel="Logging in…" />
      <p className="mt-6">
        <Link to="/forgot-password" className="font-medium text-teal-800 underline">
          Forgot your password?
        </Link>
      </p>
      <p className="mt-3 text-stone-600">
        New here?{' '}
        <Link to="/register" state={state} className="font-medium text-teal-800 underline">
          Create an account
        </Link>
      </p>
    </>
  )
}
