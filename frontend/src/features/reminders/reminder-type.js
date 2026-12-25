import { formatDate } from '../../utils/dates.js'

/** Lets reminders use the same list and form components as health records. */
export const REMINDER_TYPE = {
  type: 'reminders',
  title: 'Your reminders',
  singular: 'reminder',
  empty: 'No reminders yet.',
  name: (reminder) => reminder.title,
  summary: (reminder) => [
    `Every day at ${reminder.time_of_day}`,
    `From ${formatDate(reminder.start_date)}`,
    reminder.end_date && `Until ${formatDate(reminder.end_date)}`,
  ],
  fields: [
    { name: 'title', label: 'Remind me to', required: true, maxLength: 200 },
    { name: 'time_of_day', label: 'Time', type: 'time', required: true },
    { name: 'start_date', label: 'From', type: 'date', required: true, rules: { startsToday: true } },
    { name: 'end_date', label: 'Until', type: 'date' },
  ],
}
