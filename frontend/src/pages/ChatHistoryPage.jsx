import { useState } from 'react'
import { Link } from 'react-router'
import { MessageCircle, Trash2 } from '../components/common/icons.js'
import Button from '../components/common/Button.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import ErrorMessage from '../components/common/ErrorMessage.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import PagedListStatus from '../components/common/PagedListStatus.jsx'
import { useFormSubmit } from '../hooks/useFormSubmit.js'
import { usePagedList } from '../hooks/usePagedList.js'
import { deleteConversation, listConversations } from '../services/assistant-service.js'
import { formatDateTime } from '../utils/dates.js'
import { t } from '../i18n/index.js'
import LinkedText from '../components/common/LinkedText.jsx'

export default function ChatHistoryPage() {
  const list = usePagedList(listConversations)
  return (
    <>
      <PageHeader title={t('Past chats')}>
        {t('Chats are kept until you delete them or your account.')}{' '}
        {t('The administrators of this app can see and change the health records and chats you save.')}
      </PageHeader>
      {list.status === 'ready' && list.count === 0 && (
        <EmptyState icon={MessageCircle}>
          <LinkedText
            text={t('You have no chats yet. [Start one].')}
            links={[{ to: '/assistant' }]}
          />
        </EmptyState>
      )}
      <ul className="card-list">
        {list.items.map((conversation) => (
          <li key={conversation.id}>
            <ConversationItem conversation={conversation} onDelete={list.reload} />
          </li>
        ))}
      </ul>
      <PagedListStatus list={list} />
    </>
  )
}

function ConversationItem({ conversation, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  const { error, status, submit } = useFormSubmit()

  async function handleDelete() {
    if (await submit(() => deleteConversation(conversation.id))) onDelete()
  }

  return (
    <div className="space-y-3 py-4">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <Link to={`/assistant/${conversation.id}`} className="text-link break-words">
            {conversation.title}
          </Link>
          <p className="text-sm text-muted">{formatDateTime(conversation.updated_at)}</p>
        </div>
        {!confirming && (
          <Button
            variant="secondary"
            icon={Trash2}
            aria-label={t('Delete {item}', { item: conversation.title })}
            onClick={() => setConfirming(true)}
          >
            {t('Delete')}
          </Button>
        )}
      </div>
      {confirming && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="basis-full">{t('Delete this chat? This cannot be undone.')}</p>
          <Button
            variant="danger"
            icon={Trash2}
            onClick={handleDelete}
            disabled={status === 'pending'}
          >
            {t('Delete chat')}
          </Button>
          <Button variant="secondary" onClick={() => setConfirming(false)}>
            {t('Keep it')}
          </Button>
        </div>
      )}
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
    </div>
  )
}
