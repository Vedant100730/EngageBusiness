import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { businessApi } from '@/services/api'
import { useAuth } from '@/context/AuthContext'

/**
 * BusinessContext — manages the current user's business profile.
 *
 * Exported values:
 *   business           — the business object or null
 *   loading            — true while fetching on mount
 *   error              — fetch error string or null
 *   needsOnboarding    — true when user is authed but has no business yet
 *   onboardingComplete — true when business exists AND onboarding_complete=true
 *   createBusiness(data)          → { business, error }
 *   updateBusiness(id, data)      → { business, error }
 *   finishOnboarding(id)          → { business, error }
 *   refreshBusiness()             → re-fetches from backend
 */

const BusinessContext = createContext(null)

export function BusinessProvider({ children }) {
  const { isAuthenticated, loading: authLoading, isConfigured } = useAuth()

  const [business, setBusiness]   = useState(null)
  const [loading,  setLoading]    = useState(false)
  const [error,    setError]      = useState(null)
  const [fetched,  setFetched]    = useState(false) // have we attempted a fetch yet?

  // ── Fetch business on auth state change ──────────────────────────────────
  const fetchBusiness = useCallback(async () => {
    if (!isAuthenticated) {
      setBusiness(null)
      setFetched(true)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const { data } = await businessApi.getMyBusiness()
      setBusiness(data)
    } catch (err) {
      if (err.status === 404) {
        // User is authenticated but hasn't created a business yet — normal state
        setBusiness(null)
      } else {
        setError(err.message || 'Failed to load business profile.')
      }
    } finally {
      setLoading(false)
      setFetched(true)
    }
  }, [isAuthenticated])

  useEffect(() => {
    // Don't attempt fetch until auth has resolved and Supabase is configured
    if (authLoading) return
    if (!isConfigured) {
      setFetched(true)
      return
    }
    fetchBusiness()
  }, [authLoading, isAuthenticated, isConfigured, fetchBusiness])

  // ── Create ────────────────────────────────────────────────────────────────
  const createBusiness = useCallback(async (data) => {
    setError(null)
    try {
      const { data: biz } = await businessApi.create(data)
      setBusiness(biz)
      return { business: biz, error: null }
    } catch (err) {
      const msg = err.message || 'Failed to create business profile.'
      setError(msg)
      return { business: null, error: { message: msg } }
    }
  }, [])

  // ── Update ────────────────────────────────────────────────────────────────
  const updateBusiness = useCallback(async (id, data) => {
    setError(null)
    try {
      const { data: biz } = await businessApi.update(id, data)
      setBusiness(biz)
      return { business: biz, error: null }
    } catch (err) {
      const msg = err.message || 'Failed to update business profile.'
      setError(msg)
      return { business: null, error: { message: msg } }
    }
  }, [])

  // ── Finish onboarding ─────────────────────────────────────────────────────
  const finishOnboarding = useCallback(async (id) => {
    setError(null)
    try {
      const { data: biz } = await businessApi.completeOnboarding(id)
      setBusiness(biz)
      return { business: biz, error: null }
    } catch (err) {
      const msg = err.message || 'Failed to complete onboarding.'
      setError(msg)
      return { business: null, error: { message: msg } }
    }
  }, [])

  // ── Derived state ─────────────────────────────────────────────────────────
  // needsOnboarding: auth'd user with no business OR business exists but onboarding not marked done
  const onboardingComplete = !!(business?.onboarding_complete)
  const needsOnboarding    = fetched && isAuthenticated && !onboardingComplete

  const value = {
    business,
    loading:  loading || (authLoading && !fetched),
    error,
    fetched,
    needsOnboarding,
    onboardingComplete,
    createBusiness,
    updateBusiness,
    finishOnboarding,
    refreshBusiness: fetchBusiness,
  }

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>
}

export function useBusiness() {
  const ctx = useContext(BusinessContext)
  if (!ctx) throw new Error('useBusiness must be used within a BusinessProvider')
  return ctx
}
