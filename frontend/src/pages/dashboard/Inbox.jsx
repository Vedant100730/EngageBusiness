import { useState } from 'react'
import {
  Search, Filter, RefreshCw, Inbox as InboxIcon,
  MessageSquare, ChevronDown, ExternalLink, Bot
} from 'lucide-react'
import Button from '@/components/common/Button'
import Badge from '@/components/common/Badge'
import EmptyState from '@/components/common/EmptyState'
import { IS_DEMO_MODE } from '@/utils/constants'
import { useComments } from '@/context/CommentsContext'

const FILTERS = [
  { key: 'all',       label: 'All' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook',  label: 'Facebook' },
  { key: 'youtube',   label: 'YouTube' },
  { key: 'pending',   label: 'Pending' },
  { key: 'replied',   label: 'Replied' },
  { key: 'positive',  label: 'Positive' },
  { key: 'negative',  label: 'Negative' },
]

const SORT_OPTIONS = [
  { key: 'newest', label: 'Newest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'negative', label: 'Negative sentiment first' },
  { key: 'priority', label: 'Highest priority first' },
]

function getCommentTimestamp(comment) {
  const parsed = Date.parse(comment.platform_created_at || comment.created_at || '')
  if (Number.isFinite(parsed)) return parsed
  const relative = String(comment.time || '').match(/(\d+)\s*(min|minute|hr|hour|day)/i)
  if (!relative) return 0
  const units = { min: 60_000, minute: 60_000, hr: 3_600_000, hour: 3_600_000, day: 86_400_000 }
  return Date.now() - Number(relative[1]) * (units[relative[2].toLowerCase()] || 0)
}

const DEMO_COMMENTS = [
  { id: 1,  author: 'Sarah M.',     platform: 'instagram', post: 'Summer Collection Post',    text: 'Love this product! The quality is absolutely amazing 🎉 Already ordered two more!',                  sentiment: 'positive', intent: 'Appreciation',     status: 'pending',  time: '2 min ago',  avatar: 'S' },
  { id: 2,  author: 'John D.',      platform: 'facebook',  post: 'Product Launch Video',      text: 'When will the new size be available? I have been waiting for weeks now.',                             sentiment: 'neutral',  intent: 'Product Inquiry',  status: 'pending',  time: '8 min ago',  avatar: 'J' },
  { id: 3,  author: 'Priya K.',     platform: 'youtube',   post: 'How-To Tutorial #12',       text: 'I had an issue with my last order. The item arrived damaged and I cannot get support.',               sentiment: 'negative', intent: 'Complaint',        status: 'pending',  time: '15 min ago', avatar: 'P' },
  { id: 4,  author: 'Carlos R.',    platform: 'instagram', post: 'Behind the Scenes',         text: 'Best customer service I have experienced with any brand. You guys are amazing!',                     sentiment: 'positive', intent: 'Appreciation',     status: 'replied',  time: '22 min ago', avatar: 'C' },
  { id: 5,  author: 'Emma L.',      platform: 'facebook',  post: 'Weekly Update',             text: 'Do you offer international shipping? I am in Germany and would love to order.',                      sentiment: 'neutral',  intent: 'Service Inquiry',  status: 'pending',  time: '1 hr ago',   avatar: 'E' },
  { id: 6,  author: 'Mike T.',      platform: 'youtube',   post: 'Product Review Video',      text: 'The price point is a bit high compared to competitors. Any discounts available?',                    sentiment: 'neutral',  intent: 'Price Inquiry',    status: 'replied',  time: '2 hrs ago',  avatar: 'M' },
  { id: 7,  author: 'Aisha N.',     platform: 'instagram', post: 'New Arrivals',              text: 'I wish you had more color options! Please consider adding navy blue to the range.',                   sentiment: 'neutral',  intent: 'Suggestion',       status: 'pending',  time: '3 hrs ago',  avatar: 'A' },
  { id: 8,  author: 'David W.',     platform: 'facebook',  post: 'Customer Story Feature',   text: 'Absolutely terrible experience. Product broke after two uses and no one is responding to emails.',    sentiment: 'negative', intent: 'Complaint',        status: 'pending',  time: '4 hrs ago',  avatar: 'D' },
]

export default function Inbox() {
  const [activeFilter, setActiveFilter] = useState('all')
  const [search, setSearch]             = useState('')
  const [sortBy, setSortBy]             = useState('newest')
  const [sortOpen, setSortOpen]         = useState(false)
  const [selected, setSelected]         = useState(null)
  const {
    comments: liveComments, total, page, pageCount, loading, syncing, error, sync, goToPage,
    analysisStatus, analysingId, analyse,
  } = useComments()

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
      post: comment.social_post?.title || comment.social_post?.platform_post_id || 'Social post',
      postUrl: comment.social_post?.post_url,
      time: comment.platform_created_at ? new Date(comment.platform_created_at).toLocaleString() : 'Unknown time',
      avatar: (comment.author_name || '?').slice(0, 1).toUpperCase(),
    }
  })

  const filtered = comments.filter(c => {
    const matchesFilter =
      activeFilter === 'all'      ? true :
      activeFilter === 'pending'  ? c.status === 'pending' :
      activeFilter === 'replied'  ? c.status === 'replied' :
      activeFilter === 'positive' ? c.sentiment === 'positive' :
      activeFilter === 'negative' ? c.sentiment === 'negative' :
      c.platform === activeFilter

    const matchesSearch = !search ||
      c.text.toLowerCase().includes(search.toLowerCase()) ||
      c.author.toLowerCase().includes(search.toLowerCase())

    return matchesFilter && matchesSearch
  }).sort((a, b) => {
    const newestFirst = () => getCommentTimestamp(b) - getCommentTimestamp(a)
    if (sortBy === 'oldest') return -newestFirst()
    if (sortBy === 'negative') {
      const rank = { negative: 0, neutral: 1, positive: 2 }
      return (rank[a.sentiment] ?? 3) - (rank[b.sentiment] ?? 3) || newestFirst()
    }
    if (sortBy === 'priority') {
      const rank = { high: 0, medium: 1, low: 2 }
      return (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3) || newestFirst()
    }
    return newestFirst()
  })
  const hasAnalysedComments = comments.some(comment => comment.analysis)
  const visibleFilters = IS_DEMO_MODE || hasAnalysedComments
    ? FILTERS
    : FILTERS.filter(({ key }) => !['positive', 'negative'].includes(key))

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">Unified Inbox</h2>
          <p className="page-subtitle">{IS_DEMO_MODE ? filtered.length : total} comment{(IS_DEMO_MODE ? filtered.length : total) !== 1 ? 's' : ''} shown</p>
        </div>
        {!IS_DEMO_MODE && <Button variant="outline" size="sm" leftIcon={<RefreshCw size={14} />}
          disabled={syncing} onClick={async () => { await sync() }}>
          {syncing ? 'Syncing…' : 'Sync Now'}
        </Button>}
      </div>

      {error && <p className="text-sm text-danger-600" role="alert">{error}</p>}
      {!IS_DEMO_MODE && analysisStatus && !analysisStatus.configured && (
        <p className="rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800" role="status">
          {analysisStatus.provider === 'gemini'
            ? 'Add GEMINI_API_KEY or GROQ_API_KEY to backend/.env and restart the backend to enable AI comment analysis.'
            : `The configured AI provider (${analysisStatus.provider}) is not configured or is not supported for comment analysis.`}
        </p>
      )}
      {!IS_DEMO_MODE && loading && comments.length === 0 && <p className="text-sm text-surface-500">Loading comments…</p>}
      {!IS_DEMO_MODE && !loading && comments.length === 0 && (
        <EmptyState icon={InboxIcon} title="Your inbox is empty"
          desc="Connect a social account, then sync to retrieve its comments."
          action={{ label: 'Connect Social Accounts', href: '/dashboard/social-accounts' }} />
      )}

      {/* Search + filter bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" />
          <input
            type="search"
            placeholder="Search comments or authors…"
            className="input-base pl-9 h-9 text-sm"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="relative shrink-0">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Filter size={14} />}
            rightIcon={<ChevronDown size={12} className={sortOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />}
            onClick={() => setSortOpen(open => !open)}
            aria-haspopup="menu"
            aria-expanded={sortOpen}
          >
            Sort: {SORT_OPTIONS.find(option => option.key === sortBy)?.label}
          </Button>
          {sortOpen && <div role="menu" aria-label="Sort comments" className="absolute right-0 z-20 mt-2 min-w-56 overflow-hidden rounded-xl border border-surface-200 bg-white p-1 shadow-card-lg">
            {SORT_OPTIONS.map(option => <button
              key={option.key}
              type="button"
              role="menuitemradio"
              aria-checked={sortBy === option.key}
              onClick={() => { setSortBy(option.key); setSortOpen(false) }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${sortBy === option.key ? 'bg-primary-50 font-medium text-primary-700' : 'text-surface-700 hover:bg-surface-50'}`}
            >
              {option.label}{sortBy === option.key && <span aria-hidden="true">✓</span>}
            </button>)}
          </div>}
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {visibleFilters.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveFilter(key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 ${
              activeFilter === key
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white border border-surface-200 text-surface-600 hover:border-surface-300 hover:text-surface-800'
            }`}
          >
            {label}
            {key === 'pending' && (
              <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-2xs font-bold ${
                activeFilter === key ? 'bg-white/20' : 'bg-warning-100 text-warning-700'
              }`}>
                {comments.filter(c => c.status === 'pending').length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Comments list */}
      {filtered.length === 0 && (IS_DEMO_MODE || !loading) ? (
        <EmptyState
          icon={MessageSquare}
          title="No comments match your filter"
          desc="Try adjusting your search or filter to see more results."
          size="sm"
        />
      ) : filtered.length > 0 ? (
        <div className="card divide-y divide-surface-100 overflow-hidden">
          {filtered.map(comment => (
            <CommentRow
              key={comment.id}
              comment={comment}
              selected={selected === comment.id}
              isDemo={IS_DEMO_MODE}
              canAnalyse={analysisStatus?.configured}
              isAnalysing={analysingId === comment.id}
              onAnalyse={() => analyse(comment.id)}
              onSelect={() => setSelected(id => id === comment.id ? null : comment.id)}
            />
          ))}
        </div>
      ) : null}
      {!IS_DEMO_MODE && total > 25 && <div className="flex items-center justify-end gap-3 text-sm">
        <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => goToPage(page - 1)}>Previous</Button>
        <span className="text-surface-500">Page {page} of {pageCount}</span>
        <Button variant="outline" size="sm" disabled={page >= pageCount || loading} onClick={() => goToPage(page + 1)}>Next</Button>
      </div>}
    </div>
  )
}

