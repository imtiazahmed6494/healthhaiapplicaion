/** The page title with an optional introduction. */
export default function PageHeader({ title, children }) {
  return (
    <div className="mb-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {children && (
        <p className="mt-2 max-w-2xl leading-relaxed break-words text-muted">{children}</p>
      )}
    </div>
  )
}
