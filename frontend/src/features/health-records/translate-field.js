import { t } from '../../i18n/index.js'

/** The texts of a field description, such as one in record-types.js, in the current language. */
export function translateField({ label, hint, options, ...field }) {
  return {
    ...field,
    label: t(label),
    hint: hint && t(hint),
    options: options?.map(([value, text]) => [value, t(text)]),
  }
}
