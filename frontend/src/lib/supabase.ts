import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl  = import.meta.env.VITE_SUPABASE_URL  as string | undefined
const supabaseAnon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const SUPABASE_CONFIGURED = !!(supabaseUrl && supabaseAnon)

// Only create the real client when both env vars are present.
// This prevents createClient() from throwing on startup.
export const supabase: SupabaseClient = SUPABASE_CONFIGURED
  ? createClient(supabaseUrl!, supabaseAnon!)
  : (null as unknown as SupabaseClient)
