import { Link, useSearchParams } from 'react-router'
import DoctorFilters from '../features/doctors/DoctorFilters.jsx'
import DoctorResults from '../features/doctors/DoctorResults.jsx'
import { useLoad } from '../hooks/useLoad.js'
import { getCities, getSpecialties } from '../services/doctor-service.js'

const loadMenus = () => Promise.all([getSpecialties(), getCities()])

export default function DoctorsPage() {
  // The address holds the search, so Back and shared links keep it.
  const [params, setParams] = useSearchParams()
  const menus = useLoad(loadMenus)
  const [specialties, cities] = menus.data ?? [[], []]
  const filters = {
    search: params.get('search') ?? '',
    specialty: params.get('specialty') ?? '',
    city: params.get('city') ?? '',
  }
  const applySearch = (values) =>
    setParams(Object.fromEntries(Object.entries(values).filter(([, value]) => value.trim())))

  return (
    <>
      <h1 className="text-3xl font-semibold">Find a doctor</h1>
      <p className="mt-2 mb-6 max-w-2xl text-stone-600">
        Being listed is not a recommendation. Open a doctor to request a consultation, or see{' '}
        <Link to="/consultations" className="font-medium text-teal-800 underline">
          your requests
        </Link>
        .
      </p>
      {/* The keys refill the form and clear old results when the search changes. */}
      <DoctorFilters
        key={`${params}|${Boolean(menus.data)}`}
        filters={filters}
        specialties={specialties}
        cities={cities}
        onSearch={applySearch}
      />
      <DoctorResults key={`results-${params}`} {...filters} />
    </>
  )
}
