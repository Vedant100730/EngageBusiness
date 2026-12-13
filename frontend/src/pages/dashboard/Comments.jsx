import { useState } from 'react'
import { MessageSquare, Search, Filter } from 'lucide-react'
import EmptyState from '@/components/common/EmptyState'
import Badge from '@/components/common/Badge'
import Button from '@/components/common/Button'
import { IS_DEMO_MODE } from '@/utils/constants'
import { useComments } from '@/context/CommentsContext'
import { useSocialAccounts } from '@/context/SocialAccountsContext'

// Re-uses the same demo data pattern as Inbox but with table layout
const DEMO_COMMENTS = [
  { id: 1, author: 'Sarah M.',  platform: 'instagram', text: 'Love this product! Amazing quality 🎉',       sentiment: 'positive', intent: 'Appreciation',   status: 'pending',  date: 'Dec 3, 2026' },
  { id: 2, author: 'John D.',   platform: 'facebook',  text: 'When will the new size be available?',         sentiment: 'neutral',  intent: 'Product Inquiry',status: 'pending',  date: 'Dec 3, 2026' },
  { id: 3, author: 'Priya K.',  platform: 'youtube',   text: 'Item arrived damaged, no support response.',   sentiment: 'negative', intent: 'Complaint',      status: 'pending',  date: 'Dec 3, 2026' },
  { id: 4, author: 'Carlos R.', platform: 'instagram', text: 'Best customer service ever!',                  sentiment: 'positive', intent: 'Appreciation',   status: 'replied',  date: 'Dec 2, 2026' },
  { id: 5, author: 'Emma L.',   platform: 'facebook',  text: 'Do you offer international shipping?',         sentiment: 'neutral',  intent: 'Service Inquiry',status: 'pending',  date: 'Dec 2, 2026' },
]

