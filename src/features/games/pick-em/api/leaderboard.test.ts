import { NextRequest } from 'next/server'
import { expect, it, vi } from 'vitest'

const GAMES = 126
const PLAYERS = 20
const MAX_ROWS = 1000

const games = Array.from({ length: GAMES }, (_, id) => ({
  id,
  home_team_id: 'home',
  away_team_id: 'away',
  home_score: 3,
  away_score: 1,
  status: 'final',
}))
const picks = Array.from({ length: PLAYERS }, (_, player) =>
  games.map((game) => ({
    user_token: `player-${player}`,
    nickname: `Speler ${player}`,
    game_id: game.id,
    picked_team_id: 'home',
  })),
).flat()

const picksQuery = {
  select: () => picksQuery,
  in: () => picksQuery,
  order: () => picksQuery,
  range: async (from: number, to: number) => ({
    data: picks.slice(from, Math.min(to + 1, from + MAX_ROWS)),
    error: null,
  }),
}
const gamesQuery = {
  select: () => gamesQuery,
  eq: (column: string) => (column === 'status' ? Promise.resolve({ data: games }) : gamesQuery),
}

vi.mock('@/shared/season/season', () => ({ latestSeasonWithGames: async () => 2027 }))
vi.mock('@/shared/supabase/legacy', () => ({
  supabaseAdmin: { from: (table: string) => (table === 'games' ? gamesQuery : picksQuery) },
}))

const { GET } = await import('./leaderboard')

it('counts every pick when there are more than one request can return', async () => {
  const leaderboard = await (await GET(new NextRequest('http://localhost/'))).json()
  expect(leaderboard).toHaveLength(PLAYERS)
  expect(leaderboard.every((entry: { total: number }) => entry.total === GAMES)).toBe(true)
})
