import Button from '../../components/common/Button.jsx'
import TextField from '../../components/common/TextField.jsx'
import { SYMPTOM_FIELDS } from './record-types.js'

const MAX_SYMPTOMS = 20
const NEW_SYMPTOM = { symptom_name: '', onset_description: '', user_reported_severity: '' }

/** Edits an incident's symptoms. Each symptom needs a `key` that stays the same between renders. */
export default function SymptomFields({ symptoms, onChange, error }) {
  const update = (key, changes) =>
    onChange(symptoms.map((item) => (item.key === key ? { ...item, ...changes } : item)))

  return (
    <fieldset className="space-y-4">
      <legend className="font-medium">Symptoms</legend>
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
      {symptoms.map((symptom, index) => (
        <div
          key={symptom.key}
          role="group"
          aria-label={`Symptom ${index + 1}`}
          className="grid items-end gap-4 border-l-2 border-stone-300 pl-4 sm:grid-cols-[1fr_1fr_1fr_auto]"
        >
          {SYMPTOM_FIELDS.map(({ name, ...field }) => (
            <TextField
              key={name}
              {...field}
              value={symptom[name]}
              onChange={(event) => update(symptom.key, { [name]: event.target.value })}
            />
          ))}
          <Button
            variant="secondary"
            aria-label={`Remove symptom ${index + 1}`}
            onClick={() => onChange(symptoms.filter((item) => item.key !== symptom.key))}
          >
            Remove
          </Button>
        </div>
      ))}
      {symptoms.length < MAX_SYMPTOMS && (
        <Button
          variant="secondary"
          onClick={() => onChange([...symptoms, { ...NEW_SYMPTOM, key: crypto.randomUUID() }])}
        >
          Add a symptom
        </Button>
      )}
    </fieldset>
  )
}
