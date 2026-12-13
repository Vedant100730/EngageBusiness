import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'
import {
  Menu, Search, Bell, ChevronDown,
  Settings, LogOut, Building2
} from 'lucide-react'
import Logo from '@/components/common/Logo'
import { useAuth } from '@/context/AuthContext'
import { notificationsApi } from '@/services/api'

/**
 * TopBar — dashboard top navigation bar
 *
 * Props:
 *   title       — current page title string
 *   onMenuClick — callback to open mobile sidebar
 */
export default function TopBar({ title, onMenuClick }) {
  const [profileOpen, setProfileOpen] = useState(false)
  const [searchOpen,  setSearchOpen]  = useState(false)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    const loadUnreadCount = async () => {
      try {
        const { data } = await notificationsApi.unreadCount()
        if (active) setUnreadNotifications(data.unread_count || 0)
      } catch {
        if (active) setUnreadNotifications(0)
      }
    }
    loadUnreadCount()
    const timer = window.setInterval(loadUnreadCount, 60000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  const handleLogout = async () => {
    setProfileOpen(false)
    await signOut()
    navigate('/login')
  }

  const initials = (user?.user_metadata?.full_name || user?.email || 'U')
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <header className="h-16 bg-white border-b border-surface-200 flex items-center justify-between px-4 lg:px-6 shrink-0 z-30 relative">
      {/* Left: Mobile menu + page title */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile hamburger */}
        <button
          className="lg:hidden p-2 rounded-lg text-surface-500 hover:text-surface-700 hover:bg-surface-100 transition-colors -ml-1"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        {/* Mobile logo (shown only on mobile) */}
        <div className="lg:hidden">
          <Logo size="xs" variant="icon" />
        </div>

        {/* Page title */}
        <h1 className="hidden sm:block text-lg font-semibold text-surface-900 truncate">
          {title}
        </h1>
      </div>

      {/* Right: Search + Notifications + Profile */}
      <div className="flex items-center gap-1 lg:gap-2">
        {/* Search button (expandable on mobile) */}
        <div className="relative">
          {searchOpen ? (
            <input
              autoFocus
              type="search"
              placeholder="Search…"
              className="input-base w-48 sm:w-64 h-8 text-sm py-1.5"
              onBlur={() => setSearchOpen(false)}
            />
          ) : (
            <button
              className="p-2 rounded-lg text-surface-500 hover:text-surface-700 hover:bg-surface-100 transition-colors"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
            >
              <Search size={18} />
            </button>
          )}
        </div>

        {/* Notifications */}
        <Link
          to="/dashboard/notifications"
          className="relative p-2 rounded-lg text-surface-500 hover:text-surface-700 hover:bg-surface-100 transition-colors"
          aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ''}`}
        >
          <Bell size={18} />
          {unreadNotifications > 0 && <span className="absolute -top-0.5 -right-1 min-w-4 h-4 px-1 rounded-full bg-danger-500 text-white text-[10px] leading-4 text-center ring-2 ring-white" aria-hidden="true">{unreadNotifications > 99 ? '99+' : unreadNotifications}</span>}
        </Link>

        {/* Profile dropdown */}
        <div className="relative ml-1">
          <button
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-surface-100 transition-colors"
            onClick={() => setProfileOpen(v => !v)}
            aria-expanded={profileOpen}
            aria-haspopup="true"
            aria-label="Account menu"
          >
            {/* Avatar */}
            <div className="w-7 h-7 rounded-full bg-gradient-brand flex items-center justify-center shrink-0">
              <span className="text-xs font-semibold text-white">{initials}</span>
            </div>
            <span className="hidden sm:block text-sm font-medium text-surface-700 max-w-[100px] truncate">
              {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Account'}
            </span>
            <ChevronDown
              size={14}
              className={clsx(
                'hidden sm:block text-surface-400 transition-transform duration-200',
                profileOpen && 'rotate-180'
              )}
            />
          </button>

          {/* Dropdown menu */}
          {profileOpen && (
            <>
              {/* Click-outside overlay */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setProfileOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-xl border border-surface-200 shadow-card-lg z-20 py-1 animate-slide-down">
                {/* User info */}
                <div className="px-3 py-2.5 border-b border-surface-100">
                  <p className="text-sm font-semibold text-surface-900 truncate">
                    {user?.user_metadata?.full_name || 'Your Account'}
                  </p>
                  <p className="text-xs text-surface-400 truncate">{user?.email}</p>
                </div>

                <div className="py-1">
                  <Link
                    to="/dashboard/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 transition-colors"
                  >
                    <Building2 size={15} />
                    Business Profile
                  </Link>
                  <Link
                    to="/dashboard/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 transition-colors"
                  >
                    <Settings size={15} />
                    Settings
                  </Link>
                </div>

                <div className="border-t border-surface-100 py-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-danger-600 hover:bg-danger-50 transition-colors"
                  >
                    <LogOut size={15} />
                    Log out
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
