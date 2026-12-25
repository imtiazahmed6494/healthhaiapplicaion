import { useId } from 'react'
import { CONTROL } from './fieldStyles.js'

/**
 * A labelled control with an optional hint or error.
 * `as` is input, textarea or select. For a select, pass `options` as [value, label] pairs.
 */
export default function TextField({
  label,
  hint,
  error,
  as: Control = 'input',
  options,
  ...props
}) {
  const id = useId()
  const note = error ?? hint
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <Control
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        className={CONTROL}
        {...props}
      >
        {options?.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </Control>
      {note && (
        <p
          id={`${id}-note`}
          role={error ? 'alert' : undefined}
          className={`mt-1.5 text-sm ${error ? 'text-red-800' : 'text-muted'}`}
        >
          {note}
        </p>
      )}
    </div>
  )
}
