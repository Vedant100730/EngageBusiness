import { ArrowRight, MessageSquare, Bot, BarChart3, Lightbulb } from 'lucide-react'
import Button from '@/components/common/Button'
import { useAuth } from '@/context/AuthContext'

const HIGHLIGHTS = [
  { Icon: MessageSquare, text: 'Unified inbox for Instagram, Facebook & YouTube' },
  { Icon: Bot,           text: 'AI-generated reply suggestions for every comment' },
  { Icon: Lightbulb,     text: 'Smart business recommendations from customer feedback' },
  { Icon: BarChart3,     text: 'Sentiment trends and engagement analytics' },
]

export default function StepWelcome({ onNext }) {
  const { user } = useAuth()
  const name = user?.user_metadata?.full_name?.split(' ')[0] || 'there'

  return (
    <div className="card shadow-card-xl p-8 animate-slide-up text-center">
      {/* Illustration */}
      <div className="w-20 h-20 rounded-3xl bg-gradient-brand flex items-center justify-center mx-auto mb-6 shadow-glow-primary">
        <Bot size={36} className="text-white" />
      </div>

      <h1 className="text-2xl font-bold text-surface-900 mb-2">
        Welcome to EngageBusiness, {name}! 👋
      </h1>
      <p className="text-surface-500 mb-8 leading-relaxed">
        Let's set up your business profile in 2 minutes so we can personalise
        your AI replies and start managing your social media conversations.
      </p>

      {/* Feature highlights */}
      <div className="grid grid-cols-2 gap-3 mb-8 text-left">
        {HIGHLIGHTS.map(({ Icon, text }) => (
          <div key={text} className="flex items-start gap-3 p-3 rounded-xl bg-surface-50 border border-surface-100">
            <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center shrink-0 mt-0.5">
              <Icon size={15} className="text-primary-600" />
            </div>
            <p className="text-xs text-surface-700 leading-snug font-medium">{text}</p>
          </div>
        ))}
      </div>

      <Button variant="primary" size="lg" fullWidth rightIcon={<ArrowRight size={18} />} onClick={onNext}>
        Set Up My Business
      </Button>

      <p className="text-xs text-surface-400 mt-3">Takes about 2 minutes · You can edit everything later</p>
    </div>
  )
}
