import { CircleAlert } from 'lucide-react'

export default function ErrorMessage({ children }) {
  return (
    <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      <CircleAlert aria-hidden="true" className="mt-px size-4.5 shrink-0" strokeWidth={1.75} />
      <p role="alert" className="min-w-0 break-words">
        {children}
      </p>
    </div>
  )
}
