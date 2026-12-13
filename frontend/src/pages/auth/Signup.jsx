import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Lock, Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import Button from '@/components/common/Button'
import Input from '@/components/common/Input'
import Alert from '@/components/common/Alert'
import Logo from '@/components/common/Logo'

// ── Password strength ─────────────────────────────────────────────────────────
const STRENGTH_RULES = [
  { label: 'At least 8 characters',        test: p => p.length >= 8 },
  { label: 'Contains a number',            test: p => /\d/.test(p) },
  { label: 'Contains a letter',            test: p => /[a-zA-Z]/.test(p) },
  { label: 'Contains a special character', test: p => /[^a-zA-Z0-9]/.test(p) },
]

function getStrength(password) {
  const passed = STRENGTH_RULES.filter(r => r.test(password)).length
  if (passed <= 1) return { level: 'weak',   color: 'bg-danger-500',  label: 'Weak',   width: 'w-1/4' }
  if (passed === 2) return { level: 'fair',   color: 'bg-warning-500', label: 'Fair',   width: 'w-2/4' }
  if (passed === 3) return { level: 'good',   color: 'bg-accent-500',  label: 'Good',   width: 'w-3/4' }
  return               { level: 'strong', color: 'bg-success-500', label: 'Strong', width: 'w-full' }
}

