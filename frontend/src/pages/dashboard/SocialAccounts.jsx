import { useState } from 'react'
import {
  Link2, RefreshCw, ExternalLink, Trash2, AlertTriangle,
  CheckCircle2, XCircle, Clock, Info, Zap, ShieldCheck,
  FlaskConical
} from 'lucide-react'
import { clsx } from 'clsx'
import Button from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import Alert from '@/components/common/Alert'
import Modal from '@/components/common/Modal'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { useSocialAccounts } from '@/context/SocialAccountsContext'

// ── Platform config ───────────────────────────────────────────────────────────
const PLATFORMS = {
  instagram: {
    label:    'Instagram',
    gradient: 'from-pink-500 via-red-500 to-purple-600',
    textColor:'text-pink-700',
    bgColor:  'bg-pink-50',
    border:   'border-pink-200',
    provider: 'meta',
    capabilities: [
      'Post & reel comment retrieval',
      'AI reply suggestions',
      'Sentiment analysis',
      'Comment publishing',
    ],
    requirement: 'Requires Instagram Professional account + linked Facebook Page',
  },
  facebook: {
    label:    'Facebook',
    gradient: 'from-blue-500 to-blue-700',
    textColor:'text-blue-700',
    bgColor:  'bg-blue-50',
    border:   'border-blue-200',
    provider: 'meta',
    capabilities: [
      'Facebook Page comment retrieval',
      'AI reply suggestions',
      'Sentiment analysis',
      'Comment publishing',
    ],
    requirement: 'Requires Facebook Page (not personal profile)',
  },
  youtube: {
    label:    'YouTube',
    gradient: 'from-red-500 to-red-700',
    textColor:'text-red-700',
    bgColor:  'bg-red-50',
    border:   'border-red-200',
    provider: 'google',
    capabilities: [
      'Video comment retrieval',
      'AI reply suggestions',
      'Sentiment analysis',
      'Comment publishing via API',
    ],
    requirement: 'Requires Google account with YouTube channel',
  },
}

