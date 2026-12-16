import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(url, key)

function createAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceRoleKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured')
  return createClient(url, serviceRoleKey)
}

let adminClient: ReturnType<typeof createAdminClient> | undefined

function getAdminClient() {
  adminClient ??= createAdminClient()
  return adminClient
}

export const supabaseAdmin = {
  from: (table: string) => getAdminClient().from(table),
  get storage() {
    return getAdminClient().storage
  },
}

export type { GameRow as Game } from '@/shared/types/game'
export type { StandingRow as Standing } from '@/shared/types/standing'
