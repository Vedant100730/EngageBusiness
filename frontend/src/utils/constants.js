// EngageBusiness — Application Constants

export const APP_NAME = 'EngageBusiness'
export const APP_TAGLINE = 'One Platform. Every Conversation. Smarter Business.'
export const APP_VERSION = '0.1.0'

// API base URL — reads from env, falls back to localhost
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// Demo mode flag — set VITE_DEMO_MODE=true in .env to enable
export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'

// Platforms
export const PLATFORMS = {
  INSTAGRAM: 'instagram',
  FACEBOOK:  'facebook',
  YOUTUBE:   'youtube',
}

export const PLATFORM_LABELS = {
  [PLATFORMS.INSTAGRAM]: 'Instagram',
  [PLATFORMS.FACEBOOK]:  'Facebook',
  [PLATFORMS.YOUTUBE]:   'YouTube',
}

export const PLATFORM_COLORS = {
  [PLATFORMS.INSTAGRAM]: 'platform-instagram',
  [PLATFORMS.FACEBOOK]:  'platform-facebook',
  [PLATFORMS.YOUTUBE]:   'platform-youtube',
}

// Sentiment
export const SENTIMENT = {
  POSITIVE: 'positive',
  NEUTRAL:  'neutral',
  NEGATIVE: 'negative',
}

export const SENTIMENT_LABELS = {
  [SENTIMENT.POSITIVE]: 'Positive',
  [SENTIMENT.NEUTRAL]:  'Neutral',
  [SENTIMENT.NEGATIVE]: 'Negative',
}

// Reply status
export const REPLY_STATUS = {
  PENDING:   'pending',
  APPROVED:  'approved',
  PUBLISHED: 'published',
  SKIPPED:   'skipped',
  FAILED:    'failed',
}

// Business categories
export const BUSINESS_CATEGORIES = [
  'Retail',
  'E-commerce',
  'Food and Restaurants',
  'Education',
  'Healthcare',
  'Technology',
  'Fashion',
  'Beauty',
  'Travel',
  'Finance',
  'Professional Services',
  'Other',
]

// Communication tones
export const COMMUNICATION_TONES = [
  'Professional',
  'Friendly',
  'Casual',
  'Empathetic',
  'Formal',
]

// Reply styles
export const REPLY_STYLES = [
  'Professional',
  'Friendly',
  'Casual',
  'Empathetic',
  'Appreciative',
  'Short and Direct',
]

// Nav items (dashboard sidebar)
export const SIDEBAR_NAV = [
  { key: 'overview',         label: 'Overview',          icon: 'LayoutDashboard', path: '/dashboard' },
  { key: 'social-accounts',  label: 'Social Accounts',   icon: 'Link2',           path: '/dashboard/social-accounts' },
  { key: 'inbox',            label: 'Unified Inbox',     icon: 'Inbox',           path: '/dashboard/inbox' },
  { key: 'comments',         label: 'Comments',          icon: 'MessageSquare',   path: '/dashboard/comments' },
  { key: 'ai-reply',         label: 'AI Reply Assistant',icon: 'Bot',             path: '/dashboard/ai-reply' },
  { key: 'insights',         label: 'Business Insights', icon: 'Lightbulb',       path: '/dashboard/insights' },
  { key: 'analytics',        label: 'Analytics',         icon: 'BarChart3',       path: '/dashboard/analytics' },
  { key: 'profile',          label: 'Business Profile',  icon: 'Building2',       path: '/dashboard/profile' },
  { key: 'settings',         label: 'Settings',          icon: 'Settings',        path: '/dashboard/settings' },
]

// Pricing tiers (placeholder — no payment yet)
export const PRICING_TIERS = [
  {
    name: 'Starter',
    price: 'Free',
    period: '',
    description: 'Perfect for small businesses getting started.',
    features: [
      '1 social account',
      'Up to 100 comments/month',
      'AI sentiment analysis',
      'Manual reply suggestions',
      'Basic analytics',
    ],
    cta: 'Get Started Free',
    highlighted: false,
  },
  {
    name: 'Professional',
    price: '$29',
    period: '/month',
    description: 'For growing businesses managing active communities.',
    features: [
      '5 social accounts',
      'Unlimited comments',
      'AI reply generation',
      'Business recommendations',
      'Advanced analytics',
      'Priority support',
    ],
    cta: 'Start Free Trial',
    highlighted: true,
  },
  {
    name: 'Business',
    price: '$79',
    period: '/month',
    description: 'For agencies and brands with high-volume needs.',
    features: [
      'Unlimited social accounts',
      'Unlimited comments',
      'All AI features',
      'Custom AI tone training',
      'Team collaboration',
      'API access',
      'Dedicated support',
    ],
    cta: 'Contact Sales',
    highlighted: false,
  },
]
