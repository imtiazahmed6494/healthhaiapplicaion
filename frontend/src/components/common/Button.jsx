const VARIANTS = {
  primary: 'bg-teal-800 text-white hover:bg-teal-900',
  secondary: 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-100',
  danger: 'bg-red-800 text-white hover:bg-red-900',
}

export default function Button({ variant = 'primary', type = 'button', className = '', ...props }) {
  return (
    <button
      type={type}
      className={`min-h-11 cursor-pointer rounded-lg px-4 py-2 font-medium transition-colors disabled:cursor-wait disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}
