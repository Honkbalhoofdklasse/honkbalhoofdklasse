import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto'

const VALID_FOR_MS = 48 * 60 * 60_000

function signature(payload: string): Buffer {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured')
  const signingKey = Buffer.from(hkdfSync('sha256', secret, '', 'subscribe-confirmation', 32))
  return createHmac('sha256', signingKey).update(payload).digest()
}

export function createConfirmToken(email: string, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify([email, now + VALID_FOR_MS])).toString('base64url')
  return `${payload}.${signature(payload).toString('base64url')}`
}

export function emailFromConfirmToken(token: string, now = Date.now()): string | null {
  const [payload, given, ...rest] = token.split('.')
  if (!payload || !given || rest.length > 0) return null

  const expected = signature(payload)
  const received = Buffer.from(given, 'base64url')
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null

  const [email, expiresAt] = JSON.parse(Buffer.from(payload, 'base64url').toString()) as [
    string,
    number,
  ]
  return now < expiresAt ? email : null
}
