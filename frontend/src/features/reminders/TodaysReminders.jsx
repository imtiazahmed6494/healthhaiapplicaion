import { useCallback } from 'react'
import { Link } from 'react-router'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { getRemindersOn } from '../../services/health-service.js'
import { today } from '../../utils/dates.js'

export default function TodaysReminders() {
  const { data, error, retry } = useLoad(useCallback(() => getRemindersOn(today()), []))
  const hidden = data ? data.count - data.results.length : 0
  return (
    <section aria-labelledby="today">
      <h2 id="today" className="text-xl font-semibold">
        Today’s reminders
      </h2>
      {!data && !error && (
        <p role="status" className="mt-3 text-stone-600">
          Loading…
        </p>
      )}
      {error && (
        <div className="mt-3 space-y-3">
          <ErrorMessage>Your reminders could not be loaded.</ErrorMessage>
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
        </div>
      )}
      {data?.count === 0 && <p className="mt-3 text-stone-600">Nothing for today.</p>}
      <ul className="mt-3 space-y-2">
        {data?.results.map((reminder) => (
          <li key={reminder.id} className="flex gap-4">
            <time className="font-semibold tabular-nums">{reminder.time_of_day}</time>
            <span className="min-w-0 break-words">{reminder.title}</span>
          </li>
        ))}
      </ul>
      <Link
        to="/reminders"
        className="mt-3 inline-block font-medium text-teal-800 underline"
      >
        {hidden > 0 ? `See ${hidden} more` : 'Manage reminders'}
      </Link>
    </section>
  )
}
