import { Check, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '@/components/common/Button'
import { PRICING_TIERS } from '@/utils/constants'

export default function PricingSection() {
  return (
    <section id="pricing" className="section bg-white">
      <div className="container-site">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-block text-sm font-semibold text-primary-600 tracking-wide uppercase mb-3">
            Pricing
          </span>
          <h2 className="text-3xl lg:text-4xl font-bold text-surface-900 mb-4">
            Simple, transparent pricing
          </h2>
          <p className="text-lg text-surface-500">
            Start free and scale as your business grows. No hidden fees, no surprises.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 bg-warning-50 border border-warning-200 rounded-full text-xs text-warning-700 font-medium">
            <Zap size={12} />
            Pricing is indicative — payment processing not yet active
          </div>
        </div>

        {/* Pricing cards */}
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {PRICING_TIERS.map(({ name, price, period, description, features, cta, highlighted }) => (
            <div
              key={name}
              className={
                highlighted
                  ? 'relative bg-primary-600 rounded-2xl shadow-card-xl p-6 lg:p-8 flex flex-col ring-2 ring-primary-500 ring-offset-2'
                  : 'card p-6 lg:p-8 flex flex-col'
              }
            >
              {highlighted && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="bg-secondary-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="mb-6">
                <h3 className={`text-lg font-bold mb-1 ${highlighted ? 'text-white' : 'text-surface-900'}`}>
                  {name}
                </h3>
                <p className={`text-sm mb-4 ${highlighted ? 'text-primary-200' : 'text-surface-500'}`}>
                  {description}
                </p>
                <div className="flex items-baseline gap-1">
                  <span className={`text-4xl font-extrabold ${highlighted ? 'text-white' : 'text-surface-900'}`}>
                    {price}
                  </span>
                  {period && (
                    <span className={`text-sm ${highlighted ? 'text-primary-200' : 'text-surface-500'}`}>
                      {period}
                    </span>
                  )}
                </div>
              </div>

              <ul className="space-y-2.5 mb-8 flex-1">
                {features.map(feature => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm">
                    <Check
                      size={16}
                      className={`mt-0.5 shrink-0 ${highlighted ? 'text-accent-300' : 'text-success-500'}`}
                    />
                    <span className={highlighted ? 'text-primary-100' : 'text-surface-700'}>
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>

              <Link to="/signup">
                <Button
                  variant={highlighted ? 'outline' : 'primary'}
                  size="md"
                  fullWidth
                  className={
                    highlighted
                      ? 'border-white/40 text-white hover:bg-white/10 font-semibold'
                      : ''
                  }
                >
                  {cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>

        {/* Enterprise note */}
        <p className="text-center text-sm text-surface-400 mt-8">
          Need a custom plan for your agency?{' '}
          <a href="mailto:hello@engagebusiness.app" className="text-primary-600 font-medium hover:underline">
            Contact us
          </a>
        </p>
      </div>
    </section>
  )
}
