import { formatDate } from '../../utils/dates.js'
import { localDigits, msg, t } from '../../i18n/index.js'

/** Lets reminders use the same list and form components as health records. */
export const REMINDER_TYPE = {
  type: 'reminders',
  title: msg('Your reminders'),
  singular: msg('reminder'),
  empty: msg('No reminders yet.'),
  name: (reminder) => reminder.title,
  summary: (reminder) => [
    t('Every day at {time}', { time: localDigits(reminder.time_of_day) }),
    t('From {date}', { date: formatDate(reminder.start_date) }),
    reminder.end_date && t('Until {date}', { date: formatDate(reminder.end_date) }),
  ],
  fields: [
    { name: 'title', label: msg('Remind me to'), required: true, maxLength: 200 },
    { name: 'time_of_day', label: msg('Time'), type: 'time', required: true },
    { name: 'start_date', label: msg('From'), type: 'date', required: true, rules: { startsToday: true } },
    { name: 'end_date', label: msg('Until'), type: 'date' },
  ],
}
