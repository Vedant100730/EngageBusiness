import { clsx } from 'clsx'

/**
 * Card — container card
 *
 * Props:
 *   variant — 'default' | 'elevated' | 'hoverable' | 'flat'
 *   padding — 'none' | 'sm' | 'md' | 'lg'
 */
export function Card({ children, variant = 'default', padding = 'md', className, ...props }) {
  const variantClasses = {
    default:  'card',
    elevated: 'card-md',
    hoverable:'card-hover',
    flat:     'bg-white rounded-xl border border-surface-200',
  }

  const paddingClasses = {
    none: '',
    sm:   'p-4',
    md:   'p-5',
    lg:   'p-6',
  }

  return (
    <div
      className={clsx(
        variantClasses[variant] || variantClasses.default,
        paddingClasses[padding],
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

/**
 * CardHeader — top section of a card with optional title + action
 */
export function CardHeader({ title, subtitle, action, children, className }) {
  return (
    <div className={clsx('card-header flex items-start justify-between gap-4', className)}>
      <div>
        {title && <h3 className="text-base font-semibold text-surface-900">{title}</h3>}
        {subtitle && <p className="text-sm text-surface-500 mt-0.5">{subtitle}</p>}
        {children}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/**
 * CardBody — padded content area
 */
export function CardBody({ children, className }) {
  return (
    <div className={clsx('card-body', className)}>
      {children}
    </div>
  )
}

/**
 * CardFooter — bottom section
 */
export function CardFooter({ children, className }) {
  return (
    <div className={clsx('card-footer', className)}>
      {children}
    </div>
  )
}

/**
 * StatCard — metric display card
 */
export function StatCard({ label, value, change, changeLabel, icon: Icon, iconColor = 'text-primary-500', iconBg = 'bg-primary-50', className }) {
  const isPositive = change > 0
  const isNegative = change < 0

  return (
    <div className={clsx('stat-card', className)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="stat-label">{label}</p>
          <p className="stat-value mt-1">{value ?? '—'}</p>
        </div>
        {Icon && (
          <div className={clsx('w-10 h-10 rounded-lg flex items-center justify-center shrink-0', iconBg)}>
            <Icon size={20} className={iconColor} />
          </div>
        )}
      </div>

      {(change !== undefined || changeLabel) && (
        <div className="flex items-center gap-1.5 text-xs">
          {change !== undefined && (
            <span className={clsx(
              'font-semibold',
              isPositive && 'text-success-600',
              isNegative && 'text-danger-600',
              !isPositive && !isNegative && 'text-surface-500'
            )}>
              {isPositive ? '↑' : isNegative ? '↓' : '→'}
              {' '}{Math.abs(change)}%
            </span>
          )}
          {changeLabel && (
            <span className="text-surface-400">{changeLabel}</span>
          )}
        </div>
      )}
    </div>
  )
}

export default Card
