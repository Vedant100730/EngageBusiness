import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'
import Button from '@/components/common/Button'

export default function CtaBanner() {
  return (
    <section className="section bg-gradient-hero relative overflow-hidden">
      {/* Background pattern */}
      <div className="absolute inset-0 bg-grid-pattern opacity-20" aria-hidden="true" />
      <div className="absolute top-0 right-0 w-72 h-72 bg-secondary-500/20 rounded-full blur-3xl" aria-hidden="true" />
      <div className="absolute bottom-0 left-0 w-56 h-56 bg-accent-500/15 rounded-full blur-3xl" aria-hidden="true" />

      <div className="container-site relative z-10 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-accent-300 text-sm font-medium mb-6">
            <Sparkles size={14} />
            Start managing smarter today
          </div>

          <h2 className="text-3xl lg:text-5xl font-extrabold text-white mb-5 leading-tight">
            Ready to turn conversations into growth?
          </h2>

          <p className="text-lg text-primary-200 mb-8 leading-relaxed">
            Join businesses already using EngageBusiness to manage their social media smarter.
            Get started for free — no credit card required.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/signup">
              <Button
                size="lg"
                className="bg-white text-primary-700 hover:bg-primary-50 font-semibold shadow-card-lg"
                rightIcon={<ArrowRight size={18} />}
              >
                Get Started Free
              </Button>
            </Link>
            <a href="#features">
              <Button
                variant="outline"
                size="lg"
                className="border-white/30 text-white hover:bg-white/10"
              >
                Learn More
              </Button>
            </a>
          </div>

          <p className="mt-5 text-sm text-primary-300">
            Free plan available · No credit card required · Cancel anytime
          </p>
        </div>
      </div>
    </section>
  )
}
