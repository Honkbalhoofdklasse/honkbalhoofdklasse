import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/shared/supabase/legacy'
import { createClient } from '@/shared/supabase/server'
import { type FinishedGame, clusterSeries } from '@/features/admin/domain/import-series'

export async function GET() {
  // Same guard as the POST in import-series.ts: only super admins may use the importer.
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data: admin } = await supabaseAdmin
    .from('admin_users')
    .select('is_super_admin')
    .eq('email', user.email)
    .single()
  if (!admin?.is_super_admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const [schedRes, { data: existing }] = await Promise.all([
    fetch('https://boxscore.stenwessel.nl/api/fetchschedule.php?competition=hb2026', {
      cache: 'no-store',
    }),
    supabaseAdmin
      .from('batting_stats')
      .select('series_week')
      .eq('season', 2026)
      .neq('series_week', 'season'),
  ])
  const allGames: Array<{ id: number; start: string; gamestatus: number }> =
    (await schedRes.json()).games ?? []
  const importedWeeks = new Set((existing ?? []).map((r) => r.series_week))

  const finished: FinishedGame[] = allGames
    .filter((g) => g.gamestatus === 2 || g.gamestatus === 3)
    .map((g) => ({ id: g.id, date: g.start.slice(0, 10) }))

  const series = clusterSeries(finished).map((c) => ({
    seriesDate: c.seriesDate,
    gameDates: [...new Set(c.games.map((g) => g.date))],
    gameCount: c.games.length,
    imported: importedWeeks.has(c.seriesDate),
    importing: false,
    result: null,
  }))

  return NextResponse.json({ series })
}
