import { useState } from 'react'
import { ArrowRight, ArrowLeft, Bot, Sparkles } from 'lucide-react'
import Button from '@/components/common/Button'
import { Textarea, Select } from '@/components/common/Input'
import { COMMUNICATION_TONES } from '@/utils/constants'

const TONE_DESCRIPTIONS = {
  'Professional': 'Clear, formal, and business-appropriate. Great for B2B or premium brands.',
  'Friendly':     'Warm and approachable. Perfect for consumer brands and community-focused businesses.',
  'Casual':       'Relaxed and conversational. Ideal for lifestyle brands and younger audiences.',
  'Empathetic':   'Understanding and supportive. Excellent for service businesses and complaint handling.',
  'Formal':       'Strictly professional with formal language. Best for legal, finance, or healthcare.',
}

export default function StepAIContext({ onNext, onBack }) {
  const [form, setForm]     = useState({
    products_services: '', target_audience: '', communication_tone: 'Professional',
  })
  const [loading, setLoading] = useState(false)

  const f = (field) => ({
    value: form[field],
    onChange: e => setForm(p => ({ ...p, [field]: e.target.value })),
  })

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    await onNext({
      products_services:  form.products_services.trim() || null,
      target_audience:    form.target_audience.trim() || null,
      communication_tone: form.communication_tone,
    })
    setLoading(false)
  }

  return (
    <div className="card shadow-card-xl p-8 animate-slide-up">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-secondary-50 flex items-center justify-center">
          <Bot size={20} className="text-secondary-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-surface-900">Set up AI context</h2>
          <p className="text-sm text-surface-500">Help the AI understand your business so it can generate better replies.</p>
        </div>
      </div>

      {/* AI tip */}
      <div className="flex items-start gap-3 p-3 bg-primary-50 border border-primary-100 rounded-xl mb-6 mt-4">
        <Sparkles size={15} className="text-primary-500 shrink-0 mt-0.5" />
        <p className="text-xs text-primary-700 leading-relaxed">
          The more context you provide, the more relevant and accurate the AI replies will be.
          You can always update this in Settings later.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Textarea
          label="Products or Services"
          rows={2}
          placeholder="e.g. Handmade leather bags, custom wallets, and accessories. Ships worldwide."
          hint="What do you sell or offer? Be specific — this appears in AI-generated replies."
          {...f('products_services')}
        />

        <Textarea
          label="Target Audience"
          rows={2}
          placeholder="e.g. Fashion-conscious professionals aged 25–40 who value quality and craftsmanship."
          hint="Describe your typical customer. The AI uses this to match the right tone and language."
          {...f('target_audience')}
        />

        {/* Tone selector */}
        <div>
          <Select label="Preferred Communication Tone" {...f('communication_tone')}>
            {COMMUNICATION_TONES.map(t => <option key={t} value={t}>{t}</option>)}
          </Select>

          {form.communication_tone && (
            <p className="text-xs text-surface-500 mt-1.5 italic">
              {TONE_DESCRIPTIONS[form.communication_tone]}
            </p>
          )}
        </div>

        {/* Tone preview card */}
        <div className="p-4 bg-surface-50 border border-surface-200 rounded-xl">
          <p className="text-xs font-semibold text-surface-500 uppercase tracking-wide mb-2">
            Sample AI reply preview
          </p>
          <TonePreview tone={form.communication_tone} />
        </div>

        <div className="flex gap-3 pt-1">
          <Button type="button" variant="outline" size="md" leftIcon={<ArrowLeft size={15} />} onClick={onBack}>
            Back
          </Button>
          <Button type="submit" variant="primary" size="md" fullWidth
            loading={loading} rightIcon={<ArrowRight size={15} />}>
            Continue
          </Button>
        </div>

        <p className="text-center text-xs text-surface-400">
          All fields on this step are optional — you can skip and fill in later.
        </p>
      </form>
    </div>
  )
}

const TONE_PREVIEWS = {
  'Professional': '"Thank you for your feedback. We appreciate your support and will address your concern promptly."',
  'Friendly':     '"Thanks so much for reaching out! 😊 We\'re on it and will get back to you really soon!"',
  'Casual':       '"Hey! Thanks for letting us know — we\'ll sort this out right away 👍"',
  'Empathetic':   '"We\'re so sorry to hear about your experience. Your concerns matter deeply to us and we\'ll make it right."',
  'Formal':       '"We acknowledge your correspondence and confirm that this matter will receive our immediate attention."',
}

function TonePreview({ tone }) {
  return (
    <div className="flex items-start gap-2">
      <div className="w-6 h-6 rounded-full bg-gradient-brand flex items-center justify-center shrink-0 mt-0.5">
        <span className="text-2xs text-white font-bold">AI</span>
      </div>
      <p className="text-sm text-surface-700 italic leading-relaxed">
        {TONE_PREVIEWS[tone] || TONE_PREVIEWS['Professional']}
      </p>
    </div>
  )
}
