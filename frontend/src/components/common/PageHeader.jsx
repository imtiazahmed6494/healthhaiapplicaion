/** The page title with an optional introduction. On phones the top bar shows the title. */
export default function PageHeader({ title, children }) {
  return (
    <div className={children ? 'mb-5 lg:mb-8' : 'max-lg:contents lg:mb-8'}>
      <h1 className="text-5xl font-bold tracking-tight max-lg:sr-only">{title}</h1>
      {children && (
        <p className="max-w-2xl leading-relaxed lg:mt-3 lg:text-lg break-words text-muted">{children}</p>
      )}
    </div>
  )
}
