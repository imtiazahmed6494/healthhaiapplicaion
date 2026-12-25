import { formatDate } from '../../utils/dates.js'
import { formatSize } from '../../utils/files.js'

const SEVERITIES = [
  ['', 'Not specified'],
  ['mild', 'Mild'],
  ['moderate', 'Moderate'],
  ['severe', 'Severe'],
]
const severityLabel = (value) => value && SEVERITIES.find(([key]) => key === value)[1]
const STATUSES = [
  ['active', 'Taking now'],
  ['stopped', 'No longer taking'],
]

const severityField = (name) => ({ name, label: 'Severity', as: 'select', options: SEVERITIES })

export const SYMPTOM_FIELDS = [
  { name: 'symptom_name', label: 'Symptom', required: true, maxLength: 100 },
  { name: 'onset_description', label: 'When it started', maxLength: 200 },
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
    title: 'Conditions',
    singular: 'condition',
    empty: 'No conditions recorded.',
    name: (record) => record.condition_name,
    summary: (record) => [
      record.diagnosed_date && `Diagnosed ${formatDate(record.diagnosed_date)}`,
      record.description,
    ],
    fields: [
      { name: 'condition_name', label: 'Condition', required: true, maxLength: 200 },
      { name: 'diagnosed_date', label: 'Date diagnosed', type: 'date', rules: { past: true } },
      { name: 'description', label: 'Notes', as: 'textarea', rows: 3, maxLength: 2000 },
    ],
  },
  {
    path: 'allergies',
    type: 'health/allergies',
    title: 'Allergies',
    singular: 'allergy',
    empty: 'No allergies recorded. This does not mean you have none.',
    name: (record) => record.allergen,
    summary: (record) => [severityLabel(record.severity), record.reaction_description],
    fields: [
      { name: 'allergen', label: 'Allergic to', required: true, maxLength: 200 },
      severityField('severity'),
      { name: 'reaction_description', label: 'Reaction', as: 'textarea', rows: 3, maxLength: 2000 },
    ],
  },
  {
    path: 'medications',
    type: 'health/medications',
    title: 'Medications',
    singular: 'medication',
    empty: 'No medications recorded.',
    note: 'Copy details from your prescription or packaging. This app does not suggest doses.',
    name: (record) => record.medication_name,
    summary: (record) => [
      STATUSES.find(([key]) => key === record.status)[1],
      [record.strength, record.frequency].filter(Boolean).join(', '),
      record.start_date && `Started ${formatDate(record.start_date)}`,
      record.end_date && `Ends or ended ${formatDate(record.end_date)}`,
    ],
    fields: [
      { name: 'medication_name', label: 'Medication', required: true, maxLength: 200 },
      { name: 'strength', label: 'Strength, as on the packaging', maxLength: 100 },
      { name: 'frequency', label: 'How often you take it', maxLength: 200 },
      { name: 'status', label: 'Status', as: 'select', options: STATUSES },
      { name: 'start_date', label: 'Start date', type: 'date' },
      { name: 'end_date', label: 'End date', type: 'date' },
    ],
  },
  {
    path: 'incidents',
    type: 'health/incidents',
    title: 'Incidents',
    singular: 'incident',
    empty: 'No incidents recorded.',
    note: 'Record something that happened, such as a headache or a fall.',
    name: (record) => record.description,
    summary: (record) => [
      formatDate(record.incident_date),
      severityLabel(record.user_reported_severity),
      record.duration && `Lasted ${record.duration}`,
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
        label: 'What happened',
        as: 'textarea',
        rows: 3,
        required: true,
        maxLength: 2000,
      },
      { name: 'incident_date', label: 'Date', type: 'date', required: true, rules: { past: true } },
      { name: 'duration', label: 'How long it lasted', maxLength: 100 },
      severityField('user_reported_severity'),
    ],
  },
  {
    path: 'reports',
    type: 'health/reports',
    title: 'Reports',
    singular: 'report',
    empty: 'No reports uploaded.',
    note: 'Only you can open your files here. For this student project, upload made-up reports only.',
    name: (record) => record.title,
    summary: (record) => [
      record.report_date && formatDate(record.report_date),
      `${record.file_name}, ${formatSize(record.file_size)}`,
      record.notes,
    ],
    hasFile: true,
    fields: [
      { name: 'title', label: 'Title', required: true, maxLength: 200 },
      { name: 'report_date', label: 'Date on the report', type: 'date', rules: { past: true } },
      {
        name: 'file',
        label: 'File',
        type: 'file',
        required: true,
        accept: '.pdf,.png,.jpg,.jpeg',
        rules: { onlyWhenAdding: true, maxMegabytes: 10 },
        hint: 'PDF, PNG or JPEG, up to 10 MB.',
      },
      { name: 'notes', label: 'Notes', as: 'textarea', rows: 3, maxLength: 2000 },
    ],
  },
]
