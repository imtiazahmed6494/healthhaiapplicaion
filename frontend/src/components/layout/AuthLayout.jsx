import { Outlet } from 'react-router'
import { Bell, ClipboardList, Stethoscope } from '../common/icons.js'
import StitchedPulse from '../common/StitchedPulse.jsx'
import SafetyNotice from '../common/SafetyNotice.jsx'
import Brand from './Brand.jsx'
import { msg, t } from '../../i18n/index.js'
import LanguageSwitch from '../common/LanguageSwitch.jsx'

const FEATURES = [
  [ClipboardList, msg('Conditions, medicines and reports together')],
  [Bell, msg('Reminders for each day')],
  [Stethoscope, msg('A doctor directory you can search')],
]

export default function AuthLayout() {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1">
      <header className="on-dark relative flex flex-col justify-between gap-8 overflow-hidden bg-navy px-6 pb-20 pt-[calc(2rem+env(safe-area-inset-top))] sm:px-10 lg:px-14 lg:py-12">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-4 text-lg lg:mx-0 lg:max-w-none">
          <Brand onDark />
          <LanguageSwitch />
        </div>
        <div className="hidden lg:block">
          <p lang="bn" className="rise font-display text-7xl leading-tight font-bold xl:text-8xl">
            স্বাস্থ্যবন্ধু
          </p>
          <StitchedPulse className="sew -ml-14 h-28 text-mint" />
          <p className="mt-6 max-w-sm text-xl leading-relaxed">
            {t('A companion for keeping your health information in one place.')}
          </p>
          <ul className="mt-8 space-y-4">
            {FEATURES.map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-4">
                <Icon aria-hidden="true" className="size-6 shrink-0 text-mint" strokeWidth={1.75} />
                {t(text)}
              </li>
            ))}
          </ul>
        </div>
        <SafetyNotice className="hidden max-w-md text-white/85 lg:block" />
      </header>
      <main className="flex flex-col items-center relative -mt-12 px-4 pb-8 sm:px-10 lg:mt-0 lg:py-12 lg:justify-center">
        <div className="w-full max-w-md">
          <div className="card sm:p-10">
            <Outlet />
          </div>
          <SafetyNotice className="mt-8 px-2 text-muted lg:hidden" />
        </div>
      </main>
    </div>
  )
}
