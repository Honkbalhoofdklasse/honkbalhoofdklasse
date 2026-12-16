import { describe, expect, it } from 'vitest'
import { assertKeysNotSwapped, keyAccess } from './keyAccess'

const legacyKey = (role: string) =>
  ['header', Buffer.from(JSON.stringify({ role })).toString('base64url'), 'signature'].join('.')

describe('keyAccess', () => {
  it.each([
    ['sb_publishable_example', 'public'],
    ['sb_secret_example', 'secret'],
    [legacyKey('anon'), 'public'],
    [legacyKey('service_role'), 'secret'],
    ['placeholder', 'unknown'],
    ['', 'unknown'],
  ])('reads %s as %s', (key, access) => expect(keyAccess(key)).toBe(access))
})

describe('assertKeysNotSwapped', () => {
  const check = (publicKey?: string, secretKey?: string) => () =>
    assertKeysNotSwapped({
      NEXT_PUBLIC_SUPABASE_ANON_KEY: publicKey,
      SUPABASE_SERVICE_ROLE_KEY: secretKey,
    })

  it('accepts legacy keys, new keys, a mix and placeholders', () => {
    expect(check(legacyKey('anon'), legacyKey('service_role'))).not.toThrow()
    expect(check('sb_publishable_example', 'sb_secret_example')).not.toThrow()
    expect(check('sb_publishable_example', legacyKey('service_role'))).not.toThrow()
    expect(check('placeholder', 'placeholder')).not.toThrow()
    expect(check()).not.toThrow()
  })

  it.each(['sb_secret_example', legacyKey('service_role')])(
    'refuses a secret key in the public variable without repeating it',
    (key) => {
      expect(check(key, 'placeholder')).toThrow('NEXT_PUBLIC_SUPABASE_ANON_KEY')
      expect(check(key, 'placeholder')).not.toThrow(key)
    },
  )

  it.each(['sb_publishable_example', legacyKey('anon')])(
    'refuses a public key in the secret variable',
    (key) => expect(check('placeholder', key)).toThrow('SUPABASE_SERVICE_ROLE_KEY'),
  )
})
