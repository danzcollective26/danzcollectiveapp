import { createClient } from 'npm:@supabase/supabase-js@2.119.0'
import { studioNightsHandler } from './handler.ts'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})
Deno.serve(studioNightsHandler({
  keyHash: async () => {
    const { data, error } = await admin.rpc('danz_studio_nights_key')
    return error || typeof data !== 'string' ? null : data
  },
  sync: async nights => {
    const { data, error } = await admin.rpc('danz_sync_studio_nights', { p_nights: nights })
    if (error) { console.error('studio-nights', error.code); return null }
    return data as { updated: number; hidden: number }
  },
}))
