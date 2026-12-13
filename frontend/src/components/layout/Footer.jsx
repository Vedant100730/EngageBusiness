import { Twitter, Linkedin, Github, Mail } from 'lucide-react'
import Logo from '@/components/common/Logo'
import { APP_TAGLINE } from '@/utils/constants'

const FOOTER_LINKS = {
  Product: [
    { label: 'Features',     href: '/#features' },
    { label: 'How It Works', href: '/#how-it-works' },
    { label: 'Integrations', href: '/#integrations' },
    { label: 'Pricing',      href: '/#pricing' },
  ],
  Company: [
    { label: 'About',        href: '/#about' },
    { label: 'Blog',         href: '#' },
    { label: 'Careers',      href: '#' },
    { label: 'Contact',      href: '#' },
  ],
  Support: [
    { label: 'Help Center',  href: '#' },
    { label: 'Documentation',href: '#' },
    { label: 'Status',       href: '#' },
    { label: 'Community',    href: '#' },
  ],
  Legal: [
    { label: 'Privacy Policy',    href: '/privacy' },
    { label: 'Terms of Service',  href: '/terms' },
    { label: 'Cookie Policy',     href: '#' },
    { label: 'Security',          href: '#' },
  ],
}

const SOCIAL_LINKS = [
  { Icon: Twitter,  label: 'Twitter',  href: '#' },
  { Icon: Linkedin, label: 'LinkedIn', href: '#' },
  { Icon: Github,   label: 'GitHub',   href: '#' },
  { Icon: Mail,     label: 'Email',    href: 'mailto:hello@engagebusiness.app' },
]

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="bg-surface-900 text-surface-300">
      {/* Main footer content */}
      <div className="container-site py-14 lg:py-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 lg:gap-10">
          {/* Brand column */}
          <div className="col-span-2 md:col-span-3 lg:col-span-2">
            <Logo size="sm" dark />
            <p className="mt-3 text-sm text-surface-400 leading-relaxed max-w-xs">
              {APP_TAGLINE}
            </p>
            <div className="flex items-center gap-3 mt-5">
              {SOCIAL_LINKS.map(({ Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="w-8 h-8 rounded-lg bg-surface-800 flex items-center justify-center text-surface-400 hover:text-white hover:bg-surface-700 transition-all"
                >
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([section, links]) => (
            <div key={section}>
              <h3 className="text-sm font-semibold text-white mb-3">{section}</h3>
              <ul className="space-y-2">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <a
                      href={href}
                      className="text-sm text-surface-400 hover:text-surface-200 transition-colors"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-surface-800">
        <div className="container-site py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-surface-500">
          <p>© {year} EngageBusiness. All rights reserved.</p>
          <p>Built with ❤️ for businesses that care about their customers.</p>
        </div>
      </div>
    </footer>
  )
}
