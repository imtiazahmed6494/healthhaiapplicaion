import { useId } from 'react'

export default function TextField({ label, hint, error, ...inputProps }) {
  const id = useId()
  const note = error ?? hint
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        className="block min-h-11 w-full rounded-lg border border-stone-400 bg-white px-3 py-2 aria-invalid:border-red-700"
        {...inputProps}
      />
      {note && (
        <p
          id={`${id}-note`}
          role={error ? 'alert' : undefined}
          className={`mt-1.5 text-sm ${error ? 'text-red-800' : 'text-stone-600'}`}
        >
          {note}
        </p>
      )}
    </div>
  )
}
