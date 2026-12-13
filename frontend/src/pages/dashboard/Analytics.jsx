import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, BarChart3, CheckCircle2, MessageSquareText, Reply,
  LoaderCircle, Send,
} from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import EmptyState from '@/components/common/EmptyState'
import { analyticsApi } from '@/services/api'
import { IS_DEMO_MODE } from '@/utils/constants'

const DATE_RANGES = [
  { key: '7d', label: '7 days', days: 7 },
  { key: '30d', label: '30 days', days: 30 },
  { key: '90d', label: '90 days', days: 90 },
  { key: 'custom', label: 'Custom', days: 0 },
]

const DEMO_TREND = [
  { date: 'Nov 27', comments: 42, positive: 32, neutral: 5, negative: 5, mixed: 0 },
  { date: 'Nov 28', comments: 58, positive: 44, neutral: 6, negative: 8, mixed: 0 },
  { date: 'Nov 29', comments: 35, positive: 28, neutral: 3, negative: 4, mixed: 0 },
  { date: 'Nov 30', comments: 72, positive: 55, neutral: 8, negative: 9, mixed: 0 },
  { date: 'Dec 1', comments: 90, positive: 70, neutral: 9, negative: 11, mixed: 0 },
  { date: 'Dec 2', comments: 48, positive: 38, neutral: 4, negative: 6, mixed: 0 },
  { date: 'Dec 3', comments: 29, positive: 22, neutral: 4, negative: 3, mixed: 0 },
]

const SENTIMENTS = [
  { key: 'positive', label: 'Positive', color: '#16a34a' },
  { key: 'neutral', label: 'Neutral', color: '#94a3b8' },
  { key: 'negative', label: 'Negative', color: '#dc2626' },
  { key: 'mixed', label: 'Mixed', color: '#d97706' },
]

const tooltipStyle = { borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(15, 23, 42, .10)', fontSize: 12 }
const axisTick = { fontSize: 11, fill: '#94a3b8' }

function localDate(value) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

function formatDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return value || ''
  const [, year, month, day] = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function fillDays(rows, from, to) {
  const byDate = new Map(rows.map(row => [row.date, row]))
  const days = []
  const cursor = new Date(`${from}T00:00:00`)
  const last = new Date(`${to}T00:00:00`)
  while (cursor <= last) {
    const date = localDate(cursor)
    days.push({ date, comments: 0, positive: 0, neutral: 0, negative: 0, mixed: 0, ...byDate.get(date) })
    cursor.setDate(cursor.getDate() + 1)
  }
  return days
}

function Metric({ icon: Icon, label, value, detail, tone }) {
  const tones = {
    indigo: 'bg-primary-50 text-primary-600',
    green: 'bg-success-50 text-success-600',
    violet: 'bg-secondary-50 text-secondary-600',
    amber: 'bg-warning-50 text-warning-600',
  }
  return (
    <article className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-surface-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-surface-900 tabular-nums">{value}</p>
        </div>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}><Icon size={19} /></span>
      </div>
      <p className="mt-3 text-xs text-surface-400">{detail}</p>
    </article>
  )
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-surface-200 bg-white px-3 py-2.5 shadow-card-lg">
      <p className="mb-1.5 text-xs font-semibold text-surface-700">{formatDay(label)}</p>
      <div className="space-y-1">
        {payload.map(item => <div key={item.dataKey} className="flex items-center justify-between gap-5 text-xs">
          <span className="flex items-center gap-1.5 text-surface-500"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span>
          <span className="font-semibold text-surface-800 tabular-nums">{item.value}</span>
        </div>)}
      </div>
    </div>
  )
}

