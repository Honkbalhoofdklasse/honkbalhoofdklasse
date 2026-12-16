type Window = { count: number; endsAt: number }

const windowsByKey = new Map<string, Window>()

export function clientIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}

export function isOverLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): boolean {
  for (const [other, { endsAt }] of windowsByKey) {
    if (now >= endsAt) windowsByKey.delete(other)
  }
  const current = windowsByKey.get(key) ?? { count: 0, endsAt: now + windowMs }
  if (current.count >= limit) return true
  windowsByKey.set(key, { ...current, count: current.count + 1 })
  return false
}

export function isRateLimited(ip: string, windowMs: number, now = Date.now()): boolean {
  return isOverLimit(ip, 1, windowMs, now)
}
