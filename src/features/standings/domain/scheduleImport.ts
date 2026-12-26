import { IOC_TO_TEAM, TEAM_LOGOS, TEAM_NAMES, TEAM_SHORT } from '@/shared/teams/teams'
import type { SteGame } from './sync'

export type KnownGame = {
  id: number
  external_id: string | number
  status: string
  game_date: string | null
  game_time: string | null
}

const IMPORT_HOUR_UTC = 4
const CRON_INTERVAL_MINUTES = 2
const START = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/

export function isImportRound(nowMs: number): boolean {
  const now = new Date(nowMs)
  return now.getUTCHours() === IMPORT_HOUR_UTC && now.getUTCMinutes() < CRON_INTERVAL_MINUTES
}

function toRow(game: SteGame, season: number) {
  const [, date, time] = START.exec(game.start) ?? []
  const home = IOC_TO_TEAM[game.homeioc]
  const away = IOC_TO_TEAM[game.awayioc]
  if (!date || !time || !home || !away || home === away) return null
  if (game.gamestatus < 0 || !date.startsWith(String(season))) return null
  return {
    external_id: String(game.id),
    season,
    game_date: date,
    game_time: time,
    home_team_id: home,
    away_team_id: away,
    home_team_name: TEAM_NAMES[home],
    away_team_name: TEAM_NAMES[away],
    home_short: TEAM_SHORT[home],
    away_short: TEAM_SHORT[away],
    home_logo: TEAM_LOGOS[home],
    away_logo: TEAM_LOGOS[away],
    venue: game.location,
    status: 'scheduled',
  }
}

export type NewGame = NonNullable<ReturnType<typeof toRow>>

export function planImport(source: SteGame[], known: KnownGame[], season: number) {
  const byId = new Map(known.map((game) => [String(game.external_id), game]))
  const inserts: NewGame[] = []
  const moves: { id: number; patch: { game_date: string; game_time: string } }[] = []
  for (const game of source) {
    const row = toRow(game, season)
    if (!row) continue
    const existing = byId.get(row.external_id)
    if (!existing) inserts.push(row)
    else if (
      existing.status === 'scheduled' &&
      (existing.game_date !== row.game_date || existing.game_time !== row.game_time)
    ) {
      moves.push({ id: existing.id, patch: { game_date: row.game_date, game_time: row.game_time } })
    }
  }
  return { inserts, moves }
}
