import { useEffect, useRef, useState } from 'react'
import { Check } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import TextField from '../../components/common/TextField.jsx'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { today } from '../../utils/dates.js'
import { newKey } from '../../utils/keys.js'
import SymptomFields from './SymptomFields.jsx'
import { msg, t } from '../../i18n/index.js'
import { translateField } from './translate-field.js'

const withKeys = (symptoms = []) =>
  symptoms.map((symptom) => ({ ...symptom, key: newKey() }))

function readForm(form, fields) {
  const data = new FormData(form)
  return Object.fromEntries(
    fields.map(({ name, type }) => {
      if (type === 'file') return [name, form.elements[name].files[0]]
      const value = data.get(name).trim()
      // The API expects null, not an empty string, for a missing date.
      return [name, type === 'date' && !value ? null : value]
    }),
  )
}

/** Adds a record, or edits the one passed as `record`. */
export default function RecordForm({ recordType, record, onSave, onCancel }) {
  const formRef = useRef(null)
  const [symptoms, setSymptoms] = useState(() => withKeys(record?.symptoms))
  const { error, status, submit, rejectField } = useFormSubmit()
  const pending = status === 'pending'
  const fields = recordType.fields.filter((field) => !(record && field.rules?.onlyWhenAdding))

  useEffect(() => {
    formRef.current.elements[0].focus()
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    const values = readForm(event.currentTarget, fields)
    const tooLarge = fields.find(
      ({ name, rules }) => values[name]?.size > rules?.maxMegabytes * 1024 * 1024,
    )
    if (tooLarge) {
      rejectField(tooLarge.name, 
        t('The file is larger than {limit} MB.', { limit: tooLarge.rules.maxMegabytes }),
      )
      return
    }
    if (recordType.hasSymptoms) {
      values.symptoms = symptoms.map((symptom) => ({ ...symptom, key: undefined }))
    }
    submit(() => onSave(values))
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      aria-label={t(record ? msg('Edit {item}') : msg('Add {item}'), { item: t(recordType.singular) })}
      className="space-y-5"
    >
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      {recordType.note && <p className="text-sm text-muted">{t(recordType.note)}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map(({ rules, ...field }) => (
          <div key={field.name} className={field.as === 'textarea' ? 'sm:col-span-2' : ''}>
            <TextField
              {...translateField(field)}
              max={rules?.past ? today() : undefined}
              defaultValue={
                record?.[field.name] ?? (rules?.startsToday && !record ? today() : undefined)
              }
              error={error.fields[field.name]}
            />
          </div>
        ))}
      </div>
      {recordType.hasSymptoms && (
        <SymptomFields symptoms={symptoms} onChange={setSymptoms} error={error.fields.symptoms} />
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
