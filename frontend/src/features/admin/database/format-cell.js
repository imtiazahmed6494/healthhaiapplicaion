import { t } from '../../../i18n/index.js'
import { formatDate, formatDateTime } from '../../../utils/dates.js'

/** The text of one value. `field` is a field description from the server. */
export function formatCell(row, field) {
  const value = row.values[field.name]
  if (value === null || value === undefined || value === '') return '–'
  switch (field.type) {
    case 'boolean':
      return value ? t('Yes') : t('No')
    case 'reference':
      return row.labels[field.name]
    case 'choice':
      return t(field.choices.find((choice) => choice.value === value)?.label ?? value)
    case 'date':
      return formatDate(value)
    case 'datetime':
      return formatDateTime(value)
    case 'json':
      return JSON.stringify(value)
    default:
      return String(value)
  }
}
