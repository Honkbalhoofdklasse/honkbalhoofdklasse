import { NextResponse } from 'next/server'
import { supabase } from '@/shared/supabase/legacy'

const LATEST_WIDGET_VERSION = 2
const GAME = 'game_date, game_time, home_team_id, away_team_id, home_score, away_score'
const CACHE = { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' }

const todayInAmsterdam = () => new Date().toLocaleDateString('sv', { timeZone: 'Europe/Amsterdam' })

export async function GET() {
  const [standings, recent, upcoming, live] = await Promise.all([
    supabase
      .from('standings')
      .select('season, team_id, wins, losses, win_pct, games_played')
      .order('season', { ascending: false })
      .order('wins', { ascending: false })
      .order('win_pct', { ascending: false })
      .limit(20),
    supabase
      .from('games')
      .select(GAME)
      .eq('status', 'final')
      .order('game_date', { ascending: false })
      .order('game_time', { ascending: false })
      .limit(3),
    supabase
      .from('games')
      .select(GAME)
      .eq('status', 'scheduled')
      .gte('game_date', todayInAmsterdam())
      .order('game_date', { ascending: true })
      .order('game_time', { ascending: true })
      .limit(3),
    supabase.from('games').select(GAME).eq('status', 'live'),
  ])

  const error = standings.error ?? recent.error ?? upcoming.error ?? live.error
  if (error) {
    console.error('widget data unavailable', error)
    return NextResponse.json({ error: 'Widget data is unavailable' }, { status: 503 })
  }

  const season = standings.data?.[0]?.season ?? null
  return NextResponse.json(
    {
      latestVersion: LATEST_WIDGET_VERSION,
      season,
      standings: standings.data?.filter((team) => team.season === season),
      recent: recent.data,
      upcoming: upcoming.data,
      live: live.data,
    },
    { headers: CACHE },
  )
}
