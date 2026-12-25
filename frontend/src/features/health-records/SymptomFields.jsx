import { Plus, X } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import TextField from '../../components/common/TextField.jsx'
import { newKey } from '../../utils/keys.js'
import { SYMPTOM_FIELDS } from './record-types.js'
import { t } from '../../i18n/index.js'
import { translateField } from './translate-field.js'

const MAX_SYMPTOMS = 20
const NEW_SYMPTOM = { symptom_name: '', onset_description: '', user_reported_severity: '' }

/** Edits an incident's symptoms. Each symptom needs a `key` that stays the same between renders. */
export default function SymptomFields({ symptoms, onChange, error }) {
  const update = (key, changes) =>
    onChange(symptoms.map((item) => (item.key === key ? { ...item, ...changes } : item)))

  return (
    <fieldset className="space-y-4">
      <legend className="font-medium">{t('Symptoms')}</legend>
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
      {symptoms.map((symptom, index) => (
        <div
          key={symptom.key}
          role="group"
          aria-label={t('Symptom {number}', { number: index + 1 })}
          className="grid items-end gap-4 rounded-xl border border-line bg-white/50 p-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto]"
        >
          {SYMPTOM_FIELDS.map(({ name, ...field }) => (
            <TextField
              key={name}
              {...translateField(field)}
              value={symptom[name]}
              onChange={(event) => update(symptom.key, { [name]: event.target.value })}
            />
          ))}
          <Button
            variant="secondary"
            icon={X}
            aria-label={t('Remove symptom {number}', { number: index + 1 })}
            onClick={() => onChange(symptoms.filter((item) => item.key !== symptom.key))}
          >
            {t('Remove')}
          </Button>
        </div>
      ))}
      {symptoms.length < MAX_SYMPTOMS && (
        <Button
          variant="secondary"
          icon={Plus}
          onClick={() => onChange([...symptoms, { ...NEW_SYMPTOM, key: newKey() }])}
        >
          {t('Add a symptom')}
        </Button>
      )}
    </fieldset>
  )
}
