import { createServerClient } from '@supabase/ssr'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const PROJECT_URL = 'https://example.supabase.co'
const PUBLISHABLE_KEY = 'sb_publishable_example'
const SECRET_KEY = 'sb_secret_example'

const fetchMock = vi.fn(async (_input: unknown, _init?: RequestInit) => Response.json([]))

const sentKeys = () => {
  const headers = new Headers(fetchMock.mock.calls.at(-1)?.[1]?.headers)
  return { apikey: headers.get('apikey'), authorization: headers.get('Authorization') }
}

beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', PROJECT_URL)
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', PUBLISHABLE_KEY)
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', SECRET_KEY)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('reads public tables with the publishable key', async () => {
  const { supabase } = await import('./legacy')
  await supabase.from('standings').select('team_id')
  expect(sentKeys()).toEqual({
    apikey: PUBLISHABLE_KEY,
    authorization: `Bearer ${PUBLISHABLE_KEY}`,
  })
})

it('writes tables and player photos with the secret key', async () => {
  const { supabaseAdmin } = await import('./legacy')
  const secret = { apikey: SECRET_KEY, authorization: `Bearer ${SECRET_KEY}` }
  await supabaseAdmin.from('subscribers').select('email')
  expect(sentKeys()).toEqual(secret)
  await supabaseAdmin.storage.from('player-photos').upload('player.webp', new Blob(['photo']))
  expect(sentKeys()).toEqual(secret)
})

it('acts as the signed-in player, not as the key', async () => {
  const session = {
    access_token: 'header.player.signature',
    refresh_token: 'refresh',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: 'player' },
  }
  const value = `base64-${Buffer.from(JSON.stringify(session)).toString('base64url')}`
  const db = createServerClient(PROJECT_URL, PUBLISHABLE_KEY, {
    cookies: { getAll: () => [{ name: 'sb-example-auth-token', value }], setAll: () => {} },
  })
  await db.rpc('save_franchise_career', { p_slot: 1 })
  expect(sentKeys()).toEqual({
    apikey: PUBLISHABLE_KEY,
    authorization: `Bearer ${session.access_token}`,
  })
})
