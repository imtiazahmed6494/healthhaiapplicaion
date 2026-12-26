import { PREPARE_TIMEOUT_MS } from '../../services/admin-service.js'
import { msg } from '../../i18n/index.js'

export const LANGUAGES = [
  ['en', msg('English')],
  ['bn', msg('Bangla')],
]

/** Lets medical documents use the list and form components of health records. */
export const DOCUMENT_TYPE = {
  type: 'admin/documents',
  title: msg('Medical documents'),
  singular: msg('medical document'),
  empty: msg('No medical documents found. Until one is approved, the assistant answers without sources.'),
  note: msg(
    'Add only text that you may reuse, from a source you trust. The assistant cannot use it until it is approved. Its text is sent to Google, so never add anything private.',
  ),
  timeout: PREPARE_TIMEOUT_MS,
  fields: [
    { name: 'title', label: msg('Title'), required: true, maxLength: 300 },
    {
      name: 'source_name',
      label: msg('Source name'),
      required: true,
      maxLength: 200,
      hint: msg('As the source wants to be credited. For example: MedlinePlus, National Library of Medicine.'),
    },
    {
      name: 'source_url',
      label: msg('Web address'),
      type: 'url',
      required: true,
      maxLength: 500,
      hint: msg('Starts with https://'),
    },
    { name: 'category', label: msg('Topic'), maxLength: 100 },
    { name: 'language', label: msg('Language'), as: 'select', options: LANGUAGES },
    {
      name: 'publication_date',
      label: msg('Date published'),
      type: 'date',
      rules: { past: true },
      hint: msg('Or last updated, if the source shows it.'),
    },
    {
      name: 'text',
      label: msg('Text of the document'),
      as: 'textarea',
      rows: 8,
      hint: msg('Paste the text here, or choose a file below. A line that starts with # is a heading.'),
      rules: { onlyWhenAdding: true },
    },
    {
      name: 'file',
      label: msg('File'),
      type: 'file',
      accept: '.pdf,.txt,.md',
      hint: msg('PDF or text file, up to 10 MB. Scanned pages cannot be read.'),
      rules: { onlyWhenAdding: true, maxMegabytes: 10 },
    },
  ],
}
