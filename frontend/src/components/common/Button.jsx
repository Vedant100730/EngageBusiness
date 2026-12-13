import { forwardRef } from 'react'
import { clsx } from 'clsx'
import LoadingSpinner from './LoadingSpinner'

/**
 * Button — unified button component
 *
 * Props:
 *   variant  — 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'gradient'
 *   size     — 'xs' | 'sm' | 'md' | 'lg' | 'xl'
 *   loading  — bool: shows spinner and disables
 *   leftIcon — React element rendered before label
 *   rightIcon— React element rendered after label
 *   fullWidth— stretches to container width
 *   as       — override root element (e.g. 'a')
 */
const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    fullWidth = false,
    className,
    disabled,
    as: Tag = 'button',
    ...props
  },
  ref
) {
  const variantClasses = {
    primary:   'btn-primary',
    secondary: 'btn-secondary',
    outline:   'btn-outline',
    ghost:     'btn-ghost',
    danger:    'btn-danger',
    gradient:  'btn-gradient',
  }

  const sizeClasses = {
    xs: 'btn-xs',
    sm: 'btn-sm',
    md: 'btn-md',
    lg: 'btn-lg',
    xl: 'btn-xl',
  }

  const spinnerSizes = { xs: 12, sm: 14, md: 16, lg: 18, xl: 20 }

  return (
    <Tag
      ref={ref}
      className={clsx(
        'btn',
        variantClasses[variant] || variantClasses.primary,
        sizeClasses[size]       || sizeClasses.md,
        fullWidth && 'w-full',
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <>
          <LoadingSpinner size={spinnerSizes[size] || 16} className="text-current opacity-80" />
          <span>{children}</span>
        </>
      ) : (
        <>
          {leftIcon && <span className="shrink-0">{leftIcon}</span>}
          {children && <span>{children}</span>}
          {rightIcon && <span className="shrink-0">{rightIcon}</span>}
        </>
      )}
    </Tag>
  )
})

export default Button
