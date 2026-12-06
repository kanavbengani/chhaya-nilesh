// Label + control + hint + error, wired up for screen readers.
export default function Field({ id, label, hint, error, optional, className = '', children }) {
  return (
    <div className={`field ${error ? 'field--error' : ''} ${className}`} data-error={error ? id : undefined}>
      <label htmlFor={id}>
        {label}
        {optional && <span className="field__optional"> (optional)</span>}
      </label>
      {children}
      {hint && !error && <p className="field__hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field__error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  )
}

// Props to spread on an input so it is linked to its hint/error text.
export const describe = (id, error, hint) => ({
  id,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
})
