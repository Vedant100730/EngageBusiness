import { forwardRef } from 'react'
import { clsx } from 'clsx'
import { AlertCircle } from 'lucide-react'

/**
 * Input — text input with label, hint, and error support
 *
 * Props:
 *   label     — string
 *   hint      — helper text below input
 *   error     — error string (shows error styling + message)
 *   leftIcon  — React element rendered inside left of input
 *   rightIcon — React element rendered inside right of input
 *   required  — adds asterisk to label
 *   fullWidth — default true
 */
const Input = forwardRef(function Input(
  {
    label,
    hint,
    error,
    leftIcon,
    rightIcon,
    required,
    id,
    className,
    fullWidth = true,
    ...props
  },
  ref
) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

  return (
    <div className={clsx(fullWidth ? 'w-full' : '', 'flex flex-col')}>
      {label && (
        <label htmlFor={inputId} className="input-label">
          {label}
          {required && <span className="text-danger-500 ml-0.5">*</span>}
        </label>
      )}

      <div className="relative">
        {leftIcon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-surface-400">
            {leftIcon}
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className={clsx(
            'input-base',
            leftIcon  && 'pl-10',
            rightIcon && 'pr-10',
            error     && 'input-error',
            className
          )}
          {...props}
        />

        {rightIcon && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-surface-400">
            {rightIcon}
          </div>
        )}
      </div>

      {error && (
        <p id={`${inputId}-error`} className="input-error-msg">
          <AlertCircle size={12} />
          {error}
        </p>
      )}

      {hint && !error && (
        <p id={`${inputId}-hint`} className="input-hint">
          {hint}
        </p>
      )}
    </div>
  )
})

export default Input


/**
 * Textarea variant
 */
export const Textarea = forwardRef(function Textarea(
  { label, hint, error, required, id, className, rows = 4, fullWidth = true, ...props },
  ref
) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

  return (
    <div className={clsx(fullWidth ? 'w-full' : '', 'flex flex-col')}>
      {label && (
        <label htmlFor={inputId} className="input-label">
          {label}
          {required && <span className="text-danger-500 ml-0.5">*</span>}
        </label>
      )}

      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        aria-invalid={!!error}
        className={clsx(
          'input-base resize-none',
          error && 'input-error',
          className
        )}
        {...props}
      />

      {error && (
        <p className="input-error-msg">
          <AlertCircle size={12} />
          {error}
        </p>
      )}
      {hint && !error && <p className="input-hint">{hint}</p>}
    </div>
  )
})


/**
 * Select variant
 */
export const Select = forwardRef(function Select(
  { label, hint, error, required, id, children, className, fullWidth = true, ...props },
  ref
) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

  return (
    <div className={clsx(fullWidth ? 'w-full' : '', 'flex flex-col')}>
      {label && (
        <label htmlFor={inputId} className="input-label">
          {label}
          {required && <span className="text-danger-500 ml-0.5">*</span>}
        </label>
      )}

      <select
        ref={ref}
        id={inputId}
        className={clsx(
          'input-base appearance-none cursor-pointer',
          error && 'input-error',
          className
        )}
        {...props}
      >
        {children}
      </select>

      {error && (
        <p className="input-error-msg">
          <AlertCircle size={12} />
          {error}
        </p>
      )}
      {hint && !error && <p className="input-hint">{hint}</p>}
    </div>
  )
})
