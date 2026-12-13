import { useCallback, useEffect, useState } from 'react'
import {
  MessageSquare, MessageCircle, CheckCircle2, Clock,
  ThumbsUp, ThumbsDown, Link2, TrendingUp,
  RefreshCw, ArrowRight
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { StatCard } from '@/components/common/Card'
import Button from '@/components/common/Button'
import Badge from '@/components/common/Badge'
import EmptyState from '@/components/common/EmptyState'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { IS_DEMO_MODE } from '@/utils/constants'
import { useSocialAccounts } from '@/context/SocialAccountsContext'
import { useComments } from '@/context/CommentsContext'
import { analyticsApi } from '@/services/api'

function LiveOverview() {
  const { accounts, status: accountStatus, loading: accountsLoading, error: accountsError, refresh: refreshAccounts } = useSocialAccounts()
  const { comments, loading: commentsLoading, error: commentsError, refresh: refreshComments } = useComments()
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadAnalytics = useCallback(async () => {
    const to = new Date()
    const from = new Date(to)
    from.setDate(from.getDate() - 6)
    const date = value => `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
    const { data } = await analyticsApi.dashboard(date(from), date(to))
    setAnalytics(data)
  }, [])

  useEffect(() => {
    let active = true
    loadAnalytics()
      .catch(err => { if (active) setError(err?.message || 'Could not load overview metrics.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [loadAnalytics])

  async function handleRefresh() {
    setRefreshing(true)
    setError('')
    const results = await Promise.allSettled([loadAnalytics(), refreshAccounts(), refreshComments()])
    const failed = results.find(result => result.status === 'rejected')
    if (failed) setError(failed.reason?.message || 'Some overview data could not be refreshed.')
    setRefreshing(false)
  }

  const connectedAccounts = accounts.filter(account => account.status === 'active')
  if (accountsLoading || (!accountStatus && !accountsError && (loading || accounts.length === 0))) {
    return <div className="flex min-h-[50vh] items-center justify-center"><LoadingSpinner size={32} className="text-primary-500" /></div>
  }
  if (accountsError && !accountStatus) {
    return <div className="mx-auto mt-12 max-w-lg rounded-xl border border-danger-200 bg-danger-50 p-5 text-center"><p className="text-sm text-danger-700">Could not verify connected accounts: {accountsError}</p><Button variant="outline" size="sm" className="mt-3" onClick={refreshAccounts}>Retry</Button></div>
  }
  if (!connectedAccounts.length && !accountsLoading) {
    return <EmptyState
      icon={Link2}
      title="Connect your social accounts to get started"
      desc="Once you connect your Instagram, Facebook, or YouTube accounts, your overview dashboard will populate with real data."
      action={{ label: 'Connect an Account', href: '/dashboard/social-accounts' }}
    />
  }

  const summary = analytics?.summary || {}
  const daily = analytics?.sentiment_trend || []
  const platforms = analytics?.platform_breakdown || []
  const sentiments = [
    { name: 'Positive', value: summary.positive || 0, color: '#22c55e' },
    { name: 'Neutral', value: summary.neutral || 0, color: '#94a3b8' },
    { name: 'Negative', value: summary.negative || 0, color: '#ef4444' },
    { name: 'Mixed', value: summary.mixed || 0, color: '#f59e0b' },
  ].filter(item => item.value > 0)
  const statItems = [
    { label: 'Comments (7 days)', value: summary.total_comments ?? 0, icon: MessageSquare, iconColor: 'text-primary-600', iconBg: 'bg-primary-50' },
    { label: 'Analysed', value: summary.analysed_comments ?? 0, icon: MessageCircle, iconColor: 'text-accent-600', iconBg: 'bg-accent-50' },
    { label: 'Published replies', value: summary.published_replies ?? 0, icon: CheckCircle2, iconColor: 'text-success-600', iconBg: 'bg-success-50' },
    { label: 'Connected accounts', value: connectedAccounts.length, icon: Link2, iconColor: 'text-secondary-600', iconBg: 'bg-secondary-50' },
  ]
  const recentComments = comments.slice(0, 5)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="page-title">Overview</h2>
          <p className="page-subtitle">A live snapshot of activity across your connected social accounts.</p>
        </div>
        <Button variant="outline" size="sm" leftIcon={<RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />} onClick={handleRefresh} loading={refreshing}>
          Refresh
        </Button>
      </div>

      {(error || accountsError || commentsError) && <div role="alert" className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700">{error || accountsError || commentsError}</div>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statItems.map(item => <StatCard key={item.label} {...item} />)}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12"><LoadingSpinner size={28} className="text-primary-500" /></div>
      ) : (summary.total_comments || 0) === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600"><MessageSquare size={24} /></div>
          <h3 className="text-lg font-semibold text-surface-900">Your accounts are connected</h3>
          <p className="mt-1 max-w-md text-sm text-surface-500">No comments were found in the last 7 days. Sync your accounts or check back when new comments arrive.</p>
          <Link to="/dashboard/social-accounts" className="mt-4"><Button variant="outline" size="sm">View connected accounts</Button></Link>
        </div>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <div className="mb-5">
                <h3 className="text-base font-semibold text-surface-900">Comment activity</h3>
                <p className="text-xs text-surface-400">Comments per day · last 7 days</p>
              </div>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={daily} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
                  <defs><linearGradient id="overviewComments" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} /><stop offset="95%" stopColor="#6366f1" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 4" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={value => new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} minTickGap={24} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: '1px solid #e2e8f0' }} />
                  <Area type="monotone" dataKey="comments" name="Comments" stroke="#6366f1" strokeWidth={2.5} fill="url(#overviewComments)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="card p-5">
              <div className="mb-3"><h3 className="text-base font-semibold text-surface-900">Sentiment split</h3><p className="text-xs text-surface-400">Analysed comments · last 7 days</p></div>
              {sentiments.length ? <>
                <ResponsiveContainer width="100%" height={170}>
                  <PieChart><Pie data={sentiments} cx="50%" cy="50%" innerRadius={46} outerRadius={72} paddingAngle={3} dataKey="value" nameKey="name">{sentiments.map(item => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip /></PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {sentiments.map(item => <div key={item.name} className="flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-surface-600"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span><strong className="text-surface-800">{item.value}</strong></div>)}
                </div>
              </> : <p className="py-12 text-center text-sm text-surface-400">Analyse comments to view sentiment.</p>}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-base font-semibold text-surface-900">Activity by platform</h3>
            <p className="mb-4 text-xs text-surface-400">Comments and published replies · last 7 days</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={platforms} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
                <CartesianGrid strokeDasharray="3 4" stroke="#e2e8f0" vertical={false} /><XAxis dataKey="platform" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} /><Tooltip /><Legend />
                <Bar dataKey="total_comments" name="Comments" fill="#6366f1" radius={[4, 4, 0, 0]} /><Bar dataKey="published_replies" name="Replies" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <div className="card-header flex items-center justify-between">
              <div><h3 className="text-base font-semibold text-surface-900">Recent comments</h3><p className="mt-0.5 text-xs text-surface-400">Latest activity across your platforms</p></div>
              <Link to="/dashboard/inbox"><Button variant="ghost" size="sm" rightIcon={<ArrowRight size={14} />}>View all</Button></Link>
            </div>
            {commentsLoading && !recentComments.length ? <div className="py-8"><LoadingSpinner size={24} className="text-primary-500" /></div> : recentComments.length ? (
              <div className="divide-y divide-surface-100">
                {recentComments.map(comment => {
                  const analysis = Array.isArray(comment.analysis) ? comment.analysis[0] : comment.analysis
                  const replied = comment.reply_status === 'published'
                  const author = comment.author_name || 'Unknown author'
                  return <div key={comment.id} className="flex items-start gap-3 px-5 py-3.5">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-brand"><span className="text-xs font-bold text-white">{author[0]}</span></div>
                    <div className="min-w-0 flex-1"><div className="mb-0.5 flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-surface-800">{author}</span><Badge variant={PLATFORM_BADGE[comment.platform]}>{comment.platform}</Badge>{analysis?.sentiment && <Badge variant={analysis.sentiment === 'neutral' ? 'neutral' : SENTIMENT_BADGE[analysis.sentiment] || 'neutral'}>{analysis.sentiment}</Badge>}</div><p className="truncate text-sm text-surface-600">{comment.text}</p></div>
                    <div className="shrink-0 text-right"><p className="text-xs text-surface-400">{comment.platform_created_at ? new Date(comment.platform_created_at).toLocaleDateString() : ''}</p><Badge variant={replied ? 'success' : 'warning'}>{replied ? 'Replied' : 'Pending'}</Badge></div>
                  </div>
                })}
              </div>
            ) : <p className="px-5 py-10 text-center text-sm text-surface-400">No recent comments found.</p>}
          </div>
        </>
      )}
    </div>
  )
}

// ── Demo data (only shown in DEMO MODE) ─────────────────────────────────────
const DEMO_STATS = [
  { label: 'Total Comments',       value: '1,284', change: 12,  icon: MessageSquare,  iconColor: 'text-primary-600',   iconBg: 'bg-primary-50' },
  { label: 'New Comments',         value: '48',    change: 8,   icon: MessageCircle,  iconColor: 'text-accent-600',    iconBg: 'bg-accent-50' },
  { label: 'Replied',              value: '1,186', change: 5,   icon: CheckCircle2,   iconColor: 'text-success-600',   iconBg: 'bg-success-50' },
  { label: 'Pending Replies',      value: '98',    change: -3,  icon: Clock,          iconColor: 'text-warning-600',   iconBg: 'bg-warning-50' },
  { label: 'Positive Feedback',    value: '78%',   change: 4,   icon: ThumbsUp,       iconColor: 'text-success-600',   iconBg: 'bg-success-50' },
  { label: 'Negative Feedback',    value: '11%',   change: -2,  icon: ThumbsDown,     iconColor: 'text-danger-600',    iconBg: 'bg-danger-50' },
  { label: 'Connected Accounts',   value: '3',     change: 0,   icon: Link2,          iconColor: 'text-secondary-600', iconBg: 'bg-secondary-50' },
  { label: 'Reply Rate',           value: '92%',   change: 1,   icon: TrendingUp,     iconColor: 'text-primary-600',   iconBg: 'bg-primary-50' },
]

const DEMO_ACTIVITY = [
  { day: 'Mon', comments: 42, replies: 38 },
  { day: 'Tue', comments: 58, replies: 51 },
  { day: 'Wed', comments: 35, replies: 32 },
  { day: 'Thu', comments: 72, replies: 65 },
  { day: 'Fri', comments: 90, replies: 80 },
  { day: 'Sat', comments: 48, replies: 44 },
  { day: 'Sun', comments: 29, replies: 26 },
]

const DEMO_SENTIMENT = [
  { name: 'Positive', value: 78, color: '#22c55e' },
  { name: 'Neutral',  value: 11, color: '#94a3b8' },
  { name: 'Negative', value: 11, color: '#ef4444' },
]

const DEMO_PLATFORMS = [
  { platform: 'Instagram', comments: 580, replies: 540 },
  { platform: 'Facebook',  comments: 420, replies: 390 },
  { platform: 'YouTube',   comments: 284, replies: 256 },
]

const DEMO_RECENT = [
  { id: 1, author: 'Sarah M.',   platform: 'instagram', text: 'Love this product! The quality is amazing 🎉', sentiment: 'positive', time: '2 min ago', replied: false },
  { id: 2, author: 'John D.',    platform: 'facebook',  text: 'When will the new size be available?',          sentiment: 'neutral',  time: '8 min ago', replied: false },
  { id: 3, author: 'Priya K.',   platform: 'youtube',   text: 'Had an issue with my last order...',            sentiment: 'negative', time: '15 min ago',replied: true },
  { id: 4, author: 'Carlos R.',  platform: 'instagram', text: 'Best customer service I have experienced!',     sentiment: 'positive', time: '22 min ago',replied: true },
  { id: 5, author: 'Emma L.',    platform: 'facebook',  text: 'Do you offer international shipping?',          sentiment: 'neutral',  time: '1 hr ago',  replied: false },
]

const PLATFORM_BADGE = { instagram: 'instagram', facebook: 'facebook', youtube: 'youtube' }
const SENTIMENT_BADGE = { positive: 'positive', neutral: 'neutral', negative: 'negative' }

export default function Overview() {
  const [refreshing, setRefreshing] = useState(false)

  async function handleRefresh() {
    setRefreshing(true)
    await new Promise(r => setTimeout(r, 1000))
    setRefreshing(false)
  }

  if (!IS_DEMO_MODE) {
    return <LiveOverview />
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">Overview</h2>
          <p className="page-subtitle">Here's what's happening across your social accounts.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />}
          onClick={handleRefresh}
          loading={refreshing}
        >
          Refresh
        </Button>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {DEMO_STATS.map(({ label, value, change, icon, iconColor, iconBg }) => (
          <StatCard
            key={label}
            label={label}
            value={value}
            change={change}
            changeLabel="vs last week"
            icon={icon}
            iconColor={iconColor}
            iconBg={iconBg}
          />
        ))}
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Comment activity */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-surface-900">Comment Activity</h3>
              <p className="text-xs text-surface-400">Last 7 days</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={DEMO_ACTIVITY} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="colorComments" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorReplies" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12 }}
                cursor={{ stroke: '#e2e8f0' }}
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Area type="monotone" dataKey="comments" name="Comments" stroke="#6366f1" strokeWidth={2} fill="url(#colorComments)" dot={false} />
              <Area type="monotone" dataKey="replies"  name="Replies"  stroke="#22c55e" strokeWidth={2} fill="url(#colorReplies)"  dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Sentiment pie */}
        <div className="card p-5">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-surface-900">Sentiment Split</h3>
            <p className="text-xs text-surface-400">All time</p>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie
                data={DEMO_SENTIMENT}
                cx="50%" cy="50%"
                innerRadius={45} outerRadius={70}
                paddingAngle={3}
                dataKey="value"
              >
                {DEMO_SENTIMENT.map(entry => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => `${v}%`} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {DEMO_SENTIMENT.map(({ name, value, color }) => (
              <div key={name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
                  <span className="text-surface-600">{name}</span>
                </div>
                <span className="font-semibold text-surface-800">{value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Platform comparison */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-semibold text-surface-900">Platform Engagement</h3>
            <p className="text-xs text-surface-400">Comments vs replies by platform</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={DEMO_PLATFORMS} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="platform" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
            <Bar dataKey="comments" name="Comments" fill="#6366f1" radius={[4, 4, 0, 0]} />
            <Bar dataKey="replies"  name="Replies"  fill="#22c55e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Recent comments */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-surface-900">Recent Comments</h3>
            <p className="text-xs text-surface-400 mt-0.5">Latest activity across all platforms</p>
          </div>
          <Link to="/dashboard/inbox">
            <Button variant="ghost" size="sm" rightIcon={<ArrowRight size={14} />}>
              View all
            </Button>
          </Link>
        </div>
        <div className="divide-y divide-surface-100">
          {DEMO_RECENT.map(({ id, author, platform, text, sentiment, time, replied }) => (
            <div key={id} className="flex items-start gap-3 px-5 py-3.5 hover:bg-surface-50 transition-colors">
              <div className="w-8 h-8 rounded-full bg-gradient-brand flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-xs text-white font-bold">{author[0]}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <span className="text-sm font-semibold text-surface-800">{author}</span>
                  <Badge variant={PLATFORM_BADGE[platform]}>{platform}</Badge>
                  <Badge variant={sentiment === 'neutral' ? 'neutral' : sentiment}>{sentiment}</Badge>
                </div>
                <p className="text-sm text-surface-600 truncate">{text}</p>
              </div>
              <div className="shrink-0 text-right space-y-1">
                <p className="text-xs text-surface-400">{time}</p>
                <Badge variant={replied ? 'success' : 'warning'}>{replied ? 'Replied' : 'Pending'}</Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
