/** A section heading with an outline icon. Other props, such as id and ref, go to the heading. */
export default function SectionTitle({ icon: Icon, children, ...props }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </span>
      <h2 className="min-w-0 text-lg font-semibold outline-none sm:text-xl" {...props}>
        {children}
      </h2>
    </div>
  )
}
