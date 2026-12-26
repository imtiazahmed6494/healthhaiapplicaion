import { useCallback, useState } from 'react'
import { Check, Pencil, RotateCw, Trash2, X } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { getPassages, prepareDocument, reviewDocument } from '../../services/admin-service.js'
import { formatDate } from '../../utils/dates.js'
import ActionButtons from './ActionButtons.jsx'
import { LANGUAGES } from './document-type.js'
import { msg, t } from '../../i18n/index.js'

const REVIEW = {
  pending: msg('Waiting for review'),
  approved: msg('Approved'),
  rejected: msg('Rejected'),
}
const PROBLEMS = {
  not_configured: msg(
    'Google refused the request. Check the API key and EMBEDDING_MODEL in backend/.env, then prepare it again.',
  ),
  rate_limited: msg('Google’s request limit was reached. Wait a minute, then prepare it again.'),
  unavailable: msg('Google did not answer. Prepare it again in a few minutes.'),
}

function actionsFor(document, { onChange, onEdit, onDelete }) {
  const { id, title, review_status: review, processing_status: processing } = document
  const actions = []
  if (processing !== 'completed') {
    actions.push({
      label: t('Prepare'),
      icon: RotateCw,
      variant: 'primary',
      run: () =>
        onChange(prepareDocument(id), (result) =>
          result.processing_status === 'completed'
            ? t('“{title}” is prepared.', { title })
            : t('“{title}” could not be prepared.', { title }),
        ),
    })
  } else if (review !== 'approved') {
    actions.push({
      label: t('Approve'),
      icon: Check,
      variant: 'primary',
      question: t(
        'Approve this document? The assistant can then use it for every user. A person with medical knowledge should have checked the text first.',
      ),
      run: () =>
        onChange(reviewDocument(id, 'approved'), () => t('“{title}” approved.', { title })),
    })
  }
  if (review !== 'rejected') {
    actions.push({
      label: t('Reject'),
      icon: X,
      question: t('Reject this document? The assistant no longer uses it.'),
      run: () =>
        onChange(reviewDocument(id, 'rejected'), () => t('“{title}” rejected.', { title })),
    })
  }
  actions.push(
    { label: t('Edit'), icon: Pencil, run: onEdit },
    {
      label: t('Delete'),
      icon: Trash2,
      question: t('Delete this {item}? This cannot be undone.', { item: t('medical document') }),
      run: onDelete,
    },
  )
  return actions
}

/** One medical document with its text, for review. For RecordSection's `Item`. */
export default function DocumentItem({ record: document, ...handlers }) {
  const [reading, setReading] = useState(false)
  const { review_status: review, processing_status: processing } = document
  const language = LANGUAGES.find(([value]) => value === document.language)[1]
  return (
    <article className="space-y-3 py-6">
      <div className="min-w-0 space-y-1 break-words">
        <h3 className="font-semibold">{document.title}</h3>
        <p className="text-muted">
          <a
            href={document.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            {document.source_name}
          </a>
          {[
            '',
            document.category,
            t(language),
            document.publication_date && formatDate(document.publication_date),
          ]
            .filter((part, index) => part || index === 0)
            .join(' · ')}
        </p>
        <p>
          {t(REVIEW[review])}
          {document.review_date && `, ${formatDate(document.review_date)}`}
        </p>
        {processing === 'pending' && (
          <p className="text-muted">{t('Not prepared for search yet.')}</p>
        )}
      </div>
      {processing === 'failed' && (
        <ErrorMessage>{t(PROBLEMS[document.processing_error] ?? PROBLEMS.unavailable)}</ErrorMessage>
      )}
      <Button
        variant="secondary"
        aria-expanded={reading}
        aria-label={`${reading ? t('Hide the text') : t('Read the text')}: ${document.title}`}
        onClick={() => setReading(!reading)}
      >
        {reading ? t('Hide the text') : t('Read the text')}
      </Button>
      {reading && <Passages id={document.id} />}
      <ActionButtons
        key={`${review}-${processing}`}
        subject={document.title}
        className=""
        actions={actionsFor(document, handlers)}
      />
    </article>
  )
}

function Passages({ id }) {
  const { data, error, retry } = useLoad(useCallback(() => getPassages(id), [id]))
  if (error) {
    return (
      <div className="space-y-3">
        <ErrorMessage>{t('The text could not be loaded.')}</ErrorMessage>
        <Button variant="secondary" icon={RotateCw} onClick={retry}>
          {t('Try again')}
        </Button>
      </div>
    )
  }
  if (!data) return <p role="status">{t('Loading…')}</p>
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        {t('The assistant finds these passages one by one. They overlap a little on purpose.')}
      </p>
      <ol className="max-h-96 space-y-4 overflow-y-auto rounded-xl border border-line p-4" tabIndex={0}>
        {data.map(({ id: passageId, chunk_text: text, metadata }, index) => (
          <li key={passageId}>
            <p className="text-sm font-medium">
              {[
                t('Passage {number}', { number: index + 1 }),
                metadata.section,
                metadata.page && t('page {page}', { page: metadata.page }),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <p className="break-words whitespace-pre-line">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