function CommentRow({ comment, selected, onSelect, isDemo, canAnalyse, isAnalysing, onAnalyse }) {
  const { author, platform, post, postUrl, text, sentiment, intent, priority, analysis, status, time, avatar } = comment
  const statusLabel = status === 'replied' ? 'Replied' : status === 'approved' ? 'Approved' :
    status === 'failed' ? 'Failed' : status === 'skipped' ? 'Skipped' : 'Pending'

  return (
    <div
      className={`px-5 py-4 cursor-pointer transition-colors ${
        selected ? 'bg-primary-50' : 'hover:bg-surface-50'
      }`}
      onClick={onSelect}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="w-9 h-9 rounded-full bg-gradient-brand flex items-center justify-center shrink-0 mt-0.5">
          <span className="text-sm text-white font-bold">{avatar}</span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-sm font-semibold text-surface-900">{author}</span>
            <Badge variant={platform}>{platform}</Badge>
            <Badge variant={sentiment === 'neutral' ? 'neutral' : sentiment === 'positive' || sentiment === 'negative' ? sentiment : 'neutral'}>{sentiment}</Badge>
            <span className="text-xs text-surface-400">{intent}</span>
            {priority && priority !== 'Not analysed' && (
              <Badge variant={priority === 'high' ? 'danger' : priority === 'medium' ? 'warning' : 'neutral'}>Priority: {priority}</Badge>
            )}
          </div>
          <p className={`text-sm text-surface-600 ${selected ? '' : 'line-clamp-1'}`}>{text}</p>
          {selected && analysis?.summary && (
            <div className="mt-2 rounded-lg bg-surface-50 px-3 py-2 text-xs text-surface-600">
              <p><span className="font-medium">Summary:</span> {analysis.summary}</p>
              {analysis.topics?.length > 0 && <p className="mt-1"><span className="font-medium">Topics:</span> {analysis.topics.join(', ')}</p>}
              <p className="mt-1 text-surface-400">
                {analysis.language ? `Language: ${analysis.language}` : ''}
                {analysis.sentiment_score != null ? `${analysis.language ? ' · ' : ''}Confidence: ${Math.round(analysis.sentiment_score * 100)}%` : ''}
              </p>
            </div>
          )}
          {!selected && (
            <p className="text-xs text-surface-400 mt-1 truncate">
              On: {post}
            </p>
          )}

          {/* Expanded actions */}
          {selected && (
            <div className="mt-3 pt-3 border-t border-surface-100 flex items-center gap-2 flex-wrap">
              <p className="text-xs text-surface-400 mr-auto">On: <span className="text-surface-600">{post}</span></p>
              {isDemo ? <>
                <Button variant="outline" size="xs" leftIcon={<ExternalLink size={12} />}>View Post</Button>
                <Button variant="primary" size="xs" leftIcon={<Bot size={12} />}>Generate Reply</Button>
              </> : <>
                {!analysis && <Button variant="primary" size="xs" leftIcon={<Bot size={12} />}
                  disabled={!canAnalyse || isAnalysing} onClick={onAnalyse}>
                  {isAnalysing ? 'Analysing…' : 'Analyse comment'}
                </Button>}
                {postUrl && /^https:\/\/(www\.)?(facebook\.com|instagram\.com|youtube\.com)\//.test(postUrl) && (
                  <a className="btn btn-outline btn-xs" href={postUrl} target="_blank" rel="noreferrer">
                    <ExternalLink size={12} /> View Post
                  </a>
                )}
              </>}
            </div>
          )}
        </div>

        {/* Meta */}
        <div className="shrink-0 text-right space-y-1">
          <p className="text-xs text-surface-400">{time}</p>
          <Badge variant={status === 'replied' || status === 'approved' ? 'success' : status === 'failed' ? 'danger' : 'warning'}>
            {statusLabel}
          </Badge>
        </div>
      </div>
    </div>
  )
}
