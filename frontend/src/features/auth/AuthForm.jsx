import { useState } from 'react'
import Button from '../../components/common/Button.jsx'
import TextField from '../../components/common/TextField.jsx'
import { describeError } from '../../services/api-errors.js'

const NO_ERROR = { message: null, fields: {} }

/** Email and password form shared by the sign-in and registration pages. */
export default function AuthForm({ onSubmit, submitLabel, pendingLabel, isNewAccount = false }) {
  const [error, setError] = useState(NO_ERROR)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = form.get('password')
    if (isNewAccount && password !== form.get('confirmPassword')) {
      setError({ message: null, fields: { confirmPassword: 'The passwords do not match.' } })
      return
    }
    setError(NO_ERROR)
    setPending(true)
    try {
      await onSubmit({ email: form.get('email').trim(), password })
    } catch (requestError) {
      setError(describeError(requestError))
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error.message && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {error.message}
        </p>
      )}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        error={error.fields.email}
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete={isNewAccount ? 'new-password' : 'current-password'}
        minLength={isNewAccount ? 8 : undefined}
        hint={isNewAccount ? 'At least 8 characters, and not a common password.' : undefined}
        required
        error={error.fields.password}
      />
      {isNewAccount && (
        <TextField
          label="Confirm password"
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
    </form>
  )
}
