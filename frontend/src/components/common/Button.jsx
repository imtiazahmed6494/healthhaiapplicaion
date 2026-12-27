const VARIANTS = {
  primary: 'bg-primary text-white shadow-sm hover:bg-primary-dark',
  secondary: 'border border-control/60 bg-white text-ink hover:border-primary hover:text-primary-dark',
  onDark: 'border border-white/50 text-white hover:bg-white/10',
  danger: 'bg-red-800 text-white shadow-sm hover:bg-red-900',
}

/** `icon` is an optional outline icon component shown before the text. */
export default function Button({
  variant = 'primary',
  type = 'button',
  className = '',
  icon: Icon,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 font-semibold transition duration-150 active:scale-[0.97] motion-reduce:transform-none disabled:cursor-wait disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon aria-hidden="true" className="size-4.5 shrink-0" strokeWidth={1.75} />}
      {children}
    </button>
  )
}
