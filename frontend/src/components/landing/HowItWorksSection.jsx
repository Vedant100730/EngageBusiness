import { UserPlus, Link2, Brain, Send } from 'lucide-react'

const STEPS = [
  {
    step: '01',
    Icon: UserPlus,
    title: 'Create your account',
    description:
      'Sign up for EngageBusiness and complete your business profile in minutes. Tell us about your business, products, and preferred communication tone.',
    color: 'text-primary-600',
    bg:    'bg-primary-50',
    border:'border-primary-200',
  },
  {
    step: '02',
    Icon: Link2,
    title: 'Connect your social accounts',
    description:
      'Securely connect your Instagram Business account, Facebook Pages, and YouTube channel through official OAuth authentication — no passwords shared.',
    color: 'text-secondary-600',
    bg:    'bg-secondary-50',
    border:'border-secondary-200',
  },
  {
    step: '03',
    Icon: Brain,
    title: 'AI analyzes your feedback',
    description:
      'EngageBusiness automatically retrieves comments, classifies sentiment, identifies customer intent, and surfaces actionable business insights.',
    color: 'text-accent-700',
    bg:    'bg-accent-50',
    border:'border-accent-200',
  },
  {
    step: '04',
    Icon: Send,
    title: 'Review suggestions and respond',
    description:
      'Review AI-generated reply drafts, edit if needed, and publish approved responses directly to your social accounts — always with your approval first.',
    color: 'text-success-700',
    bg:    'bg-success-50',
    border:'border-success-200',
  },
]

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="section bg-white">
      <div className="container-site">
        {/* Section header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-block text-sm font-semibold text-primary-600 tracking-wide uppercase mb-3">
            How It Works
          </span>
          <h2 className="text-3xl lg:text-4xl font-bold text-surface-900 mb-4">
            From setup to smarter replies in four steps
          </h2>
          <p className="text-lg text-surface-500">
            EngageBusiness is designed to be fast to set up and immediately useful — even before all social accounts are connected.
          </p>
        </div>

        {/* Steps */}
        <div className="relative">
          {/* Connecting line (desktop) */}
          <div
            className="hidden lg:block absolute top-14 left-[12.5%] right-[12.5%] h-0.5 bg-gradient-to-r from-primary-200 via-secondary-200 to-success-200"
            aria-hidden="true"
          />

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map(({ step, Icon, title, description, color, bg, border }) => (
              <div key={step} className="relative flex flex-col items-center text-center group">
                {/* Step number circle */}
                <div className={`relative w-28 h-28 rounded-2xl ${bg} border-2 ${border} flex flex-col items-center justify-center mb-5 transition-transform duration-200 group-hover:scale-105 shadow-card`}>
                  <span className="text-xs font-bold text-surface-400 mb-1">{step}</span>
                  <Icon size={28} className={color} />
                </div>

                <h3 className="text-base font-semibold text-surface-900 mb-2">{title}</h3>
                <p className="text-sm text-surface-500 leading-relaxed max-w-xs">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
