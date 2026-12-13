import { Link } from 'react-router-dom'
import { Home, ArrowLeft } from 'lucide-react'
import Button from '@/components/common/Button'
import Logo from '@/components/common/Logo'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-surface-50 flex flex-col items-center justify-center px-4 text-center">
      <div className="mb-8">
        <Logo size="md" />
      </div>

      <div className="mb-8">
        <p className="text-8xl font-black text-primary-100 select-none">404</p>
        <h1 className="text-2xl font-bold text-surface-900 -mt-4 mb-2">Page not found</h1>
        <p className="text-surface-500 max-w-sm">
          This page doesn't exist or may have been moved. Let's get you back on track.
        </p>
      </div>

      <div className="flex gap-3">
        <Link to="/">
          <Button variant="primary" size="md" leftIcon={<Home size={16} />}>
            Go Home
          </Button>
        </Link>
        <Button variant="outline" size="md" leftIcon={<ArrowLeft size={16} />}
          onClick={() => window.history.back()}>
          Go Back
        </Button>
      </div>
    </div>
  )
}
