import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { History, MessageCircle, Plus, RotateCw } from '../components/common/icons.js'
import Button from '../components/common/Button.jsx'
import ErrorMessage from '../components/common/ErrorMessage.jsx'
import LinkedText from '../components/common/LinkedText.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import ChatMessage from '../features/assistant/ChatMessage.jsx'
import Composer from '../features/assistant/Composer.jsx'
import { useChat } from '../features/assistant/useChat.js'
import { useLoad } from '../hooks/useLoad.js'
import { msg, t } from '../i18n/index.js'
import { getAiMemory } from '../services/memory-service.js'

const EXAMPLES = [
  msg('What can help me sleep better?'),
  msg('Which kind of doctor treats skin problems?'),
  msg('Record a headache I had yesterday'),
]
const LINK =
  'inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-medium text-primary hover:bg-primary-soft'

export default function AssistantPage() {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const showCreated = useCallback((id) => navigate(`/assistant/${id}`, { replace: true }), [navigate])
  const chat = useChat(conversationId, showCreated)
  const { data: memory } = useLoad(getAiMemory)
  const [useRecords, setUseRecords] = useState(true)
  const [text, setText] = useState('')
  const input = useRef(null)
  const lastMessage = useRef(null)
  const lastId = chat.messages.at(-1)?.id

  // Shows the newest message from its first line.
  useEffect(() => {
    if (lastId) lastMessage.current?.scrollIntoView?.({ block: 'start' })
  }, [lastId])

  async function handleSend(message) {
    setText('')
    // A message that failed goes back into the box, unless something new was typed.
    if (!(await chat.send(message, useRecords))) setText((current) => current || message)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t('Assistant')} />
      <div className="-mx-3 mb-4 flex justify-between lg:justify-start">
        <Link to="/assistant" className={LINK}>
          <Plus aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
          {t('New chat')}
        </Link>
        <Link to="/assistant/history" className={LINK}>
          <History aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
          {t('Past chats')}
        </Link>
      </div>

      {chat.status === 'loading' && (
        <p role="status" className="py-6 text-muted">
          {t('Loading…')}
        </p>
      )}
      {chat.status === 'missing' && <ErrorMessage>{t('This chat does not exist.')}</ErrorMessage>}
      {chat.status === 'error' && (
        <div className="space-y-3">
          <ErrorMessage>{t('This chat could not be loaded.')}</ErrorMessage>
          <Button variant="secondary" icon={RotateCw} onClick={chat.retry}>
            {t('Try again')}
          </Button>
        </div>
      )}

      {chat.status === 'ready' && (
        <>
          {chat.messages.length === 0 && (
            <Welcome
              memory={memory}
              onPick={(example) => {
                setText(example)
                input.current.focus()
              }}
            />
          )}
          <ol role="log" aria-label={t('Messages')} className="space-y-5">
            {chat.messages.map((message) => (
              <li
                key={message.id}
                ref={message.id === lastId ? lastMessage : null}
                className="scroll-mt-4"
              >
                <ChatMessage message={message} />
              </li>
            ))}
          </ol>
          {chat.sending && (
            <p role="status" className="mt-5 animate-pulse text-muted motion-reduce:animate-none">
              {t('Writing an answer…')}
            </p>
          )}
          {chat.error && (
            <div className="mt-5">
              <ErrorMessage>{chat.error}</ErrorMessage>
            </div>
          )}
          <Composer
            text={text}
            onChange={setText}
            onSend={handleSend}
            busy={chat.sending}
            inputRef={input}
            records={memory?.enabled ? { use: useRecords, onChange: setUseRecords } : null}
          />
        </>
      )}
    </div>
  )
}

function Welcome({ memory, onPick }) {
  return (
    <div className="card">
      <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
        <MessageCircle aria-hidden="true" className="size-6" strokeWidth={1.75} />
      </span>
      <h2 className="mt-4 text-xl font-semibold">{t('Ask a general health question')}</h2>
      <p className="mt-2 leading-relaxed text-muted">
        {t(
          'You can write in English or Bangla. The assistant cannot diagnose or prescribe. In an emergency, call 999.',
        )}
      </p>
      {memory && (
        <p className="mt-2 leading-relaxed text-muted">
          <LinkedText
            text={
              memory.enabled
                ? t('It may read your health records when a question needs them. [Change this]')
                : t('It cannot see your health records unless you [allow it].')
            }
            links={[{ to: '/settings' }]}
          />
        </p>
      )}
      <ul className="mt-5 flex flex-col items-start gap-2">
        {EXAMPLES.map((example) => (
          <li key={example}>
            <Button variant="secondary" onClick={() => onPick(t(example))} className="text-left">
              {t(example)}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
