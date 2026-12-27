import { Outlet } from 'react-router'
import { Bell, ClipboardList, Stethoscope } from '../common/icons.js'
import SafetyNotice from '../common/SafetyNotice.jsx'
import { Heartbeat, HealthPattern, LotusHeart } from './auth-art.jsx'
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
    <div className="auth-page grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1">
      <header className="on-dark relative flex flex-col justify-between gap-4 overflow-hidden bg-navy px-6 pb-20 pt-[calc(2rem+env(safe-area-inset-top))] sm:px-10 lg:gap-8 lg:px-14 lg:py-12">
        <HealthPattern className="text-white/12" />
        <LotusHeart className="absolute -right-24 bottom-32 size-72 text-mint max-xl:hidden" />
        <div className="relative mx-auto flex w-full max-w-md items-center justify-between gap-4 text-lg lg:mx-0 lg:max-w-none">
          <Brand onDark />
          <LanguageSwitch />
        </div>
        <Heartbeat className="-mx-6 h-16 text-mint sm:-mx-10 lg:hidden" />
        <div className="relative hidden lg:block">
          <p lang="bn" className="rise font-display text-7xl leading-tight font-bold xl:text-8xl">
            স্বাস্থ্যবন্ধু
          </p>
          <Heartbeat className="-mx-14 h-28 text-mint" />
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
        <SafetyNotice className="relative hidden max-w-md text-white/85 lg:block" />
      </header>
      <main className="relative -mt-12 flex flex-col items-center px-4 pb-8 sm:px-10 lg:mt-0 lg:justify-center lg:py-12">
        <HealthPattern className="text-primary/10 max-lg:hidden" />
        <div className="rise relative w-full max-w-md">
          <div className="card sm:p-10">
            <Outlet />
          </div>
          <SafetyNotice className="mt-8 px-2 text-muted lg:hidden" />
        </div>
      </main>
    </div>
  )
}
