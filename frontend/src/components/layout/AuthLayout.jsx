import { Link } from 'react-router-dom'
import { Outlet } from 'react-router-dom'
import Logo from '@/components/common/Logo'

/**
 * AuthLayout — minimal centered layout for auth pages
 * (Login, Signup, ForgotPassword, ResetPassword)
 */
export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-gradient-brand-soft flex flex-col">
      {/* Top logo bar */}
      <div className="flex justify-between items-center px-6 py-4">
        <Link to="/" aria-label="Back to home">
          <Logo size="sm" />
        </Link>
      </div>

      {/* Centered auth card */}
      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>

      {/* Footer note */}
      <div className="text-center py-4 text-xs text-surface-400">
        © {new Date().getFullYear()} EngageBusiness.
        {' '}
        <Link to="/privacy" className="hover:text-surface-600 transition-colors">Privacy</Link>
        {' · '}
        <Link to="/terms" className="hover:text-surface-600 transition-colors">Terms</Link>
      </div>
    </div>
  )
}
