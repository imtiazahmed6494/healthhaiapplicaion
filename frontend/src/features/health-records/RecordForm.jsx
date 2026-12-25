import { useEffect, useRef, useState } from 'react'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import TextField from '../../components/common/TextField.jsx'
import { describeError } from '../../services/api-errors.js'
import { today } from '../../utils/dates.js'
import SymptomFields from './SymptomFields.jsx'

const NO_ERROR = { message: null, fields: {} }

const withKeys = (symptoms = []) =>
  symptoms.map((symptom) => ({ ...symptom, key: crypto.randomUUID() }))

function readForm(form, fields) {
  const data = new FormData(form)
  return Object.fromEntries(
    fields.map(({ name, type }) => {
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
  const [error, setError] = useState(NO_ERROR)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    formRef.current.elements[0].focus()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    const values = readForm(event.currentTarget, recordType.fields)
    if (recordType.hasSymptoms) {
      values.symptoms = symptoms.map((symptom) => ({ ...symptom, key: undefined }))
    }
    setError(NO_ERROR)
    setPending(true)
    try {
      await onSave(values)
    } catch (requestError) {
      setError(describeError(requestError))
      setPending(false)
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      aria-label={record ? `Edit ${recordType.singular}` : `Add ${recordType.singular}`}
      className="space-y-5 rounded-xl border border-stone-300 bg-white p-5"
    >
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      {recordType.note && <p className="text-sm text-stone-600">{recordType.note}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        {recordType.fields.map(({ past, ...field }) => (
          <div key={field.name} className={field.as === 'textarea' ? 'sm:col-span-2' : ''}>
            <TextField
              {...field}
              max={past ? today() : undefined}
              defaultValue={record?.[field.name] ?? undefined}
              error={error.fields[field.name]}
            />
          </div>
        ))}
      </div>
      {recordType.hasSymptoms && (
        <SymptomFields symptoms={symptoms} onChange={setSymptoms} error={error.fields.symptoms} />
      )}
      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
