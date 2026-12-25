import { msg } from '../../i18n/index.js'

/** Consultation statuses as administrators see them, in the order a request moves. */
export const REQUEST_STATUSES = [
  ['requested', msg('Waiting for an answer')],
  ['confirmed', msg('Confirmed')],
  ['completed', msg('Completed')],
  ['declined', msg('Declined')],
  ['cancelled', msg('Cancelled by the user')],
]
