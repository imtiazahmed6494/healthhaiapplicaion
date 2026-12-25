import { Link, useLocation } from 'react-router'
import { useAuth } from '../context/auth-context.js'
import AuthForm from '../features/auth/AuthForm.jsx'

export default function RegisterPage() {
  const { register } = useAuth()
  const { state } = useLocation()
  return (
    <>
      <h1 className="mb-8 text-3xl font-semibold">Create an account</h1>
      <AuthForm
        onSubmit={register}
        submitLabel="Create account"
        pendingLabel="Creating account…"
        isNewAccount
      />
      <p className="mt-6 text-stone-600">
        Already registered?{' '}
        <Link to="/login" state={state} className="font-medium text-teal-800 underline">
          Log in
        </Link>
      </p>
    </>
  )
}
