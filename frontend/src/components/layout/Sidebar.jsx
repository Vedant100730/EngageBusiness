import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'
import {
  LayoutDashboard, Link2, Inbox, MessageSquare, Bot,
  Lightbulb, BarChart3, Building2, Settings, HelpCircle,
  LogOut, ChevronLeft, ChevronRight, X
} from 'lucide-react'
import Logo from '@/components/common/Logo'
import { useAuth } from '@/context/AuthContext'
import { useBusiness } from '@/context/BusinessContext'

const NAV_ITEMS = [
  { key: 'overview',        label: 'Overview',           Icon: LayoutDashboard, path: '/dashboard' },
  { key: 'social-accounts', label: 'Social Accounts',    Icon: Link2,           path: '/dashboard/social-accounts' },
  { key: 'inbox',           label: 'Unified Inbox',      Icon: Inbox,           path: '/dashboard/inbox' },
  { key: 'comments',        label: 'Comments',           Icon: MessageSquare,   path: '/dashboard/comments' },
  { key: 'ai-reply',        label: 'AI Reply Assistant', Icon: Bot,             path: '/dashboard/ai-reply' },
  { key: 'insights',        label: 'Business Insights',  Icon: Lightbulb,       path: '/dashboard/insights' },
  { key: 'analytics',       label: 'Analytics',          Icon: BarChart3,       path: '/dashboard/analytics' },
]

const BOTTOM_ITEMS = [
  { key: 'profile',   label: 'Business Profile', Icon: Building2, path: '/dashboard/profile' },
  { key: 'settings',  label: 'Settings',          Icon: Settings,  path: '/dashboard/settings' },
  { key: 'help',      label: 'Help & Support',    Icon: HelpCircle,path: '/dashboard/help' },
]

/**
 * Sidebar — desktop collapsible + mobile drawer
 *
 * Props:
 *   mobileOpen  — bool (controlled by DashboardLayout)
 *   onMobileClose — callback
 */
export default function Sidebar({ mobileOpen, onMobileClose }) {
  const [collapsed, setCollapsed] = useState(false)
  const { pathname } = useLocation()
  const { user, signOut } = useAuth()
  const { business } = useBusiness()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const isActive = (path) => {
    if (path === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(path)
  }

  const SidebarContent = ({ mobile = false }) => (
    <div className="flex flex-col h-full">
      {/* Logo area */}
      <div className={clsx(
        'flex items-center h-16 shrink-0 border-b border-surface-100 px-4',
        collapsed && !mobile ? 'justify-center' : 'justify-between'
      )}>
        {collapsed && !mobile ? (
          <Logo size="xs" variant="icon" />
        ) : (
          <>
            <Logo size="sm" />
            {mobile && (
              <button
                onClick={onMobileClose}
                className="p-1.5 rounded-lg text-surface-400 hover:text-surface-600 hover:bg-surface-100 transition-all"
              >
                <X size={18} />
              </button>
            )}
          </>
        )}
      </div>

      {/* Main nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5" aria-label="Dashboard navigation">
        {NAV_ITEMS.map(({ key, label, Icon, path }) => {
          const active = isActive(path)
          return (
            <Link
              key={key}
              to={path}
              onClick={mobile ? onMobileClose : undefined}
              className={clsx(
                'sidebar-item',
                active && 'sidebar-item-active',
                collapsed && !mobile && 'justify-center px-2'
              )}
              title={collapsed && !mobile ? label : undefined}
            >
              <Icon size={18} className="shrink-0" />
              {(!collapsed || mobile) && (
                <span className="truncate">{label}</span>
              )}
              {active && (!collapsed || mobile) && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-500 shrink-0" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Bottom section */}
      <div className="shrink-0 border-t border-surface-100 py-4 px-2 space-y-0.5">
        {BOTTOM_ITEMS.map(({ key, label, Icon, path }) => {
          const active = isActive(path)
          return (
            <Link
              key={key}
              to={path}
              onClick={mobile ? onMobileClose : undefined}
              className={clsx(
                'sidebar-item',
                active && 'sidebar-item-active',
                collapsed && !mobile && 'justify-center px-2'
              )}
              title={collapsed && !mobile ? label : undefined}
            >
              <Icon size={18} className="shrink-0" />
              {(!collapsed || mobile) && <span className="truncate">{label}</span>}
            </Link>
          )
        })}

        {/* User + logout */}
        <div className={clsx(
          'mt-2 pt-2 border-t border-surface-100',
          collapsed && !mobile ? 'flex justify-center' : ''
        )}>
          {(!collapsed || mobile) && (
            <div className="flex items-center gap-2.5 px-3 py-2 mb-1">
              <div className="w-7 h-7 rounded-full bg-gradient-brand flex items-center justify-center shrink-0">
                <span className="text-xs font-semibold text-white">
                  {(user?.user_metadata?.full_name || user?.email || 'U')[0].toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-surface-800 truncate">
                  {user?.user_metadata?.full_name || 'Your Account'}
                </p>
                <p className="text-2xs text-surface-400 truncate">
                  {business?.name || user?.email}
                </p>
              </div>
            </div>
          )}

          <button
            onClick={handleLogout}
            className={clsx(
              'sidebar-item w-full text-danger-600 hover:text-danger-700 hover:bg-danger-50',
              collapsed && !mobile && 'justify-center px-2'
            )}
            title={collapsed && !mobile ? 'Log out' : undefined}
          >
            <LogOut size={18} className="shrink-0" />
            {(!collapsed || mobile) && <span>Log out</span>}
          </button>
        </div>
      </div>

      {/* Collapse toggle (desktop only) */}
      {!mobile && (
        <button
          onClick={() => setCollapsed(v => !v)}
          className="absolute -right-3 top-20 w-6 h-6 bg-white border border-surface-200 rounded-full flex items-center justify-center shadow-card text-surface-500 hover:text-surface-700 hover:shadow-card-md transition-all z-10"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>
      )}
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={clsx(
          'hidden lg:flex flex-col relative shrink-0 bg-white border-r border-surface-200',
          'transition-all duration-300 ease-in-out',
          collapsed ? 'w-16' : 'w-60'
        )}
        aria-label="Sidebar"
      >
        <SidebarContent />
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-surface-900/50 backdrop-blur-sm"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          {/* Drawer */}
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-card-xl animate-slide-in-left">
            <SidebarContent mobile />
          </aside>
        </div>
      )}
    </>
  )
}
