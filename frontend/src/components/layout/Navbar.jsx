import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { clsx } from 'clsx'
import Logo from '@/components/common/Logo'
import Button from '@/components/common/Button'

const NAV_LINKS = [
  { label: 'Home',         href: '/' },
  { label: 'Features',     href: '/#features' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Integrations', href: '/#integrations' },
  { label: 'Pricing',      href: '/#pricing' },
  { label: 'About',        href: '/#about' },
]

export default function Navbar() {
  const [menuOpen,   setMenuOpen]   = useState(false)
  const [scrolled,   setScrolled]   = useState(false)
  const { pathname } = useLocation()

  // Detect scroll to add backdrop on scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close mobile menu on route change
  useEffect(() => { setMenuOpen(false) }, [pathname])

  return (
    <header
      className={clsx(
        'fixed top-0 inset-x-0 z-40 transition-all duration-300',
        scrolled
          ? 'bg-white/95 backdrop-blur-md shadow-card border-b border-surface-100'
          : 'bg-primary-950/20 backdrop-blur-sm'
      )}
    >
      <div className="container-site">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" aria-label="EngageBusiness home">
            <Logo size="sm" dark={!scrolled} />
          </Link>

          {/* Desktop nav links */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {NAV_LINKS.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                className={clsx(
                  'nav-link rounded-md px-3 py-2',
                  scrolled
                    ? 'text-surface-700 hover:text-surface-900 hover:bg-surface-100'
                    : 'text-white hover:text-white hover:bg-white/10'
                )}
              >
                {label}
              </a>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden lg:flex items-center gap-3">
            <Link to="/login">
              <Button
                variant="ghost"
                size="sm"
                className={scrolled ? '' : 'text-white hover:bg-white/10'}
              >
                Login
              </Button>
            </Link>
            <Link to="/signup">
              <Button variant="primary" size="sm">Get Started</Button>
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            className={clsx(
              'lg:hidden p-2 rounded-lg transition-colors',
              scrolled
                ? 'text-surface-700 hover:bg-surface-100'
                : 'text-white hover:bg-white/10'
            )}
            onClick={() => setMenuOpen(v => !v)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="lg:hidden bg-white border-t border-surface-100 shadow-card-md animate-slide-down">
          <nav className="container-site py-4 flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-surface-700 hover:text-surface-900 hover:bg-surface-50 transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </a>
            ))}

            <div className="mt-3 pt-3 border-t border-surface-100 flex flex-col gap-2">
              <Link to="/login" onClick={() => setMenuOpen(false)}>
                <Button variant="outline" size="md" fullWidth>Login</Button>
              </Link>
              <Link to="/signup" onClick={() => setMenuOpen(false)}>
                <Button variant="primary" size="md" fullWidth>Get Started</Button>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
