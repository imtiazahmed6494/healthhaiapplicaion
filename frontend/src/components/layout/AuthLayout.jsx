import { Outlet } from 'react-router'
import SafetyNotice from '../common/SafetyNotice.jsx'

export default function AuthLayout() {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-rows-1 lg:grid-cols-[5fr_6fr]">
      <header className="flex flex-col justify-between gap-8 bg-teal-900 p-6 text-white sm:p-10 lg:p-14">
        <p className="text-lg font-semibold">SwasthoBondhu AI</p>
        <div className="hidden lg:block">
          <p lang="bn" className="text-6xl leading-tight font-semibold">
            স্বাস্থ্যবন্ধু
          </p>
          <p className="mt-4 max-w-sm text-lg text-teal-100">
            A companion for keeping your health information in one place.
          </p>
        </div>
        <SafetyNotice className="hidden max-w-md text-teal-100 lg:block" />
      </header>
      <main className="flex flex-col items-center p-6 sm:p-10 lg:justify-center">
        <div className="w-full max-w-sm">
          <Outlet />
          <SafetyNotice className="mt-10 text-stone-600 lg:hidden" />
        </div>
      </main>
    </div>
  )
}
