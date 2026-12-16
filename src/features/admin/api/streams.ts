import { type NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/features/admin/api/require-admin'
import { mayEditGameStream, mayEditStream } from '@/features/admin/api/stream-ownership'
import {
  newStreamSchema,
  streamIdSchema,
  streamPatchSchema,
} from '@/features/admin/domain/stream-schemas'
import { supabaseAdmin } from '@/shared/supabase/legacy'

const invalidRequest = () => NextResponse.json({ error: 'Invalid request' }, { status: 400 })
const otherClub = () => NextResponse.json({ error: 'Forbidden' }, { status: 403 })

function databaseError(error: unknown) {
  console.error('[streams]', error)
  return NextResponse.json({ error: 'Internal error' }, { status: 500 })
}

export async function GET() {
  const { admin, denied } = await requireAdmin('can_livestream')
  if (denied) return denied

  const today = new Date().toISOString().split('T')[0]

  let gamesQuery = supabaseAdmin
    .from('games')
    .select('id, game_date, game_time, home_team_id, away_team_id, status')
    .gte('game_date', today)
    .in('status', ['scheduled', 'live'])
    .order('game_date', { ascending: true })
    .order('game_time', { ascending: true })
    .limit(30)

  if (admin.stream_team) {
    gamesQuery = gamesQuery.eq('home_team_id', admin.stream_team)
  }

  const [streamsRes, gamesRes] = await Promise.all([
    supabaseAdmin.from('streams').select('*').order('scheduled_at', { ascending: true }),
    gamesQuery,
  ])

  return NextResponse.json({
    streams: streamsRes.data ?? [],
    games: gamesRes.data ?? [],
  })
}

export async function POST(req: NextRequest) {
  const { admin, denied } = await requireAdmin('can_livestream')
  if (denied) return denied

  const parsed = newStreamSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return invalidRequest()
  if (!(await mayEditGameStream(admin, parsed.data.game_id))) return otherClub()

  const { data, error } = await supabaseAdmin
    .from('streams')
    .insert({ ...parsed.data, is_live: false })
    .select()
    .single()
  if (error) return databaseError(error)
  return NextResponse.json(data)
}

export async function PATCH(req: NextRequest) {
  const { admin, denied } = await requireAdmin('can_livestream')
  if (denied) return denied

  const parsed = streamPatchSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return invalidRequest()
  const { id, ...fields } = parsed.data
  if (!(await mayEditStream(admin, id))) return otherClub()

  const { error } = await supabaseAdmin.from('streams').update(fields).eq('id', id)
  if (error) return databaseError(error)
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const { admin, denied } = await requireAdmin('can_livestream')
  if (denied) return denied

  const parsed = streamIdSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return invalidRequest()
  if (!(await mayEditStream(admin, parsed.data.id))) return otherClub()

  const { error } = await supabaseAdmin.from('streams').delete().eq('id', parsed.data.id)
  if (error) return databaseError(error)
  return NextResponse.json({ ok: true })
}
