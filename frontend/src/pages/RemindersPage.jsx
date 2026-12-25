import PageHeader from '../components/common/PageHeader.jsx'
import RecordSection from '../features/health-records/RecordSection.jsx'
import { REMINDER_TYPE } from '../features/reminders/reminder-type.js'
import { t } from '../i18n/index.js'

export default function RemindersPage() {
  return (
    <>
      <PageHeader title={t('Daily reminders')}>
        {t(
          'Reminders appear on your dashboard. The app does not send alerts, so do not rely on it for medication you must not miss.',
        )}
      </PageHeader>
      <RecordSection recordType={REMINDER_TYPE} />
    </>
  )
}
