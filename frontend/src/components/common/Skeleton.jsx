import { clsx } from 'clsx'

/**
 * Skeleton — loading placeholder
 */
export function Skeleton({ className, width, height, rounded = 'rounded' }) {
  return (
    <div
      className={clsx('skeleton', rounded, className)}
      style={{ width, height }}
      aria-hidden="true"
    />
  )
}

/**
 * SkeletonText — multi-line text placeholder
 */
export function SkeletonText({ lines = 3, className }) {
  return (
    <div className={clsx('space-y-2', className)} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className="h-4"
          style={{ width: i === lines - 1 ? '60%' : '100%' }}
        />
      ))}
    </div>
  )
}

/**
 * SkeletonCard — full card placeholder
 */
export function SkeletonCard({ className }) {
  return (
    <div className={clsx('card card-body space-y-3', className)} aria-hidden="true">
      <div className="flex items-center gap-3">
        <Skeleton className="w-10 h-10 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <SkeletonText lines={2} />
    </div>
  )
}

/**
 * SkeletonStatCard
 */
export function SkeletonStatCard({ className }) {
  return (
    <div className={clsx('stat-card', className)} aria-hidden="true">
      <div className="flex justify-between">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-16" />
        </div>
        <Skeleton className="w-10 h-10 rounded-lg" />
      </div>
      <Skeleton className="h-3 w-20" />
    </div>
  )
}
