import type { AdminUser } from '@/features/admin/api/admin-user'
import { supabaseAdmin } from '@/shared/supabase/legacy'

type StreamEditor = Pick<AdminUser, 'is_super_admin' | 'stream_team'>

export async function mayEditGameStream(
  editor: StreamEditor,
  gameId: number | null,
): Promise<boolean> {
  if (editor.is_super_admin || !editor.stream_team) return true
  if (gameId === null) return false

  const { data: game } = await supabaseAdmin
    .from('games')
    .select('home_team_id')
    .eq('id', gameId)
    .maybeSingle()
  return game?.home_team_id === editor.stream_team
}

export async function mayEditStream(editor: StreamEditor, streamId: number): Promise<boolean> {
  if (editor.is_super_admin || !editor.stream_team) return true

  const { data: stream } = await supabaseAdmin
    .from('streams')
    .select('game_id')
    .eq('id', streamId)
    .maybeSingle()
  return mayEditGameStream(editor, stream?.game_id ?? null)
}
