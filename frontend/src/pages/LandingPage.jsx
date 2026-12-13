import HeroSection        from '@/components/landing/HeroSection'
import FeaturesSection    from '@/components/landing/FeaturesSection'
import HowItWorksSection  from '@/components/landing/HowItWorksSection'
import IntegrationsSection from '@/components/landing/IntegrationsSection'
import PricingSection     from '@/components/landing/PricingSection'
import AboutSection       from '@/components/landing/AboutSection'
import CtaBanner          from '@/components/landing/CtaBanner'

export default function LandingPage() {
  return (
    <>
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <IntegrationsSection />
      <PricingSection />
      <AboutSection />
      <CtaBanner />
    </>
  )
}