export default function Analytics() {
  const [range, setRange] = useState('7d')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(!IS_DEMO_MODE)
  const [error, setError] = useState('')

  const fetchAnalytics = useCallback(async () => {
    if (IS_DEMO_MODE) return
    const end = new Date()
    const selectedRange = DATE_RANGES.find(item => item.key === range)
    const start = new Date(end)
    start.setDate(start.getDate() - Math.max(0, (selectedRange?.days || 1) - 1))
    const from = range === 'custom' ? customFrom : localDate(start)
    const to = range === 'custom' ? customTo : localDate(end)
    if (!from || !to) return
    setLoading(true)
    setError('')
    try {
      const response = await analyticsApi.dashboard(from, to)
      setData(response.data)
    } catch (err) {
      setError(err?.message || 'Could not load analytics.')
    } finally {
      setLoading(false)
    }
  }, [range, customFrom, customTo])

  useEffect(() => { fetchAnalytics() }, [fetchAnalytics])

  const summary = IS_DEMO_MODE
    ? {
        total_comments: DEMO_TREND.reduce((sum, row) => sum + row.comments, 0),
        analysed_comments: DEMO_TREND.reduce((sum, row) => sum + row.comments, 0),
        published_replies: 0,
        reply_rate: 0,
        positive: DEMO_TREND.reduce((sum, row) => sum + row.positive, 0),
        neutral: DEMO_TREND.reduce((sum, row) => sum + row.neutral, 0),
        negative: DEMO_TREND.reduce((sum, row) => sum + row.negative, 0),
        mixed: 0,
      }
    : (data?.summary || {})

  const rangeBounds = useMemo(() => {
    if (range === 'custom') return { from: customFrom, to: customTo }
    const days = DATE_RANGES.find(item => item.key === range)?.days || 7
    const to = new Date()
    const from = new Date(to)
    from.setDate(from.getDate() - days + 1)
    return { from: localDate(from), to: localDate(to) }
  }, [range, customFrom, customTo])

  const chartData = useMemo(() => {
    if (IS_DEMO_MODE) return DEMO_TREND
    if (!data) return []
    return fillDays(data.sentiment_trend || [], data.from || rangeBounds.from, data.to || rangeBounds.to)
  }, [data, rangeBounds])

  const sentimentData = SENTIMENTS.map(item => ({ name: item.label, value: Number(summary[item.key] || 0), color: item.color })).filter(item => item.value > 0)
  const sentimentTotal = sentimentData.reduce((sum, item) => sum + item.value, 0)
  const platformData = IS_DEMO_MODE ? [] : (data?.platform_breakdown || [])
  const topicsData = IS_DEMO_MODE ? [] : (data?.top_topics || [])
  const hasComments = IS_DEMO_MODE || (summary.total_comments || 0) > 0
  const coverage = summary.total_comments ? Math.round((summary.analysed_comments || 0) * 100 / summary.total_comments) : 0
  const selectedRange = DATE_RANGES.find(item => item.key === range)

  return (
    <div className="space-y-6 pb-6">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary-600"><Activity size={14} /> Performance overview</p>
          <h2 className="page-title">Analytics</h2>
          <p className="page-subtitle">Track customer conversation volume, sentiment, and reply activity.</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-surface-200 bg-white p-1 shadow-sm" aria-label="Analytics date range">
          {DATE_RANGES.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => { setRange(key); if (key === 'custom') setData(null) }}
              aria-pressed={range === key}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${range === key ? 'bg-primary-600 text-white shadow-sm' : 'text-surface-600 hover:bg-surface-50 hover:text-surface-900'}`}
            >{label}</button>
          ))}
        </div>
      </header>

      {range === 'custom' && !IS_DEMO_MODE && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-surface-200 bg-white p-4 shadow-sm">
          <label className="text-xs font-medium text-surface-600">From<input className="input mt-1 block" type="date" value={customFrom} onChange={event => setCustomFrom(event.target.value)} /></label>
          <label className="text-xs font-medium text-surface-600">To<input className="input mt-1 block" type="date" value={customTo} onChange={event => setCustomTo(event.target.value)} /></label>
        </div>
      )}

      {error && <div role="alert" className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700">{error}</div>}
      {loading && <div className="flex items-center gap-2 text-sm text-surface-500"><LoaderCircle size={16} className="animate-spin" /> Loading analytics…</div>}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4" aria-label="Summary metrics">
        <Metric icon={MessageSquareText} label="Comments" value={summary.total_comments ?? 0} detail={selectedRange?.key === 'custom' ? 'in selected date range' : `in the last ${selectedRange?.label.toLowerCase()}`} tone="indigo" />
        <Metric icon={CheckCircle2} label="Analysis coverage" value={`${coverage}%`} detail={`${summary.analysed_comments ?? 0} of ${summary.total_comments ?? 0} comments analysed`} tone="green" />
        <Metric icon={Send} label="Published replies" value={summary.published_replies ?? 0} detail="Successfully posted to social platforms" tone="violet" />
        <Metric icon={Reply} label="Reply rate" value={`${summary.reply_rate ?? 0}%`} detail={`${summary.published_replies ?? 0} replies across ${summary.total_comments ?? 0} comments`} tone="amber" />
      </section>

      {!IS_DEMO_MODE && range === 'custom' && (!customFrom || !customTo) ? (
        <div className="rounded-xl border border-dashed border-surface-300 bg-white px-5 py-10 text-center">
          <p className="text-sm font-medium text-surface-700">Choose a date range</p>
          <p className="mt-1 text-xs text-surface-500">Set both dates above to load analytics for that period.</p>
        </div>
      ) : !IS_DEMO_MODE && !loading && !hasComments ? (
        <div className="rounded-2xl border border-dashed border-surface-300 bg-white px-5 py-3">
          <EmptyState icon={BarChart3} title="No comments in this date range" desc="Sync your connected accounts or choose a wider date range to see analytics." />
        </div>
      ) : (
        <>
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-surface-100 px-5 py-4 sm:px-6">
              <div>
                <h3 className="text-base font-semibold text-surface-900">Conversation volume & sentiment</h3>
                <p className="mt-1 text-xs text-surface-500">Daily comments compared with analysed sentiment · {formatDay(rangeBounds.from)} – {formatDay(rangeBounds.to)}</p>
              </div>
              <span className="rounded-full bg-surface-50 px-2.5 py-1 text-xs font-medium text-surface-500">Count per day</span>
            </div>
            <div className="px-3 pb-4 pt-5 sm:px-5">
              <div role="img" aria-label="Daily comments and positive, neutral, negative, and mixed sentiment trend" className="h-[280px] w-full sm:h-[320px]" style={{ height: 320, minHeight: 320 }}>
                <ResponsiveContainer width="100%" height={320}>
                  <ComposedChart data={chartData} margin={{ top: 10, right: 12, bottom: 2, left: -12 }}>
                    <CartesianGrid strokeDasharray="3 5" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={formatDay} tick={axisTick} axisLine={false} tickLine={false} minTickGap={28} />
                    <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={42} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend verticalAlign="top" align="right" height={32} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#475569' }} />
                    <Bar dataKey="comments" name="All comments" fill="#c7d2fe" radius={[4, 4, 0, 0]} maxBarSize={28} />
                    <Line type="monotone" dataKey="positive" name="Positive" stroke="#16a34a" strokeWidth={2.5} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} connectNulls />
                    <Line type="monotone" dataKey="neutral" name="Neutral" stroke="#64748b" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} connectNulls />
                    <Line type="monotone" dataKey="negative" name="Negative" stroke="#dc2626" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} connectNulls />
                    <Line type="monotone" dataKey="mixed" name="Mixed" stroke="#d97706" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} connectNulls />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-1 px-2 text-[11px] text-surface-400">Sentiment lines include analysed comments only. Bars include all comments.</p>
            </div>
          </section>

          {!IS_DEMO_MODE && (
            <div className="grid gap-4 xl:grid-cols-2">
              <section className="card overflow-hidden">
                <div className="border-b border-surface-100 px-5 py-4 sm:px-6">
                  <h3 className="text-base font-semibold text-surface-900">Activity by platform</h3>
                  <p className="mt-1 text-xs text-surface-500">Comments received and replies published</p>
                </div>
                <div className="px-3 pb-4 pt-4 sm:px-5">
                  {platformData.length ? <div role="img" aria-label="Comments and published replies by social platform" className="h-[280px] w-full" style={{ height: 280, minHeight: 280 }}>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={platformData} layout="vertical" margin={{ top: 4, right: 20, bottom: 4, left: 4 }} barGap={6}>
                        <CartesianGrid strokeDasharray="3 5" stroke="#e2e8f0" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="platform" width={82} tick={{ ...axisTick, fill: '#475569', textTransform: 'capitalize' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f8fafc' }} />
                        <Legend verticalAlign="top" align="right" height={30} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#475569' }} />
                        <Bar dataKey="total_comments" name="Comments" fill="#6366f1" radius={[0, 5, 5, 0]} maxBarSize={22} />
                        <Bar dataKey="published_replies" name="Replies" fill="#22c55e" radius={[0, 5, 5, 0]} maxBarSize={22} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div> : <p className="py-16 text-center text-sm text-surface-400">Platform data will appear when comments are synced.</p>}
                </div>
              </section>

              <section className="card overflow-hidden">
                <div className="border-b border-surface-100 px-5 py-4 sm:px-6">
                  <h3 className="text-base font-semibold text-surface-900">Most discussed topics</h3>
                  <p className="mt-1 text-xs text-surface-500">Topics mentioned in analysed comments</p>
                </div>
                <div className="px-3 pb-4 pt-4 sm:px-5">
                  {topicsData.length ? <div role="img" aria-label="Most frequently discussed customer topics" className="h-[280px] w-full" style={{ height: 280, minHeight: 280 }}>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={topicsData.slice(0, 8)} layout="vertical" margin={{ top: 4, right: 20, bottom: 4, left: 8 }}>
                        <CartesianGrid strokeDasharray="3 5" stroke="#e2e8f0" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="topic" width={112} tick={{ ...axisTick, fill: '#475569' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f8fafc' }} />
                        <Bar dataKey="mentions" name="Mentions" fill="#8b5cf6" radius={[0, 5, 5, 0]} maxBarSize={20} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div> : <p className="py-16 text-center text-sm text-surface-400">Analyse comments to see frequently mentioned topics.</p>}
                </div>
              </section>
            </div>
          )}

          <section className="card overflow-hidden">
            <div className="border-b border-surface-100 px-5 py-4 sm:px-6">
              <h3 className="text-base font-semibold text-surface-900">Sentiment mix</h3>
              <p className="mt-1 text-xs text-surface-500">Share of analysed comments in this period</p>
            </div>
            {sentimentTotal ? (
              <div className="grid items-center gap-3 px-5 py-4 sm:grid-cols-[minmax(220px,0.85fr)_1fr] sm:px-8">
                <div role="img" aria-label={`Sentiment distribution across ${sentimentTotal} analysed comments`} className="relative mx-auto h-[230px] w-full max-w-[300px]" style={{ height: 230, minHeight: 230 }}>
                  <ResponsiveContainer width="100%" height={230}>
                    <PieChart>
                      <Pie data={sentimentData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={66} outerRadius={94} paddingAngle={3} stroke="none" cornerRadius={5}>
                        {sentimentData.map(item => <Cell key={item.name} fill={item.color} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => [`${value} (${Math.round(value * 100 / sentimentTotal)}%)`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-semibold tracking-tight text-surface-900 tabular-nums">{sentimentTotal}</span>
                    <span className="mt-0.5 text-xs text-surface-500">analysed</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-5 gap-y-4">
                  {SENTIMENTS.map(item => {
                    const count = Number(summary[item.key] || 0)
                    const percent = sentimentTotal ? Math.round(count * 100 / sentimentTotal) : 0
                    return <div key={item.key} className="min-w-0">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="flex items-center gap-2 text-surface-600"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />{item.label}</span>
                        <span className="font-semibold text-surface-900 tabular-nums">{percent}%</span>
                      </div>
                      <p className="mt-1 pl-[18px] text-xs text-surface-400">{count} comment{count === 1 ? '' : 's'}</p>
                    </div>
                  })}
                </div>
              </div>
            ) : <p className="px-5 py-12 text-center text-sm text-surface-400">Sentiment breakdown appears after comments are analysed.</p>}
          </section>
        </>
      )}

      <p className="text-center text-xs text-surface-400">
        {IS_DEMO_MODE ? 'Showing sample analytics.' : `Based on data from ${data?.from || rangeBounds.from || '—'} through ${data?.to || rangeBounds.to || '—'}.`}
      </p>
    </div>
  )
}
