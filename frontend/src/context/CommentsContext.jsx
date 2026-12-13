import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { aiApi, commentsApi } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { useBusiness } from '@/context/BusinessContext'
import { IS_DEMO_MODE } from '@/utils/constants'

const CommentsContext = createContext(null)

export function CommentsProvider({ children }) {
  const { isAuthenticated, isConfigured } = useAuth()
  const { onboardingComplete } = useBusiness()
  const [comments, setComments] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [analysisStatus, setAnalysisStatus] = useState(null)
  const [analysingId, setAnalysingId] = useState(null)
  const [analysingBatch, setAnalysingBatch] = useState(false)
  const [error, setError] = useState(null)

  const refresh = useCallback(async (params = {}) => {
    if (IS_DEMO_MODE || !isAuthenticated || !isConfigured || !onboardingComplete) return
    setLoading(true)
    setError(null)
    try {
      const { data } = await commentsApi.list({ page, limit: 25, ...params })
      setComments(data.items || [])
      setTotal(data.total || 0)
      aiApi.status().then(({ data: status }) => setAnalysisStatus(status)).catch(() => {})
    } catch (err) {
      setError(err.message || 'Could not load comments.')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, isConfigured, onboardingComplete, page])

  useEffect(() => { refresh() }, [refresh])

  const sync = useCallback(async () => {
    setSyncing(true)
    setError(null)
    try {
      const { data } = await commentsApi.sync()
      await refresh()
      return data
    } catch (err) {
      setError(err.message || 'Could not sync comments.')
      return null
    } finally {
      setSyncing(false)
    }
  }, [refresh])

  const analyse = useCallback(async (id) => {
    setAnalysingId(id)
    setError(null)
    try {
      const { data } = await aiApi.analyse(id)
      await refresh()
      return data
    } catch (err) {
      setError(err.message || 'Could not analyse this comment.')
      return null
    } finally {
      setAnalysingId(null)
    }
  }, [refresh])

  const analyseBatch = useCallback(async () => {
    setAnalysingBatch(true)
    setError(null)
    try {
      const { data } = await aiApi.analyseBatch(10)
      await refresh()
      return data
    } catch (err) {
      setError(err.message || 'Could not analyse comments.')
      return null
    } finally {
      setAnalysingBatch(false)
    }
  }, [refresh])

  const update = useCallback(async (id, values) => {
    const { data } = await commentsApi.update(id, values)
    setComments(current => current.map(item => item.id === id ? data : item))
    return data
  }, [])

  const goToPage = useCallback((nextPage) => {
    setPage(Math.max(1, Math.min(nextPage, Math.max(1, Math.ceil(total / 25)))))
  }, [total])

  return (
    <CommentsContext.Provider value={{ comments, total, page, pageCount: Math.max(1, Math.ceil(total / 25)),
      loading, syncing, error, refresh, sync, update, goToPage,
      analysisStatus, analysingId, analysingBatch, analyse, analyseBatch }}>
      {children}
    </CommentsContext.Provider>
  )
}

export function useComments() {
  const value = useContext(CommentsContext)
  if (!value) throw new Error('useComments must be used within CommentsProvider')
  return value
}
