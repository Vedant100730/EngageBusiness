import { clsx } from 'clsx'
import Button from './Button'

/**
 * EmptyState — shown when a list or section has no data
 *
 * Props:
 *   icon    — Lucide icon component
 *   title   — heading text
 *   desc    — description text
 *   action  — { label, onClick, href, variant } — optional CTA button
 *   size    — 'sm' | 'md' | 'lg'
 */
export default function EmptyState({ icon: Icon, title, desc, action, size = 'md', className }) {
  const sizeClasses = {
    sm: 'py-10',
    md: 'py-16',
    lg: 'py-24',
  }

  const iconSizes = { sm: 20, md: 24, lg: 32 }
  const iconBoxSizes = {
    sm: 'w-12 h-12 rounded-xl',
    md: 'w-16 h-16 rounded-2xl',
    lg: 'w-20 h-20 rounded-3xl',
  }

  return (
    <div className={clsx('empty-state', sizeClasses[size], className)}>
      {Icon && (
        <div className={clsx(
          'flex items-center justify-center mb-4 bg-surface-100 text-surface-400',
          iconBoxSizes[size]
        )}>
          <Icon size={iconSizes[size]} />
        </div>
      )}

      {title && (
        <h3 className="empty-state-title">{title}</h3>
      )}

      {desc && (
        <p className="empty-state-desc">{desc}</p>
      )}

      {action && (
        <div className="mt-5">
          <Button
            variant={action.variant || 'primary'}
            size="sm"
            onClick={action.onClick}
            as={action.href ? 'a' : undefined}
            href={action.href}
          >
            {action.label}
          </Button>
        </div>
      )}
    </div>
  )
}
