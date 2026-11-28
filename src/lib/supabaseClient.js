import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY wajib diisi di .env')
}

// Only the publishable/anon key is used here. The service role key must never
// be bundled into browser code.
export const supabase = createClient(supabaseUrl, supabaseKey)
export { supabaseUrl }
