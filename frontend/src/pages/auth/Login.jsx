import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import Button from '@/components/common/Button'
import Input from '@/components/common/Input'
import Alert from '@/components/common/Alert'
import Logo from '@/components/common/Logo'

export default function Login() {
  const { signIn, isConfigured } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()
  const from      = location.state?.from?.pathname || '/dashboard'

  const [form,        setForm]        = useState({ email: '', password: '' })
  const [errors,      setErrors]      = useState({})
  const [serverError, setServerError] = useState('')
  const [loading,     setLoading]     = useState(false)
  const [showPass,    setShowPass]    = useState(false)

  function validate() {
    const e = {}
    if (!form.email.trim())                    e.email    = 'Email is required.'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email    = 'Enter a valid email address.'
    if (!form.password)                         e.password = 'Password is required.'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError('')
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setLoading(true)

    const { error } = await signIn({ email: form.email, password: form.password })
    setLoading(false)

    if (error) {
      // Map common Supabase error messages to friendly text
      const msg = error.message || ''
      if (msg.toLowerCase().includes('invalid login') || msg.toLowerCase().includes('invalid credentials')) {
        setServerError('Incorrect email or password. Please try again.')
      } else if (msg.toLowerCase().includes('email not confirmed')) {
        setServerError('Please confirm your email address before signing in. Check your inbox.')
      } else {
        setServerError(msg || 'Sign in failed. Please try again.')
      }
      return
    }

    navigate(from, { replace: true })
  }

  return (
    <div className="card shadow-card-xl p-8 animate-slide-up">
      {/* Header */}
      <div className="text-center mb-7">
        <div className="flex justify-center mb-4">
          <Logo size="md" variant="icon" />
        </div>
        <h1 className="text-2xl font-bold text-surface-900">Welcome back</h1>
        <p className="text-sm text-surface-500 mt-1">Sign in to your EngageBusiness account</p>
      </div>

      {/* Supabase not configured warning */}
      {!isConfigured && (
        <div className="mb-5">
          <Alert
            type="warning"
            title="Supabase not configured"
            message="Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env to enable real authentication."
          />
        </div>
      )}

      {/* Server error */}
      {serverError && (
        <div className="mb-5">
          <Alert type="error" message={serverError} dismissible onDismiss={() => setServerError('')} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Email address"
          type="email"
          placeholder="you@company.com"
          autoComplete="email"
          required
          value={form.email}
          onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
          error={errors.email}
          leftIcon={<Mail size={16} />}
        />

        <Input
          label="Password"
          type={showPass ? 'text' : 'password'}
          placeholder="••••••••"
          autoComplete="current-password"
          required
          value={form.password}
          onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
          error={errors.password}
          leftIcon={<Lock size={16} />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowPass(v => !v)}
              className="text-surface-400 hover:text-surface-600 transition-colors focus-ring rounded"
              aria-label={showPass ? 'Hide password' : 'Show password'}
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />

        <div className="flex justify-end -mt-1">
          <Link to="/forgot-password" className="text-sm text-primary-600 hover:text-primary-700 font-medium">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
          Sign In
        </Button>
      </form>

      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 divider" />
        <span className="text-xs text-surface-400 font-medium">NEW HERE?</span>
        <div className="flex-1 divider" />
      </div>

      <p className="text-center text-sm text-surface-500">
        Don't have an account?{' '}
        <Link to="/signup" className="text-primary-600 font-semibold hover:text-primary-700">
          Create one free
        </Link>
      </p>
    </div>
  )
}
