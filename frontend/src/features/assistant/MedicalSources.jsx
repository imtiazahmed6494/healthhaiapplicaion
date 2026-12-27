import { BookOpen } from '../../components/common/icons.js'
import { t } from '../../i18n/index.js'
import { formatDate } from '../../utils/dates.js'

/** The approved passages that an answer cites. Everything here comes from the server's documents. */
export default function MedicalSources({ sources }) {
  return (
    <section aria-label={t('Medical sources')} className="surface rounded-2xl px-4 py-3">
      <p className="flex items-center gap-2 font-medium">
        <BookOpen aria-hidden="true" className="size-5 shrink-0 text-primary" strokeWidth={1.75} />
        {t('Medical sources')}
      </p>
      <ol className="divide-y divide-line">
        {sources.map((source) => (
          <li key={source.number} className="py-3 text-sm break-words">
            <p>
              [{source.number}]{' '}
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-link">
                {source.title}
              </a>
            </p>
            <p className="text-muted">
              {[
                source.source_name,
                source.section,
                source.page && t('page {page}', { page: source.page }),
                source.publication_date && formatDate(source.publication_date),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <details>
              <summary className="flex min-h-11 w-fit cursor-pointer items-center font-medium text-primary">
                {t('Read the passage')}
              </summary>
              <blockquote className="border-l-2 border-line pl-3 whitespace-pre-line">
                {source.excerpt}
              </blockquote>
            </details>
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted">
        {t('AI chose these passages. Check that they really support the answer.')}
      </p>
    </section>
  )
}
