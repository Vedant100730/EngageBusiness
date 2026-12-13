import { useState } from 'react'
import { User, Lock, Bell, Bot, Shield, Trash2, ChevronRight } from 'lucide-react'
import { clsx } from 'clsx'
import { Card } from '@/components/common/Card'
import Button from '@/components/common/Button'
import Input from '@/components/common/Input'
import Alert from '@/components/common/Alert'
import { useAuth } from '@/context/AuthContext'
import { COMMUNICATION_TONES, REPLY_STYLES } from '@/utils/constants'

const SETTING_SECTIONS = [
  { key: 'profile',       label: 'Account Profile',      Icon: User },
  { key: 'password',      label: 'Password & Security',  Icon: Lock },
  { key: 'notifications', label: 'Notifications',        Icon: Bell },
  { key: 'ai',            label: 'AI Preferences',       Icon: Bot },
  { key: 'privacy',       label: 'Privacy & Data',       Icon: Shield },
  { key: 'danger',        label: 'Danger Zone',          Icon: Trash2 },
]

export default function Settings() {
  const [activeSection, setActiveSection] = useState('profile')
  const { user } = useAuth()

  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <h2 className="page-title">Settings</h2>
        <p className="page-subtitle">Manage your account, preferences, and security.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Nav sidebar */}
        <nav className="lg:w-52 shrink-0">
          <Card padding="sm">
            <ul className="space-y-0.5">
              {SETTING_SECTIONS.map(({ key, label, Icon }) => (
                <li key={key}>
                  <button
                    onClick={() => setActiveSection(key)}
                    className={clsx(
                      'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left',
                      activeSection === key
                        ? key === 'danger'
                          ? 'bg-danger-50 text-danger-700'
                          : 'bg-primary-50 text-primary-700'
                        : 'text-surface-600 hover:bg-surface-50 hover:text-surface-900'
                    )}
                  >
                    <Icon size={15} className="shrink-0" />
                    {label}
                    <ChevronRight size={13} className="ml-auto opacity-40" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </nav>

        {/* Content panel */}
        <div className="flex-1 min-w-0">
          {activeSection === 'profile'       && <ProfileSection user={user} />}
          {activeSection === 'password'      && <PasswordSection />}
          {activeSection === 'notifications' && <NotificationsSection />}
          {activeSection === 'ai'            && <AIPreferencesSection />}
          {activeSection === 'privacy'       && <PrivacySection />}
          {activeSection === 'danger'        && <DangerSection />}
        </div>
      </div>
    </div>
  )
}

// ── Section components ────────────────────────────────────────────────────────

function ProfileSection({ user }) {
  const [form, setForm]   = useState({
    fullName: user?.user_metadata?.full_name || '',
    email:    user?.email || '',
  })
  const [saved, setSaved] = useState(false)

  async function handleSave(e) {
    e.preventDefault()
    await new Promise(r => setTimeout(r, 600))
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <Card padding="lg" className="space-y-5">
      <h3 className="text-base font-semibold text-surface-900">Account Profile</h3>
      {saved && <Alert type="success" message="Profile updated successfully!" />}
      <form onSubmit={handleSave} className="space-y-4">
        <Input label="Full name" value={form.fullName}
          onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
        <Input label="Email address" type="email" value={form.email}
          onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
          hint="Changing your email requires re-verification. (Phase 2)" />
        <Button type="submit" variant="primary" size="sm">Save Changes</Button>
      </form>
    </Card>
  )
}

function PasswordSection() {
  const [saved, setSaved] = useState(false)
  async function handleSave(e) {
    e.preventDefault()
    await new Promise(r => setTimeout(r, 600))
    setSaved(true); setTimeout(() => setSaved(false), 3000)
  }
  return (
    <Card padding="lg" className="space-y-5">
      <h3 className="text-base font-semibold text-surface-900">Password & Security</h3>
      {saved && <Alert type="success" message="Password updated." />}
      <form onSubmit={handleSave} className="space-y-4 max-w-sm">
        <Input label="Current password" type="password" placeholder="••••••••" />
        <Input label="New password" type="password" placeholder="••••••••" />
        <Input label="Confirm new password" type="password" placeholder="••••••••" />
        <Button type="submit" variant="primary" size="sm">Update Password</Button>
      </form>
      <Alert type="info" message="Password management will use Supabase Auth in Phase 2." />
    </Card>
  )
}

function NotificationsSection() {
  const [prefs, setPrefs] = useState({
    newComments:        true,
    negativeComments:   true,
    pendingReplies:     false,
    accountExpiry:      true,
    weeklyDigest:       false,
  })
  const toggle = (key) => setPrefs(p => ({ ...p, [key]: !p[key] }))

  const items = [
    { key: 'newComments',      label: 'New comments retrieved',          desc: 'When new comments are synced to your inbox' },
    { key: 'negativeComments', label: 'High-priority negative feedback', desc: 'When a comment is classified as high-priority negative' },
    { key: 'pendingReplies',   label: 'Pending reply reminders',         desc: 'Daily reminder when you have unanswered comments' },
    { key: 'accountExpiry',    label: 'Account connection alerts',       desc: 'When a social account needs to be reconnected' },
    { key: 'weeklyDigest',     label: 'Weekly insights digest',          desc: 'A weekly summary of your top metrics' },
  ]

  return (
    <Card padding="lg" className="space-y-5">
      <h3 className="text-base font-semibold text-surface-900">Notification Preferences</h3>
      <div className="space-y-4">
        {items.map(({ key, label, desc }) => (
          <div key={key} className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-surface-800">{label}</p>
              <p className="text-xs text-surface-400 mt-0.5">{desc}</p>
            </div>
            <button
              role="switch"
              aria-checked={prefs[key]}
              onClick={() => toggle(key)}
              className={clsx(
                'relative shrink-0 w-10 h-5 rounded-full transition-colors duration-200',
                prefs[key] ? 'bg-primary-600' : 'bg-surface-200'
              )}
            >
              <span className={clsx(
                'absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200',
                prefs[key] ? 'translate-x-5' : 'translate-x-0.5'
              )} />
            </button>
          </div>
        ))}
      </div>
    </Card>
  )
}

function AIPreferencesSection() {
  const [prefs, setPrefs] = useState({ tone: 'Professional', style: 'Professional', autoSuggest: true })
  return (
    <Card padding="lg" className="space-y-5">
      <h3 className="text-base font-semibold text-surface-900">AI Reply Preferences</h3>
      <div className="space-y-4 max-w-sm">
        <div>
          <label className="input-label">Default Communication Tone</label>
          <select className="input-base" value={prefs.tone}
            onChange={e => setPrefs(p => ({ ...p, tone: e.target.value }))}>
            {COMMUNICATION_TONES.map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="input-label">Default Reply Style</label>
          <select className="input-base" value={prefs.style}
            onChange={e => setPrefs(p => ({ ...p, style: e.target.value }))}>
            {REPLY_STYLES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <Button variant="primary" size="sm">Save AI Preferences</Button>
    </Card>
  )
}

function PrivacySection() {
  return (
    <Card padding="lg" className="space-y-4">
      <h3 className="text-base font-semibold text-surface-900">Privacy & Data</h3>
      <p className="text-sm text-surface-500">
        You can request an export of your data or request deletion of your account and all associated data.
        These features will be fully implemented in Phase 11.
      </p>
      <div className="space-y-2">
        <Button variant="outline" size="sm">Request Data Export</Button>
      </div>
    </Card>
  )
}

function DangerSection() {
  const [confirm, setConfirm] = useState('')
  return (
    <Card padding="lg" className="space-y-5 border-danger-200">
      <h3 className="text-base font-semibold text-danger-700">Danger Zone</h3>
      <Alert type="error" title="Irreversible actions"
        message="Deleting your account permanently removes all your data, connected accounts, comments, and AI history. This cannot be undone." />
      <div className="space-y-3">
        <p className="text-sm text-surface-600">Type <strong>DELETE</strong> to confirm:</p>
        <input type="text" className="input-base max-w-xs" placeholder="DELETE"
          value={confirm} onChange={e => setConfirm(e.target.value)} />
        <Button variant="danger" size="sm" disabled={confirm !== 'DELETE'}>
          Delete My Account
        </Button>
      </div>
    </Card>
  )
}
