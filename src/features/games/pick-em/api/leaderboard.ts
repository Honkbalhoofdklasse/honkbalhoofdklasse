import { type NextRequest, NextResponse } from 'next/server'
import { latestSeasonWithGames } from '@/shared/season/season'
import { supabaseAdmin } from '@/shared/supabase/legacy'
import { isNicknameAllowed } from '../domain/nicknameFilter'

const PAGE_SIZE = 1000

type Pick = { user_token: string; nickname: string; game_id: number; picked_team_id: string }

// Supabase returns at most 1000 rows per request
async function loadPicks(gameIds: number[]): Promise<Pick[]> {
  const picks: Pick[] = []
  for (;;) {
    const { data, error } = await supabaseAdmin
      .from('pickem_picks')
      .select('user_token, nickname, game_id, picked_team_id')
      .in('game_id', gameIds)
      .order('user_token')
      .order('game_id')
      .range(picks.length, picks.length + PAGE_SIZE - 1)
    if (error) throw error
    picks.push(...data)
    if (data.length < PAGE_SIZE) return picks
  }
}

export async function GET(req: NextRequest) {
  const viewerToken = req.nextUrl.searchParams.get('token')
  const { data: games } = await supabaseAdmin
    .from('games')
    .select('id, home_team_id, away_team_id, home_score, away_score, status')
    .eq('season', await latestSeasonWithGames())
    .eq('status', 'final')

  const finalGames = games ?? []

  const winners = new Map<number, string>()
  for (const g of finalGames) {
    if (g.home_score == null || g.away_score == null) continue
    if (g.home_score > g.away_score) winners.set(g.id, g.home_team_id)
    else if (g.away_score > g.home_score) winners.set(g.id, g.away_team_id)
  }

  const finalIds = finalGames.map((g) => g.id)
  if (!finalIds.length) return NextResponse.json([])

  let picks: Pick[]
  try {
    picks = await loadPicks(finalIds)
  } catch (error) {
    console.error('[pick-em]', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }

  const userMap = new Map<string, { nickname: string; correct: number; total: number }>()
  for (const pick of picks) {
    if (!userMap.has(pick.user_token)) {
      userMap.set(pick.user_token, { nickname: pick.nickname, correct: 0, total: 0 })
    }
    const entry = userMap.get(pick.user_token)!
    entry.total++
    const winner = winners.get(pick.game_id)
    if (winner && winner === pick.picked_team_id) entry.correct++
  }

  // Names that fail the filter (or were stored before it existed) stay off the public list
  const leaderboard = Array.from(userMap.entries())
    .filter(([, u]) => isNicknameAllowed(u.nickname))
    .map(([token, u]) => ({
      isMe: viewerToken !== null && token === viewerToken,
      nickname: u.nickname,
      correct: u.correct,
      total: u.total,
      pct: u.total > 0 ? Math.round((u.correct / u.total) * 100) : 0,
    }))
    .sort((a, b) => b.correct - a.correct || b.pct - a.pct)
    .map((entry, index) => ({ rank: index + 1, ...entry }))

  return NextResponse.json(leaderboard)
}
