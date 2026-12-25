/** The page title with an optional introduction. On phones the top bar shows the title. */
export default function PageHeader({ title, children }) {
  return (
    <div className={children ? 'mb-5 lg:mb-8' : 'max-lg:contents lg:mb-8'}>
      <h1 className="text-3xl font-semibold tracking-tight max-lg:sr-only">{title}</h1>
      {children && (
        <p className="max-w-2xl lg:mt-2 leading-relaxed break-words text-muted">{children}</p>
      )}
    </div>
  )
}
