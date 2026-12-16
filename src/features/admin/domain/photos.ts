import { ROSTERS } from '@/shared/rosters/rosters-data'

export type PhotoType = 'banner' | 'headshot'
export type RosterPlayer = { name: string; teamId: string }

export const STATIC_PLAYERS: RosterPlayer[] = Object.entries(ROSTERS)
  .flatMap(([teamId, roster]) => roster.players.map((p) => ({ name: p.name, teamId })))
  .sort((a, b) => a.name.localeCompare(b.name))

export type PlayerPhoto = {
  player_name: string
  banner_url: string | null
  headshot_url: string | null
  banner_focal_x: number | null
  banner_focal_y: number | null
  banner_size_kb: number | null
  headshot_size_kb: number | null
}

export function photoOf(photos: PlayerPhoto[], name: string): PlayerPhoto | null {
  return photos.find((p) => p.player_name.toLowerCase() === name.toLowerCase()) ?? null
}

export function hasPhoto(photo: PlayerPhoto | null): boolean {
  return Boolean(photo?.banner_url || photo?.headshot_url)
}

export function findPlayers(players: RosterPlayer[], teamId: string | null, search: string) {
  const term = search.trim().toLowerCase()
  if (term) return players.filter((p) => p.name.toLowerCase().includes(term))
  return teamId ? players.filter((p) => p.teamId === teamId) : []
}
