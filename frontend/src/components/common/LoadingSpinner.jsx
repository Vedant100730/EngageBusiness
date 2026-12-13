import { clsx } from 'clsx'

/**
 * LoadingSpinner
 * Props:
 *   size      — number in px (default 20)
 *   className — additional classes
 *   label     — accessible sr-only label
 */
export default function LoadingSpinner({ size = 20, className, label = 'Loading…' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={clsx('animate-spin', className)}
      role="status"
      aria-label={label}
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  )
}

/**
 * FullPageSpinner — centered full-page loader
 */
export function FullPageSpinner({ message = 'Loading…' }) {
  return (
    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-50 gap-4">
      <LoadingSpinner size={40} className="text-primary-600" />
      <p className="text-sm text-surface-500 font-medium">{message}</p>
    </div>
  )
}

/**
 * InlineSpinner — small spinner for inline use
 */
export function InlineSpinner({ size = 16, className }) {
  return <LoadingSpinner size={size} className={clsx('text-primary-500', className)} />
}
