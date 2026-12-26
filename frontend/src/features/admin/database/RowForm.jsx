import { useEffect, useId, useRef } from 'react'
import { Check } from '../../../components/common/icons.js'
import Button from '../../../components/common/Button.jsx'
import ErrorMessage from '../../../components/common/ErrorMessage.jsx'
import TextField from '../../../components/common/TextField.jsx'
import { useFormSubmit } from '../../../hooks/useFormSubmit.js'
import { t } from '../../../i18n/index.js'
import { formatCell } from './format-cell.js'
import { columnLabel } from './labels.js'
import ReferenceField from './ReferenceField.jsx'

const WIDE = ['textarea', 'json']
const INPUT_TYPES = ['date', 'time', 'number', 'email', 'password']

/** Reads the form. Throws a SyntaxError with the field's name in `cause` for broken JSON. */
function readValues(form, fields) {
  const data = new FormData(form)
  const values = {}
  for (const { name, type, nullable } of fields) {
    const text = data.get(name)
    if (type === 'boolean') values[name] = data.has(name)
    else if (type === 'password') {
      if (text) values[name] = text
    } else if (type === 'json') {
      try {
        values[name] = JSON.parse(text)
      } catch {
        throw new SyntaxError('Not valid JSON', { cause: name })
      }
    } else values[name] = text === '' && nullable ? null : text
  }
  return values
}

function CheckboxField({ name, label, defaultChecked, error }) {
  const id = useId()
  return (
    <div>
      <div className="flex min-h-11 items-center gap-3">
        <input
          id={id}
          name={name}
          type="checkbox"
          defaultChecked={defaultChecked}
          className="size-5 shrink-0 accent-primary"
        />
        <label htmlFor={id}>{label}</label>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  )
}

function Field({ field, row, error }) {
  const { name, type } = field
  const label = columnLabel(name)
  const value = row ? row.values[name] : field.default
  if (type === 'boolean') {
    return <CheckboxField name={name} label={label} defaultChecked={value} error={error} />
  }
  if (type === 'reference') {
    return (
      <ReferenceField
        name={name}
        table={field.table}
        label={label}
        current={row && [value, row.labels[name]]}
        error={error}
      />
    )
  }
  const shared = { name, label, error, required: field.required }
  if (type === 'choice') {
    const choices = field.choices.map((choice) => [choice.value, t(choice.label)])
    // Required choices without a default start empty, so that nobody saves one by accident.
    const options = field.required && value ? choices : [['', t('Choose')], ...choices]
    return <TextField {...shared} as="select" options={options} defaultValue={value ?? ''} />
  }
  if (WIDE.includes(type)) {
    const text = type === 'json' ? JSON.stringify(value ?? {}, null, 2) : value
    return (
      <TextField
        {...shared}
        as="textarea"
        rows={4}
        maxLength={field.max_length ?? undefined}
        defaultValue={text}
      />
    )
  }
  return (
    <TextField
      {...shared}
      type={INPUT_TYPES.includes(type) ? type : 'text'}
      maxLength={field.max_length ?? undefined}
      defaultValue={value ?? ''}
      {...(type === 'password' && {
        required: !row,
        autoComplete: 'new-password',
        hint: row && t('Leave empty to keep the current password.'),
      })}
    />
  )
}

/** Adds a row, or edits the one passed as `row`. */
export default function RowForm({ table, row, onSave, onCancel }) {
  const formRef = useRef(null)
  const { error, status, submit, rejectField } = useFormSubmit()
  const pending = status === 'pending'
  const fields = table.fields.filter((field) => !field.read_only)
  const fixed = row ? table.fields.filter((field) => field.read_only) : []

  useEffect(() => {
    formRef.current.elements[0].focus()
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    try {
      const values = readValues(event.currentTarget, fields)
      submit(() => onSave(values))
    } catch (problem) {
      rejectField(problem.cause, t('This is not valid JSON.'))
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      <div className="grid items-start gap-5 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.name} className={WIDE.includes(field.type) ? 'sm:col-span-2' : ''}>
            <Field field={field} row={row} error={error.fields[field.name]} />
          </div>
        ))}
      </div>
      {fixed.length > 0 && (
        <dl className="grid gap-x-5 gap-y-3 text-sm sm:grid-cols-2">
          {fixed.map((field) => (
            <div key={field.name} className="min-w-0">
              <dt className="text-muted">{columnLabel(field.name)}</dt>
              <dd className="break-words">{formatCell(row, field)}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" icon={Check} disabled={pending} className="max-lg:flex-1">
          {pending ? t('Saving…') : t('Save')}
        </Button>
        <Button
          variant="secondary"
          onClick={onCancel}
          disabled={pending}
          className="max-lg:flex-1"
        >
          {t('Cancel')}
        </Button>
      </div>
    </form>
  )
}
