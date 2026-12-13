import { HelpCircle, Book, MessageCircle, Mail, ExternalLink } from 'lucide-react'

const HELP_TOPICS = [
  { Icon: Book,          title: 'Documentation',   desc: 'Setup guides, API reference, and feature walkthroughs.',   href: '#', color: 'text-primary-600', bg: 'bg-primary-50' },
  { Icon: MessageCircle, title: 'Community',        desc: 'Ask questions and share tips with other EngageBusiness users.',href: '#', color: 'text-secondary-600', bg: 'bg-secondary-50' },
  { Icon: Mail,          title: 'Email Support',    desc: 'Contact our support team directly for account or billing help.',href: 'mailto:support@engagebusiness.app', color: 'text-accent-700', bg: 'bg-accent-50' },
]

const FAQ = [
  { q: 'Why can\'t I connect my Instagram account?',      a: 'Instagram requires a Professional (Business or Creator) account and a linked Facebook Page. You also need a Meta Developer App with the correct permissions. See the Setup Guide.' },
  { q: 'Are AI-generated replies published automatically?', a: 'No. Every AI-generated reply requires your explicit approval before it is published. You can review, edit, and approve each reply individually.' },
  { q: 'Is my social media password stored by EngageBusiness?', a: 'Never. We use official OAuth authentication (Meta Login and Google OAuth). Your passwords are entered directly on Meta\'s or Google\'s login pages, never on our platform.' },
  { q: 'Can multiple team members use the same account?',   a: 'Team collaboration features are planned for the Business plan. Currently one account manages one business.' },
  { q: 'What AI model is used for reply generation?',       a: 'EngageBusiness uses a modular AI service that can be configured to use different providers. The default implementation targets affordable or free-tier models.' },
]

export default function Help() {
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="page-title">Help & Support</h2>
        <p className="page-subtitle">Find answers, documentation, and contact support.</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {HELP_TOPICS.map(({ Icon, title, desc, href, color, bg }) => (
          <a key={title} href={href} className="card-hover p-5 group flex flex-col gap-3 no-underline">
            <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}>
              <Icon size={20} className={color} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-semibold text-surface-900">{title}</h3>
                <ExternalLink size={12} className="text-surface-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <p className="text-xs text-surface-500 mt-0.5 leading-relaxed">{desc}</p>
            </div>
          </a>
        ))}
      </div>

      <div className="card p-5">
        <h3 className="text-base font-semibold text-surface-900 mb-5 flex items-center gap-2">
          <HelpCircle size={18} className="text-primary-500" />
          Frequently Asked Questions
        </h3>
        <div className="divide-y divide-surface-100 space-y-0">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group py-4 first:pt-0">
              <summary className="flex items-center justify-between cursor-pointer text-sm font-medium text-surface-800 list-none">
                {q}
                <span className="ml-3 shrink-0 text-surface-400 group-open:rotate-180 transition-transform duration-200">▾</span>
              </summary>
              <p className="mt-2 text-sm text-surface-500 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  )
}
