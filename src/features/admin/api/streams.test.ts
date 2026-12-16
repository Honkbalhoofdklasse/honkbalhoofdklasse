import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const requireAdmin = vi.fn()
const insert = vi.fn()
const update = vi.fn()
const remove = vi.fn()

const games = [
  { id: 1, home_team_id: 'neptunus' },
  { id: 2, home_team_id: 'hcaw' },
]
const streams = [
  { id: 11, game_id: 1 },
  { id: 12, game_id: 2 },
  { id: 13, game_id: null },
]

vi.mock('@/features/admin/api/require-admin', () => ({ requireAdmin }))
vi.mock('@/shared/supabase/legacy', () => ({
  supabaseAdmin: {
    from: (table: string) => ({
      select: () => ({
        eq: (_column: string, id: number) => ({
          maybeSingle: async () => ({
            data: (table === 'games' ? games : streams).find((row) => row.id === id) ?? null,
          }),
        }),
      }),
      insert: (row: unknown) => {
        insert(row)
        return { select: () => ({ single: async () => ({ data: row, error: null }) }) }
      },
      update: (fields: unknown) => ({
        eq: async (_column: string, id: number) => {
          update(id, fields)
          return { error: null }
        },
      }),
      delete: () => ({
        eq: async (_column: string, id: number) => {
          remove(id)
          return { error: null }
        },
      }),
    }),
  },
}))

const { DELETE, PATCH, POST } = await import('./streams')

const request = (body: unknown) =>
  new NextRequest('http://localhost/api/admin/streams', {
    method: 'POST',
    body: JSON.stringify(body),
  })
const signInAs = (admin: { is_super_admin: boolean; stream_team: string | null }) =>
  requireAdmin.mockResolvedValue({ admin, denied: null })

const url = 'https://www.youtube.com/watch?v=abc'
const newStream = {
  title: 'HCAW vs Neptunus',
  stream_url: url,
  platform: 'youtube',
  game_id: 1,
  scheduled_at: '2026-04-02T14:00:00',
}

beforeEach(() => vi.clearAllMocks())

describe('club streamer', () => {
  beforeEach(() => signInAs({ is_super_admin: false, stream_team: 'neptunus' }))

  it('adds, changes and removes a stream of the own club', async () => {
    expect((await POST(request(newStream))).status).toBe(200)
    expect(insert).toHaveBeenCalledWith({ ...newStream, is_live: false })
    expect((await PATCH(request({ id: 11, stream_url: url }))).status).toBe(200)
    expect(update).toHaveBeenCalledWith(11, { stream_url: url })
    expect((await DELETE(request({ id: 11 }))).status).toBe(200)
    expect(remove).toHaveBeenCalledWith(11)
  })

  it.each([12, 13, 99])('cannot change or remove stream %i', async (id) => {
    expect((await PATCH(request({ id, stream_url: url }))).status).toBe(403)
    expect((await DELETE(request({ id }))).status).toBe(403)
    expect(update).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
  })

  it.each([2, 99, null])('cannot add a stream to game %j', async (game_id) => {
    expect((await POST(request({ ...newStream, game_id }))).status).toBe(403)
    expect(insert).not.toHaveBeenCalled()
  })
})

describe('streamer for all clubs', () => {
  it.each([
    { is_super_admin: false, stream_team: null },
    { is_super_admin: true, stream_team: 'neptunus' },
  ])('changes any stream as %j', async (admin) => {
    signInAs(admin)
    expect((await PATCH(request({ id: 12, stream_url: url }))).status).toBe(200)
    expect((await DELETE(request({ id: 13 }))).status).toBe(200)
  })
})

describe('stream fields', () => {
  beforeEach(() => signInAs({ is_super_admin: true, stream_team: null }))

  it('ignores fields that are not editable', async () => {
    await PATCH(request({ id: 12, stream_url: url, game_id: 1, is_live: true, created_at: 'x' }))
    expect(update).toHaveBeenCalledWith(12, { stream_url: url })
  })

  it.each([{ id: 12 }, { id: 12, is_live: true }, { id: '12', stream_url: url }, null])(
    'rejects %j',
    async (body) => {
      expect((await PATCH(request(body))).status).toBe(400)
    },
  )

  it.each(['javascript:alert(1)', 'http://youtube.com/x', 'youtube.com/x', ''])(
    'rejects stream url %j',
    async (stream_url) => {
      expect((await POST(request({ ...newStream, stream_url }))).status).toBe(400)
      expect((await PATCH(request({ id: 12, stream_url }))).status).toBe(400)
    },
  )
})
