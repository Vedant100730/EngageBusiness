import { useState } from 'react'
import { ArrowRight, ArrowLeft, Building2 } from 'lucide-react'
import Button from '@/components/common/Button'
import Input, { Textarea, Select } from '@/components/common/Input'
import { BUSINESS_CATEGORIES } from '@/utils/constants'

export default function StepBusinessInfo({ onNext, onBack }) {
  const [form, setForm]   = useState({
    name: '', category: '', description: '', website_url: '',
    business_email: '', business_phone: '', location: '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const f = (field) => ({
    value: form[field],
    onChange: e => {
      setForm(p => ({ ...p, [field]: e.target.value }))
      if (errors[field]) setErrors(p => ({ ...p, [field]: '' }))
    },
  })

  function validate() {
    const e = {}
    if (!form.name.trim())        e.name        = 'Business name is required.'
    if (!form.category)           e.category    = 'Please select a category.'
    if (!form.description.trim()) e.description = 'A short description is required.'
    else if (form.description.trim().length < 20)
                                  e.description = 'Please write at least 20 characters.'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    await onNext({
      name:           form.name.trim(),
      category:       form.category,
      description:    form.description.trim(),
      website_url:    form.website_url.trim() || null,
      business_email: form.business_email.trim() || null,
      business_phone: form.business_phone.trim() || null,
      location:       form.location.trim() || null,
    })
    setLoading(false)
  }

  return (
    <div className="card shadow-card-xl p-8 animate-slide-up">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
          <Building2 size={20} className="text-primary-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-surface-900">About your business</h2>
          <p className="text-sm text-surface-500">This information appears on your dashboard and helps personalise your experience.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Required fields */}
        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Business Name" required placeholder="e.g. Acme Store"
            error={errors.name} {...f('name')}
          />
          <Select label="Business Category" required error={errors.category} {...f('category')}>
            <option value="">Select a category…</option>
            {BUSINESS_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
        </div>

        <Textarea
          label="Business Description" required rows={3}
          placeholder="Describe what your business does and what makes it unique…"
          error={errors.description} {...f('description')}
          hint="This is used by the AI to generate relevant replies. Be specific."
        />

        {/* Optional fields — collapsed visually */}
        <div className="border-t border-surface-100 pt-4">
          <p className="text-xs font-semibold text-surface-400 uppercase tracking-wide mb-3">Optional Details</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Website URL"      placeholder="https://yourstore.com" type="url"   {...f('website_url')}    />
            <Input label="Business Email"   placeholder="hello@yourstore.com"   type="email" {...f('business_email')} />
            <Input label="Phone Number"     placeholder="+1 (555) 000-0000"     type="tel"   {...f('business_phone')} />
            <Input label="Location"         placeholder="New York, NY"                       {...f('location')}       />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" size="md" leftIcon={<ArrowLeft size={15} />} onClick={onBack}>
            Back
          </Button>
          <Button type="submit" variant="primary" size="md" fullWidth
            loading={loading} rightIcon={<ArrowRight size={15} />}>
            Continue
          </Button>
        </div>
      </form>
    </div>
  )
}
