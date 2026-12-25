import { useAuth } from '../context/auth-context.js'

const PLANNED = [
  ['Health records', 'Medical history, allergies, medications and past incidents.'],
  ['AI assistant', 'General health information with sources you can check.'],
  ['Doctor directory', 'Search by specialty and location.'],
]

export default function DashboardPage() {
  const { user } = useAuth()
  return (
    <>
      <h1 className="text-3xl font-semibold">Your account is ready</h1>
      <p className="mt-2 break-words text-stone-600">Signed in as {user.email}</p>
      <section aria-labelledby="planned" className="mt-10 max-w-2xl">
        <h2 id="planned" className="text-lg font-semibold">
          Not available yet
        </h2>
        <ul className="mt-3 divide-y divide-stone-200 border-y border-stone-200">
          {PLANNED.map(([name, description]) => (
            <li key={name} className="py-4">
              <p className="font-medium">{name}</p>
              <p className="text-stone-600">{description}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
