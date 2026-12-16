import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const createClient = vi.fn((_url: string, key: string) => ({ from: () => key, storage: key }))
vi.mock('@supabase/supabase-js', () => ({ createClient }))

describe('supabaseAdmin', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'public-key')
  })
  afterEach(() => vi.unstubAllEnvs())

  it.each([undefined, ''])('throws on use when the service role key is %j', async (missing) => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', missing)
    const { supabase, supabaseAdmin } = await import('./legacy')
    expect(supabase.from('games')).toBe('public-key')
    expect(() => supabaseAdmin.from('subscribers')).toThrow('SUPABASE_SERVICE_ROLE_KEY')
    expect(() => supabaseAdmin.storage).toThrow('SUPABASE_SERVICE_ROLE_KEY')
  })

  it('uses the service role key when it is set', async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-key')
    const { supabaseAdmin } = await import('./legacy')
    expect(supabaseAdmin.from('subscribers')).toBe('service-key')
    expect(supabaseAdmin.storage).toBe('service-key')
  })
})
