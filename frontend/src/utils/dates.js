import { getLocale } from '../i18n/index.js'

/** Formats an API date (YYYY-MM-DD) without shifting it between time zones. */
export function formatDate(isoDate) {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString(getLocale(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** Today in the user's own time zone, as YYYY-MM-DD. */
export function today() {
  const now = new Date()
  const pad = (number) => String(number).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Formats the first day of a month (YYYY-MM-DD) as, for example, "Jan 2026". */
export function formatMonth(isoDate) {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString(getLocale(), {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** Formats an API timestamp in the user's own time zone. */
export function formatDateTime(timestamp) {
  return new Date(timestamp).toLocaleString(getLocale(), {
    dateStyle: 'medium',
    timeStyle: 'short',
    hourCycle: 'h23', // Bangla would otherwise show an English AM or PM
  })
}
