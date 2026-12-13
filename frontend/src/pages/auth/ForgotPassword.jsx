import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import Button from '@/components/common/Button'
import Input from '@/components/common/Input'
import Alert from '@/components/common/Alert'
import Logo from '@/components/common/Logo'

export default function ForgotPassword() {
  const { resetPassword } = useAuth()
  const [email,       setEmail]       = useState('')
  const [emailError,  setEmailError]  = useState('')
  const [serverError, setServerError] = useState('')
  const [loading,     setLoading]     = useState(false)
  const [sent,        setSent]        = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError('')
    setEmailError('')

    if (!email.trim()) { setEmailError('Email is required.'); return }
    if (!/\S+@\S+\.\S+/.test(email)) { setEmailError('Enter a valid email address.'); return }

    setLoading(true)
    const { error } = await resetPassword({ email })
    setLoading(false)

    if (error) {
      setServerError(error.message || 'Something went wrong. Please try again.')
      return
    }
    setSent(true)
  }

  if (sent) {
    return (
      <div className="card shadow-card-xl p-8 text-center animate-slide-up">
        <div className="w-16 h-16 rounded-full bg-success-50 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 size={32} className="text-success-500" />
        </div>
        <h2 className="text-xl font-bold text-surface-900 mb-2">Check your inbox</h2>
        <p className="text-sm text-surface-500 mb-2">
          If an account exists for <strong className="text-surface-700">{email}</strong>,
          we've sent a password reset link.
        </p>
        <p className="text-xs text-surface-400 mb-6">
          Check your spam folder if you don't see it within a few minutes.
          The link expires after 1 hour.
        </p>
        <div className="space-y-2">
          <Button variant="outline" size="md" fullWidth onClick={() => { setSent(false); setEmail('') }}>
            Try a different email
          </Button>
          <Link to="/login" className="block">
            <Button variant="ghost" size="md" fullWidth leftIcon={<ArrowLeft size={15} />}>
              Back to login
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="card shadow-card-xl p-8 animate-slide-up">
      <div className="text-center mb-7">
        <div className="flex justify-center mb-4">
          <Logo size="md" variant="icon" />
        </div>
        <h1 className="text-2xl font-bold text-surface-900">Reset your password</h1>
        <p className="text-sm text-surface-500 mt-1">
          Enter your account email and we'll send you a reset link.
        </p>
      </div>

      {serverError && (
        <div className="mb-5">
          <Alert type="error" message={serverError} dismissible onDismiss={() => setServerError('')} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Email address" type="email" placeholder="you@company.com"
          autoComplete="email" required
          value={email}
          onChange={e => setEmail(e.target.value)}
          error={emailError}
          leftIcon={<Mail size={16} />}
        />

        <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
          Send Reset Link
        </Button>
      </form>

      <div className="mt-5 text-center">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700 transition-colors">
          <ArrowLeft size={14} />
          Back to login
        </Link>
      </div>
    </div>
  )
}
