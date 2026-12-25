import ChangePasswordForm from '../features/settings/ChangePasswordForm.jsx'
import DeleteAccountForm from '../features/settings/DeleteAccountForm.jsx'

export default function SettingsPage() {
  return (
    <div className="max-w-md space-y-10">
      <h1 className="text-3xl font-semibold">Settings</h1>
      <ChangePasswordForm />
      <DeleteAccountForm />
    </div>
  )
}
