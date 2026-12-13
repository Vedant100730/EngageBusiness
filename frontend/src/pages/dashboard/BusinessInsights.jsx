import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Check, Lightbulb, LoaderCircle, RefreshCw, Sparkles, X } from 'lucide-react'
import Badge from '@/components/common/Badge'
import Button from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import EmptyState from '@/components/common/EmptyState'
import { insightsApi } from '@/services/api'

const impactVariant = { high: 'danger', medium: 'warning', low: 'neutral' }

function getErrorMessage(error) {
  return error?.message || 'Something went wrong. Please retry.'
}

export default function BusinessInsights() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [analysedCount, setAnalysedCount] = useState(null)
  const [requiredCount, setRequiredCount] = useState(20)

  const loadInsights = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await insightsApi.list()
      setItems(data.items || [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadInsights() }, [loadInsights])

  async function generate() {
    setGenerating(true)
    setError('')
    setNotice('')
    try {
      const { data } = await insightsApi.generate()
      setAnalysedCount(data.analysed_comments)
      setRequiredCount(data.required_comments || 20)
      if (data.generated) {
        setNotice(`Generated ${data.generated} new insight${data.generated === 1 ? '' : 's'} from ${data.analysed_comments} analysed comments.`)
        await loadInsights()
      } else if (data.analysed_comments < data.required_comments) {
        setNotice(`Insights need at least ${data.required_comments} analysed comments. You currently have ${data.analysed_comments}.`)
      } else {
        setNotice('No new insights were found. Your existing insights were kept.')
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setGenerating(false)
    }
  }

  async function markRead(id) {
    setBusyId(id)
    try {
      const { data } = await insightsApi.markRead(id)
      setItems(current => current.map(item => item.id === id ? data : item))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusyId('')
    }
  }

  async function dismiss(id) {
    setBusyId(id)
    try {
      await insightsApi.dismiss(id)
      setItems(current => current.filter(item => item.id !== id))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusyId('')
    }
  }

  const unreadCount = items.filter(item => !item.is_read).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="page-title">Business Insights</h2>
          <p className="page-subtitle">Actionable recommendations grounded in patterns across your analysed customer comments.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" leftIcon={<RefreshCw size={14} />} onClick={loadInsights} disabled={loading || generating}>Refresh</Button>
          <Button size="sm" leftIcon={generating ? <LoaderCircle size={14} className="animate-spin" /> : <Sparkles size={14} />} onClick={generate} disabled={loading || generating}>
            {generating ? 'Generating…' : 'Generate insights'}
          </Button>
        </div>
      </div>

      <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning-50 text-warning-600"><Lightbulb size={21} /></div>
          <div>
            <p className="text-sm font-semibold text-surface-900">Evidence before recommendations</p>
            <p className="text-xs text-surface-500">Insights are generated from aggregate patterns and link back to supporting comments.</p>
          </div>
        </div>
        <div className="text-sm text-surface-600">{unreadCount} unread insight{unreadCount === 1 ? '' : 's'}</div>
      </Card>

      {error && <div role="alert" className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-700">{notice}</div>}

      {analysedCount !== null && analysedCount < requiredCount && (
        <div className="flex items-start gap-2 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800">
          <AlertTriangle size={17} className="mt-0.5 shrink-0" />
          <p>Analyse at least {requiredCount} comments to generate reliable business insights. Current analysed comments: {analysedCount}.</p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-surface-500"><LoaderCircle size={18} className="animate-spin" /> Loading insights…</div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="No business insights yet"
          desc="Generate insights after analysing at least 20 comments. EngageBusiness looks for recurring feedback themes and recommends practical next steps."
        />
      ) : (
        <div className="space-y-4">
          {items.map(item => (
            <Card key={item.id} padding="md" className={!item.is_read ? 'border-l-4 border-l-primary-400' : ''}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={impactVariant[item.impact_level] || 'neutral'}>{item.impact_level} impact</Badge>
                    {!item.is_read && <Badge variant="primary">New</Badge>}
                    <span className="text-xs text-surface-400">{item.generated_at ? new Date(item.generated_at).toLocaleString() : ''}</span>
                  </div>
                  <h3 className="text-base font-semibold text-surface-900">{item.title}</h3>
                  <p className="text-sm leading-6 text-surface-600">{item.description}</p>
                </div>
                <div className="flex gap-1">
                  {!item.is_read && <Button variant="ghost" size="sm" aria-label="Mark insight as read" title="Mark as read" onClick={() => markRead(item.id)} disabled={busyId === item.id}><Check size={15} /></Button>}
                  <Button variant="ghost" size="sm" aria-label="Dismiss insight" title="Dismiss" onClick={() => dismiss(item.id)} disabled={busyId === item.id}><X size={15} /></Button>
                </div>
              </div>
              <div className="mt-4 rounded-lg bg-primary-50/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">Recommended next step</p>
                <p className="mt-1 text-sm text-surface-700">{item.recommendation}</p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-surface-500">
                {(item.supporting_data?.supporting_topics || []).map(topic => <Badge key={topic} variant="neutral" size="sm">{topic}</Badge>)}
                <span>{item.related_comment_ids?.length || 0} supporting comment{item.related_comment_ids?.length === 1 ? '' : 's'}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
