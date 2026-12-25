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

export default function ChatHistoryPage() {
  const list = usePagedList(listConversations)
  return (
    <>
      <PageHeader title="Past chats">
        Chats are kept until you delete them or your account.
      </PageHeader>
      {list.status === 'ready' && list.count === 0 && (
        <EmptyState icon={MessageCircle}>
          You have no chats yet.{' '}
          <Link to="/assistant" className="text-link">
            Start one
          </Link>
          .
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
            aria-label={`Delete ${conversation.title}`}
            onClick={() => setConfirming(true)}
          >
            Delete
          </Button>
        )}
      </div>
      {confirming && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="basis-full">Delete this chat? This cannot be undone.</p>
          <Button
            variant="danger"
            icon={Trash2}
            onClick={handleDelete}
            disabled={status === 'pending'}
          >
            Delete chat
          </Button>
          <Button variant="secondary" onClick={() => setConfirming(false)}>
            Keep it
          </Button>
        </div>
      )}
      {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
    </div>
  )
}
