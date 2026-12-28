import { NextRequest } from 'next/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)
vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'sb_publishable_example')

const { GET, getArticleBySlug } = await import('./newsRoute')

const article = { title: 'Pirates winnen', slug: 'pirates-winnen' }
const list = (query = '') => GET(new NextRequest(`https://example.com/api/news${query}`))
const bySlug = (slug: string) =>
  getArticleBySlug(new NextRequest('https://example.com/api/news/x'), {
    params: Promise.resolve({ slug }),
  })
const requested = () => new URL(String(fetchMock.mock.calls.at(-1)?.[0])).searchParams

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async () => Response.json([article]))
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

it('lists the latest articles without their content', async () => {
  const res = await list()
  expect(await res.json()).toEqual([article])
  expect(res.headers.get('Cache-Control')).toContain('s-maxage=60')
  expect(requested().get('select')).toBe(
    'title,slug,excerpt,cover_image_url,author,published_at,title_en,excerpt_en',
  )
  expect(requested().get('order')).toBe('published_at.desc')
  expect(requested().get('limit')).toBe('40')
})

it('lists every article with its content on request', async () => {
  await list('?include=content')
  expect(requested().get('select')).toContain('content,content_en')
  expect(requested().get('limit')).toBeNull()
})

it('refuses other queries', async () => {
  expect((await list('?include=tags')).status).toBe(400)
  expect(fetchMock).not.toHaveBeenCalled()
})

it('returns one article as a list, like the old address did', async () => {
  const res = await bySlug('pirates-winnen')
  expect(await res.json()).toEqual([article])
  expect(requested().get('slug')).toBe('eq.pirates-winnen')
  expect(requested().get('limit')).toBe('1')
})

it('keeps a hostile slug inside the filter', async () => {
  await bySlug('x&select=*')
  expect(requested().get('slug')).toBe('eq.x&select=*')
  expect(requested().getAll('select')).toHaveLength(1)
})

it('hides the reason when the database refuses', async () => {
  fetchMock.mockImplementation(async () =>
    Response.json({ message: 'Invalid API key' }, { status: 401 }),
  )
  for (const res of [await list(), await bySlug('pirates-winnen')]) {
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ error: 'News is unavailable' })
    expect(res.headers.get('Cache-Control')).toBeNull()
  }
})
