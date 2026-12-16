import { beforeEach, expect, it, vi } from 'vitest'

const exchangeCodeForSession = vi.fn()
vi.mock('@/shared/supabase/server', () => ({
  createClient: async () => ({ auth: { exchangeCodeForSession } }),
}))

const { GET } = await import('./auth-callback')
const callback = async (query: string) => {
  const res = await GET(new Request(`https://spel.example.com/admin/auth/callback${query}`))
  return [res.status, res.headers.get('location')]
}

beforeEach(() => vi.resetAllMocks())

it('keeps the visitor on the host where the login started', async () => {
  exchangeCodeForSession.mockResolvedValue({ error: null })
  expect(await callback('?code=abc')).toEqual([307, '/admin'])
  expect(exchangeCodeForSession).toHaveBeenCalledWith('abc')
})

it.each(['', '?error=access_denied', '?error=access_denied&code=abc'])(
  'returns to the login page for %j',
  async (query) => {
    expect(await callback(query)).toEqual([307, '/admin/login?error=auth'])
    expect(exchangeCodeForSession).not.toHaveBeenCalled()
  },
)

it('returns to the login page when the code is refused', async () => {
  exchangeCodeForSession.mockResolvedValue({ error: new Error('expired') })
  expect(await callback('?code=old')).toEqual([307, '/admin/login?error=auth'])
})