export default function SocialAccounts() {
  const {
    accounts, status, loading, error, connecting, disconnecting,
    isDemoMode, connectMeta, connectGoogle, disconnect, refresh, clearError,
  } = useSocialAccounts()

  const [confirmDisconnect, setConfirmDisconnect] = useState(null) // account id
  const [setupModal,        setSetupModal]        = useState(null) // platform key

  async function handleDisconnect() {
    if (!confirmDisconnect) return
    await disconnect(confirmDisconnect)
    setConfirmDisconnect(null)
  }

  function handleConnect(platform) {
    const cfg = PLATFORMS[platform]
    if (!cfg) return
    if (cfg.provider === 'meta')   connectMeta()
    if (cfg.provider === 'google') connectGoogle()
  }

  const accountToDisconnect = accounts.find(a => a.id === confirmDisconnect)
  const setupPlatform = setupModal ? PLATFORMS[setupModal] : null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="page-title">Social Accounts</h2>
          <p className="page-subtitle">
            Connect your Instagram, Facebook, and YouTube accounts to start managing comments.
          </p>
        </div>
        <Button
          variant="outline" size="sm"
          leftIcon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          onClick={refresh}
          loading={loading}
        >
          Refresh
        </Button>
      </div>

      {/* Demo mode banner */}
      {isDemoMode && (
        <div className="flex items-start gap-3 p-4 bg-warning-50 border border-warning-200 rounded-xl">
          <FlaskConical size={18} className="text-warning-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-warning-800">Demo Mode — Sample Accounts</p>
            <p className="text-sm text-warning-700 mt-0.5">
              These are sample connected accounts for demonstration purposes.
              Set <code className="text-xs bg-warning-100 px-1 rounded">VITE_DEMO_MODE=false</code> and
              configure OAuth credentials in <code className="text-xs bg-warning-100 px-1 rounded">backend/.env</code> to connect real accounts.
            </p>
          </div>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <Alert type="error" message={error} dismissible onDismiss={clearError} />
      )}

      {/* Loading state */}
      {loading && !accounts.length && (
        <div className="flex items-center justify-center py-16">
          <LoadingSpinner size={32} className="text-primary-500" />
        </div>
      )}

      {/* Platform cards grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {Object.entries(PLATFORMS).map(([key, cfg]) => {
          const platformStatus  = status?.[key]
          const isConnected     = platformStatus?.connected || false
          const isExpired       = platformStatus?.expired   || false
          const credentialsSet  = platformStatus?.credentials_set || isDemoMode
          const connectedAccount= platformStatus?.account   || null
          const isConnecting    = connecting === cfg.provider
          const isDisconnecting = connectedAccount && disconnecting === connectedAccount.id

          return (
            <PlatformCard
              key={key}
              config={cfg}
              isConnected={isConnected}
              isExpired={isExpired}
              credentialsSet={credentialsSet}
              connectedAccount={connectedAccount}
              isConnecting={isConnecting}
              isDisconnecting={isDisconnecting}
              isDemoMode={isDemoMode}
              onConnect={() => handleConnect(key)}
              onDisconnect={() => setConfirmDisconnect(connectedAccount?.id)}
              onSetup={() => setSetupModal(key)}
            />
          )
        })}
      </div>

      {/* Security info */}
      <Card padding="md">
        <div className="flex items-start gap-3">
          <ShieldCheck size={18} className="text-primary-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-surface-800 mb-1">Your data is secure</p>
            <p className="text-sm text-surface-500 leading-relaxed">
              All social accounts are connected through official OAuth flows — your passwords are never shared with EngageBusiness.
              Access tokens are encrypted at rest using AES-256 and never exposed in API responses or browser storage.
              You can disconnect any account at any time.
            </p>
          </div>
        </div>
      </Card>

      {/* Setup instructions modal */}
      <Modal
        open={!!setupModal}
        onClose={() => setSetupModal(null)}
        title={setupPlatform ? `Set up ${setupPlatform.label}` : ''}
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setSetupModal(null)}>Close</Button>
            <Button
              variant="primary" size="sm"
              leftIcon={<ExternalLink size={14} />}
              as="a" href="#" target="_blank"
            >
              View Setup Guide
            </Button>
          </div>
        }
      >
        {setupPlatform && (
          <div className="space-y-4">
            <div className={`p-4 rounded-xl ${setupPlatform.bgColor} border ${setupPlatform.border}`}>
              <div className="flex items-center gap-2 mb-2">
                <Info size={15} className={setupPlatform.textColor} />
                <span className={`text-sm font-semibold ${setupPlatform.textColor}`}>
                  Before you can connect
                </span>
              </div>
              <p className="text-sm text-surface-700">{setupPlatform.requirement}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-surface-500 uppercase tracking-wide mb-2">
                Required in <code>backend/.env</code>
              </p>
              {setupModal !== 'youtube' ? (
                <pre className="text-xs bg-surface-900 text-accent-300 p-3 rounded-lg leading-relaxed overflow-x-auto">
{`META_APP_ID=your_meta_app_id
META_APP_SECRET=your_meta_app_secret
META_REDIRECT_URI=http://localhost:8000/api/v1/oauth/meta/callback`}
                </pre>
              ) : (
                <pre className="text-xs bg-surface-900 text-accent-300 p-3 rounded-lg leading-relaxed overflow-x-auto">
{`GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:8000/api/v1/oauth/google/callback`}
                </pre>
              )}
            </div>

            <Alert
              type="info"
              message="After adding credentials, restart the backend server for them to take effect."
            />
          </div>
        )}
      </Modal>

      {/* Disconnect confirmation modal */}
      <Modal
        open={!!confirmDisconnect}
        onClose={() => setConfirmDisconnect(null)}
        title="Disconnect account?"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setConfirmDisconnect(null)}>
              Cancel
            </Button>
            <Button
              variant="danger" size="sm"
              loading={!!disconnecting}
              onClick={handleDisconnect}
            >
              Disconnect
            </Button>
          </div>
        }
      >
        <p className="text-sm text-surface-600">
          This will disconnect{' '}
          <strong className="text-surface-800">
            {accountToDisconnect?.account_name || 'this account'}
          </strong>{' '}
          from EngageBusiness. Your existing comment history will be preserved, but new comments
          will no longer be synced.
        </p>
        <p className="text-sm text-surface-500 mt-2">
          You can reconnect the account at any time.
        </p>
      </Modal>
    </div>
  )
}

