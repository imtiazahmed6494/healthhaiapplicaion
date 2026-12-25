import { Inbox } from 'lucide-react'

/** A quiet card for a list with nothing in it. */
export default function EmptyState({ icon: Icon = Inbox, children }) {
  return (
    <div className="card flex flex-col items-center gap-4 py-10 text-center sm:py-12">
      <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary">
        <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
      </span>
      <p className="max-w-md text-muted">{children}</p>
    </div>
  )
}
