import { afterEach, describe, expect, it, vi } from 'vitest'
import { isLocked } from './pick-em-rules'
import type { Game } from './types'

const game = (date: string, time: string | null) =>
  ({ game_date: date, game_time: time, status: 'scheduled' }) as Game

describe('isLocked', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('locks at the Dutch start time in summer, not two hours later', () => {
    vi.useFakeTimers()
    // 19:30 in the Netherlands on 9 April 2026 is 17:30 UTC
    vi.setSystemTime(new Date('2026-04-09T17:29:00Z'))
    expect(isLocked(game('2026-04-09', '19:30:00'))).toBe(false)
    vi.setSystemTime(new Date('2026-04-09T17:30:00Z'))
    expect(isLocked(game('2026-04-09', '19:30:00'))).toBe(true)
  })

  it('uses winter time outside the summer months', () => {
    vi.useFakeTimers()
    // 14:00 in the Netherlands on 7 November 2026 is 13:00 UTC
    vi.setSystemTime(new Date('2026-11-07T12:59:00Z'))
    expect(isLocked(game('2026-11-07', '14:00:00'))).toBe(false)
    vi.setSystemTime(new Date('2026-11-07T13:00:00Z'))
    expect(isLocked(game('2026-11-07', '14:00:00'))).toBe(true)
  })

  it('locks a game without a start time at the end of the day', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-04-09T21:58:00Z'))
    expect(isLocked(game('2026-04-09', null))).toBe(false)
    vi.setSystemTime(new Date('2026-04-09T21:59:00Z'))
    expect(isLocked(game('2026-04-09', null))).toBe(true)
  })

  it('locks a game that is no longer scheduled', () => {
    expect(isLocked({ ...game('2099-01-01', '12:00:00'), status: 'live' } as Game)).toBe(true)
  })
})
