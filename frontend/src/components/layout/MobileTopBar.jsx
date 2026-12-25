import { useNavigate } from 'react-router'
import { ArrowLeft } from '../common/icons.js'
import Brand from './Brand.jsx'
import { t } from '../../i18n/index.js'
import LanguageSwitch from '../common/LanguageSwitch.jsx'

/** The phone title bar. Pages keep their own h1 for screen readers, so this title is hidden from them. */
export default function MobileTopBar({ screen }) {
  const navigate = useNavigate()

  function goBack() {
    // React Router numbers its history entries. At 0 there is no earlier page of this app.
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate(screen.tab, { replace: true })
  }

  return (
    <header className="glass-blur sticky top-0 z-10 border-b border-line bg-white/85 pt-[env(safe-area-inset-top)] select-none lg:hidden">
      <div className="flex h-14 items-center gap-1 px-4">
        {screen.nested && (
          <button
            type="button"
            aria-label={t('Back')}
            onClick={goBack}
            className="-ml-3 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-primary active:bg-primary/10"
          >
            <ArrowLeft aria-hidden="true" className="size-6" strokeWidth={1.75} />
          </button>
        )}
        {screen.title ? (
          <p aria-hidden="true" className="truncate text-lg font-semibold">
            {t(screen.title)}
          </p>
        ) : (
          <Brand />
        )}
        <LanguageSwitch className="-mr-3 ml-auto" />
      </div>
    </header>
  )
}
