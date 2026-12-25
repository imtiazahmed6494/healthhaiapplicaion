import { useState } from 'react'
import { Pencil, Trash2 } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import Provenance from '../../components/common/Provenance.jsx'
import { describeError } from '../../services/api-errors.js'
import OpenFileButton from './OpenFileButton.jsx'

export default function RecordCard({ recordType, record, onEdit, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)
  const name = recordType.name(record)

  async function handleDelete() {
    setPending(true)
    setError(null)
    try {
      await onDelete()
    } catch (requestError) {
      setError(describeError(requestError).message)
      setPending(false)
    }
  }

  return (
    <article className="flex flex-col gap-4 py-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 break-words">
        <h3 className="mb-1 font-semibold whitespace-pre-line">{name}</h3>
        {recordType
          .summary(record)
          .filter(Boolean)
          .map((line, index) => (
            <p key={index} className="whitespace-pre-line text-muted">
              {line}
            </p>
          ))}
        {record.source_type && (
          <Provenance source={record.source_type} verification={record.verification_status} />
        )}
      </div>
      {confirming ? (
        <div className="shrink-0 space-y-2">
          <p>Delete this {recordType.singular}? This cannot be undone.</p>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <div className="flex gap-3">
            <Button variant="danger" onClick={handleDelete} disabled={pending} autoFocus>
              {pending ? 'Deleting…' : 'Delete'}
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)} disabled={pending}>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex shrink-0 flex-wrap items-start gap-3">
          {recordType.hasFile && <OpenFileButton report={record} />}
          <Button variant="secondary" icon={Pencil} aria-label={`Edit ${name}`} onClick={onEdit}>
            Edit
          </Button>
          <Button
            variant="secondary"
            icon={Trash2}
            aria-label={`Delete ${name}`}
            onClick={() => setConfirming(true)}
          >
            Delete
          </Button>
        </div>
      )}
    </article>
  )
}