export default function Signup() {
  const { signUp, isConfigured } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    fullName: '', email: '', password: '', confirmPassword: '', acceptTerms: false,
  })
  const [errors,      setErrors]      = useState({})
  const [serverError, setServerError] = useState('')
  const [loading,     setLoading]     = useState(false)
  const [showPass,    setShowPass]    = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [needsConfirm, setNeedsConfirm] = useState(false)

  const strength = form.password ? getStrength(form.password) : null

  function validate() {
    const e = {}
    if (!form.fullName.trim())                        e.fullName       = 'Full name is required.'
    else if (form.fullName.trim().length < 2)         e.fullName       = 'Name must be at least 2 characters.'
    if (!form.email.trim())                           e.email          = 'Email is required.'
    else if (!/\S+@\S+\.\S+/.test(form.email))        e.email          = 'Enter a valid email address.'
    if (!form.password)                               e.password       = 'Password is required.'
    else if (form.password.length < 8)                e.password       = 'Password must be at least 8 characters.'
    if (!form.confirmPassword)                        e.confirmPassword = 'Please confirm your password.'
    else if (form.password !== form.confirmPassword)  e.confirmPassword = 'Passwords do not match.'
    if (!form.acceptTerms)                            e.acceptTerms    = 'You must accept the Terms of Service and Privacy Policy.'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError('')
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setLoading(true)

    const { session, error } = await signUp({
      email:    form.email,
      password: form.password,
      fullName: form.fullName.trim(),
    })
    setLoading(false)

    if (error) {
      const msg = error.message || ''
      if (msg.toLowerCase().includes('already registered') || msg.toLowerCase().includes('already exists')) {
        setServerError('An account with this email already exists. Try signing in instead.')
      } else {
        setServerError(msg || 'Registration failed. Please try again.')
      }
      return
    }

    // Supabase returns a session immediately if email confirmation is disabled
    // Otherwise session is null and user must confirm email
    if (session) {
      navigate('/dashboard', { replace: true })
    } else {
      // Email confirmation required
      setNeedsConfirm(true)
    }
  }

  // ── Email confirmation pending state ──────────────────────────────────────
  if (needsConfirm) {
    return (
      <div className="card shadow-card-xl p-8 text-center animate-slide-up">
        <div className="w-16 h-16 rounded-full bg-success-50 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 size={32} className="text-success-500" />
        </div>
        <h2 className="text-xl font-bold text-surface-900 mb-2">Check your email</h2>
        <p className="text-sm text-surface-500 mb-2">
          We sent a confirmation link to{' '}
          <strong className="text-surface-800">{form.email}</strong>.
        </p>
        <p className="text-sm text-surface-500 mb-6">
          Click the link in that email to activate your account, then come back to sign in.
        </p>
        <div className="p-3 bg-primary-50 border border-primary-100 rounded-lg mb-5">
          <p className="text-xs text-primary-700">
            Can't find it? Check your spam folder. The link expires in 24 hours.
          </p>
        </div>
        <Link to="/login">
          <Button variant="primary" size="md" fullWidth>Go to Login</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="card shadow-card-xl p-8 animate-slide-up">
      {/* Header */}
      <div className="text-center mb-7">
        <div className="flex justify-center mb-4">
          <Logo size="md" variant="icon" />
        </div>
        <h1 className="text-2xl font-bold text-surface-900">Create your account</h1>
        <p className="text-sm text-surface-500 mt-1">Start managing your social media smarter</p>
      </div>

      {!isConfigured && (
        <div className="mb-5">
          <Alert
            type="warning"
            title="Supabase not configured"
            message="Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env to enable registration."
          />
        </div>
      )}

      {serverError && (
        <div className="mb-5">
          <Alert type="error" message={serverError} dismissible onDismiss={() => setServerError('')} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Full name */}
        <Input
          label="Full name" type="text" placeholder="Jane Smith"
          autoComplete="name" required
          value={form.fullName}
          onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
          error={errors.fullName}
          leftIcon={<User size={16} />}
        />

        {/* Email */}
        <Input
          label="Email address" type="email" placeholder="you@company.com"
          autoComplete="email" required
          value={form.email}
          onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
          error={errors.email}
          leftIcon={<Mail size={16} />}
        />

        {/* Password + strength meter */}
        <div>
          <Input
            label="Password"
            type={showPass ? 'text' : 'password'}
            placeholder="Create a strong password"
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

          {form.password && strength && (
            <div className="mt-2 space-y-1.5">
              <div className="h-1.5 bg-surface-200 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-300 ${strength.color} ${strength.width}`} />
              </div>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-medium ${
                  strength.level === 'weak'   ? 'text-danger-600' :
                  strength.level === 'fair'   ? 'text-warning-600' :
                  strength.level === 'good'   ? 'text-accent-700' : 'text-success-600'
                }`}>{strength.label} password</span>
              </div>
              <div className="grid grid-cols-2 gap-1 mt-1">
                {STRENGTH_RULES.map(({ label, test }) => (
                  <div key={label} className="flex items-center gap-1">
                    <span className={`w-3 h-3 rounded-full flex items-center justify-center shrink-0 ${
                      test(form.password) ? 'bg-success-500' : 'bg-surface-200'
                    }`}>
                      {test(form.password) && (
                        <svg width="8" height="8" viewBox="0 0 8 8" fill="white">
                          <path d="M1.5 4L3 5.5L6.5 2" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
                        </svg>
                      )}
                    </span>
                    <span className="text-2xs text-surface-500 leading-tight">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Confirm password */}
        <Input
          label="Confirm password"
          type={showConfirm ? 'text' : 'password'}
          placeholder="Repeat your password"
          autoComplete="new-password" required
          value={form.confirmPassword}
          onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
          error={errors.confirmPassword}
          leftIcon={<Lock size={16} />}
          rightIcon={
            <button type="button" onClick={() => setShowConfirm(v => !v)}
              className="text-surface-400 hover:text-surface-600 transition-colors focus-ring rounded"
              aria-label={showConfirm ? 'Hide' : 'Show'}>
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />

        {/* Terms */}
        <div>
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 w-4 h-4 rounded border-surface-300 text-primary-600 cursor-pointer focus:ring-primary-500"
              checked={form.acceptTerms}
              onChange={e => setForm(f => ({ ...f, acceptTerms: e.target.checked }))}
            />
            <span className="text-sm text-surface-600 leading-snug">
              I agree to the{' '}
              <Link to="/terms" className="text-primary-600 font-medium hover:underline" target="_blank">Terms of Service</Link>
              {' '}and{' '}
              <Link to="/privacy" className="text-primary-600 font-medium hover:underline" target="_blank">Privacy Policy</Link>
            </span>
          </label>
          {errors.acceptTerms && <p className="input-error-msg mt-1.5">{errors.acceptTerms}</p>}
        </div>

        <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
          Create Account
        </Button>
      </form>

      <p className="text-center text-sm text-surface-500 mt-5">
        Already have an account?{' '}
        <Link to="/login" className="text-primary-600 font-semibold hover:text-primary-700">Sign in</Link>
      </p>
    </div>
  )
}
