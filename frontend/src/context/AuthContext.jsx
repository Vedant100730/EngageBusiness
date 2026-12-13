import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'

/**
 * AuthContext — Phase 2: Real Supabase Auth implementation.
 *
 * API surface is identical to the Phase 1 mock so all consuming
 * components (Login, Signup, Sidebar, TopBar, ProtectedRoute) work
 * without any changes.
 *
 * Exported:
 *   user            — Supabase User object or null
 *   session         — Supabase Session object or null
 *   loading         — true while session is being resolved on mount
 *   isAuthenticated — bool shorthand
 *   signUp({ email, password, fullName })  → { user, error }
 *   signIn({ email, password })            → { user, error }
 *   signOut()                              → void
 *   resetPassword({ email })              → { error }
 *   updatePassword({ password })          → { error }
 *   updateProfile({ fullName })           → { error }
 */

const AuthContext = createContext(null)

// ── Module-level constants (import.meta.env is static at build time) ─────────

/** True when real Supabase credentials are present in .env */
const SUPABASE_CONFIGURED = (() => {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  return !!(url && key && !url.includes('placeholder') && !key.includes('placeholder'))
})()

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Normalise Supabase errors into a consistent { message } shape */
function normaliseError(err) {
  if (!err) return null
  // Supabase returns { message } or { error_description }
  const msg =
    err.message ||
    err.error_description ||
    'An unexpected error occurred. Please try again.'
  return { message: msg }
}

// ── Provider ─────────────────────────────────────────────────────────────────
export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!SUPABASE_CONFIGURED) {
      setLoading(false)
      return
    }

    // 1. Retrieve existing session immediately on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)
    })

    // 2. Subscribe to future auth state changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
        setLoading(false)
      }
    )

    return () => subscription.unsubscribe()
  }, [])  // Empty deps — SUPABASE_CONFIGURED is a module-level constant

  // ── signUp ──────────────────────────────────────────────────────────────────
  const signUp = useCallback(async ({ email, password, fullName }) => {
    if (!SUPABASE_CONFIGURED) {
      // Graceful fallback when Supabase not configured
      return {
        user: null,
        error: {
          message:
            'Supabase is not configured. Add VITE_SUPABASE_URL and ' +
            'VITE_SUPABASE_ANON_KEY to frontend/.env then restart the dev server.',
        },
      }
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    })

    if (error) return { user: null, error: normaliseError(error) }
    return { user: data.user, session: data.session, error: null }
  }, [])

  // ── signIn ──────────────────────────────────────────────────────────────────
  const signIn = useCallback(async ({ email, password }) => {
    if (!SUPABASE_CONFIGURED) {
      return {
        user: null,
        error: {
          message:
            'Supabase is not configured. Add VITE_SUPABASE_URL and ' +
            'VITE_SUPABASE_ANON_KEY to frontend/.env then restart the dev server.',
        },
      }
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { user: null, error: normaliseError(error) }
    return { user: data.user, session: data.session, error: null }
  }, [])

  // ── signOut ─────────────────────────────────────────────────────────────────
  const signOut = useCallback(async () => {
    if (!SUPABASE_CONFIGURED) {
      setUser(null)
      setSession(null)
      return
    }
    await supabase.auth.signOut()
  }, [])

  // ── resetPassword ───────────────────────────────────────────────────────────
  const resetPassword = useCallback(async ({ email }) => {
    if (!SUPABASE_CONFIGURED) {
      return { error: { message: 'Supabase is not configured.' } }
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    return { error: normaliseError(error) }
  }, [])

  // ── updatePassword ──────────────────────────────────────────────────────────
  const updatePassword = useCallback(async ({ password }) => {
    if (!SUPABASE_CONFIGURED) {
      return { error: { message: 'Supabase is not configured.' } }
    }
    const { error } = await supabase.auth.updateUser({ password })
    return { error: normaliseError(error) }
  }, [])

  // ── updateProfile ───────────────────────────────────────────────────────────
  const updateProfile = useCallback(async ({ fullName }) => {
    if (!SUPABASE_CONFIGURED) {
      return { error: { message: 'Supabase is not configured.' } }
    }
    const { error } = await supabase.auth.updateUser({
      data: { full_name: fullName },
    })
    return { error: normaliseError(error) }
  }, [])

  const value = {
    user,
    session,
    loading,
    isAuthenticated: !!user,
    isConfigured:    SUPABASE_CONFIGURED,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
    updateProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// ── Consumer hook ─────────────────────────────────────────────────────────────
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
