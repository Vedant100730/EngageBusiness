/**
 * EngageBusiness — Axios API Client
 *
 * Configured with:
 *  - Base URL from VITE_API_URL
 *  - Automatic Supabase JWT injection on every request
 *  - Consistent error normalisation
 *  - 401 auto-redirect to login
 */
import axios from 'axios'
import { supabase } from '@/lib/supabase'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// ── Request interceptor: attach JWT ──────────────────────────────────────────
api.interceptors.request.use(async (config) => {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.access_token) {
      config.headers.Authorization = `Bearer ${session.access_token}`
    }
  } catch {
    // Supabase not configured or no session — proceed without token
  }
  return config
})

// ── Response interceptor: normalise errors ───────────────────────────────────
api.interceptors.response.use(
  response => response,
  async (error) => {
    const status = error.response?.status

    // 401 — sign out and redirect to login
    if (status === 401) {
      await supabase.auth.signOut()
      window.location.href = '/login'
      return Promise.reject(error)
    }

    // Extract the most useful error message
    const detail = error.response?.data?.detail
    const message = error.response?.data?.message
    const normalised = {
      status,
      message: (typeof detail === 'string' ? detail : message) || 'An unexpected error occurred.',
      raw: error,
    }

    return Promise.reject(normalised)
  }
)

// ── Auth endpoints ────────────────────────────────────────────────────────────
export const authApi = {
  me:     ()    => api.get('/api/v1/auth/me'),
  verify: ()    => api.post('/api/v1/auth/verify', {}),
  status: ()    => api.get('/api/v1/auth/status'),
}

// ── Business endpoints ────────────────────────────────────────────────────────
export const businessApi = {
  getMyBusiness:      ()         => api.get('/api/v1/businesses/me'),
  create:             (data)     => api.post('/api/v1/businesses', data),
  update:             (id, data) => api.put(`/api/v1/businesses/${id}`, data),
  completeOnboarding: (id)       => api.post(`/api/v1/businesses/${id}/complete-onboarding`, {}),
  deactivate:         (id)       => api.delete(`/api/v1/businesses/${id}`),
}

// ── Social Accounts endpoints ─────────────────────────────────────────────────
export const socialAccountsApi = {
  /** GET /api/v1/social-accounts — list all connected accounts */
  list:          ()    => api.get('/api/v1/social-accounts'),
  /** GET /api/v1/social-accounts/overview/status — platform status summary */
  status:        ()    => api.get('/api/v1/social-accounts/overview/status'),
  /** GET /api/v1/social-accounts/:id */
  getById:       (id)  => api.get(`/api/v1/social-accounts/${id}`),
  /** DELETE /api/v1/social-accounts/:id — disconnect */
  disconnect:    (id)  => api.delete(`/api/v1/social-accounts/${id}`),
  /** GET /api/v1/oauth/meta/initiate → returns { authorization_url, state } */
  initiateMetaOAuth:   () => api.get('/api/v1/oauth/meta/initiate'),
  /** GET /api/v1/oauth/google/initiate → returns { authorization_url, state } */
  initiateGoogleOAuth: () => api.get('/api/v1/oauth/google/initiate'),
  /** GET /api/v1/oauth/meta/status */
  metaStatus:    ()    => api.get('/api/v1/oauth/meta/status'),
  /** GET /api/v1/oauth/google/status */
  googleStatus:  ()    => api.get('/api/v1/oauth/google/status'),
}

export const commentsApi = {
  list: (params = {}) => api.get('/api/v1/comments', { params }),
  getById: (id) => api.get(`/api/v1/comments/${id}`),
  update: (id, data) => api.put(`/api/v1/comments/${id}`, data),
  sync: () => api.post('/api/v1/comments/sync', {}, { timeout: 120000 }),
}

export const aiApi = {
  status: () => api.get('/api/v1/ai/status'),
  analyse: (commentId) => api.post(`/api/v1/ai/analyse/${commentId}`, {}, { timeout: 120000 }),
  analyseBatch: (limit = 10) => api.post('/api/v1/ai/analyse/batch', { limit }, { timeout: 240000 }),
  getAnalysis: (commentId) => api.get(`/api/v1/ai/analysis/${commentId}`),
}

export const replyApi = {
  queue: (limit = 50, offset = 0, sentiment = 'all') => api.get('/api/v1/ai/reply/queue', {
    params: { limit, offset, ...(sentiment !== 'all' ? { sentiment } : {}) },
  }),
  generate: (commentId, style) => api.post(`/api/v1/ai/reply/${commentId}`, { style }, { timeout: 120000 }),
  edit: (suggestionId, editedText) => api.put(`/api/v1/ai/reply/suggestions/${suggestionId}`, { edited_text: editedText }),
  regenerate: (suggestionId) => api.post(`/api/v1/ai/reply/suggestions/${suggestionId}/regenerate`, {}, { timeout: 120000 }),
  // The API enforces JSON content type for every mutation. Send an empty JSON
  // object because approval has no fields but still changes server state.
  approve: (suggestionId) => api.post(`/api/v1/ai/reply/suggestions/${suggestionId}/approve`, {}),
  publish: (suggestionId) => api.post(`/api/v1/ai/reply/suggestions/${suggestionId}/publish`, {}, { timeout: 60000 }),
}

export const insightsApi = {
  list: (params = {}) => api.get('/api/v1/insights', { params }),
  generate: () => api.post('/api/v1/insights/generate', {}),
  markRead: (insightId) => api.put(`/api/v1/insights/${insightId}/read`),
  dismiss: (insightId) => api.put(`/api/v1/insights/${insightId}/dismiss`),
}

export const analyticsApi = {
  dashboard: (from, to) => api.get('/api/v1/analytics/dashboard', { params: { from, to } }),
}

export const notificationsApi = {
  list: (limit = 30, offset = 0) => api.get('/api/v1/notifications', { params: { limit, offset } }),
  unreadCount: () => api.get('/api/v1/notifications/unread-count'),
  markRead: (notificationId) => api.put(`/api/v1/notifications/${notificationId}/read`),
  markAllRead: () => api.put('/api/v1/notifications/read-all'),
}

export default api
