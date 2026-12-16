import { describe, expect, it } from 'vitest'
import { isOverLimit, isRateLimited } from './rateLimitByIp'

describe('isRateLimited', () => {
  it('allows the first request and blocks a second inside the window', () => {
    expect(isRateLimited('1.1.1.1', 1000, 0)).toBe(false)
    expect(isRateLimited('1.1.1.1', 1000, 500)).toBe(true)
  })

  it('allows again after the window', () => {
    expect(isRateLimited('2.2.2.2', 1000, 0)).toBe(false)
    expect(isRateLimited('2.2.2.2', 1000, 1000)).toBe(false)
  })
})

describe('isOverLimit', () => {
  it('counts per key and starts over after the window', () => {
    const attempt = (key: string, now: number) => isOverLimit(key, 2, 1000, now)
    expect([attempt('a', 0), attempt('a', 1), attempt('a', 2)]).toEqual([false, false, true])
    expect(attempt('b', 2)).toBe(false)
    expect(attempt('a', 1000)).toBe(false)
  })

  it('keeps a long window when a shorter one is checked in between', () => {
    expect(isOverLimit('long', 1, 10_000, 0)).toBe(false)
    expect(isOverLimit('short', 1, 10, 5000)).toBe(false)
    expect(isOverLimit('long', 1, 10_000, 5001)).toBe(true)
  })
})
