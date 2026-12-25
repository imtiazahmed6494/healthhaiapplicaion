import { Outlet } from 'react-router'
import { Bell, ClipboardList, Stethoscope } from '../common/icons.js'
import SafetyNotice from '../common/SafetyNotice.jsx'
import Brand from './Brand.jsx'

const FEATURES = [
  [ClipboardList, 'Conditions, medicines and reports together'],
  [Bell, 'Reminders for each day'],
  [Stethoscope, 'A doctor directory you can search'],
]

export default function AuthLayout() {
  return (
    <div className="mx-auto grid min-h-dvh max-w-6xl grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1 lg:gap-12">
      <header className="flex flex-col justify-between gap-8 px-6 pt-[calc(2rem+env(safe-area-inset-top))] sm:px-10 lg:py-14">
        <p className="mx-auto w-full max-w-md text-lg lg:mx-0">
          <Brand />
        </p>
        <div className="hidden lg:block">
          <p lang="bn" className="text-6xl leading-tight font-semibold text-primary">
            স্বাস্থ্যবন্ধু
          </p>
          <p className="mt-4 max-w-sm text-lg leading-relaxed text-muted">
            A companion for keeping your health information in one place.
          </p>
          <ul className="mt-8 space-y-4">
            {FEATURES.map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-4">
                <span className="glass grid size-11 shrink-0 place-items-center rounded-xl text-primary">
                  <Icon aria-hidden="true" className="size-5.5" strokeWidth={1.75} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <SafetyNotice className="hidden max-w-md text-muted lg:block" />
      </header>
      <main className="flex flex-col items-center px-4 py-8 sm:px-10 lg:justify-center">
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
