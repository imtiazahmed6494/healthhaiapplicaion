import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="card grid gap-4 sm:p-10">
        <h1 className="text-2xl font-semibold">This page does not exist</h1>
        <Link to="/" className="text-link">
          Go to the dashboard
        </Link>
      </div>
    </main>
  )
}
