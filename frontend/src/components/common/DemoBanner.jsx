import { FlaskConical } from 'lucide-react'

/**
 * DemoBanner — appears at top of pages when demo mode is active.
 * Makes it unambiguous that shown data is sample data.
 */
export default function DemoBanner() {
  return (
    <div className="w-full bg-warning-50 border-b border-warning-200 px-4 py-2 flex items-center justify-center gap-2">
      <FlaskConical size={14} className="text-warning-600 shrink-0" />
      <p className="text-xs text-warning-700 font-medium">
        <span className="font-bold">DEMO MODE</span>
        {' '}— All data shown is sample data for demonstration purposes only.
      </p>
    </div>
  )
}
