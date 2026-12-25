import { formatDate } from '../../utils/dates.js'
import { formatSize } from '../../utils/files.js'
import { msg, t } from '../../i18n/index.js'

const SEVERITIES = [
  ['', msg('Not specified')],
  ['mild', msg('Mild')],
  ['moderate', msg('Moderate')],
  ['severe', msg('Severe')],
]
/** `value` may be empty. */
export const severityLabel = (value) => value && t(SEVERITIES.find(([key]) => key === value)[1])
const STATUSES = [
  ['active', msg('Taking now')],
  ['stopped', msg('No longer taking')],
]

const severityField = (name) => ({ name, label: msg('Severity'), as: 'select', options: SEVERITIES })

export const SYMPTOM_FIELDS = [
  { name: 'symptom_name', label: msg('Symptom'), required: true, maxLength: 100 },
  { name: 'onset_description', label: msg('When it started'), maxLength: 200 },
  severityField('user_reported_severity'),
]

/**
 * Describes each record type once, so the list, card and form components are shared.
 * `path` is the page address, `type` the API path.
 * A field's `rules` steer the form; its other properties go to the control.
 * `summary` returns the lines shown on a card; empty ones are skipped.
 */
export const RECORD_TYPES = [
  {
    path: 'conditions',
    type: 'health/history',
    title: msg('Conditions'),
    singular: msg('condition'),
    empty: msg('No conditions recorded.'),
    name: (record) => record.condition_name,
    summary: (record) => [
      record.diagnosed_date && 
        t('Diagnosed {date}', { date: formatDate(record.diagnosed_date) }),
      record.description,
    ],
    fields: [
      { name: 'condition_name', label: msg('Condition'), required: true, maxLength: 200 },
      { name: 'diagnosed_date', label: msg('Date diagnosed'), type: 'date', rules: { past: true } },
      { name: 'description', label: msg('Notes'), as: 'textarea', rows: 3, maxLength: 2000 },
    ],
  },
  {
    path: 'allergies',
    type: 'health/allergies',
    title: msg('Allergies'),
    singular: msg('allergy'),
    empty: msg('No allergies recorded. This does not mean you have none.'),
    name: (record) => record.allergen,
    summary: (record) => [severityLabel(record.severity), record.reaction_description],
    fields: [
      { name: 'allergen', label: msg('Allergic to'), required: true, maxLength: 200 },
      severityField('severity'),
      { name: 'reaction_description', label: msg('Reaction'), as: 'textarea', rows: 3, maxLength: 2000 },
    ],
  },
  {
    path: 'medications',
    type: 'health/medications',
    title: msg('Medications'),
    singular: msg('medication'),
    empty: msg('No medications recorded.'),
    note: msg('Copy details from your prescription or packaging. This app does not suggest doses.'),
    name: (record) => record.medication_name,
    summary: (record) => [
      t(STATUSES.find(([key]) => key === record.status)[1]),
      [record.strength, record.frequency].filter(Boolean).join(', '),
      record.start_date && t('Started {date}', { date: formatDate(record.start_date) }),
      record.end_date && t('Ends or ended {date}', { date: formatDate(record.end_date) }),
    ],
    fields: [
      { name: 'medication_name', label: msg('Medication'), required: true, maxLength: 200 },
      { name: 'strength', label: msg('Strength, as on the packaging'), maxLength: 100 },
      { name: 'frequency', label: msg('How often you take it'), maxLength: 200 },
      { name: 'status', label: msg('Status'), as: 'select', options: STATUSES },
      { name: 'start_date', label: msg('Start date'), type: 'date' },
      { name: 'end_date', label: msg('End date'), type: 'date' },
    ],
  },
  {
    path: 'incidents',
    type: 'health/incidents',
    title: msg('Incidents'),
    singular: msg('incident'),
    empty: msg('No incidents recorded.'),
    note: msg('Record something that happened, such as a headache or a fall.'),
    name: (record) => record.description,
    summary: (record) => [
      formatDate(record.incident_date),
      severityLabel(record.user_reported_severity),
      record.duration && t('Lasted {duration}', { duration: record.duration }),
      ...record.symptoms.map((symptom) =>
        [
          symptom.symptom_name,
          severityLabel(symptom.user_reported_severity)?.toLowerCase(),
          symptom.onset_description,
        ]
          .filter(Boolean)
          .join(', '),
      ),
    ],
    hasSymptoms: true,
    fields: [
      {
        name: 'description',
        label: msg('What happened'),
        as: 'textarea',
        rows: 3,
        required: true,
        maxLength: 2000,
      },
      { name: 'incident_date', label: msg('Date'), type: 'date', required: true, rules: { past: true } },
      { name: 'duration', label: msg('How long it lasted'), maxLength: 100 },
      severityField('user_reported_severity'),
    ],
  },
  {
    path: 'reports',
    type: 'health/reports',
    title: msg('Reports'),
    singular: msg('report'),
    empty: msg('No reports uploaded.'),
    note: msg('Only you can open your files here. For this student project, upload made-up reports only.'),
    name: (record) => record.title,
    summary: (record) => [
      record.report_date && formatDate(record.report_date),
      `${record.file_name}, ${formatSize(record.file_size)}`,
      record.notes,
    ],
    hasFile: true,
    fields: [
      { name: 'title', label: msg('Title'), required: true, maxLength: 200 },
      { name: 'report_date', label: msg('Date on the report'), type: 'date', rules: { past: true } },
      {
        name: 'file',
        label: msg('File'),
        type: 'file',
        required: true,
        accept: '.pdf,.png,.jpg,.jpeg',
        rules: { onlyWhenAdding: true, maxMegabytes: 10 },
        hint: msg('PDF, PNG or JPEG, up to 10 MB.'),
      },
      { name: 'notes', label: msg('Notes'), as: 'textarea', rows: 3, maxLength: 2000 },
    ],
  },
]
