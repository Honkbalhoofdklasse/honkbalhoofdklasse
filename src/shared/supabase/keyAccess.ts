type KeyAccess = 'public' | 'secret' | 'unknown'

function legacyRole(key: string): unknown {
  try {
    return JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString()).role
  } catch {
    return undefined
  }
}

export function keyAccess(key: string): KeyAccess {
  if (key.startsWith('sb_publishable_')) return 'public'
  if (key.startsWith('sb_secret_')) return 'secret'
  const role = legacyRole(key)
  if (role === 'anon') return 'public'
  if (role === 'service_role') return 'secret'
  return 'unknown'
}

export function assertKeysNotSwapped(env: Record<string, string | undefined>): void {
  if (keyAccess(env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '') === 'secret')
    throw new Error('NEXT_PUBLIC_SUPABASE_ANON_KEY holds a secret key and would be published')
  if (keyAccess(env.SUPABASE_SERVICE_ROLE_KEY ?? '') === 'public')
    throw new Error('SUPABASE_SERVICE_ROLE_KEY holds a public key, the server needs the secret key')
}
