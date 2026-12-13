import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import Button from '@/components/common/Button'
import Input from '@/components/common/Input'
import Alert from '@/components/common/Alert'
import Logo from '@/components/common/Logo'

export default function ResetPassword() {
  const { updatePassword } = useAuth()
  const navigate = useNavigate()

  const [form,        setForm]        = useState({ password: '', confirmPassword: '' })
  const [errors,      setErrors]      = useState({})
  const [serverError, setServerError] = useState('')
  const [loading,     setLoading]     = useState(false)
  const [showPass,    setShowPass]    = useState(false)
  const [success,     setSuccess]     = useState(false)
  const [tokenValid,  setTokenValid]  = useState(null)  // null=checking, true=ok, false=invalid

  // Supabase embeds the recovery token in the URL hash after the user clicks the
  // reset link. The JS SDK picks it up via detectSessionInUrl=true in onAuthStateChange.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setTokenValid(true)
      } else if (event === 'SIGNED_OUT') {
        setTokenValid(false)
      }
    })

    // If session already exists (user came directly with valid token)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setTokenValid(true)
      else setTokenValid(current => current === null ? false : current)
    })

    return () => subscription.unsubscribe()
  }, [])

  function validate() {
    const e = {}
    if (!form.password)                                e.password        = 'Password is required.'
    else if (form.password.length < 8)                 e.password        = 'Password must be at least 8 characters.'
    if (!form.confirmPassword)                         e.confirmPassword = 'Please confirm your password.'
    else if (form.password !== form.confirmPassword)   e.confirmPassword = 'Passwords do not match.'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError('')
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setLoading(true)

    const { error } = await updatePassword({ password: form.password })
    setLoading(false)

    if (error) {
      setServerError(error.message || 'Failed to update password. Please request a new reset link.')
      return
    }

    setSuccess(true)
    // Auto-redirect to dashboard after 2 seconds
    setTimeout(() => navigate('/dashboard', { replace: true }), 2000)
  }

  // ── Loading state while checking token ───────────────────────────────────
  if (tokenValid === null) {
    return (
      <div className="card shadow-card-xl p-8 text-center animate-slide-up">
        <div className="w-12 h-12 rounded-full bg-primary-50 flex items-center justify-center mx-auto mb-4">
          <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-sm text-surface-500">Verifying your reset link…</p>
      </div>
    )
  }

  // ── Invalid token ─────────────────────────────────────────────────────────
  if (tokenValid === false) {
    return (
      <div className="card shadow-card-xl p-8 text-center animate-slide-up">
        <div className="w-16 h-16 rounded-full bg-danger-50 flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={32} className="text-danger-500" />
        </div>
        <h2 className="text-xl font-bold text-surface-900 mb-2">Link expired or invalid</h2>
        <p className="text-sm text-surface-500 mb-6">
          This password reset link has expired or has already been used.
          Request a new one to continue.
        </p>
        <Link to="/forgot-password">
          <Button variant="primary" size="md" fullWidth>Request New Link</Button>
        </Link>
      </div>
    )
  }

  // ── Success ───────────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="card shadow-card-xl p-8 text-center animate-slide-up">
        <div className="w-16 h-16 rounded-full bg-success-50 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 size={32} className="text-success-500" />
        </div>
        <h2 className="text-xl font-bold text-surface-900 mb-2">Password updated</h2>
        <p className="text-sm text-surface-500">
          Your password has been reset. Redirecting you to the dashboard…
        </p>
      </div>
    )
  }

  // ── Form ──────────────────────────────────────────────────────────────────
  return (
    <div className="card shadow-card-xl p-8 animate-slide-up">
      <div className="text-center mb-7">
        <div className="flex justify-center mb-4">
          <Logo size="md" variant="icon" />
        </div>
        <h1 className="text-2xl font-bold text-surface-900">Set new password</h1>
        <p className="text-sm text-surface-500 mt-1">Choose a strong password for your account.</p>
      </div>

      {serverError && (
        <div className="mb-5">
          <Alert type="error" message={serverError} dismissible onDismiss={() => setServerError('')} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="New password"
          type={showPass ? 'text' : 'password'}
          placeholder="At least 8 characters"
          autoComplete="new-password" required
          value={form.password}
          onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
          error={errors.password}
          leftIcon={<Lock size={16} />}
          rightIcon={
            <button type="button" onClick={() => setShowPass(v => !v)}
              className="text-surface-400 hover:text-surface-600 transition-colors focus-ring rounded"
              aria-label={showPass ? 'Hide' : 'Show'}>
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />

        <Input
          label="Confirm new password"
          type="password"
          placeholder="Repeat the password"
          autoComplete="new-password" required
          value={form.confirmPassword}
          onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
          error={errors.confirmPassword}
          leftIcon={<Lock size={16} />}
        />

        <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
          Update Password
        </Button>
      </form>
    </div>
  )
}
