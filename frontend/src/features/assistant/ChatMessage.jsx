import { useState } from 'react'
import { Phone, ThumbsDown, ThumbsUp, TriangleAlert } from '../../components/common/icons.js'
import { sendFeedback } from '../../services/assistant-service.js'
import IncidentProposal from './IncidentProposal.jsx'
import MedicalSources from './MedicalSources.jsx'
import PersonalContext from './PersonalContext.jsx'
import { msg, t } from '../../i18n/index.js'

const DIRECTORY_TOOLS = ['search_doctors', 'list_doctor_specialties']
const FEEDBACK = [
  ['helpful', msg('Helpful'), ThumbsUp],
  ['not_helpful', msg('Not helpful'), ThumbsDown],
]

export default function ChatMessage({ message }) {
  if (message.role === 'user') {
    return (
      <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-3 break-words whitespace-pre-wrap text-white">
        <span className="sr-only">{t('You:')} </span>
        {message.content}
      </div>
    )
  }
  if (message.urgency === 'emergency') return <EmergencyMessage message={message} />
  const usedDirectory = message.tools_used.some((tool) => DIRECTORY_TOOLS.includes(tool))
  const searchedSources = message.tools_used.includes('search_medical_knowledge')
  return (
    <div className="max-w-[92%] space-y-3">
      <div className="surface rounded-2xl rounded-bl-md px-4 py-3 break-words whitespace-pre-wrap">
        <span className="sr-only">{t('Assistant:')} </span>
        {message.content}
      </div>
      {message.incident_proposal && <IncidentProposal message={message} />}
      {message.sources.length > 0 && <MedicalSources sources={message.sources} />}
      {message.personal_context.length > 0 && <PersonalContext records={message.personal_context} />}
      <div className="flex flex-wrap items-center gap-x-3 px-1">
        <p className="min-w-0 flex-1 basis-60 text-sm text-muted">
          {[
            t('Written by AI.'),
            usedDirectory && t('It looked in the doctor directory.'),
            message.sources.length === 0 &&
              (searchedSources
                ? t('It searched the approved medical documents, but cited none.')
                : t('No medical source was checked.')),
            !message.personal_context_used && t('Your health records were not used.'),
            message.personal_context_used &&
              message.personal_context.length === 0 &&
              t('It looked in your health records and found nothing.'),
          ]
            .filter(Boolean)
            .join(' ')}
        </p>
        <Feedback message={message} />
      </div>
    </div>
  )
}

/** Fixed guidance from the warning-sign rules, not from the AI. */
function EmergencyMessage({ message }) {
  return (
    <section
      aria-label={t('Get help now')}
      className="max-w-[92%] space-y-4 rounded-2xl border-2 border-red-700 bg-red-50 p-4 text-red-950 sm:p-5"
    >
      <p className="flex items-center gap-2 text-lg font-semibold text-red-800">
        <TriangleAlert aria-hidden="true" className="size-6 shrink-0" strokeWidth={1.75} />
        {t('Get help now')}
      </p>
      <p className="break-words whitespace-pre-wrap">{message.content}</p>
      <a
        href="tel:999"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-800 px-5 py-2 font-medium text-white hover:bg-red-900"
      >
        <Phone aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
        {t('Call 999')}
      </a>
      <p className="text-sm">
        {t(
          'This message comes from fixed safety rules, not from AI. A clinician has not reviewed them.',
        )}
      </p>
    </section>
  )
}

function Feedback({ message }) {
  const [value, setValue] = useState(message.feedback)
  const [failed, setFailed] = useState(false)

  async function choose(option) {
    const previous = value
    const next = option === value ? '' : option
    setValue(next)
    setFailed(false)
    try {
      await sendFeedback(message.id, next)
    } catch {
      setValue(previous)
      setFailed(true)
    }
  }

  return (
    <div className="flex items-center">
      {failed && (
        <p role="alert" className="text-sm text-red-800">
          {t('Not saved.')}
        </p>
      )}
      {FEEDBACK.map(([option, label, Icon]) => (
        <button
          key={option}
          type="button"
          aria-label={t(label)}
          aria-pressed={value === option}
          title={t(label)}
          onClick={() => choose(option)}
          className="grid size-11 cursor-pointer place-items-center rounded-full text-muted hover:bg-primary/10 aria-pressed:text-primary"
        >
          <Icon
            aria-hidden="true"
            className="size-5"
            strokeWidth={1.75}
            fill={value === option ? 'currentColor' : 'none'}
            fillOpacity={0.25}
          />
        </button>
      ))}
    </div>
  )
}
