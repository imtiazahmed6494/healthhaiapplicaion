import { Link } from 'react-router'
import { t } from '../i18n/index.js'

export default function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="card grid gap-4 sm:p-10">
        <h1 className="text-2xl font-semibold">{t('This page does not exist')}</h1>
        <Link to="/" className="text-link">
          {t('Go to the dashboard')}
        </Link>
      </div>
    </main>
  )
}
