import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { socialAccountsApi } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useBusiness } from '@/context/BusinessContext'

/**
 * SocialAccountsContext — manages connected social media accounts and OAuth flows.
 *
 * OAuth flow:
 *  1. connectMeta() / connectGoogle() calls the backend /initiate endpoint
 *  2. Backend returns { authorization_url, state }
 *  3. Frontend stores state in sessionStorage, redirects to authorization_url
 *  4. Provider redirects to backend callback → redirects to /dashboard/social-accounts?connected=X
 *  5. Context detects ?connected= param, clears it, and refreshes accounts
 */

const SocialAccountsContext = createContext(null)

// ── Demo mode data — clearly labelled, never mixed with real data ─────────────
const DEMO_ACCOUNTS = [
  { id: 'demo-ig-1', platform: 'instagram', status: 'active',
    account_name: 'Demo Instagram', account_username: '@demo_store',
    platform_account_id: 'demo-123', business_id: 'demo', owner_id: 'demo',
    created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'demo-fb-1', platform: 'facebook', status: 'active',
    account_name: 'Demo Facebook Page', account_username: null,
    platform_account_id: 'demo-456', business_id: 'demo', owner_id: 'demo',
    created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'demo-yt-1', platform: 'youtube', status: 'active',
    account_name: 'Demo YouTube Channel', account_username: null,
    platform_account_id: 'demo-789', business_id: 'demo', owner_id: 'demo',
    created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
]

const DEMO_STATUS = {
  instagram: { connected: true,  expired: false, credentials_set: false, account: DEMO_ACCOUNTS[0] },
  facebook:  { connected: true,  expired: false, credentials_set: false, account: DEMO_ACCOUNTS[1] },
  youtube:   { connected: true,  expired: false, credentials_set: false, account: DEMO_ACCOUNTS[2] },
}

const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true'

export function SocialAccountsProvider({ children }) {
  const { isAuthenticated, isConfigured } = useAuth()
  const { onboardingComplete }            = useBusiness()
  const location = useLocation()

  const [accounts,      setAccounts]      = useState([])
  const [status,        setStatus]        = useState(null)
  const [loading,       setLoading]       = useState(false)
  const [error,         setError]         = useState(null)
  const [connecting,    setConnecting]    = useState(null)  // 'meta' | 'google' | null
  const [disconnecting, setDisconnecting] = useState(null)  // account id

  // ── Fetch ───────────────────────────────────────────────────────────────
  const refresh = useCallback(async () => {
    if (!isAuthenticated || !isConfigured || !onboardingComplete) return

    if (IS_DEMO) {
      setAccounts(DEMO_ACCOUNTS)
      setStatus(DEMO_STATUS)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const [accountsRes, statusRes] = await Promise.all([
        socialAccountsApi.list(),
        socialAccountsApi.status(),
      ])
      setAccounts(accountsRes.data || [])
      setStatus(statusRes.data || null)
    } catch (err) {
      setError(err.message || 'Failed to load social accounts.')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, isConfigured, onboardingComplete])

  useEffect(() => { refresh() }, [refresh])

  // Detect ?connected= or ?error= after OAuth callback redirect
  useEffect(() => {
    const params     = new URLSearchParams(location.search)
    const connected  = params.get('connected')
    const oauthError = params.get('error')
    const instagramStatus = params.get('instagram')

    if (connected) {
      window.history.replaceState({}, '', location.pathname)
      refresh()
      if (instagramStatus === 'not_found') {
        setError('Facebook Page connected, but Meta did not return a linked Instagram professional account. Check the Page–Instagram link in Meta Business Suite, then reconnect.')
      }
    }
    if (oauthError) {
      window.history.replaceState({}, '', location.pathname)
      const reason = params.get('reason') || 'unknown'
      setError(`Connection failed: ${reason.replace(/_/g, ' ')}`)
    }
  }, [location.pathname, location.search, refresh])

  // ── Connect Meta ──────────────────────────────────────────────────────
  const connectMeta = useCallback(async () => {
    if (IS_DEMO) {
      setError('Demo mode is on — real OAuth is not available. Set VITE_DEMO_MODE=false to connect real accounts.')
      return
    }
    setError(null)
    setConnecting('meta')
    try {
      const { data } = await socialAccountsApi.initiateMetaOAuth()
      sessionStorage.setItem('oauth_state', data.state)
      window.location.href = data.authorization_url
    } catch (err) {
      setConnecting(null)
      if (err.status === 503) {
        setError('Meta OAuth credentials not configured. Add META_APP_ID and META_APP_SECRET to backend/.env.')
      } else {
        setError(err.message || 'Failed to start Meta OAuth.')
      }
    }
  }, [])

  // ── Connect Google ────────────────────────────────────────────────────
  const connectGoogle = useCallback(async () => {
    if (IS_DEMO) {
      setError('Demo mode is on — real OAuth is not available. Set VITE_DEMO_MODE=false to connect real accounts.')
      return
    }
    setError(null)
    setConnecting('google')
    try {
      const { data } = await socialAccountsApi.initiateGoogleOAuth()
      sessionStorage.setItem('oauth_state', data.state)
      window.location.href = data.authorization_url
    } catch (err) {
      setConnecting(null)
      if (err.status === 503) {
        setError('Google OAuth credentials not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to backend/.env.')
      } else {
        setError(err.message || 'Failed to start Google OAuth.')
      }
    }
  }, [])

  // ── Disconnect ────────────────────────────────────────────────────────
  const disconnect = useCallback(async (accountId) => {
    if (IS_DEMO) {
      setError('Demo mode: disconnection is not available.')
      return
    }
    setDisconnecting(accountId)
    setError(null)
    try {
      await socialAccountsApi.disconnect(accountId)
      await refresh()
    } catch (err) {
      setError(err.message || 'Failed to disconnect account.')
    } finally {
      setDisconnecting(null)
    }
  }, [refresh])

  const value = {
    accounts,
    status,
    loading,
    error,
    connecting,
    disconnecting,
    isDemoMode: IS_DEMO,
    connectMeta,
    connectGoogle,
    disconnect,
    refresh,
    clearError: () => setError(null),
  }

  return (
    <SocialAccountsContext.Provider value={value}>
      {children}
    </SocialAccountsContext.Provider>
  )
}

export function useSocialAccounts() {
  const ctx = useContext(SocialAccountsContext)
  if (!ctx) throw new Error('useSocialAccounts must be used within SocialAccountsProvider')
  return ctx
}
