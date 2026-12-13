import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBusiness } from '@/context/BusinessContext'
import Logo from '@/components/common/Logo'
import StepWelcome        from './steps/StepWelcome'
import StepBusinessInfo   from './steps/StepBusinessInfo'
import StepAIContext      from './steps/StepAIContext'
import StepDone           from './steps/StepDone'

/**
 * Onboarding Wizard
 *
 * Step 0 — Welcome (no data saved yet)
 * Step 1 — Business Info (creates the business row)
 * Step 2 — AI Context   (updates business with AI fields)
 * Step 3 — Done         (marks onboarding_complete, redirects)
 */

const STEPS = ['Welcome', 'Business Info', 'AI Context', 'You\'re ready!']

export default function Onboarding() {
  const navigate              = useNavigate()
  const { createBusiness, updateBusiness, finishOnboarding, business } = useBusiness()

  // If business already exists (page refresh mid-wizard), resume from step 2
  const [step,      setStep]      = useState(() => business?.id ? 2 : 0)
  const [bizId,     setBizId]     = useState(() => business?.id || null)
  const [serverErr, setServerErr] = useState('')

  // If business loads after mount (async), sync the id
  useEffect(() => {
    if (business?.id && !bizId) {
      setBizId(business.id)
      // Jump to AI context step if basic info is done but AI context not saved yet
      setStep(s => s < 2 ? 2 : s)
    }
  }, [business?.id, bizId])

  // ── Step handlers ──────────────────────────────────────────────────────────

  async function handleBusinessInfo(formData) {
    setServerErr('')
    const { business, error } = await createBusiness(formData)
    if (error) { setServerErr(error.message); return }
    setBizId(business.id)
    setStep(2)
  }

  async function handleAIContext(formData) {
    setServerErr('')
    const { error } = await updateBusiness(bizId, formData)
    if (error) { setServerErr(error.message); return }
    setStep(3)
  }

  async function handleFinish() {
    setServerErr('')
    if (bizId) {
      const { error } = await finishOnboarding(bizId)
      if (error) { setServerErr(error.message); return }
    }
    navigate('/dashboard', { replace: true })
  }

  // ── Progress bar ───────────────────────────────────────────────────────────
  const progressPct = step === 0 ? 5 : Math.round((step / (STEPS.length - 1)) * 100)

  return (
    <div className="min-h-screen bg-gradient-brand-soft flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 bg-white/60 backdrop-blur border-b border-surface-100">
        <Logo size="sm" />
        {step > 0 && step < 3 && (
          <span className="text-xs text-surface-400 font-medium">
            Step {step} of {STEPS.length - 1}
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-surface-200">
        <div
          className="h-full bg-gradient-brand transition-all duration-500 ease-out"
          style={{ width: `${progressPct}%` }}
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>

      {/* Step indicators */}
      {step > 0 && step < 3 && (
        <div className="flex justify-center gap-2 pt-6">
          {STEPS.slice(1, -1).map((label, i) => {
            const idx = i + 1
            const done    = step > idx
            const current = step === idx
            return (
              <div key={label} className="flex items-center gap-2">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  done    ? 'bg-primary-600 text-white' :
                  current ? 'bg-primary-600 text-white ring-4 ring-primary-100' :
                            'bg-surface-200 text-surface-400'
                }`}>
                  {done ? '✓' : idx}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${
                  current ? 'text-primary-700' : done ? 'text-surface-500' : 'text-surface-400'
                }`}>{label}</span>
                {i < STEPS.length - 3 && (
                  <div className={`w-8 h-0.5 ${done ? 'bg-primary-400' : 'bg-surface-200'}`} />
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Step content */}
      <div className="flex-1 flex items-start justify-center px-4 py-8 pb-16">
        <div className="w-full max-w-xl">
          {serverErr && (
            <div className="mb-4 p-3 bg-danger-50 border border-danger-200 rounded-lg text-sm text-danger-700">
              {serverErr}
            </div>
          )}

          {step === 0 && <StepWelcome onNext={() => setStep(1)} />}
          {step === 1 && <StepBusinessInfo onNext={handleBusinessInfo} onBack={() => setStep(0)} />}
          {step === 2 && <StepAIContext    onNext={handleAIContext}    onBack={() => setStep(1)} />}
          {step === 3 && <StepDone         onFinish={handleFinish} />}
        </div>
      </div>
    </div>
  )
}