export default function Comments() {
  const [search, setSearch] = useState('')
  const [syncResult, setSyncResult] = useState(null)
  const [analysisMessage, setAnalysisMessage] = useState(null)
  const {
    comments: liveComments, total, page, pageCount, loading, syncing, error, sync, goToPage,
    analysisStatus, analysingId, analysingBatch, analyse, analyseBatch,
  } = useComments()
  const { accounts } = useSocialAccounts()
  const hasConnectedAccount = accounts.some(account => account.status === 'active')
  const comments = IS_DEMO_MODE ? DEMO_COMMENTS : liveComments.map(comment => {
    const analysis = Array.isArray(comment.analysis) ? comment.analysis[0] : comment.analysis
    return {
      ...comment,
      analysis,
      author: comment.author_name || 'Unknown author',
      status: comment.reply_status === 'published' ? 'replied' : comment.reply_status,
      sentiment: analysis?.sentiment || 'Not analysed',
      intent: analysis?.intent?.replaceAll('_', ' ') || 'Not analysed',
      priority: analysis?.priority || 'Not analysed',
      date: comment.platform_created_at ? new Date(comment.platform_created_at).toLocaleDateString() : '—',
    }
  })
  const filtered = comments.filter(c =>
    !search ||
    c.text.toLowerCase().includes(search.toLowerCase()) ||
    c.author.toLowerCase().includes(search.toLowerCase())
  )

  async function handleSync() {
    setSyncResult(null)
    setSyncResult(await sync())
  }

  async function handleAnalyseBatch() {
    setAnalysisMessage(null)
    const result = await analyseBatch()
    if (!result) return
    const failureReasons = [...new Set(
      (result.results || [])
        .filter(item => item.status === 'failed' && item.error)
        .map(item => item.error)
    )]
    const failureDetail = failureReasons.length
      ? ` Reason: ${failureReasons.slice(0, 2).join(' ')}${failureReasons.length > 2 ? ' Other comments failed for different reasons.' : ''}`
      : ''
    const providerCounts = (result.results || []).reduce((counts, item) => {
      if (item.status !== 'analysed' || !item.analysis?.ai_model) return counts
      const provider = item.analysis.ai_model.split('/')[0]
      counts[provider] = (counts[provider] || 0) + 1
      return counts
    }, {})
    const providerDetail = Object.entries(providerCounts)
      .map(([provider, count]) => `${provider}: ${count}`)
      .join(', ')
    setAnalysisMessage(
      result.analysed === 0 && result.failed === 0
        ? 'All comments are already analysed.'
        : `Analysed ${result.analysed}${providerDetail ? ` (${providerDetail})` : ''}; ${result.failed} failed.${failureDetail}${result.failed ? ' Click “Analyse up to 10” again to retry failed comments.' : result.has_more ? ' Select this again to process the next batch.' : ''}`
    )
  }

  async function handleAnalyseOne(id) {
    const result = await analyse(id)
    if (result) setAnalysisMessage('Comment analysis complete.')
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">Comments</h2>
          <p className="page-subtitle">{IS_DEMO_MODE ? filtered.length : total} total comments</p>
        </div>
        {!IS_DEMO_MODE && <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={analysingBatch || !analysisStatus?.configured}
            onClick={handleAnalyseBatch}>{analysingBatch ? 'Analysing…' : 'Analyse up to 10'}</Button>
          <Button variant="outline" size="sm" disabled={syncing}
            onClick={handleSync}>{syncing ? 'Syncing…' : 'Sync comments'}</Button>
        </div>}
      </div>
      {!IS_DEMO_MODE && analysisStatus && !analysisStatus.configured && (
        <p className="rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800" role="status">
          {analysisStatus.provider === 'gemini'
            ? 'Add GEMINI_API_KEY to backend/.env and restart the backend to enable AI comment analysis.'
            : `The configured AI provider (${analysisStatus.provider}) is not configured or is not supported for comment analysis.`}
        </p>
      )}
      {analysisMessage && <p className="text-sm text-surface-600" role="status">{analysisMessage}</p>}
      {syncResult && (
        <div className="rounded-lg border border-surface-200 bg-surface-50 px-4 py-3 text-sm" role="status">
          <p className="font-medium">
            Sync {syncResult.status}: fetched {syncResult.comments_fetched} comments, added {syncResult.comments_new}, already present {syncResult.comments_duplicate}.
          </p>
          {syncResult.accounts?.filter(account => account.status !== 'completed').map(account => (
            <p key={account.social_account_id} className="mt-1 text-danger-600">
              {account.platform}: {account.error || `sync ${account.status}`}
            </p>
          ))}
        </div>
      )}
      {!IS_DEMO_MODE && total > 25 && <div className="flex items-center justify-end gap-3 text-sm">
        <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => goToPage(page - 1)}>Previous</Button>
        <span className="text-surface-500">Page {page} of {pageCount}</span>
        <Button variant="outline" size="sm" disabled={page >= pageCount || loading} onClick={() => goToPage(page + 1)}>Next</Button>
      </div>}

      {error && <p className="text-sm text-danger-600" role="alert">{error}</p>}
      {!IS_DEMO_MODE && loading && comments.length === 0 && <p className="text-sm text-surface-500">Loading comments…</p>}
      {!IS_DEMO_MODE && !loading && comments.length === 0 && (
        <EmptyState icon={MessageSquare} title="No comments yet"
          desc="Sync a connected account after a Page, channel, or video has at least one comment."
          action={!hasConnectedAccount ? { label: 'Connect Social Accounts', href: '/dashboard/social-accounts' } : undefined} />
      )}

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" />
          <input type="search" placeholder="Search comments…" className="input-base pl-9 h-9 text-sm"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Button variant="outline" size="sm" leftIcon={<Filter size={14} />}>Filter</Button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-100 bg-surface-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wide">Author</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wide">Comment</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wide hidden md:table-cell">Platform</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wide hidden lg:table-cell">Sentiment</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wide hidden lg:table-cell">Intent</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wide hidden xl:table-cell">Priority</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wide">Status</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-surface-500 uppercase tracking-wide hidden xl:table-cell">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50">
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-surface-50 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-surface-800">{c.author}</td>
                  <td className="px-5 py-3.5 text-surface-600 max-w-xs">
                    <p className="truncate">{c.text}</p>
                    {c.analysis?.summary && <p className="mt-1 text-xs text-surface-400 line-clamp-2">{c.analysis.summary}</p>}
                    {!!c.analysis?.topics?.length && <p className="mt-1 text-2xs text-surface-400">Topics: {c.analysis.topics.join(', ')}</p>}
                    {c.analysis?.ai_model && <p className="mt-1 text-2xs text-surface-400">Analysed by {c.analysis.ai_model.split('/')[0]}</p>}
                  </td>
                  <td className="px-5 py-3.5 hidden md:table-cell">
                    <Badge variant={c.platform}>{c.platform}</Badge>
                  </td>
                  <td className="px-5 py-3.5 hidden lg:table-cell">
                    <Badge variant={['positive', 'negative'].includes(c.sentiment) ? c.sentiment : 'neutral'}>{c.sentiment}</Badge>
                    {c.analysis?.sentiment_score != null && <p className="mt-1 text-2xs text-surface-400">Confidence {Math.round(c.analysis.sentiment_score * 100)}%</p>}
                  </td>
                  <td className="px-5 py-3.5 text-surface-500 hidden lg:table-cell">
                    {c.intent}{c.analysis?.language ? <p className="mt-1 text-2xs text-surface-400">Language: {c.analysis.language}</p> : null}
                  </td>
                  <td className="px-5 py-3.5 hidden xl:table-cell">
                    <Badge variant={c.priority === 'high' ? 'danger' : c.priority === 'medium' ? 'warning' : 'neutral'}>{c.priority || 'Not analysed'}</Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant={c.status === 'replied' || c.status === 'approved' ? 'success' : c.status === 'failed' ? 'danger' : 'warning'}>
                      {c.status === 'replied' ? 'Replied' : c.status === 'approved' ? 'Approved' : c.status === 'failed' ? 'Failed' : c.status === 'skipped' ? 'Skipped' : 'Pending'}
                    </Badge>
                    {!IS_DEMO_MODE && !c.analysis && (
                      <Button className="mt-2" variant="ghost" size="xs"
                        disabled={!analysisStatus?.configured || analysingId === c.id}
                        onClick={() => handleAnalyseOne(c.id)}>
                        {analysingId === c.id ? 'Analysing…' : 'Analyse'}
                      </Button>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-surface-400 hidden xl:table-cell">{c.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
