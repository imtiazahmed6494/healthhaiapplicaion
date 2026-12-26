import { useState } from 'react'
import { Link } from 'react-router'
import { Check, MessageCircle, RotateCw, X } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import SectionTitle from '../../components/common/SectionTitle.jsx'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { useLoad } from '../../hooks/useLoad.js'
import { formatNumber, msg, t } from '../../i18n/index.js'
import { getAiMemory, setAiMemory } from '../../services/memory-service.js'

const RECORDS = [
  ['conditions', msg('Conditions')],
  ['allergies', msg('Allergies')],
  ['medications', msg('Medications')],
  ['incidents', msg('Incidents')],
]

/** Lets the user decide whether the assistant may read their health records. */
export default function AiMemoryForm() {
  const { data, error, retry } = useLoad(getAiMemory)
  return (
    <section aria-labelledby="ai-memory" className="card space-y-5">
      <SectionTitle id="ai-memory" icon={MessageCircle}>
        {t('Assistant and your health records')}
      </SectionTitle>
      {error && (
        <>
          <ErrorMessage>{t('This setting could not be loaded.')}</ErrorMessage>
          <Button variant="secondary" icon={RotateCw} onClick={retry}>
            {t('Try again')}
          </Button>
        </>
      )}
      {!data && !error && (
        <p role="status" className="text-muted">
          {t('Loading…')}
        </p>
      )}
      {data && <Choice loaded={data} />}
    </section>
  )
}

function Choice({ loaded }) {
  const [state, setState] = useState(loaded)
  const { error, status, submit } = useFormSubmit()
  const change = (enabled) =>
    submit(async () => setState(await setAiMemory(enabled, state.policy_version)))

  return (
    <>
      <p role="status" className="flex items-center gap-2 font-medium">
        {state.enabled ? (
          <Check aria-hidden="true" className="size-5 shrink-0 text-primary" strokeWidth={2} />
        ) : (
          <X aria-hidden="true" className="size-5 shrink-0 text-muted" strokeWidth={2} />
        )}
        {state.enabled
          ? t('On. The assistant may read your health records.')
          : t('Off. The assistant cannot read your health records.')}
      </p>
      <p className="leading-relaxed text-muted">{state.text}</p>
      <div>
        <h3 className="text-sm font-medium">{t('What it can read')}</h3>
        <p className="mt-1 text-sm text-muted">
          {t('Open a list to check, correct or delete your records.')}
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {RECORDS.map(([name, label]) => (
            <li key={name}>
              <Link
                to={`/health-records/${name}`}
                className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-white/70 px-4 hover:border-primary"
              >
                <span className="font-medium text-primary">{t(label)}</span>
                <span className="text-muted">{formatNumber(state.records[name])}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
      <Button
        variant={state.enabled ? 'secondary' : 'primary'}
        onClick={() => change(!state.enabled)}
        disabled={status === 'pending'}
      >
        {state.enabled ? t('Turn off') : t('I agree, turn on')}
      </Button>
    </>
  )
}
