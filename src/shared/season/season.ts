import { supabaseAdmin } from '@/shared/supabase/legacy'

const FIRST_SEASON = 2026

export function seasonOf(nowMs: number): number {
  return Number(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric' }).format(
      nowMs,
    ),
  )
}

export async function latestSeasonWithGames(): Promise<number> {
  const { data } = await supabaseAdmin
    .from('games')
    .select('season')
    .order('season', { ascending: false })
    .limit(1)
  return data?.[0]?.season ?? FIRST_SEASON
}
