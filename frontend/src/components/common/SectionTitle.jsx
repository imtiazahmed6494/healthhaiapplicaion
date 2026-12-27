/** A section heading with an outline icon. Other props, such as id and ref, go to the heading. */
export default function SectionTitle({ icon: Icon, children, ...props }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Icon aria-hidden="true" className="size-6 shrink-0 text-primary" strokeWidth={1.75} />
      <h2 className="min-w-0 text-xl font-bold tracking-tight outline-none sm:text-2xl" {...props}>
        {children}
      </h2>
    </div>
  )
}
