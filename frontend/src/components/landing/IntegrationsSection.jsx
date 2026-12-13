import { ShieldCheck, RefreshCw, Key, AlertTriangle } from 'lucide-react'

const PLATFORMS = [
  {
    name: 'Instagram',
    description:
      'Connect your Instagram Business or Creator account to manage post and reel comments, understand follower sentiment, and reply directly from EngageBusiness.',
    bgColor: 'from-pink-500 to-purple-600',
    capabilities: ['Post comment retrieval', 'Sentiment analysis', 'AI reply suggestions', 'Human-approved publishing'],
    status: 'Requires Meta Developer App setup',
  },
  {
    name: 'Facebook',
    description:
      'Connect your Facebook Page to monitor customer comments, track engagement, and respond to feedback across your Facebook presence.',
    bgColor: 'from-blue-500 to-blue-700',
    capabilities: ['Page comment management', 'Comment sentiment analysis', 'AI reply generation', 'Reply publishing'],
    status: 'Requires Meta Developer App setup',
  },
  {
    name: 'YouTube',
    description:
      'Connect your YouTube channel to manage video comments, understand viewer feedback, and engage with your audience through AI-assisted replies.',
    bgColor: 'from-red-500 to-red-700',
    capabilities: ['Video comment retrieval', 'Sentiment analysis', 'AI reply suggestions', 'Reply publishing via API'],
    status: 'Requires Google OAuth credentials',
  },
]

const SECURITY_FEATURES = [
  { Icon: Key,         label: 'Official OAuth only — your passwords are never shared' },
  { Icon: ShieldCheck, label: 'Tokens stored securely server-side, never in the browser' },
  { Icon: RefreshCw,   label: 'Automatic token refresh and reconnection alerts' },
]

function PlatformIcon({ name, bgColor }) {
  const letter = name[0]
  return (
    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${bgColor} flex items-center justify-center shrink-0`}>
      <span className="text-white font-bold text-lg">{letter}</span>
    </div>
  )
}

export default function IntegrationsSection() {
  return (
    <section id="integrations" className="section bg-surface-50">
      <div className="container-site">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-block text-sm font-semibold text-primary-600 tracking-wide uppercase mb-3">
            Integrations
          </span>
          <h2 className="text-3xl lg:text-4xl font-bold text-surface-900 mb-4">
            Connect your social platforms securely
          </h2>
          <p className="text-lg text-surface-500">
            EngageBusiness uses only official authentication flows. Your passwords are never shared with us —
            only the access permissions you explicitly grant.
          </p>
        </div>

        {/* Platform cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {PLATFORMS.map(({ name, description, bgColor, capabilities, status }) => (
            <div key={name} className="card-hover p-6">
              <div className="flex items-start gap-4 mb-4">
                <PlatformIcon name={name} bgColor={bgColor} />
                <div>
                  <h3 className="text-lg font-semibold text-surface-900">{name}</h3>
                  <span className="inline-flex items-center gap-1 text-xs text-warning-600 font-medium mt-0.5">
                    <AlertTriangle size={10} />
                    {status}
                  </span>
                </div>
              </div>

              <p className="text-sm text-surface-500 mb-4 leading-relaxed">{description}</p>

              <ul className="space-y-1.5">
                {capabilities.map(cap => (
                  <li key={cap} className="flex items-center gap-2 text-sm text-surface-700">
                    <span className="w-4 h-4 rounded-full bg-success-100 flex items-center justify-center shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-success-500" />
                    </span>
                    {cap}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Security callout */}
        <div className="bg-primary-950 rounded-2xl p-6 lg:p-8">
          <div className="grid md:grid-cols-2 gap-6 items-center">
            <div>
              <h3 className="text-xl font-bold text-white mb-2">Your data, your control</h3>
              <p className="text-primary-300 text-sm leading-relaxed">
                All social media connections use official OAuth flows from Meta and Google.
                You control exactly what permissions are granted, and you can disconnect any account at any time.
              </p>
            </div>
            <div className="space-y-3">
              {SECURITY_FEATURES.map(({ Icon, label }) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary-800 flex items-center justify-center shrink-0">
                    <Icon size={15} className="text-accent-400" />
                  </div>
                  <p className="text-sm text-primary-200">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
