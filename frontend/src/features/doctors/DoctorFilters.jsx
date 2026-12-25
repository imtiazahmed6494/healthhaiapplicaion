import { Search } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import TextField from '../../components/common/TextField.jsx'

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
        label="Name or hospital"
        name="search"
        type="search"
        maxLength={100}
        defaultValue={filters.search}
      />
      <TextField
        label="Specialty"
        name="specialty"
        as="select"
        options={[['', 'All specialties'], ...specialties.map(({ slug, name }) => [slug, name])]}
        defaultValue={filters.specialty}
      />
      <TextField
        label="City"
        name="city"
        as="select"
        options={[['', 'All cities'], ...cities.map((city) => [city, city])]}
        defaultValue={filters.city}
      />
      <Button type="submit" icon={Search}>
        Search
      </Button>
    </form>
  )
}
