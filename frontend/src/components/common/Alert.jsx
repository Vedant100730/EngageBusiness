import { clsx } from 'clsx'
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react'

const configs = {
  success: { cls: 'alert-success', Icon: CheckCircle2 },
  error:   { cls: 'alert-danger',  Icon: AlertCircle },
  warning: { cls: 'alert-warning', Icon: AlertTriangle },
  info:    { cls: 'alert-info',    Icon: Info },
}

/**
 * Alert — inline alert banner
 *
 * Props:
 *   type        — 'success' | 'error' | 'warning' | 'info'
 *   title       — optional bold heading
 *   message     — main alert text
 *   dismissible — shows X button
 *   onDismiss   — callback when dismissed
 */
export default function Alert({ type = 'info', title, message, dismissible, onDismiss, className }) {
  const { cls, Icon } = configs[type] || configs.info

  return (
    <div className={clsx(cls, 'animate-fade-in', className)} role="alert">
      <Icon size={16} className="shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        {message && <p className={title ? 'opacity-80' : ''}>{message}</p>}
      </div>
      {dismissible && onDismiss && (
        <button
          onClick={onDismiss}
          className="shrink-0 opacity-60 hover:opacity-100 transition-opacity ml-2"
          aria-label="Dismiss"
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}
