import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createConfirmToken, emailFromConfirmToken } from './confirm-token'

const HOUR = 60 * 60_000

describe('confirm token', () => {
  beforeEach(() => vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-key'))
  afterEach(() => vi.unstubAllEnvs())

  it('returns the address for 48 hours', () => {
    const token = createConfirmToken('fan@example.com', 0)
    expect(emailFromConfirmToken(token, 48 * HOUR - 1)).toBe('fan@example.com')
    expect(emailFromConfirmToken(token, 48 * HOUR)).toBeNull()
  })

  it('rejects a token with another address or another key', () => {
    const [, signature] = createConfirmToken('fan@example.com', 0).split('.')
    const forged = Buffer.from(JSON.stringify(['other@example.com', HOUR])).toString('base64url')
    expect(emailFromConfirmToken(`${forged}.${signature}`, 0)).toBeNull()

    const token = createConfirmToken('fan@example.com', 0)
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'other-key')
    expect(emailFromConfirmToken(token, 0)).toBeNull()
  })

  it.each(['', '.', 'abc', 'abc.def', 'a.b.c'])('rejects %j', (token) => {
    expect(emailFromConfirmToken(token)).toBeNull()
  })
})
