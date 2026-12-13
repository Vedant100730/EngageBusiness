import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import { IS_DEMO_MODE } from '@/utils/constants'
import DemoBanner from '@/components/common/DemoBanner'

/** Map route paths to page titles */
const PAGE_TITLES = {
  '/dashboard':                    'Overview',
  '/dashboard/social-accounts':    'Social Accounts',
  '/dashboard/inbox':              'Unified Inbox',
  '/dashboard/comments':           'Comments',
  '/dashboard/ai-reply':           'AI Reply Assistant',
  '/dashboard/insights':           'Business Insights',
  '/dashboard/analytics':          'Analytics',
  '/dashboard/profile':            'Business Profile',
  '/dashboard/settings':           'Settings',
  '/dashboard/help':               'Help & Support',
  '/dashboard/notifications':      'Notifications',
}

export default function DashboardLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { pathname } = useLocation()

  const pageTitle = PAGE_TITLES[pathname] || 'Dashboard'

  return (
    <div className="flex h-screen bg-surface-50 overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />

      {/* Main content area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Demo mode banner */}
        {IS_DEMO_MODE && <DemoBanner />}

        {/* Top bar */}
        <TopBar
          title={pageTitle}
          onMenuClick={() => setMobileMenuOpen(true)}
        />

        {/* Page content */}
        <main
          className="flex-1 overflow-y-auto"
          id="main-content"
          aria-label={pageTitle}
        >
          <div className="p-4 lg:p-6 max-w-screen-2xl mx-auto animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
