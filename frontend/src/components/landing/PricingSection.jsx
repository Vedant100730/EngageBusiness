import { Check } from 'lucide-react'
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
            Free early access
          </h2>
          <p className="text-lg text-surface-500">
            Create a free account and explore EngageBusiness. Paid plans and billing are not available yet.
          </p>
        </div>

        {/* Pricing cards */}
        <div className="max-w-md mx-auto">
          {PRICING_TIERS.map(({ name, price, period, description, features, cta }) => (
            <div key={name} className="card p-6 lg:p-8 flex flex-col">
              <div className="mb-6">
                <h3 className="text-lg font-bold mb-1 text-surface-900">{name}</h3>
                <p className="text-sm mb-4 text-surface-500">{description}</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-surface-900">
                    {price}
                  </span>
                  {period && (
                    <span className="text-sm text-surface-500">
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
                      className="mt-0.5 shrink-0 text-success-500"
                    />
                    <span className="text-surface-700">
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>

              <Link to="/signup">
                <Button
                  variant="primary"
                  size="md"
                  fullWidth
                  className="font-semibold"
                >
                  {cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>

        {/* Enterprise note */}
        <p className="text-center text-sm text-surface-500 mt-8">
          We’ll announce paid plans when subscriptions are ready.
        </p>
      </div>
    </section>
  )
}
