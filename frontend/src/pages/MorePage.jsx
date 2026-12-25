import { Link, useOutletContext } from 'react-router'
import Button from '../components/common/Button.jsx'
import { ChevronRight, LogOut } from '../components/common/icons.js'
import PageHeader from '../components/common/PageHeader.jsx'
import { ADMIN_PAGE, MORE_PAGES } from '../components/layout/screens.js'
import { useAuth } from '../context/auth-context.js'
import InstallCard from '../features/install/InstallCard.jsx'
import { t } from '../i18n/index.js'

/** The last bottom tab: everything that does not have a tab of its own. */
export default function MorePage() {
  const { user } = useAuth()
  const { onLogout } = useOutletContext()
  const pages = user.is_staff ? [...MORE_PAGES, ADMIN_PAGE] : MORE_PAGES
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title={t('More')} />
      <div className="card flex items-center gap-4">
        <span
          aria-hidden="true"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-xl font-semibold text-white uppercase"
        >
          {user.email[0]}
        </span>
        <div className="min-w-0">
          <p className="text-sm text-muted">{t('Signed in as')}</p>
          <p className="font-semibold break-words">{user.email}</p>
        </div>
      </div>
      <InstallCard />
      <ul className="glass divide-y divide-line overflow-hidden rounded-2xl">
        {pages.map(([path, label, Icon]) => (
          <li key={path}>
            <Link
              to={path}
              className="flex min-h-14 items-center gap-4 px-5 -outline-offset-2 transition-colors hover:bg-white active:bg-primary/10"
            >
              <Icon
                aria-hidden="true"
                className="size-5.5 shrink-0 text-primary"
                strokeWidth={1.75}
              />
              <span className="flex-1 font-medium">{t(label)}</span>
              <ChevronRight
                aria-hidden="true"
                className="size-5 shrink-0 text-muted"
                strokeWidth={1.75}
              />
            </Link>
          </li>
        ))}
      </ul>
      <Button variant="secondary" icon={LogOut} onClick={onLogout} className="w-full">
        {t('Log out')}
      </Button>
    </div>
  )
}
