import { Target, Users, Zap, Globe } from 'lucide-react'

const VALUES = [
  {
    Icon: Target,
    title: 'Built for real businesses',
    description: 'EngageBusiness is designed for businesses that have real customers and real conversations — not just large enterprises.',
  },
  {
    Icon: Users,
    title: 'Customers first, always',
    description: 'Every feature is designed to help businesses build better relationships with their customers through faster, more thoughtful responses.',
  },
  {
    Icon: Zap,
    title: 'AI that assists, not replaces',
    description: 'Our AI suggests and drafts — but you always review and approve before anything is published. You remain in complete control.',
  },
  {
    Icon: Globe,
    title: 'Multi-platform by design',
    description: 'Instagram, Facebook, YouTube — built from the ground up to work across the platforms your customers are already using.',
  },
]

export default function AboutSection() {
  return (
    <section id="about" className="section bg-surface-50">
      <div className="container-site">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left copy */}
          <div>
            <span className="inline-block text-sm font-semibold text-primary-600 tracking-wide uppercase mb-3">
              About EngageBusiness
            </span>
            <h2 className="text-3xl lg:text-4xl font-bold text-surface-900 mb-5">
              We believe every customer comment is an opportunity
            </h2>
            <p className="text-lg text-surface-500 leading-relaxed mb-6">
              Most businesses receive hundreds of comments across their social media accounts every week.
              Most of those comments go unanswered — not because businesses don't care, but because managing
              comments across multiple platforms is time-consuming and complex.
            </p>
            <p className="text-surface-500 leading-relaxed">
              EngageBusiness was built to change that. By combining AI-powered analysis with a unified
              management interface, we help businesses respond faster, understand their customers better,
              and turn social media engagement into real business growth.
            </p>
          </div>

          {/* Right values grid */}
          <div className="grid sm:grid-cols-2 gap-5">
            {VALUES.map(({ Icon, title, description }) => (
              <div key={title} className="card p-5">
                <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center mb-3">
                  <Icon size={20} className="text-primary-600" />
                </div>
                <h3 className="text-sm font-semibold text-surface-900 mb-1.5">{title}</h3>
                <p className="text-sm text-surface-500 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
