import { localDigits, t } from './index.js'

/*
 * Browsers explain an invalid field in their own language. These listeners replace that text
 * with one in the app's language. main.jsx imports this file once.
 */
function explain({ validity, min, max, minLength, type }) {
  if (validity.valueMissing) {
    return type === 'checkbox' ? t('Tick this box to continue.') : t('Fill in this field.')
  }
  if (validity.typeMismatch && type === 'email') return t('Enter a valid email address.')
  if (validity.tooShort) return t('Use at least {count} characters.', { count: minLength })
  if (validity.badInput) return t('Enter a complete, valid value.')
  if (validity.rangeOverflow) return t('Choose {limit} or earlier.', { limit: localDigits(max) })
  if (validity.rangeUnderflow) return t('Choose {limit} or later.', { limit: localDigits(min) })
  return '' // the browser's own text
}

// Both events are caught on their way down, because "invalid" does not bubble.
document.addEventListener(
  'invalid',
  ({ target }) => {
    target.setCustomValidity('')
    target.setCustomValidity(explain(target))
  },
  true,
)
// A custom text keeps a field invalid until it is removed.
document.addEventListener('input', ({ target }) => target.setCustomValidity?.(''), true)
