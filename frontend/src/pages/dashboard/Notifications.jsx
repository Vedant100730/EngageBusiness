import { useCallback, useEffect, useState } from 'react'
import { Bell, Check, CheckCheck, LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import Badge from '@/components/common/Badge'
import Button from '@/components/common/Button'
import EmptyState from '@/components/common/EmptyState'
import { notificationsApi } from '@/services/api'

const typeLabel = {
  new_comments: 'New comments',
  negative_feedback: 'Needs attention',
  account_expiry: 'Account expiry',
  reply_failed: 'Reply issue',
  new_insight: 'Business insight',
  pending_replies: 'Pending replies',
  account_disconnected: 'Account disconnected',
  system: 'System',
}

function relatedPath(item) {
  if (item.related_type === 'insight') return '/dashboard/insights'
  if (item.related_type?.startsWith('social_account')) return '/dashboard/social-accounts'
  if (item.related_type?.startsWith('comment')) return '/dashboard/comments'
  return null
}

export default function Notifications() {
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await notificationsApi.list(30, offset)
      setItems(data.items || [])
      setTotal(data.total || 0)
      setUnreadCount(data.unread_count || 0)
    } catch (err) {
      setError(err?.message || 'Could not load notifications.')
    } finally {
      setLoading(false)
    }
  }, [offset])

  useEffect(() => { load() }, [load])

  async function markRead(id) {
    setBusyId(id)
    try {
      const { data } = await notificationsApi.markRead(id)
      setItems(current => current.map(item => item.id === id ? data : item))
      setUnreadCount(current => Math.max(0, current - 1))
    } catch (err) {
      setError(err?.message || 'Could not update this notification.')
    } finally {
      setBusyId('')
    }
  }

  async function markAllRead() {
    setBusyId('all')
    try {
      await notificationsApi.markAllRead()
      setItems(current => current.map(item => ({ ...item, is_read: true })))
      setUnreadCount(0)
    } catch (err) {
      setError(err?.message || 'Could not mark notifications as read.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="page-title">Notifications</h2>
          <p className="page-subtitle">{unreadCount} unread · Updates about comments, account access, replies, and insights.</p>
        </div>
        <Button variant="outline" size="sm" leftIcon={<CheckCheck size={15} />} onClick={markAllRead} disabled={loading || unreadCount === 0 || busyId !== ''}>
          Mark all read
        </Button>
      </div>

      {error && <div role="alert" className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700">{error}</div>}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-surface-500"><LoaderCircle size={18} className="animate-spin" /> Loading notifications…</div>
      ) : items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" desc="New comments, high-priority feedback, expiring account access, reply issues, and business insights will show up here." />
      ) : (
        <div className="divide-y divide-surface-100 overflow-hidden rounded-xl border border-surface-200 bg-white">
          {items.map(item => {
            const path = relatedPath(item)
            return (
              <article key={item.id} className={`flex items-start gap-3 p-4 ${item.is_read ? '' : 'bg-primary-50/40'}`}>
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${item.is_read ? 'bg-surface-200' : 'bg-primary-500'}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-surface-900">{item.title}</h3>
                    <Badge variant={item.type === 'negative_feedback' || item.type === 'reply_failed' ? 'danger' : 'neutral'} size="sm">{typeLabel[item.type] || item.type}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-surface-600">{item.message}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-surface-400">
                    <time dateTime={item.created_at}>{item.created_at ? new Date(item.created_at).toLocaleString() : ''}</time>
                    {path && <Link className="font-medium text-primary-600 hover:text-primary-700" to={path}>View related</Link>}
                  </div>
                </div>
                {!item.is_read && <Button variant="ghost" size="sm" aria-label="Mark notification as read" onClick={() => markRead(item.id)} disabled={busyId !== ''}><Check size={15} /></Button>}
              </article>
            )
          })}
        </div>
      )}

      {!loading && total > 30 && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-surface-500">Showing {offset + 1}–{Math.min(offset + items.length, total)} of {total}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={offset === 0} onClick={() => setOffset(value => Math.max(0, value - 30))}>Previous</Button>
            <Button variant="outline" size="sm" disabled={offset + 30 >= total} onClick={() => setOffset(value => value + 30)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  )
}
