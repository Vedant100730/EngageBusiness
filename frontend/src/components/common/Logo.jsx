/**
 * EngageBusiness Logo
 * Props:
 *   size    — 'xs' | 'sm' | 'md' | 'lg' | 'xl'  (default 'md')
 *   variant — 'full' | 'icon' | 'wordmark'        (default 'full')
 *   dark    — true for light-on-dark contexts     (default false)
 */
export default function Logo({ size = 'md', variant = 'full', dark = false }) {
  const sizeMap = {
    xs: { icon: 24, text: 'text-sm',  gap: 'gap-1.5' },
    sm: { icon: 28, text: 'text-base', gap: 'gap-2' },
    md: { icon: 32, text: 'text-lg',  gap: 'gap-2.5' },
    lg: { icon: 40, text: 'text-xl',  gap: 'gap-3' },
    xl: { icon: 48, text: 'text-2xl', gap: 'gap-3' },
  }

  const { icon: iconSize, text: textSize, gap } = sizeMap[size] || sizeMap.md

  const LogoIcon = () => (
    <svg
      width={iconSize}
      height={iconSize}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Background rounded square */}
      <rect width="40" height="40" rx="10" fill="url(#logoGrad)" />

      {/* Central hub circle */}
      <circle cx="20" cy="16" r="5" fill="white" fillOpacity="0.95" />

      {/* Three connection nodes */}
      <circle cx="10" cy="28" r="3" fill="white" fillOpacity="0.7" />
      <circle cx="20" cy="30" r="3" fill="white" fillOpacity="0.85" />
      <circle cx="30" cy="28" r="3" fill="white" fillOpacity="0.7" />

      {/* Connecting lines */}
      <path
        d="M14.5 20.5 L10.8 25.2"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />
      <path
        d="M20 21 L20 27"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
      <path
        d="M25.5 20.5 L29.2 25.2"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />

      {/* AI spark dot */}
      <circle cx="26" cy="11" r="2.5" fill="#67e8f9" fillOpacity="0.9" />

      <defs>
        <linearGradient id="logoGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
    </svg>
  )

  if (variant === 'icon') {
    return <LogoIcon />
  }

  const wordmarkColor = dark ? 'text-white' : 'text-surface-900'
  const subColor = dark ? 'text-primary-300' : 'text-primary-600'

  if (variant === 'wordmark') {
    return (
      <span className={`font-bold ${textSize} ${wordmarkColor} tracking-tight`}>
        Engage<span className={subColor}>Business</span>
      </span>
    )
  }

  // 'full' — icon + wordmark
  return (
    <div className={`flex items-center ${gap}`}>
      <LogoIcon />
      <span className={`font-bold ${textSize} ${wordmarkColor} tracking-tight`}>
        Engage<span className={subColor}>Business</span>
      </span>
    </div>
  )
}
