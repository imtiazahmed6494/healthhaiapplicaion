import PageHeader from '../components/common/PageHeader.jsx'
import AiMemoryForm from '../features/settings/AiMemoryForm.jsx'
import ChangePasswordForm from '../features/settings/ChangePasswordForm.jsx'
import DeleteAccountForm from '../features/settings/DeleteAccountForm.jsx'
import { t } from '../i18n/index.js'

export default function SettingsPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title={t('Settings')} />
      <AiMemoryForm />
      <ChangePasswordForm />
      <DeleteAccountForm />
    </div>
  )
}
