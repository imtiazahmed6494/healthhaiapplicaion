import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-content-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-semibold">This page does not exist</h1>
      <Link to="/" className="font-medium text-teal-800 underline">
        Go to the dashboard
      </Link>
    </main>
  )
}
