import { supabaseAdmin } from '@/shared/supabase/legacy'
import { type KnownGame, planImport } from '../domain/scheduleImport'
import { loadSchedule } from './loadSchedule'

export async function importSchedule(season: number) {
  const { games } = await loadSchedule(season)

  const { data, error } = await supabaseAdmin
    .from('games')
    .select('id, external_id, status, game_date, game_time')
    .eq('season', season)
  if (error) throw error

  const { inserts, moves } = planImport(games, (data ?? []) as KnownGame[], season)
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
