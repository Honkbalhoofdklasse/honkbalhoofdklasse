import { NextResponse } from 'next/server'
import { fetchGameBoxscore, fetchSchedule } from '@/shared/knbsb/scraper'
import { seasonOf } from '@/shared/season/season'
import { supabase } from '@/shared/supabase/legacy'

function mapTeam(label: string): string | null {
  const l = (label ?? '').toLowerCase()
  if (l.includes('neptunus')) return 'neptunus'
  if (l.includes('pirate') || l.includes('amsterdam')) return 'pirates'
  if (l.includes('kinheim')) return 'kinheim'
  if (l.includes('hcaw')) return 'hcaw'
  if (l.includes('twin') || l.includes('oosterhout')) return 'twins'
  if (l.includes('pionier')) return 'pioniers'
  if (l.includes('uvv')) return 'uvv'
  return null
}
function mapTeamFromIoc(ioc: string): string | null {
  const map: Record<string, string> = {
    TWI: 'twins',
    NEP: 'neptunus',
    HCA: 'hcaw',
    KIN: 'kinheim',
    PIO: 'pioniers',
    PIR: 'pirates',
    UVV: 'uvv',
    AMS: 'pirates',
  }
  return map[ioc] ?? null
}
function getTeamId(game: Record<string, unknown>, side: 'home' | 'away'): string | null {
  const teamObj = game[`${side}_team`] as Record<string, string> | undefined
  const labelKey = side === 'home' ? 'homelabel' : 'awaylabel'
  const iocKey = side === 'home' ? 'homeioc' : 'awayioc'
  return (
    (teamObj ? mapTeam(teamObj.teamlabel ?? '') : null) ??
    mapTeamFromIoc((game[iocKey] as string) ?? '') ??
    mapTeam((game[labelKey] as string) ?? '')
  )
}
function calcScore(boxScore: Record<string, unknown>, teamId: string): number {
  const teamData = boxScore[teamId] as Record<string, unknown[]> | undefined
  if (!teamData) return 0
  const seen: Record<string, boolean> = {}
  let runs = 0
  for (const players of Object.values(teamData)) {
    if (!Array.isArray(players)) continue
    for (const p of players as Record<string, unknown>[]) {
      const key = `${p.firstname}_${p.lastname}`
      if (!seen[key]) {
        seen[key] = true
        runs += (p.r as number) || 0
      }
    }
  }
  return runs
}

export async function GET() {
  try {
    const today = new Date().toISOString().split('T')[0]

    const season = seasonOf(Date.now())
    const schedData = await fetchSchedule(season)
    const allGames = schedData.games ?? []

    const liveGameIds = allGames
      .filter((g) => String(g.gamestatus) === '1')
      .map((g) => ({ id: String(g.id), game: g }))

    const liveBoxscores: Record<string, unknown> = {}
    await Promise.all(
      liveGameIds.map(async ({ id }) => {
        try {
          const bs = await fetchGameBoxscore(id, season)
          liveBoxscores[id] = bs
        } catch {}
      }),
    )

    const live = liveGameIds.map(({ id, game: g }) => {
      const bs = liveBoxscores[id] as Record<string, unknown> | undefined
      let homeScore: number | null = null
      let awayScore: number | null = null
      if (bs?.boxScore && bs?.gameData) {
        const boxScore = bs.boxScore as Record<string, unknown>
        const gd = bs.gameData as Record<string, unknown>
        homeScore = calcScore(boxScore, String(gd.homeid))
        awayScore = calcScore(boxScore, String(gd.awayid))
      }
      const statusText = String(g.gamestatustext ?? '')
      const stMatch = statusText.match(/^([TB])(\d+)$/)
      const inning = stMatch ? parseInt(stMatch[2]) : 1
      const isBottom = stMatch ? stMatch[1] === 'B' : false
      const outs = Number(g.outs ?? 0)
      const runner1 = Number(g.runner1 ?? 0) > 0
      const runner2 = Number(g.runner2 ?? 0) > 0
      const runner3 = Number(g.runner3 ?? 0) > 0
      return {
        id,
        gameDate: g.start ? String(g.start).split(' ')[0] : '',
        gameTime: g.start ? (String(g.start).split(' ')[1] ?? null) : null,
        homeId: getTeamId(g, 'home'),
        awayId: getTeamId(g, 'away'),
        status: 'live',
        homeScore,
        awayScore,
        inning,
        isBottom,
        outs,
        runner1,
        runner2,
        runner3,
      }
    })

    const [{ data: finishedRows }, { data: upcomingRows }, { data: standingsRows }] =
      await Promise.all([
        supabase
          .from('games')
          .select(
            'external_id, game_date, game_time, home_team_id, away_team_id, home_score, away_score',
          )
          .eq('status', 'final')
          .order('game_date', { ascending: false })
          .order('game_time', { ascending: false })
          .limit(8),
        supabase
          .from('games')
          .select('external_id, game_date, game_time, home_team_id, away_team_id')
          .eq('status', 'scheduled')
          .gte('game_date', today)
          .order('game_date', { ascending: true })
          .order('game_time', { ascending: true })
          .limit(10),
        supabase
          .from('standings')
          .select('team_id, wins, losses')
          .eq('season', new Date().getFullYear()),
      ])

    const finished = (finishedRows ?? []).map((g) => ({
      id: g.external_id,
      gameDate: g.game_date,
      gameTime: g.game_time,
      homeId: g.home_team_id,
      awayId: g.away_team_id,
      status: 'final',
      homeScore: g.home_score,
      awayScore: g.away_score,
    }))

    const upcoming = (upcomingRows ?? []).map((g) => ({
      id: g.external_id,
      gameDate: g.game_date,
      gameTime: g.game_time,
      homeId: g.home_team_id,
      awayId: g.away_team_id,
      status: 'scheduled',
      homeScore: null,
      awayScore: null,
    }))

    const standings: Record<string, { wins: number; losses: number }> = {}
    for (const s of standingsRows ?? []) {
      standings[s.team_id] = { wins: s.wins, losses: s.losses }
    }

    return NextResponse.json(
      {
        live,
        finished,
        upcoming,
        standings,
        updatedAt: new Date().toISOString(),
      },
      { headers: { 'Cache-Control': 'public, s-maxage=20, stale-while-revalidate=40' } },
    )
  } catch (err) {
    console.error('[livescores]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
