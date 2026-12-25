import { Search } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import TextField from '../../components/common/TextField.jsx'
import { t } from '../../i18n/index.js'
import { directoryText } from '../../i18n/directory.js'

/** Search form. The menus still work with one empty choice if their options did not load. */
export default function DoctorFilters({ filters, specialties, cities, onSearch }) {
  function handleSubmit(event) {
    event.preventDefault()
    onSearch(Object.fromEntries(new FormData(event.currentTarget)))
  }

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="card grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_auto]"
    >
      <TextField
        label={t('Name or hospital')}
        name="search"
        type="search"
        maxLength={100}
        defaultValue={filters.search}
      />
      <TextField
        label={t('Specialty')}
        name="specialty"
        as="select"
        options={[
          ['', t('All specialties')],
          ...specialties.map(({ slug, name }) => [slug, directoryText(name)]),
        ]}
        defaultValue={filters.specialty}
      />
      <TextField
        label={t('City')}
        name="city"
        as="select"
        options={[['', t('All cities')], ...cities.map((city) => [city, directoryText(city)])]}
        defaultValue={filters.city}
      />
      <Button type="submit" icon={Search}>
        {t('Search')}
      </Button>
    </form>
  )
}
