import PageHeader from '../components/common/PageHeader.jsx'
import ChangePasswordForm from '../features/settings/ChangePasswordForm.jsx'
import DeleteAccountForm from '../features/settings/DeleteAccountForm.jsx'

export default function SettingsPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Settings" />
      <ChangePasswordForm />
      <DeleteAccountForm />
    </div>
  )
}
