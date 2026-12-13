import { Link } from 'react-router-dom'
import { ArrowRight, Play, Sparkles, TrendingUp, Zap } from 'lucide-react'
import Button from '@/components/common/Button'

const HERO_STATS = [
  { value: '10x',  label: 'Faster replies' },
  { value: '95%',  label: 'Sentiment accuracy' },
  { value: '3+',   label: 'Platforms unified' },
]

export default function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-gradient-hero pt-16">
      {/* Background grid pattern */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30" aria-hidden="true" />

      {/* Decorative blobs */}
      <div className="absolute top-20 right-10 w-96 h-96 bg-secondary-600/20 rounded-full blur-3xl" aria-hidden="true" />
      <div className="absolute bottom-20 left-10 w-72 h-72 bg-accent-500/15 rounded-full blur-3xl" aria-hidden="true" />

      <div className="container-site relative z-10 py-20 lg:py-28">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">

          {/* Left — copy */}
          <div className="text-center lg:text-left animate-fade-in">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-accent-300 text-sm font-medium mb-6">
              <Sparkles size={14} />
              AI-Powered Social Media Management
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-tight tracking-tight mb-6">
              Turn Every Customer{' '}
              <span className="relative">
                <span className="text-gradient-brand bg-gradient-to-r from-accent-300 to-secondary-300 bg-clip-text text-transparent">
                  Conversation
                </span>
              </span>{' '}
              Into Business Growth.
            </h1>

            {/* Subtext */}
            <p className="text-lg text-primary-200 leading-relaxed mb-8 max-w-xl mx-auto lg:mx-0">
              Manage social media conversations, understand customer feedback, generate intelligent replies,
              and discover opportunities to grow your business — all from one AI-powered platform.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <Link to="/signup">
                <Button
                  variant="gradient"
                  size="lg"
                  rightIcon={<ArrowRight size={18} />}
                  className="bg-white text-primary-700 hover:bg-primary-50 shadow-card-lg font-semibold"
                >
                  Get Started Free
                </Button>
              </Link>
              <a href="#features">
                <Button
                  variant="outline"
                  size="lg"
                  leftIcon={<Play size={16} />}
                  className="border-white/30 text-white hover:bg-white/10 hover:border-white/50"
                >
                  Explore Features
                </Button>
              </a>
            </div>

            {/* Trust note */}
            <p className="mt-5 text-sm text-primary-300">
              No credit card required · Free plan available · Setup in minutes
            </p>

            {/* Stats */}
            <div className="mt-10 grid grid-cols-3 gap-4 max-w-sm mx-auto lg:mx-0">
              {HERO_STATS.map(({ value, label }) => (
                <div key={label} className="text-center lg:text-left">
                  <p className="text-2xl font-bold text-white">{value}</p>
                  <p className="text-xs text-primary-300 mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right — dashboard preview mockup */}
          <div className="relative animate-slide-up hidden lg:block">
            <DashboardMockup />
          </div>
        </div>
      </div>

      {/* Bottom wave */}
      <div className="absolute bottom-0 inset-x-0" aria-hidden="true">
        <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
          <path d="M0 60 L0 30 Q360 0 720 30 Q1080 60 1440 30 L1440 60 Z" fill="#f8fafc" />
        </svg>
      </div>
    </section>
  )
}

/** Inline dashboard preview mockup — illustrative only */
function DashboardMockup() {
  return (
    <div className="relative">
      {/* Outer glow */}
      <div className="absolute -inset-4 bg-primary-500/20 rounded-3xl blur-2xl" aria-hidden="true" />

      {/* Main card */}
      <div className="relative bg-white/95 backdrop-blur rounded-2xl shadow-card-xl overflow-hidden border border-white/50">
        {/* Mock top bar */}
        <div className="flex items-center gap-2 px-4 py-3 bg-surface-50 border-b border-surface-200">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-danger-400" />
            <span className="w-3 h-3 rounded-full bg-warning-400" />
            <span className="w-3 h-3 rounded-full bg-success-500" />
          </div>
          <div className="flex-1 mx-4 h-5 bg-surface-200 rounded-full text-xs flex items-center justify-center text-surface-500 px-3">
            app.engagebusiness.com/dashboard
          </div>
        </div>

        <div className="flex h-72">
          {/* Mock sidebar */}
          <div className="w-40 bg-white border-r border-surface-100 p-3 space-y-1 shrink-0">
            {['Overview', 'Inbox', 'AI Reply', 'Analytics', 'Insights'].map((item, i) => (
              <div
                key={item}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-medium ${
                  i === 0
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-surface-500'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${i === 0 ? 'bg-primary-500' : 'bg-surface-300'}`} />
                {item}
              </div>
            ))}
          </div>

          {/* Mock content */}
          <div className="flex-1 p-4 overflow-hidden">
            {/* Stat cards row */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              {[
                { label: 'Comments',  value: '1,284', color: 'text-primary-600', bg: 'bg-primary-50' },
                { label: 'Positive',  value: '78%',   color: 'text-success-600', bg: 'bg-success-50' },
                { label: 'Pending',   value: '24',    color: 'text-warning-600', bg: 'bg-warning-50' },
              ].map(({ label, value, color, bg }) => (
                <div key={label} className={`${bg} rounded-lg p-2`}>
                  <p className={`text-base font-bold ${color}`}>{value}</p>
                  <p className="text-2xs text-surface-500">{label}</p>
                </div>
              ))}
            </div>

            {/* Mock comment cards */}
            <div className="space-y-2">
              {[
                { name: 'Sarah M.', text: 'Love this product! Fast delivery 🎉', sentiment: 'positive', platform: 'Instagram' },
                { name: 'John D.',  text: 'When will the new size be available?',  sentiment: 'neutral',  platform: 'Facebook' },
                { name: 'Priya K.', text: 'Had an issue with my order...',         sentiment: 'negative', platform: 'YouTube' },
              ].map(({ name, text, sentiment, platform }) => (
                <div key={name} className="flex items-start gap-2 p-2 rounded-lg border border-surface-100 bg-white">
                  <div className="w-6 h-6 rounded-full bg-gradient-brand flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-2xs text-white font-bold">{name[0]}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-2xs font-semibold text-surface-800">{name}</span>
                      <span className={`text-2xs px-1.5 py-0.5 rounded-full font-medium ${
                        sentiment === 'positive' ? 'bg-success-100 text-success-700' :
                        sentiment === 'negative' ? 'bg-danger-100 text-danger-700' :
                        'bg-surface-100 text-surface-600'
                      }`}>{sentiment}</span>
                      <span className="text-2xs text-surface-400">{platform}</span>
                    </div>
                    <p className="text-2xs text-surface-600 truncate">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Floating AI chip */}
      <div className="absolute -right-6 top-16 bg-white rounded-xl shadow-card-lg px-3 py-2 flex items-center gap-2 border border-primary-100 animate-pulse-soft">
        <div className="w-7 h-7 rounded-lg bg-primary-600 flex items-center justify-center">
          <Zap size={14} className="text-white" />
        </div>
        <div>
          <p className="text-2xs font-semibold text-surface-800">AI Reply Ready</p>
          <p className="text-2xs text-surface-400">3 suggestions</p>
        </div>
      </div>

      {/* Floating sentiment chip */}
      <div className="absolute -left-6 bottom-16 bg-white rounded-xl shadow-card-lg px-3 py-2 flex items-center gap-2 border border-success-100 animate-pulse-soft" style={{ animationDelay: '1s' }}>
        <div className="w-7 h-7 rounded-lg bg-success-100 flex items-center justify-center">
          <TrendingUp size={14} className="text-success-600" />
        </div>
        <div>
          <p className="text-2xs font-semibold text-surface-800">Sentiment Up</p>
          <p className="text-2xs text-success-600">+12% this week</p>
        </div>
      </div>
    </div>
  )
}
