import { clsx } from 'clsx'

/**
 * Badge — small status/label pill
 *
 * Props:
 *   variant — 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral'
 *             | 'instagram' | 'facebook' | 'youtube'
 *             | 'positive' | 'negative' (sentiment aliases)
 *   dot     — bool: shows colored dot before text
 *   size    — 'sm' | 'md'
 */
export default function Badge({ children, variant = 'neutral', dot = false, size = 'md', className }) {
  const variantClasses = {
    primary:   'badge-primary',
    secondary: 'badge-secondary',
    success:   'badge-success',
    warning:   'badge-warning',
    danger:    'badge-danger',
    neutral:   'badge-neutral',
    instagram: 'platform-instagram',
    facebook:  'platform-facebook',
    youtube:   'platform-youtube',
    positive:  'sentiment-positive',
    negative:  'sentiment-negative',
    neutral_sentiment: 'sentiment-neutral',
  }

  const dotColors = {
    primary:   'bg-primary-500',
    secondary: 'bg-secondary-500',
    success:   'bg-success-500',
    warning:   'bg-warning-500',
    danger:    'bg-danger-500',
    neutral:   'bg-surface-400',
    positive:  'bg-success-500',
    negative:  'bg-danger-500',
  }

  const sizeClasses = {
    sm: 'text-2xs px-2 py-0.5',
    md: '',
  }

  return (
    <span
      className={clsx(
        variantClasses[variant] || variantClasses.neutral,
        sizeClasses[size],
        className
      )}
    >
      {dot && (
        <span
          className={clsx(
            'inline-block w-1.5 h-1.5 rounded-full',
            dotColors[variant] || dotColors.neutral
          )}
        />
      )}
      {children}
    </span>
  )
}
