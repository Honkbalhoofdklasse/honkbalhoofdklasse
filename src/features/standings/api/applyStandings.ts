import { supabaseAdmin } from '@/shared/supabase/legacy'
import { TEAM_COLORS, TEAM_LOGOS, TEAM_NAMES, TEAM_SHORT } from '@/shared/teams/teams'
import { type StandingRecord, standingsChanged } from '../domain/standingsChanged'

const newRowOf = (teamId: string, season: number) => ({
  team_id: teamId,
  season,
  team_name: TEAM_NAMES[teamId],
  short_name: TEAM_SHORT[teamId],
  logo_url: TEAM_LOGOS[teamId],
  primary_color: TEAM_COLORS[teamId],
  runs_scored: 0,
  runs_allowed: 0,
})

export async function applyStandings(
  teamBest: Record<string, StandingRecord>,
  season: number,
): Promise<number> {
  const { data: currentRows, error } = await supabaseAdmin
    .from('standings')
    .select('team_id, wins, losses, ties, games_played, games_behind')
    .eq('season', season)
  if (error || !currentRows) {
    console.error('[sync] standings unavailable', error)
    return 0
  }
  const currentByTeam = new Map(currentRows.map((row) => [row.team_id, row]))

  const changed = Object.entries(teamBest).filter(([teamId, next]) =>
    standingsChanged(currentByTeam.get(teamId), next),
  )
  const results = await Promise.allSettled(
    changed.map(([teamId, record]) => {
      const row = {
        ...record,
        win_pct: record.games_played > 0 ? record.wins / record.games_played : 0,
        updated_at: new Date().toISOString(),
      }
      const table = supabaseAdmin.from('standings')
      return currentByTeam.has(teamId)
        ? table.update(row).eq('team_id', teamId).eq('season', season)
        : table.insert({ ...newRowOf(teamId, season), ...row })
    }),
  )
  return results.filter((r) => r.status === 'fulfilled' && !r.value.error).length
}
