export default function PrivacyPage() {
  return (
    <div className="pt-24 pb-20 container-site max-w-3xl">
      <h1 className="text-3xl font-bold text-surface-900 mb-3">Privacy Policy</h1>
      <p className="text-sm text-surface-400 mb-8">Last updated: placeholder — not legally effective</p>

      <div className="prose prose-slate max-w-none space-y-6 text-surface-600">
        <div className="alert alert-warning">
          <p className="text-sm font-medium">
            This is a placeholder Privacy Policy for development purposes only. It is not legally effective.
            A proper Privacy Policy will be drafted by qualified legal counsel before public launch.
          </p>
        </div>

        <section>
          <h2 className="text-xl font-semibold text-surface-800 mb-2">1. Information We Collect</h2>
          <p>EngageBusiness collects information necessary to provide the social media management service, including account registration details, connected social account metadata, and customer comment data retrieved through official platform APIs.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-surface-800 mb-2">2. How We Use Information</h2>
          <p>Information is used to provide the core service: retrieving and displaying social media comments, generating AI reply suggestions, and producing business analytics. We do not sell personal data to third parties.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-surface-800 mb-2">3. Social Media Platform Data</h2>
          <p>Comment data retrieved from Instagram, Facebook, and YouTube is accessed through official APIs under the respective platform's terms of service. We store only the minimum data necessary to provide the service.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-surface-800 mb-2">4. Data Security</h2>
          <p>We implement industry-standard security measures including encrypted storage of OAuth tokens, HTTPS-only communication, and row-level database security. No system is completely secure — we notify users of any confirmed data breaches.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-surface-800 mb-2">5. Contact</h2>
          <p>For privacy-related questions, contact us at: hello@engagebusiness.app</p>
        </section>
      </div>
    </div>
  )
}
