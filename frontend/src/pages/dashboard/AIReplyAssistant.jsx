import { useCallback, useEffect, useState } from 'react'
import { Bot, Check, CheckCircle2, LoaderCircle, MessageSquare, RefreshCw, Send, Sparkles } from 'lucide-react'
import Badge from '@/components/common/Badge'
import Button from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import { replyApi } from '@/services/api'

const STYLES = ['Professional', 'Friendly', 'Casual', 'Empathetic', 'Appreciative', 'Short and Direct']
const SENTIMENT_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'positive', label: 'Positive' },
  { key: 'neutral', label: 'Neutral' },
  { key: 'negative', label: 'Negative' },
]

function getErrorMessage(error) {
  return error?.message || 'Something went wrong. Please retry.'
}

export default function AIReplyAssistant() {
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [offset, setOffset] = useState(0)
  const [drafts, setDrafts] = useState({})
  const [style, setStyle] = useState('Professional')
  const [sentimentFilter, setSentimentFilter] = useState('all')
  const [filterCounts, setFilterCounts] = useState({ all: 0, positive: 0, neutral: 0, negative: 0 })
  const [busy, setBusy] = useState({})
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkProgress, setBulkProgress] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadFilterCounts = useCallback(async () => {
    try {
      const filters = SENTIMENT_FILTERS.map(({ key }) => key)
      const responses = await Promise.all(filters.map(filter => replyApi.queue(1, 0, filter)))
      setFilterCounts(Object.fromEntries(filters.map((filter, index) => [filter, responses[index].data.total || 0])))
    } catch {
      // Keep the existing counts if the optional count refresh fails.
    }
  }, [])

  const loadQueue = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await replyApi.queue(50, offset, sentimentFilter)
      const rows = data.items || []
      setItems(rows)
      setTotal(data.total || 0)
      if (sentimentFilter === 'all') setFilterCounts(current => ({ ...current, all: data.total || 0 }))
      setDrafts(Object.fromEntries(rows
        .filter(row => row.suggestion)
        .map(row => [row.suggestion.id, row.suggestion.edited_text || row.suggestion.reply_text])))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [offset, sentimentFilter])

  useEffect(() => { loadQueue() }, [loadQueue])
  useEffect(() => { loadFilterCounts() }, [loadFilterCounts])

  async function refreshQueue() {
    await Promise.all([loadQueue(), loadFilterCounts()])
  }

  function setBusyFor(key, value) {
    setBusy(current => ({ ...current, [key]: value }))
  }

  function setSuggestion(commentId, suggestion) {
    setItems(current => current.map(row => row.comment.id === commentId ? { ...row, suggestion } : row))
    setDrafts(current => ({ ...current, [suggestion.id]: suggestion.edited_text || suggestion.reply_text }))
  }

  async function generate(row, regenerate = false) {
    const { comment, suggestion } = row
    const key = `generate:${comment.id}`
    setBusyFor(key, true)
    setError('')
    setNotice('')
    try {
      const { data } = regenerate && suggestion
        ? await replyApi.regenerate(suggestion.id)
        : await replyApi.generate(comment.id, style)
      setSuggestion(comment.id, data)
      setNotice(regenerate ? 'A fresh reply draft is ready for your review.' : 'Reply draft generated. Review and edit it before approving.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusyFor(key, false)
    }
  }

  async function generateMissingDrafts() {
    setBulkBusy(true)
    setBulkProgress({ completed: 0, total: 0 })
    setError('')
    setNotice('')
    try {
      // Fetch every queue page so this action covers the whole queue, not just
      // the currently visible page. The queue endpoint accepts up to 100 rows.
      const queueRows = []
      let cursor = 0
      let queueTotal = total
      while (cursor < queueTotal) {
        const { data } = await replyApi.queue(100, cursor)
        const page = data.items || []
        queueRows.push(...page)
        queueTotal = data.total || page.length
        if (page.length === 0) break
        cursor += page.length
      }

      const eligible = queueRows.filter(row => !row.suggestion && row.comment.reply_status !== 'published')
      if (eligible.length === 0) {
        setNotice('Every comment in the queue already has a draft. Existing drafts were left unchanged.')
        setBulkProgress(null)
        return
      }

      setBulkProgress({ completed: 0, total: eligible.length })
      let generated = 0
      const failures = []
      // Generate sequentially to avoid overwhelming the configured AI provider.
      // This creates drafts only; approval and publishing remain per comment.
      for (const row of eligible) {
        try {
          const { data } = await replyApi.generate(row.comment.id, style)
          generated += 1
          setItems(current => current.map(item => item.comment.id === row.comment.id
            ? { ...item, suggestion: data }
            : item))
          setDrafts(current => ({ ...current, [data.id]: data.edited_text || data.reply_text }))
        } catch (err) {
          failures.push({ commentId: row.comment.id, message: getErrorMessage(err) })
        }
        setBulkProgress(current => ({ ...current, completed: current.completed + 1 }))
      }

      const result = `Generated ${generated} draft${generated === 1 ? '' : 's'} out of ${eligible.length}. Review and approve each reply individually; none were published.`
      if (failures.length) {
        setNotice(result)
        setError(`${failures.length} draft${failures.length === 1 ? '' : 's'} failed. Retry to process only comments still missing drafts. First error: ${failures[0].message}`)
      } else {
        setNotice(result)
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBulkBusy(false)
      setBulkProgress(null)
    }
  }

  async function saveDraft(row) {
    const suggestion = row.suggestion
    if (!suggestion) return
    const text = (drafts[suggestion.id] || '').trim()
    const key = `save:${row.comment.id}`
    setBusyFor(key, true)
    setError('')
    try {
      const { data } = await replyApi.edit(suggestion.id, text)
      setSuggestion(row.comment.id, data)
      setNotice('Draft saved. It still needs your approval before publishing.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusyFor(key, false)
    }
  }

  async function approve(row) {
    const key = `approve:${row.comment.id}`
    setBusyFor(key, true)
    setError('')
    try {
      const { data } = await replyApi.approve(row.suggestion.id)
      setSuggestion(row.comment.id, data)
      setItems(current => current.map(item => item.comment.id === row.comment.id
        ? { ...item, comment: { ...item.comment, reply_status: 'approved' } }
        : item))
      setNotice('Reply approved. Publishing remains a separate action.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusyFor(key, false)
    }
  }

  async function publish(row) {
    if (!window.confirm(`Publish this reply to ${row.comment.platform}? This will post it publicly.`)) return
    const key = `publish:${row.comment.id}`
    setBusyFor(key, true)
    setError('')
    setNotice('')
    try {
      const { data } = await replyApi.publish(row.suggestion.id)
      setItems(current => current.map(item => item.comment.id === row.comment.id
        ? { ...item, comment: { ...item.comment, reply_status: 'published' } }
        : item))
      setNotice(`Reply published to ${data.platform}.`)
      await Promise.all([loadQueue(), loadFilterCounts()])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusyFor(key, false)
    }
  }

  const analysedCount = items.filter(item => item.analysis).length
  const visibleItems = items

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="page-title">AI Reply Assistant</h2>
          <p className="page-subtitle">Draft replies, review and edit them, then approve before publishing.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" leftIcon={bulkBusy ? <LoaderCircle size={14} className="animate-spin" /> : <Sparkles size={14} />} onClick={generateMissingDrafts} disabled={loading || bulkBusy || Object.values(busy).some(Boolean)}>
            {bulkBusy ? `Generating drafts ${bulkProgress?.completed || 0}/${bulkProgress?.total || '…'}` : 'Generate drafts for all comments'}
          </Button>
          <Button variant="outline" size="sm" leftIcon={<RefreshCw size={14} />} onClick={refreshQueue} disabled={loading || bulkBusy}>
          Refresh comments
          </Button>
        </div>
      </div>

      <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50">
            <Bot size={21} className="text-primary-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-surface-900">Review every reply before it goes live</p>
            <p className="text-xs text-surface-500">{filterCounts.all} comments in queue · {total} {sentimentFilter === 'all' ? 'total' : sentimentFilter} matches · {analysedCount} on this page have AI analysis</p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-surface-600">
          Reply style
          <select className="input py-2" value={style} disabled={bulkBusy} onChange={event => setStyle(event.target.value)}>
            {STYLES.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
        <p className="basis-full text-xs text-surface-500">Creates drafts for comments without one across the queue. Existing drafts are preserved. Each reply still needs its own approval and publish action.</p>
      </Card>

      {error && <div role="alert" className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-700">{notice}</div>}

      {!loading && filterCounts.all > 0 && <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter replies by sentiment">
          {SENTIMENT_FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={sentimentFilter === key}
              onClick={() => { setSentimentFilter(key); setOffset(0) }}
              className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${sentimentFilter === key ? 'border-primary-600 bg-primary-600 text-white shadow-sm' : 'border-surface-200 bg-white text-surface-600 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700'}`}
            >
              {label}<span className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${sentimentFilter === key ? 'bg-white/20 text-white' : 'bg-surface-100 text-surface-500'}`}>{filterCounts[key]}</span>
            </button>
          ))}
        </div>
        <span className="text-xs text-surface-400">Filters search the full queue</span>
      </div>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-surface-500"><LoaderCircle size={18} className="animate-spin" /> Loading comments…</div>
      ) : filterCounts.all === 0 ? (
        <Card padding="lg" className="py-12 text-center">
          <MessageSquare size={30} className="mx-auto text-surface-300" />
          <h3 className="mt-3 font-semibold text-surface-800">No comments need a reply</h3>
          <p className="mt-1 text-sm text-surface-500">Sync comments from your connected social accounts to add them here.</p>
        </Card>
      ) : visibleItems.length === 0 ? (
        <Card padding="lg" className="py-12 text-center">
          <MessageSquare size={30} className="mx-auto text-surface-300" />
          <h3 className="mt-3 font-semibold text-surface-800">No {sentimentFilter} comments in the queue</h3>
          <p className="mt-1 text-sm text-surface-500">Choose another sentiment to view matching comments.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {visibleItems.map(({ comment, analysis, suggestion }) => {
            const draft = suggestion ? (drafts[suggestion.id] ?? suggestion.edited_text ?? suggestion.reply_text) : ''
            const isBusy = bulkBusy || Object.entries(busy).some(([key, value]) => value && key.endsWith(`:${comment.id}`))
            const savedText = suggestion?.edited_text || suggestion?.reply_text || ''
            const draftChanged = suggestion && draft.trim() !== savedText.trim()
            return (
              <Card key={comment.id} padding="none" className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-100 px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={comment.platform}>{comment.platform}</Badge>
                    <span className="text-sm font-medium text-surface-800">{comment.author_name || 'Unknown author'}</span>
                    {analysis?.sentiment && <Badge variant={analysis.sentiment === 'positive' ? 'positive' : analysis.sentiment === 'negative' ? 'negative' : 'neutral'}>{analysis.sentiment}</Badge>}
                    {analysis?.priority && <Badge variant={analysis.priority === 'high' ? 'danger' : 'neutral'}>{analysis.priority} priority</Badge>}
                    {comment.reply_status === 'published' && <Badge variant="success">Published</Badge>}
                  </div>
                  <span className="text-xs text-surface-400">{comment.platform_created_at ? new Date(comment.platform_created_at).toLocaleString() : ''}</span>
                </div>
                <div className="space-y-4 p-5">
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-surface-400">Customer comment</p>
                    <p className="whitespace-pre-wrap text-sm text-surface-700">{comment.text}</p>
                    {analysis?.summary && <p className="mt-2 text-xs text-surface-500">Analysis: {analysis.summary}</p>}
                  </div>

                  {suggestion ? (
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-surface-400"><Sparkles size={13} /> {suggestion.reply_style} draft</p>
                        {suggestion.ai_model && <span className="text-xs text-surface-400">Generated by {suggestion.ai_model}</span>}
                      </div>
                      <textarea
                        className="input min-h-24 w-full resize-y"
                        value={draft}
                        onChange={event => setDrafts(current => ({ ...current, [suggestion.id]: event.target.value }))}
                        maxLength={5000}
                        disabled={isBusy || suggestion.is_approved || comment.reply_status === 'published'}
                        aria-label={`Reply draft for comment by ${comment.author_name || 'unknown author'}`}
                      />
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-surface-400">{draft.length}/5000 characters · {suggestion.is_approved ? 'Approved' : 'Not approved'}</span>
                        <div className="flex flex-wrap gap-2">
                          {!suggestion.is_approved && comment.reply_status !== 'published' && <>
                            <Button variant="outline" size="sm" onClick={() => generate({ comment, suggestion }, true)} loading={busy[`generate:${comment.id}`]} disabled={isBusy && !busy[`generate:${comment.id}`]} leftIcon={<RefreshCw size={13} />}>Regenerate</Button>
                            <Button variant="outline" size="sm" onClick={() => saveDraft({ comment, suggestion })} loading={busy[`save:${comment.id}`]} disabled={isBusy || !draft.trim() || !draftChanged}>Save edit</Button>
                            <Button variant="secondary" size="sm" onClick={() => approve({ comment, suggestion })} loading={busy[`approve:${comment.id}`]} disabled={isBusy || !draft.trim() || draftChanged} leftIcon={<Check size={14} />}>Approve</Button>
                          </>}
                          {suggestion.is_approved && comment.reply_status !== 'published' && <Button variant="primary" size="sm" onClick={() => publish({ comment, suggestion })} loading={busy[`publish:${comment.id}`]} disabled={isBusy && !busy[`publish:${comment.id}`]} leftIcon={<Send size={14} />}>Publish approved reply</Button>}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface-50 p-3">
                      <p className="text-xs text-surface-500">{analysis ? 'Use the comment analysis and business tone to draft a response.' : 'Generate a draft using your business profile and tone.'}</p>
                      <Button size="sm" onClick={() => generate({ comment, suggestion: null })} loading={busy[`generate:${comment.id}`]} disabled={isBusy} leftIcon={<Sparkles size={14} />}>Generate reply</Button>
                    </div>
                  )}
                  {comment.reply_status === 'published' && <p className="flex items-center gap-1.5 text-xs text-success-700"><CheckCircle2 size={14} /> This comment has a published reply.</p>}
                </div>
              </Card>
            )
          })}
        </div>
      )}
      {!loading && total > 50 && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-surface-500">Showing {offset + 1}–{Math.min(offset + items.length, total)} of {total}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={loading || offset === 0} onClick={() => setOffset(value => Math.max(0, value - 50))}>Previous</Button>
            <Button variant="outline" size="sm" disabled={loading || offset + 50 >= total} onClick={() => setOffset(value => value + 50)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  )
}
