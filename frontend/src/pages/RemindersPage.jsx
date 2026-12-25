import RecordSection from '../features/health-records/RecordSection.jsx'
import { REMINDER_TYPE } from '../features/reminders/reminder-type.js'

export default function RemindersPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Daily reminders</h1>
      <p className="mt-2 mb-8 max-w-2xl text-stone-600">
        Reminders appear on your dashboard. The app does not send alerts, so do not rely on it for
        medication you must not miss.
      </p>
      <RecordSection recordType={REMINDER_TYPE} />
    </>
  )
}
