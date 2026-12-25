import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import TextField from '../../components/common/TextField.jsx'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { changePassword } from '../../services/auth-service.js'

export default function ChangePasswordForm() {
  const { error, status, submit, rejectField } = useFormSubmit()

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const { confirm_password: confirmation, ...passwords } = Object.fromEntries(new FormData(form))
    if (passwords.new_password !== confirmation) {
      rejectField('confirm_password', 'The passwords do not match.')
      return
    }
    if (await submit(() => changePassword(passwords))) form.reset()
  }

  return (
    <form onSubmit={handleSubmit} aria-labelledby="change-password" className="space-y-5">
      <h2 id="change-password" className="text-xl font-semibold">
        Change password
      </h2>
      <p className="text-stone-600">This signs you out on your other devices.</p>
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      <TextField
        label="Current password"
        name="current_password"
        type="password"
        autoComplete="current-password"
        required
        error={error.fields.current_password}
      />
      <TextField
        label="New password"
        name="new_password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        hint="At least 8 characters, and not a common password."
        required
        error={error.fields.new_password}
      />
      <TextField
        label="Confirm new password"
        name="confirm_password"
        type="password"
        autoComplete="new-password"
        required
        error={error.fields.confirm_password}
      />
      <div className="flex items-center gap-4">
        <Button type="submit" disabled={status === 'pending'}>
          {status === 'pending' ? 'Changing…' : 'Change password'}
        </Button>
        <p role="status" className="text-teal-800">
          {status === 'done' && 'Password changed'}
        </p>
      </div>
    </form>
  )
}
