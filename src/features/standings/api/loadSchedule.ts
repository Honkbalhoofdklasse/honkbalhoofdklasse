import type { z } from 'zod'
import {
  sharedGamesSchema,
  sharedLiveSchema,
  sharedResultsSchema,
  toSchedule,
} from '../domain/sharedSchedule'
import { BASE_URL, competitionOf, type SteGame } from '../domain/sync'

const SHARED_URL = 'https://fotos.honkbalhoofdklasse.com/live'
const SHARED_TIMEOUT_MS = 8_000

export type LoadedSchedule = { source: 'shared' | 'reserve'; games: SteGame[] }

async function fetchShared<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const res = await fetch(`${SHARED_URL}${path}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(SHARED_TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`Shared data fetch failed: ${path} ${res.status}`)
  return schema.parse(await res.json())
}

async function loadShared(season: number): Promise<SteGame[]> {
  const [games, live, results] = await Promise.all([
    fetchShared('/data/wedstrijden.json', sharedGamesSchema),
    fetchShared('/live.json', sharedLiveSchema),
    fetchShared('/uitslagen.json', sharedResultsSchema),
  ])
  return toSchedule({ games, live, results }, season)
}

async function loadReserve(season: number): Promise<SteGame[]> {
  const res = await fetch(`${BASE_URL}/fetchschedule.php?competition=${competitionOf(season)}`, {
    cache: 'no-store',
  })
  if (res.status === 404) return []
  if (!res.ok) throw new Error(`Schedule fetch failed: ${res.status}`)
  return (await res.json())?.games ?? []
}

export async function loadSchedule(season: number): Promise<LoadedSchedule> {
  try {
    const games = await loadShared(season)
    if (games.length > 0) return { source: 'shared', games }
  } catch (err) {
    console.error('[schedule] shared data unavailable, using the reserve', err)
  }
  return { source: 'reserve', games: await loadReserve(season) }
}
