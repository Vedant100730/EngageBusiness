import {
  Inbox, Bot, Heart, Lightbulb, Link2,
  BarChart3, CheckCircle2, LayoutDashboard
} from 'lucide-react'

const FEATURES = [
  {
    Icon: Inbox,
    title: 'Unified Social Inbox',
    description:
      'Bring Instagram, Facebook, and YouTube comments into one clean, searchable inbox. Never miss a customer message again.',
    color: 'text-primary-600',
    bg:    'bg-primary-50',
  },
  {
    Icon: Bot,
    title: 'AI-Powered Reply Suggestions',
    description:
      'Get context-aware reply drafts generated from your business profile, tone preferences, and the customer\'s actual message.',
    color: 'text-secondary-600',
    bg:    'bg-secondary-50',
  },
  {
    Icon: Heart,
    title: 'Customer Sentiment Analysis',
    description:
      'Automatically classify every comment as positive, neutral, or negative. Understand customer mood at a glance.',
    color: 'text-pink-600',
    bg:    'bg-pink-50',
  },
  {
    Icon: Lightbulb,
    title: 'Smart Business Recommendations',
    description:
      'Identify recurring patterns in customer feedback and receive actionable recommendations to improve your business.',
    color: 'text-warning-600',
    bg:    'bg-warning-50',
  },
  {
    Icon: Link2,
    title: 'Social Media Account Integration',
    description:
      'Connect your Instagram Business, Facebook Pages, and YouTube channels securely through official OAuth authentication.',
    color: 'text-accent-600',
    bg:    'bg-accent-50',
  },
  {
    Icon: BarChart3,
    title: 'Engagement Analytics',
    description:
      'Track comment trends, platform comparisons, reply rates, and sentiment over time with responsive charts and date filters.',
    color: 'text-blue-600',
    bg:    'bg-blue-50',
  },
  {
    Icon: CheckCircle2,
    title: 'Human-Approved Reply Publishing',
    description:
      'Review and edit every AI-generated reply before it goes out. You stay in control. Replies are never published automatically.',
    color: 'text-success-600',
    bg:    'bg-success-50',
  },
  {
    Icon: LayoutDashboard,
    title: 'Centralized Business Dashboard',
    description:
      'Get a complete view of your social media health — pending replies, top comments, sentiment distribution — from one screen.',
    color: 'text-surface-600',
    bg:    'bg-surface-100',
  },
]

export default function FeaturesSection() {
  return (
    <section id="features" className="section bg-surface-50">
      <div className="container-site">
        {/* Section header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-block text-sm font-semibold text-primary-600 tracking-wide uppercase mb-3">
            Features
          </span>
          <h2 className="text-3xl lg:text-4xl font-bold text-surface-900 mb-4">
            Everything your business needs to manage social conversations
          </h2>
          <p className="text-lg text-surface-500">
            EngageBusiness combines AI intelligence with social media management so you can respond faster,
            understand customers better, and grow smarter.
          </p>
        </div>

        {/* Feature grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map(({ Icon, title, description, color, bg }) => (
            <div
              key={title}
              className="card-hover p-5 group"
            >
              <div className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center mb-4 transition-transform duration-200 group-hover:scale-110`}>
                <Icon size={22} className={color} />
              </div>
              <h3 className="text-base font-semibold text-surface-900 mb-2">{title}</h3>
              <p className="text-sm text-surface-500 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