// ── Platform Card Component ───────────────────────────────────────────────────
function PlatformCard({
  config, isConnected, isExpired, credentialsSet,
  connectedAccount, isConnecting, isDisconnecting, isDemoMode,
  onConnect, onDisconnect, onSetup,
}) {
  return (
    <div className={clsx(
      'card p-5 flex flex-col gap-4 transition-shadow duration-200',
      isConnected && 'ring-2 ring-success-200'
    )}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className={clsx(
            'w-11 h-11 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0 shadow-sm',
            config.gradient
          )}>
            <span className="text-white font-bold text-lg">{config.label[0]}</span>
          </div>
          <div>
            <h3 className="font-semibold text-surface-900">{config.label}</h3>
            {/* Connection status badge */}
            {isConnected && !isExpired && (
              <span className="inline-flex items-center gap-1 text-xs text-success-700 font-medium">
                <CheckCircle2 size={11} /> Connected
                {isDemoMode && <span className="text-warning-600 ml-1">(demo)</span>}
              </span>
            )}
            {isExpired && (
              <span className="inline-flex items-center gap-1 text-xs text-warning-700 font-medium">
                <Clock size={11} /> Needs reconnection
              </span>
            )}
            {!isConnected && !isExpired && (
              <span className="inline-flex items-center gap-1 text-xs text-surface-400 font-medium">
                <XCircle size={11} /> Not connected
              </span>
            )}
          </div>
        </div>

        {/* Disconnect button (connected accounts only) */}
        {isConnected && !isDemoMode && (
          <button
            onClick={onDisconnect}
            disabled={isDisconnecting}
            className="p-1.5 text-surface-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-all shrink-0"
            title="Disconnect account"
          >
            {isDisconnecting
              ? <LoadingSpinner size={14} className="text-danger-500" />
              : <Trash2 size={14} />
            }
          </button>
        )}
      </div>

      {/* Connected account info */}
      {isConnected && connectedAccount && (
        <div className={clsx('rounded-lg p-3 text-sm', config.bgColor)}>
          <p className="font-semibold text-surface-800 truncate">
            {connectedAccount.account_name || 'Connected'}
          </p>
          {connectedAccount.account_username && (
            <p className="text-surface-500 text-xs mt-0.5">{connectedAccount.account_username}</p>
          )}
        </div>
      )}

      {/* Capabilities list */}
      <ul className="space-y-1.5 flex-1">
        {config.capabilities.map(cap => (
          <li key={cap} className="flex items-center gap-2 text-xs text-surface-600">
            <span className={clsx(
              'w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0',
              isConnected ? 'bg-success-100' : 'bg-surface-100'
            )}>
              <span className={clsx(
                'w-1.5 h-1.5 rounded-full',
                isConnected ? 'bg-success-500' : 'bg-surface-300'
              )} />
            </span>
            {cap}
          </li>
        ))}
      </ul>

      {/* Credentials warning */}
      {!credentialsSet && !isConnected && (
        <div className="flex items-start gap-2 text-xs text-warning-700">
          <AlertTriangle size={13} className="shrink-0 mt-0.5" />
          <span>OAuth credentials not configured</span>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2 mt-auto pt-1">
        {isConnected && !isExpired ? (
          <Button
            variant="outline" size="sm" fullWidth
            leftIcon={<Zap size={13} />}
            onClick={onConnect}
            loading={isConnecting}
            disabled={isDemoMode}
          >
            {isConnecting ? 'Reconnecting…' : 'Reconnect'}
          </Button>
        ) : (
          <Button
            variant="primary" size="sm" fullWidth
            leftIcon={credentialsSet ? <Link2 size={13} /> : <Info size={13} />}
            onClick={credentialsSet ? onConnect : onSetup}
            loading={isConnecting}
          >
            {isConnecting
              ? 'Connecting…'
              : credentialsSet
              ? 'Connect Account'
              : 'Setup Required'}
          </Button>
        )}

        {!credentialsSet && (
          <Button
            variant="ghost" size="sm"
            leftIcon={<ExternalLink size={12} />}
            onClick={onSetup}
            title="View setup instructions"
          >
            Setup
          </Button>
        )}
      </div>
    </div>
  )
}
