import { Search } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import TextField from '../../components/common/TextField.jsx'
import { t } from '../../i18n/index.js'

/** `onSearch` gets the form's values. Extra fields go in `children`. */
export default function SearchBar({ label, onSearch, children }) {
  function handleSubmit(event) {
    event.preventDefault()
    onSearch(Object.fromEntries(new FormData(event.currentTarget)))
  }
  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="card mb-8 flex flex-col gap-4 sm:flex-row sm:items-end"
    >
      <div className="flex-1">
        <TextField label={label} name="search" type="search" maxLength={100} />
      </div>
      {children}
      <Button type="submit" icon={Search}>
        {t('Search')}
      </Button>
    </form>
  )
}
