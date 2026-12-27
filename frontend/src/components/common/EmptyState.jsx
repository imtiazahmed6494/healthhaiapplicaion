import { Inbox } from './icons.js'

/** A quiet card for a list with nothing in it. */
export default function EmptyState({ icon: Icon = Inbox, children }) {
  return (
    <div className="card flex flex-col items-center gap-4 py-10 text-center sm:py-12">
      <span className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
        <Icon aria-hidden="true" className="size-7" strokeWidth={1.75} />
      </span>
      <p className="max-w-md text-muted">{children}</p>
    </div>
  )
}
