import { describe, expect, it } from 'vitest'
import { isImportRound, planImport } from './scheduleImport'
import type { SteGame } from './sync'

const game = (more: Partial<SteGame> = {}): SteGame => ({
  id: 200001,
  gamestatus: 0,
  start: '2027-04-01 19:30:00',
  location: 'Bussum',
  homeruns: 0,
  awayruns: 0,
  homeioc: 'HCA',
  awayioc: 'UVV',
  ...more,
})
const known = {
  id: 1,
  external_id: '200001',
  status: 'scheduled',
  game_date: '2027-04-01',
  game_time: '19:30:00',
}

describe('planImport', () => {
  it('adds a new game once', () => {
    const { inserts } = planImport([game()], [], 2027)
    expect(inserts).toMatchObject([
      { external_id: '200001', season: 2027, home_team_id: 'hcaw', away_team_id: 'uvv' },
    ])
    expect(planImport([game()], [known], 2027)).toEqual({ inserts: [], moves: [] })
  })
  it('skips other seasons, unknown clubs and cancelled games', () => {
    const wrong = [{ start: '2026-04-01 19:30:00' }, { homeioc: 'XYZ' }, { gamestatus: -1 }]
    expect(planImport(wrong.map(game), [], 2027).inserts).toEqual([])
  })
  it('moves a game only while it is scheduled', () => {
    const moved = game({ start: '2027-04-02 20:00:00' })
    expect(planImport([moved], [known], 2027).moves).toEqual([
      { id: 1, patch: { game_date: '2027-04-02', game_time: '20:00:00' } },
    ])
    expect(planImport([moved], [{ ...known, status: 'final' }], 2027).moves).toEqual([])
  })
})

describe('isImportRound', () => {
  it('is one cron round a day', () => {
    const rounds = Array.from({ length: 720 }, (_, i) => Date.UTC(2027, 0, 5) + i * 120_000)
    expect(rounds.filter(isImportRound)).toHaveLength(1)
  })
})
