import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getUser = vi.fn()
const adminRow = vi.fn()
const photoRows = vi.fn()
const fetchGscData = vi.fn()

vi.mock('@/shared/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser } }),
}))
vi.mock('@/features/admin/api/search-console', () => ({ fetchGscData }))
vi.mock('@/shared/supabase/legacy', () => ({
  supabaseAdmin: {
    from: (table: string) =>
      table === 'admin_users'
        ? { select: () => ({ eq: () => ({ single: adminRow }) }) }
        : { select: photoRows },
  },
}))

const photos = await import('./photos')
const upload = await import('./upload-photo')
const compress = await import('./compress-photo')
const gsc = await import('./gsc')
const streams = await import('./streams')

const request = (method = 'GET') =>
  new NextRequest('http://localhost/api/admin', {
    method,
    headers: { 'x-admin-password': 'old-password' },
  })

const routes: [string, () => Promise<Response>][] = [
  ['GET photos', () => photos.GET()],
  ['PATCH photos', () => photos.PATCH(request('PATCH'))],
  ['DELETE photos', () => photos.DELETE(request('DELETE'))],
  ['POST upload-photo', () => upload.POST(request('POST'))],
  ['POST compress-photo', () => compress.POST(request('POST'))],
  ['GET gsc', () => gsc.GET(request())],
  ['GET streams', () => streams.GET()],
  ['POST streams', () => streams.POST(request('POST'))],
  ['PATCH streams', () => streams.PATCH(request('PATCH'))],
  ['DELETE streams', () => streams.DELETE(request('DELETE'))],
]

describe('admin routes', () => {
  beforeEach(() => {
    vi.stubEnv('ADMIN_PASSWORD', 'old-password')
    getUser.mockResolvedValue({ data: { user: { email: 'editor@example.com' } } })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetAllMocks()
  })

  it.each(routes)('%s rejects the old shared password without a session', async (_name, call) => {
    getUser.mockResolvedValue({ data: { user: null } })
    expect((await call()).status).toBe(401)
    expect(adminRow).not.toHaveBeenCalled()
  })

  it.each(routes)('%s rejects a Google account that is not an admin', async (_name, call) => {
    adminRow.mockResolvedValue({ data: null })
    expect((await call()).status).toBe(401)
  })

  it.each(routes)('%s rejects an admin without this permission', async (_name, call) => {
    adminRow.mockResolvedValue({ data: { can_highlights: true, is_super_admin: false } })
    expect((await call()).status).toBe(403)
    expect(photoRows).not.toHaveBeenCalled()
    expect(fetchGscData).not.toHaveBeenCalled()
  })

  it.each([{ can_photos: true }, { is_super_admin: true }])(
    'shows photos to %j',
    async (grants) => {
      adminRow.mockResolvedValue({ data: grants })
      photoRows.mockResolvedValue({ data: [{ player_name: 'Jan' }] })
      const res = await photos.GET()
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual([{ player_name: 'Jan' }])
    },
  )

  it('shows analytics to an admin with can_analytics', async () => {
    adminRow.mockResolvedValue({ data: { can_analytics: true } })
    fetchGscData.mockResolvedValue({ totals: {} })
    expect((await gsc.GET(request())).status).toBe(200)
  })
})
