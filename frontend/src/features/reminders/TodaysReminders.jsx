import { useCallback } from 'react'
import { Link } from 'react-router'
import { Bell, RotateCw } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import SectionTitle from '../../components/common/SectionTitle.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { getRemindersOn } from '../../services/health-service.js'
import { today } from '../../utils/dates.js'
import { localDigits, t } from '../../i18n/index.js'

export default function TodaysReminders() {
  const { data, error, retry } = useLoad(useCallback(() => getRemindersOn(today()), []))
  const hidden = data ? data.count - data.results.length : 0
  return (
    <section aria-labelledby="today">
      <SectionTitle id="today" icon={Bell}>
        {t('Today’s reminders')}
      </SectionTitle>
      {!data && !error && (
        <p role="status" className="mt-3 text-muted">
          {t('Loading…')}
        </p>
      )}
      {error && (
        <div className="mt-3 space-y-3">
          <ErrorMessage>{t('Your reminders could not be loaded.')}</ErrorMessage>
          <Button variant="secondary" icon={RotateCw} onClick={retry}>
            {t('Try again')}
          </Button>
        </div>
      )}
      {data && (
        <div className="card mt-4 sm:p-6">
          {data.count === 0 && <p className="text-muted">{t('Nothing for today.')}</p>}
          <ul className="space-y-3">
            {data.results.map((reminder) => (
              <li key={reminder.id} className="flex gap-4">
                <time className="font-semibold text-primary tabular-nums">
                  {localDigits(reminder.time_of_day)}
                </time>
                <span className="min-w-0 break-words">{reminder.title}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Link to="/reminders" className="text-link mt-4 inline-block">
        {hidden > 0 ? t('See {count} more', { count: hidden }) : t('Manage reminders')}
      </Link>
    </section>
  )
}
