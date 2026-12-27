import { z } from 'zod'
import type { SteGame } from './sync'

const LEAGUE_ROUND = 'rs'
const CANCELLED = -1
const SCHEDULED = 0
const LIVE = 1
const FINAL = 3

const runs = z.number().int().nonnegative()

export const sharedGamesSchema = z.array(
  z.object({
    id: z.number().int(),
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
    uit: z.string(),
    thuis: z.string(),
    us: runs,
    ts: runs,
    soort: z.string(),
    plaats: z.string(),
    af: z.boolean(),
    open: z.boolean().optional(),
  }),
)

export const sharedLiveSchema = z.object({
  games: z.record(
    z.string(),
    z.object({ f: z.string(), k: z.object({ us: runs, ts: runs }).optional() }),
  ),
})

export const sharedResultsSchema = z.record(z.string(), z.object({ us: runs, ts: runs }))

type SharedGame = z.infer<typeof sharedGamesSchema>[number]

export type SharedSources = {
  games: SharedGame[]
  live: z.infer<typeof sharedLiveSchema>
  results: z.infer<typeof sharedResultsSchema>
}

type Outcome = { gamestatus: number; awayruns: number; homeruns: number }
type TeamRecord = { wins: number; losses: number; ties: number }

const APP_CODE_TO_IOC: Record<string, string> = { HCAW: 'HCA' }
const iocOf = (code: string) => APP_CODE_TO_IOC[code] ?? code

function outcomeOf(game: SharedGame, { live, results }: SharedSources): Outcome {
  if (game.af) return { gamestatus: CANCELLED, awayruns: 0, homeruns: 0 }
  if (!game.open) return { gamestatus: FINAL, awayruns: game.us, homeruns: game.ts }
  const result = results[game.id]
  if (result) return { gamestatus: FINAL, awayruns: result.us, homeruns: result.ts }
  const current = live.games[game.id]
  if (current?.f === 'live') {
    return { gamestatus: LIVE, awayruns: current.k?.us ?? 0, homeruns: current.k?.ts ?? 0 }
  }
  return { gamestatus: SCHEDULED, awayruns: 0, homeruns: 0 }
}

function leagueRecords(games: SharedGame[], outcomes: Map<number, Outcome>) {
  const records = new Map<string, TeamRecord>()
  const recordOf = (code: string) => {
    const record = records.get(code) ?? { wins: 0, losses: 0, ties: 0 }
    records.set(code, record)
    return record
  }
  for (const game of games) {
    const away = recordOf(game.uit)
    const home = recordOf(game.thuis)
    const outcome = outcomes.get(game.id)
    if (game.soort !== LEAGUE_ROUND || outcome?.gamestatus !== FINAL) continue
    if (outcome.awayruns === outcome.homeruns) {
      away.ties++
      home.ties++
      continue
    }
    const [winner, loser] = outcome.awayruns > outcome.homeruns ? [away, home] : [home, away]
    winner.wins++
    loser.losses++
  }
  return records
}

function groupStandings(records: Map<string, TeamRecord>) {
  const winRate = ({ wins, losses }: TeamRecord) => wins / Math.max(1, wins + losses)
  const [leader] = [...records.values()].sort(
    (a, b) => winRate(b) - winRate(a) || a.losses - b.losses || b.wins - a.wins,
  )
  return (code: string): SteGame['home_team'] => {
    const record = records.get(code)
    if (!record) return undefined
    return {
      groupwins: record.wins,
      grouplosses: record.losses,
      groupties: record.ties,
      groupgb: (leader.wins - record.wins + record.losses - leader.losses) / 2,
    }
  }
}

export function toSchedule(sources: SharedSources, season: number): SteGame[] {
  const games = sources.games.filter((game) => game.start.startsWith(`${season}-`))
  const outcomes = new Map(games.map((game) => [game.id, outcomeOf(game, sources)]))
  const standingOf = groupStandings(leagueRecords(games, outcomes))
  return games.map((game) => ({
    id: game.id,
    start: `${game.start.replace('T', ' ')}:00`,
    location: game.plaats,
    awayioc: iocOf(game.uit),
    homeioc: iocOf(game.thuis),
    away_team: standingOf(game.uit),
    home_team: standingOf(game.thuis),
    ...outcomeOf(game, sources),
  }))
}
