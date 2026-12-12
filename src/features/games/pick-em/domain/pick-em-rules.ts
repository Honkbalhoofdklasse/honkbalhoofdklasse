import { scheduledStartUtcMs } from '@/shared/dates/amsterdamStart'
import type { Game } from './types'
import { LONG_DAY_MONTH, formatGameDate, toLocalNoon } from '@/shared/dates/gameDate'

export function getWeekKey(dateStr: string) {
  const d = toLocalNoon(dateStr)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(d.setDate(diff))
  return monday.toISOString().split('T')[0]
}

export function fmtDate(dateStr: string) {
  return formatGameDate(dateStr, LONG_DAY_MONTH, 'nl-NL')
}

export function fmtTime(t: string | null) {
  return t ? t.slice(0, 5) : ''
}

export function isLocked(game: Game) {
  if (game.status !== 'scheduled') return true
  // game_time is Dutch wall-clock time, wherever the visitor is
  return Date.now() >= scheduledStartUtcMs(`${game.game_date} ${game.game_time ?? '23:59:00'}`)
}

export function getWinner(game: Game): string | null {
  if (game.status !== 'final' || game.home_score == null || game.away_score == null) return null
  if (game.home_score > game.away_score) return game.home_team_id
  if (game.away_score > game.home_score) return game.away_team_id
  return null
}
