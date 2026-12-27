import { describe, expect, it } from 'vitest'
import { type SharedSources, sharedGamesSchema, toSchedule } from './sharedSchedule'

type Game = SharedSources['games'][number]

const game = (more: Partial<Game> = {}): Game => ({
  id: 1,
  start: '2027-04-01T19:30',
  uit: 'UVV',
  thuis: 'HCAW',
  us: 0,
  ts: 0,
  soort: 'rs',
  plaats: 'Bussum',
  af: false,
  ...more,
})
const schedule = (games: Game[], more: Partial<SharedSources> = {}) =>
  toSchedule({ games, live: { games: {} }, results: {}, ...more }, 2027)

describe('toSchedule', () => {
  it('uses the names and times of the reserve source', () => {
    expect(schedule([game({ us: 3, ts: 13 })])).toMatchObject([
      {
        id: 1,
        start: '2027-04-01 19:30:00',
        location: 'Bussum',
        awayioc: 'UVV',
        homeioc: 'HCA',
        gamestatus: 3,
        awayruns: 3,
        homeruns: 13,
      },
    ])
  })
  it('never treats the zeros of an open or cancelled game as a result', () => {
    const [open, cancelled] = schedule([game({ open: true }), game({ id: 2, af: true })])
    expect(open).toMatchObject({ gamestatus: 0, home_team: { groupwins: 0, grouplosses: 0 } })
    expect(cancelled.gamestatus).toBe(-1)
  })
  it('follows a live game and takes its final score before the data has it', () => {
    const live = { games: { '1': { f: 'live', k: { us: 2, ts: 1 } } } }
    const [running] = schedule([game({ open: true })], { live })
    expect(running).toMatchObject({ gamestatus: 1, awayruns: 2, homeruns: 1 })
    const [ended] = schedule([game({ open: true })], { live, results: { '1': { us: 4, ts: 1 } } })
    expect(ended).toMatchObject({ gamestatus: 3, awayruns: 4, away_team: { groupwins: 1 } })
  })
  it('counts only league games and keeps ties apart', () => {
    const [first] = schedule([
      game({ us: 1, ts: 2 }),
      game({ id: 2, us: 5, ts: 5 }),
      game({ id: 3, us: 9, ts: 0, soort: 'sf' }),
    ])
    expect(first.home_team).toEqual({ groupwins: 1, grouplosses: 0, groupties: 1, groupgb: 0 })
    expect(first.away_team).toEqual({ groupwins: 0, grouplosses: 1, groupties: 1, groupgb: 1 })
  })
  it('has nothing for a season that is not published yet', () => {
    expect(schedule([game({ start: '2026-04-09T19:30' })])).toEqual([])
  })
  it('refuses data in another shape', () => {
    expect(sharedGamesSchema.safeParse([{ ...game(), us: null }]).success).toBe(false)
  })
})
