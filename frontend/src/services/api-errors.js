/**
 * Turns an Axios error into text for a form.
 * @returns {{ message: string | null, fields: Record<string, string> }}
 */
export function describeError(error) {
  const { response } = error
  if (!response || response.status >= 500) {
    return { message: 'We could not reach the server. Try again in a moment.', fields: {} }
  }
  if (response.status === 429) {
    return { message: 'Too many attempts. Wait a minute, then try again.', fields: {} }
  }
  const { detail, non_field_errors: general, ...rest } = response.data ?? {}
  const fields = Object.fromEntries(
    Object.entries(rest).map(([name, messages]) => [name, [messages].flat().join(' ')]),
  )
  const hasFields = Object.keys(fields).length > 0
  const message = detail ?? general?.join(' ') ?? null
  return { message: message ?? (hasFields ? null : 'Something went wrong. Try again.'), fields }
}
