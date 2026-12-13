export default function TermsPage() {
  return (
    <div className="pt-24 pb-20 container-site max-w-3xl">
      <h1 className="text-3xl font-bold text-surface-900 mb-3">Terms of Service</h1>
      <p className="text-sm text-surface-400 mb-8">Last updated: placeholder — not legally effective</p>

      <div className="space-y-6 text-surface-600">
        <div className="alert alert-warning">
          <p className="text-sm font-medium">
            This is a placeholder Terms of Service for development purposes only. It is not legally effective.
            Proper Terms of Service will be drafted by qualified legal counsel before public launch.
          </p>
        </div>

        <section>
          <h2 className="text-xl font-semibold text-surface-800 mb-2">1. Service Description</h2>
          <p>EngageBusiness is a SaaS platform that provides social media comment management, AI-powered reply suggestions, and business analytics. The service connects to your social media accounts through official OAuth authentication.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-surface-800 mb-2">2. Account Responsibilities</h2>
          <p>You are responsible for maintaining the security of your account credentials and ensuring that all activity under your account complies with applicable platform terms of service (Meta, Google, etc.).</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-surface-800 mb-2">3. AI-Generated Content</h2>
          <p>AI-generated reply suggestions are provided as drafts only. You are responsible for reviewing, editing, and approving all content before it is published to your social media accounts. EngageBusiness does not automatically publish any content without explicit user approval.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-surface-800 mb-2">4. Acceptable Use</h2>
          <p>You agree not to use EngageBusiness for spamming, harassment, or any activity that violates the terms of service of connected social media platforms.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-surface-800 mb-2">5. Contact</h2>
          <p>For questions about these terms: hello@engagebusiness.app</p>
        </section>
      </div>
    </div>
  )
}
