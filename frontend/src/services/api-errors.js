import { t } from '../i18n/index.js'

/** Collects every message in a nested error body, such as one for a list of symptoms. */
function messagesIn(value) {
  if (value && typeof value === 'object') return Object.values(value).flatMap(messagesIn)
  return value ? [String(value)] : []
}

/**
 * Turns an Axios error into text for a form.
 * @returns {{ message: string | null, fields: Record<string, string> }}
 */
export function describeError(error) {
  const { response } = error
  if (!response || response.status >= 500) {
    return { message: t('We could not reach the server. Try again in a moment.'), fields: {} }
  }
  if (response.status === 429) {
    return { message: t('Too many attempts. Wait a minute, then try again.'), fields: {} }
  }
  const { detail, non_field_errors: general, ...rest } = response.data ?? {}
  const fields = Object.fromEntries(
    Object.entries(rest).map(([name, messages]) => [name, [...new Set(messagesIn(messages))].join(' ')]),
  )
  const hasFields = Object.keys(fields).length > 0
  const message = messagesIn([detail, general]).join(' ') || null
  return { message: message ?? (hasFields ? null : t('Something went wrong. Try again.')), fields }
}
