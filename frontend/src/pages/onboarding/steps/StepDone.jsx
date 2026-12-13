import { useState } from 'react'
import { CheckCircle2, ArrowRight, Link2, MessageSquare } from 'lucide-react'
import Button from '@/components/common/Button'
import { useBusiness } from '@/context/BusinessContext'

const NEXT_STEPS = [
  {
    Icon: Link2,
    title: 'Connect a social account',
    desc:  'Add your Instagram, Facebook, or YouTube account to start syncing comments.',
    href:  '/dashboard/social-accounts',
    color: 'text-primary-600', bg: 'bg-primary-50',
  },
  {
    Icon: MessageSquare,
    title: 'Explore your inbox',
    desc:  'Once connected, all your comments will appear here in one place.',
    href:  '/dashboard/inbox',
    color: 'text-secondary-600', bg: 'bg-secondary-50',
  },
]

export default function StepDone({ onFinish }) {
  const { business } = useBusiness()
  const [loading, setLoading] = useState(false)

  async function handleFinish() {
    setLoading(true)
    await onFinish()
    // navigation happens inside onFinish — no need to setLoading(false)
  }

  return (
    <div className="card shadow-card-xl p-8 animate-slide-up text-center">
      {/* Success icon */}
      <div className="relative mx-auto w-20 h-20 mb-6">
        <div className="w-20 h-20 rounded-full bg-success-50 flex items-center justify-center">
          <CheckCircle2 size={40} className="text-success-500" />
        </div>
        {/* Celebration rings */}
        <div className="absolute inset-0 rounded-full border-4 border-success-200 animate-ping opacity-30" />
      </div>

      <h2 className="text-2xl font-bold text-surface-900 mb-2">
        You're all set! 🎉
      </h2>
      <p className="text-surface-500 mb-2 leading-relaxed">
        Your business profile for{' '}
        <strong className="text-surface-800">{business?.name || 'your business'}</strong>{' '}
        has been created.
      </p>
      <p className="text-surface-500 mb-8 text-sm">
        EngageBusiness is ready to help you manage your social media conversations.
      </p>

      {/* Next step suggestions */}
      <div className="space-y-3 mb-8 text-left">
        <p className="text-xs font-semibold text-surface-400 uppercase tracking-wide text-center mb-3">
          Recommended next steps
        </p>
        {NEXT_STEPS.map(({ Icon, title, desc, color, bg }) => (
          <div key={title} className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-50 border border-surface-100">
            <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
              <Icon size={18} className={color} />
            </div>
            <div>
              <p className="text-sm font-semibold text-surface-800">{title}</p>
              <p className="text-xs text-surface-500 mt-0.5">{desc}</p>
            </div>
          </div>
        ))}
      </div>

      <Button
        variant="primary"
        size="lg"
        fullWidth
        loading={loading}
        rightIcon={<ArrowRight size={18} />}
        onClick={handleFinish}
      >
        Go to Dashboard
      </Button>
    </div>
  )
}
