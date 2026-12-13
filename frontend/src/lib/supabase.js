/**
 * EngageBusiness — Supabase Browser Client
 *
 * Single shared instance used throughout the frontend.
 * Never import the service role key here — only the anon key.
 */
import { createClient } from '@supabase/supabase-js'

const supabaseUrl  = import.meta.env.VITE_SUPABASE_URL
const supabaseAnon = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnon) {
  console.warn(
    '[EngageBusiness] Supabase credentials not configured. ' +
    'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env. ' +
    'Auth features will not work until these are set.'
  )
}

export const supabase = createClient(
  supabaseUrl  || 'https://placeholder.supabase.co',
  supabaseAnon || 'placeholder-anon-key',
  {
    auth: {
      // Persist session in localStorage (default)
      persistSession: true,
      // Auto-refresh token before it expires
      autoRefreshToken: true,
      // Detect session in URL hash after OAuth / email confirm redirects
      detectSessionInUrl: true,
    },
  }
)
