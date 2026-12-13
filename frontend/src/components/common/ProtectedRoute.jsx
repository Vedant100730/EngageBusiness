import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useBusiness } from '@/context/BusinessContext'
import { FullPageSpinner } from './LoadingSpinner'

/**
 * ProtectedRoute
 * Requires authentication + completed onboarding.
 *
 * Flow:
 *   loading (auth or business)     → show spinner
 *   not authenticated              → /login  (saves intended path)
 *   authenticated + needs onboard  → /onboarding
 *   authenticated + onboard done   → render children
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading: authLoading, isConfigured } = useAuth()
  const { loading: bizLoading, fetched, needsOnboarding } = useBusiness()
  const location = useLocation()

  // Still resolving auth state
  if (authLoading) return <FullPageSpinner message="Loading your workspace…" />

  // Not signed in → go to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Supabase not configured — allow through (dev mode)
  if (!isConfigured) return children

  // Waiting for the business fetch to complete
  if (!fetched || bizLoading) return <FullPageSpinner message="Loading your workspace…" />

  // Signed in but no business / onboarding incomplete → onboarding wizard
  if (needsOnboarding) {
    return <Navigate to="/onboarding" replace />
  }

  return children
}

/**
 * OnboardingRoute
 * Only accessible when:
 *   - authenticated
 *   - business not yet created OR onboarding not complete
 *
 * If onboarding is already complete → push to dashboard.
 * If not authenticated → push to login.
 */
export function OnboardingRoute({ children }) {
  const { isAuthenticated, loading: authLoading, isConfigured } = useAuth()
  const { loading: bizLoading, fetched, onboardingComplete } = useBusiness()

  if (authLoading) return <FullPageSpinner />

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!isConfigured) return children

  if (!fetched || bizLoading) return <FullPageSpinner />

  // Already completed onboarding → no need to be here
  if (onboardingComplete) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

/**
 * PublicOnlyRoute
 * Redirects authenticated users away from login/signup.
 * Uses onboardingComplete to decide where to send them.
 */
export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth()
  const { onboardingComplete, fetched, loading: bizLoading } = useBusiness()

  if (authLoading) return <FullPageSpinner />

  if (!isAuthenticated) return children

  // Auth done — wait for business fetch before deciding where to redirect
  if (!fetched || bizLoading) return <FullPageSpinner />

  // Authenticated: send to onboarding if not done, otherwise dashboard
  if (!onboardingComplete) return <Navigate to="/onboarding" replace />
  return <Navigate to="/dashboard" replace />
}
