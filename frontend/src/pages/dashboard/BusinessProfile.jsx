import { useState, useEffect } from 'react'
import { Building2, Edit2, Save, X, RefreshCw } from 'lucide-react'
import { Card } from '@/components/common/Card'
import Button from '@/components/common/Button'
import Input, { Textarea, Select } from '@/components/common/Input'
import Alert from '@/components/common/Alert'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { useBusiness } from '@/context/BusinessContext'
import { BUSINESS_CATEGORIES, COMMUNICATION_TONES } from '@/utils/constants'

export default function BusinessProfile() {
  const { business, loading, error: ctxError, updateBusiness, refreshBusiness } = useBusiness()
  const [editing,     setEditing]     = useState(false)
  const [saving,      setSaving]      = useState(false)
  const [saveError,   setSaveError]   = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [form,        setForm]        = useState(null)
  const [errors,      setErrors]      = useState({})

  // Populate form when business data loads
  useEffect(() => {
    if (business) {
      setForm({
        name:               business.name               || '',
        category:           business.category           || '',
        description:        business.description        || '',
        website_url:        business.website_url        || '',
        business_email:     business.business_email     || '',
        business_phone:     business.business_phone     || '',
        location:           business.location           || '',
        products_services:  business.products_services  || '',
        target_audience:    business.target_audience    || '',
        communication_tone: business.communication_tone || 'Professional',
      })
    }
  }, [business])

  function field(name) {
    return {
      value: form?.[name] ?? '',
      onChange: e => {
        setForm(p => ({ ...p, [name]: e.target.value }))
        if (errors[name]) setErrors(p => ({ ...p, [name]: '' }))
      },
      disabled: !editing,
    }
  }

  function validate() {
    const e = {}
    if (!form?.name?.trim())        e.name        = 'Business name is required.'
    if (!form?.description?.trim()) e.description = 'A description is required.'
    return e
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaveError('')
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setSaving(true)

    const { error } = await updateBusiness(business.id, {
      name:               form.name.trim(),
      category:           form.category || null,
      description:        form.description.trim(),
      website_url:        form.website_url.trim()       || null,
      business_email:     form.business_email.trim()    || null,
      business_phone:     form.business_phone.trim()    || null,
      location:           form.location.trim()          || null,
      products_services:  form.products_services.trim() || null,
      target_audience:    form.target_audience.trim()   || null,
      communication_tone: form.communication_tone,
    })

    setSaving(false)
    if (error) { setSaveError(error.message); return }
    setEditing(false)
    setSaveSuccess(true)
    setTimeout(() => setSaveSuccess(false), 3000)
  }

  function handleCancel() {
    // Reset form to last saved values
    if (business) {
      setForm({
        name:               business.name               || '',
        category:           business.category           || '',
        description:        business.description        || '',
        website_url:        business.website_url        || '',
        business_email:     business.business_email     || '',
        business_phone:     business.business_phone     || '',
        location:           business.location           || '',
        products_services:  business.products_services  || '',
        target_audience:    business.target_audience    || '',
        communication_tone: business.communication_tone || 'Professional',
      })
    }
    setErrors({})
    setSaveError('')
    setEditing(false)
  }

  // ── Loading state ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size={32} className="text-primary-500" />
      </div>
    )
  }

  // ── Error state ───────────────────────────────────────────────────────────
  if (ctxError && !business) {
    return (
      <div className="max-w-3xl space-y-4">
        <Alert type="error" title="Failed to load business profile" message={ctxError} />
        <Button variant="outline" size="sm" leftIcon={<RefreshCw size={14} />} onClick={refreshBusiness}>
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">Business Profile</h2>
          <p className="page-subtitle">
            {business?.name
              ? `Editing profile for ${business.name}`
              : 'Your business information and AI context settings.'}
          </p>
        </div>
        {!editing && business && (
          <Button variant="outline" size="sm" leftIcon={<Edit2 size={14} />} onClick={() => setEditing(true)}>
            Edit Profile
          </Button>
        )}
      </div>

      {saveSuccess && <Alert type="success" message="Business profile saved successfully!" />}
      {saveError   && <Alert type="error"   message={saveError} dismissible onDismiss={() => setSaveError('')} />}

      <form onSubmit={handleSave}>
        <Card padding="lg" className="space-y-6">

          {/* Basic Information */}
          <div>
            <h3 className="text-sm font-semibold text-surface-800 mb-4 flex items-center gap-2">
              <Building2 size={16} className="text-primary-500" />
              Basic Information
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Business Name" required
                placeholder="Acme Store"
                error={errors.name}
                {...field('name')}
              />
              <Select
                label="Business Category"
                error={errors.category}
                {...field('category')}
              >
                <option value="">Select a category…</option>
                {BUSINESS_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </Select>
              <div className="sm:col-span-2">
                <Textarea
                  label="Business Description" required rows={3}
                  placeholder="Describe what your business does and what makes it unique…"
                  error={errors.description}
                  {...field('description')}
                />
              </div>
            </div>
          </div>

          <div className="divider" />

          {/* Contact Information */}
          <div>
            <h3 className="text-sm font-semibold text-surface-800 mb-4">Contact Information</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Website URL"      type="url"   placeholder="https://yourstore.com" {...field('website_url')}    />
              <Input label="Business Email"   type="email" placeholder="hello@yourstore.com"   {...field('business_email')} />
              <Input label="Business Phone"   type="tel"   placeholder="+1 (555) 000-0000"     {...field('business_phone')} />
              <Input label="Business Location"             placeholder="New York, NY"           {...field('location')}       />
            </div>
          </div>

          <div className="divider" />

          {/* AI Context */}
          <div>
            <h3 className="text-sm font-semibold text-surface-800 mb-1">AI Context</h3>
            <p className="text-xs text-surface-400 mb-4">
              Used by the AI to generate relevant, accurate replies for your business.
            </p>
            <div className="space-y-4">
              <Textarea
                label="Products or Services" rows={2}
                placeholder="List your main products or services…"
                {...field('products_services')}
              />
              <Textarea
                label="Target Audience" rows={2}
                placeholder="Describe your typical customer…"
                {...field('target_audience')}
              />
              <Select label="Preferred Communication Tone" {...field('communication_tone')}>
                {COMMUNICATION_TONES.map(t => <option key={t} value={t}>{t}</option>)}
              </Select>
            </div>
          </div>

          {/* Action buttons */}
          {editing && (
            <div className="flex gap-2 pt-2 border-t border-surface-100">
              <Button
                type="submit" variant="primary" size="md"
                loading={saving} leftIcon={<Save size={15} />}
              >
                Save Changes
              </Button>
              <Button
                type="button" variant="outline" size="md"
                leftIcon={<X size={15} />} onClick={handleCancel}
              >
                Cancel
              </Button>
            </div>
          )}

        </Card>
      </form>

      {/* Metadata footer */}
      {business && (
        <p className="text-xs text-surface-400">
          Business ID: <span className="font-mono">{business.id}</span>
          {business.updated_at && (
            <> · Last updated: {new Date(business.updated_at).toLocaleDateString()}</>
          )}
        </p>
      )}
    </div>
  )
}
