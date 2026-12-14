import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getUser = vi.fn()
const adminRow = vi.fn()
const importedWeeks = vi.fn()

vi.mock('@/shared/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser } }),
}))

vi.mock('@/shared/supabase/legacy', () => ({
  supabaseAdmin: {
    from: (table: string) => {
      if (table === 'admin_users') {
        return { select: () => ({ eq: () => ({ single: adminRow }) }) }
      }
      return { select: () => ({ eq: () => ({ neq: importedWeeks }) }) }
    },
  },
}))

const { GET } = await import('./import-series-list')

describe('GET /api/admin/import-series', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValue({ json: async () => ({ games: [] }) })
    importedWeeks.mockResolvedValue({ data: [] })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetAllMocks()
  })

  it('rejects a visitor without a session', async () => {
    getUser.mockResolvedValue({ data: { user: null } })
    const res = await GET()
    expect(res.status).toBe(401)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a signed-in user who is not a super admin', async () => {
    getUser.mockResolvedValue({ data: { user: { email: 'editor@example.com' } } })
    adminRow.mockResolvedValue({ data: { is_super_admin: false } })
    const res = await GET()
    expect(res.status).toBe(403)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('returns the series list to a super admin', async () => {
    getUser.mockResolvedValue({ data: { user: { email: 'admin@example.com' } } })
    adminRow.mockResolvedValue({ data: { is_super_admin: true } })
    const res = await GET()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ series: [] })
  })
})
