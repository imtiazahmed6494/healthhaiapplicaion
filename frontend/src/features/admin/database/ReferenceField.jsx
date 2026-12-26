import { useEffect, useState } from 'react'
import TextField from '../../../components/common/TextField.jsx'
import { t } from '../../../i18n/index.js'
import { rowsPath } from '../../../services/admin-service.js'
import { listRecords } from '../../../services/health-service.js'

const TYPING_PAUSE_MS = 300

/** Chooses a row of another table. `current` is the chosen row as [id, label], if any. */
export default function ReferenceField({ name, table, label, current, error }) {
  const [search, setSearch] = useState('')
  const [chosen, setChosen] = useState(current ?? ['', t('Choose')])
  const [found, setFound] = useState([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let latest = true
    const timer = setTimeout(
      () =>
        listRecords(rowsPath(table), 1, { search }).then(
          ({ results }) => {
            if (!latest) return
            setFailed(false)
            setFound(results.map((row) => [row.id, row.label]))
          },
          () => latest && setFailed(true),
        ),
      search ? TYPING_PAUSE_MS : 0,
    )
    return () => {
      latest = false
      clearTimeout(timer)
    }
  }, [table, search])

  const options = [chosen, ...found.filter(([id]) => id !== chosen[0])]
  return (
    <div className="space-y-2">
      <TextField
        label={label}
        name={name}
        as="select"
        required
        options={options}
        value={chosen[0]}
        onChange={(event) => setChosen(options.find(([id]) => id === event.target.value))}
        error={error ?? (failed ? t('This list could not be loaded.') : undefined)}
      />
      <TextField
        label={t('Search {item}', { item: label })}
        type="search"
        maxLength={100}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        // Enter would save the whole form.
        onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
        hint={t('The menu above lists the first 20 matches.')}
      />
    </div>
  )
}
