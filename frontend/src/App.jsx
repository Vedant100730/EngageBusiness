import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider }             from '@/context/AuthContext'
import { BusinessProvider }         from '@/context/BusinessContext'
import { SocialAccountsProvider }   from '@/context/SocialAccountsContext'
import { CommentsProvider }         from '@/context/CommentsContext'
import ProtectedRoute, { PublicOnlyRoute, OnboardingRoute } from '@/components/common/ProtectedRoute'

// ── Layouts ───────────────────────────────────────────────────────────────────
import { PublicLayout, AuthLayout, DashboardLayout } from '@/components/layout'

// ── Public pages ──────────────────────────────────────────────────────────────
import LandingPage   from '@/pages/LandingPage'
import PrivacyPage   from '@/pages/PrivacyPage'
import TermsPage     from '@/pages/TermsPage'
import NotFound      from '@/pages/NotFound'

// ── Auth pages ────────────────────────────────────────────────────────────────
import Login          from '@/pages/auth/Login'
import Signup         from '@/pages/auth/Signup'
import ForgotPassword from '@/pages/auth/ForgotPassword'
import ResetPassword  from '@/pages/auth/ResetPassword'

// ── Onboarding ────────────────────────────────────────────────────────────────
import Onboarding from '@/pages/onboarding/Onboarding'

// ── Dashboard pages ───────────────────────────────────────────────────────────
import Overview         from '@/pages/dashboard/Overview'
import SocialAccounts   from '@/pages/dashboard/SocialAccounts'
import Inbox            from '@/pages/dashboard/Inbox'
import Comments         from '@/pages/dashboard/Comments'
import AIReplyAssistant from '@/pages/dashboard/AIReplyAssistant'
import BusinessInsights from '@/pages/dashboard/BusinessInsights'
import Analytics        from '@/pages/dashboard/Analytics'
import BusinessProfile  from '@/pages/dashboard/BusinessProfile'
import Settings         from '@/pages/dashboard/Settings'
import Notifications    from '@/pages/dashboard/Notifications'
import Help             from '@/pages/dashboard/Help'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <BusinessProvider>
          <SocialAccountsProvider>
          <CommentsProvider>
          <Routes>

            {/* ── Public marketing ──────────────────────────────────────── */}
            <Route element={<PublicLayout />}>
              <Route index          element={<LandingPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="terms"   element={<TermsPage />} />
            </Route>

            {/* ── Auth pages — redirect to dashboard if already signed in ── */}
            <Route element={<AuthLayout />}>
              <Route path="login"           element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
              <Route path="signup"          element={<PublicOnlyRoute><Signup /></PublicOnlyRoute>} />
              <Route path="forgot-password" element={<PublicOnlyRoute><ForgotPassword /></PublicOnlyRoute>} />
              <Route path="reset-password"  element={<ResetPassword />} />
            </Route>

            {/* ── Onboarding — requires auth, redirects if already complete ─ */}
            <Route
              path="onboarding"
              element={
                <OnboardingRoute>
                  <Onboarding />
                </OnboardingRoute>
              }
            />

            {/* ── Dashboard — requires auth + completed onboarding ─────────── */}
            <Route
              path="dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index                  element={<Overview />} />
              <Route path="social-accounts" element={<SocialAccounts />} />
              <Route path="inbox"           element={<Inbox />} />
              <Route path="comments"        element={<Comments />} />
              <Route path="ai-reply"        element={<AIReplyAssistant />} />
              <Route path="insights"        element={<BusinessInsights />} />
              <Route path="analytics"       element={<Analytics />} />
              <Route path="profile"         element={<BusinessProfile />} />
              <Route path="settings"        element={<Settings />} />
              <Route path="notifications"   element={<Notifications />} />
              <Route path="help"            element={<Help />} />
              <Route path="*"               element={<Navigate to="/dashboard" replace />} />
            </Route>

            {/* ── 404 ───────────────────────────────────────────────────── */}
            <Route path="*" element={<NotFound />} />

          </Routes>
          </CommentsProvider>
          </SocialAccountsProvider>
        </BusinessProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
