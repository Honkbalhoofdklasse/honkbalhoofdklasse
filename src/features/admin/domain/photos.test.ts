import { describe, expect, it } from 'vitest'
import { findPlayers, hasPhoto, photoOf, type PlayerPhoto } from './photos'

const players = [
  { name: 'Jan de Boer', teamId: 'hcaw' },
  { name: 'Piet Jansen', teamId: 'uvv' },
]
const photo = { player_name: 'JAN DE BOER', banner_url: null, headshot_url: 'x' } as PlayerPhoto

describe('player photos', () => {
  it('shows nobody until a club is chosen or a name is typed', () => {
    expect(findPlayers(players, null, ' ')).toEqual([])
    expect(findPlayers(players, 'uvv', '')).toEqual([players[1]])
  })

  it('searches every club, also when a club is chosen', () => {
    expect(findPlayers(players, 'uvv', 'JAN')).toEqual(players)
  })

  it('matches a photo to a player without looking at capitals', () => {
    expect(photoOf([photo], 'Jan de Boer')).toBe(photo)
    expect(hasPhoto(photoOf([photo], 'Jan de Boer'))).toBe(true)
    expect(hasPhoto(photoOf([photo], 'Piet Jansen'))).toBe(false)
  })
})
