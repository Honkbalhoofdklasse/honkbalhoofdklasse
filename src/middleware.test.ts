import { NextRequest } from 'next/server'
import { expect, it, vi } from 'vitest'

const refreshedCookies = [
  { name: 'session.0', value: 'first', options: { path: '/' } },
  { name: 'session.1', value: 'second', options: { path: '/' } },
]

vi.mock('@supabase/ssr', () => ({
  createServerClient: (
    _url: string,
    _key: string,
    { cookies }: { cookies: { setAll: (toSet: typeof refreshedCookies) => void } },
  ) => ({
    auth: {
      getUser: async () => {
        cookies.setAll(refreshedCookies)
        return { data: { user: { email: 'admin@example.com' } } }
      },
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: { email: 'admin@example.com' } }) }),
      }),
    }),
  }),
}))

const { middleware } = await import('./middleware')

it('keeps every part of a refreshed session', async () => {
  const res = await middleware(new NextRequest('https://example.com/admin/photos'))
  expect(res.cookies.getAll().map(({ name, value }) => [name, value])).toEqual([
    ['session.0', 'first'],
    ['session.1', 'second'],
  ])
})
