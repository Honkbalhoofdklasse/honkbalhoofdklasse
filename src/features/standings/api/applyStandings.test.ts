import { beforeEach, describe, expect, it, vi } from 'vitest'
import { applyStandings } from './applyStandings'

const db = vi.hoisted(() => ({
  read: { data: [] as unknown[] | null, error: null as unknown },
  inserts: [] as unknown[],
  updates: [] as unknown[],
}))

vi.mock('@/shared/supabase/legacy', () => ({
  supabaseAdmin: {
    from: () => ({
      select: () => ({ eq: async () => db.read }),
      insert: async (row: unknown) => {
        db.inserts.push(row)
        return { error: null }
      },
      update: (row: unknown) => ({
        eq: () => ({
          eq: async () => {
            db.updates.push(row)
            return { error: null }
          },
        }),
      }),
    }),
  },
}))

const record = { wins: 1, losses: 0, ties: 0, games_played: 1, games_behind: 0 }

describe('applyStandings', () => {
  beforeEach(() => {
    db.read = { data: [], error: null }
    db.inserts = []
    db.updates = []
  })

  it('adds the rows of a new season', async () => {
    expect(await applyStandings({ hcaw: record }, 2027)).toBe(1)
    expect(db.inserts).toMatchObject([{ team_id: 'hcaw', season: 2027, wins: 1, win_pct: 1 }])
    expect(db.inserts[0]).not.toHaveProperty('team_name')
    expect(db.updates).toEqual([])
  })
  it('updates a row that exists and leaves an equal one alone', async () => {
    db.read.data = [
      { team_id: 'hcaw', ...record, wins: 0 },
      { team_id: 'uvv', ...record },
    ]
    expect(await applyStandings({ hcaw: record, uvv: record }, 2027)).toBe(1)
    expect(db.inserts).toEqual([])
    expect(db.updates).toHaveLength(1)
  })
  it('writes nothing when the current rows cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    db.read = { data: null, error: { message: 'down' } }
    expect(await applyStandings({ hcaw: record }, 2027)).toBe(0)
    expect(db.inserts).toEqual([])
  })
})
