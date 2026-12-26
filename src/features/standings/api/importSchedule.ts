import { supabaseAdmin } from '@/shared/supabase/legacy'
import { type KnownGame, planImport } from '../domain/scheduleImport'
import { BASE_URL, competitionOf, type SteGame } from '../domain/sync'

export async function importSchedule(season: number) {
  const res = await fetch(`${BASE_URL}/fetchschedule.php?competition=${competitionOf(season)}`, {
    cache: 'no-store',
  })
  if (res.status === 404) return { inserted: 0, moved: 0 }
  if (!res.ok) throw new Error(`Schedule fetch failed: ${res.status}`)
  const source: SteGame[] = (await res.json())?.games ?? []

  const { data, error } = await supabaseAdmin
    .from('games')
    .select('id, external_id, status, game_date, game_time')
    .eq('season', season)
  if (error) throw error

  const { inserts, moves } = planImport(source, (data ?? []) as KnownGame[], season)
  if (inserts.length > 0) {
    const { error: insertError } = await supabaseAdmin.from('games').insert(inserts)
    if (insertError) throw insertError
  }
  for (const { id, patch } of moves) {
    const { error: moveError } = await supabaseAdmin.from('games').update(patch).eq('id', id)
    if (moveError) throw moveError
  }
  return { inserted: inserts.length, moved: moves.length }
}
