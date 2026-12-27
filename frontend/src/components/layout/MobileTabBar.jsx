import { Link } from 'react-router'
import { TABS } from './screens.js'
import { t } from '../../i18n/index.js'

/** The bottom navigation on phones and tablets. */
export default function MobileTabBar({ activeTab }) {
  return (
    <nav
      aria-label={t('Tabs')}
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] select-none lg:hidden"
    >
      <ul className="mx-auto flex h-(--tab-bar-height) max-w-xl">
        {TABS.map(([path, label, Icon]) => {
          const active = path === activeTab
          return (
            <li key={path} className="min-w-0 flex-1">
              <Link
                to={path}
                aria-current={active ? 'page' : undefined}
                className={`group flex h-full flex-col items-center justify-center gap-0.5 text-xs -outline-offset-2 ${
                  active ? 'font-semibold text-primary-dark' : 'font-medium text-muted'
                }`}
              >
                <span
                  className={`grid h-8 w-14 place-items-center rounded-full transition-colors ${
                    active ? 'bg-primary text-white' : 'group-active:bg-primary/10'
                  }`}
                >
                  <Icon aria-hidden="true" className="size-5.5" strokeWidth={1.75} />
                </span>
                {t(label)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
