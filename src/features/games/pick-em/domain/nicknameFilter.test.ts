import { describe, expect, it } from 'vitest'
import { isNicknameAllowed } from './nicknameFilter'

describe('isNicknameAllowed', () => {
  it('accepts ordinary nicknames', () => {
    for (const name of [
      'Alex',
      'UVVFan29',
      'Mp#11',
      'Bradley Verwoest',
      'El flaco',
      'Poepjesman',
      'Lulu',
      'Dick',
      'Nazih',
      'Petering',
      'Catering Kees',
      'Pikachu',
      'Rizvić',
      'Neptunus 4ever',
      'Sander_88',
    ]) {
      expect(isNicknameAllowed(name), name).toBe(true)
    }
  })

  it('blocks swearing and slurs, also glued to other words', () => {
    for (const name of ['kanker', 'Kankerlijer', 'FUCKFACE', 'tyfuslijer', 'hoerenjong', 'kutkop']) {
      expect(isNicknameAllowed(name), name).toBe(false)
    }
  })

  it('blocks digits, spaces, accents and repeated letters used to hide a word', () => {
    for (const name of ['k4nk3r', 'k a n k e r', 'f.u.c.k', 'fuuuuck', 'kánker', 'N1gg3r']) {
      expect(isNicknameAllowed(name), name).toBe(false)
    }
  })

  it('blocks short words only when they stand alone', () => {
    expect(isNicknameAllowed('lul')).toBe(false)
    expect(isNicknameAllowed('Dikke lul')).toBe(false)
    expect(isNicknameAllowed('nazi')).toBe(false)
  })

  it('blocks hate codes, links and fake staff names', () => {
    for (const name of ['1488', 'www.spam.nl', 'kijk op site.com', 'https://x', 'Admin', 'KNBSB']) {
      expect(isNicknameAllowed(name), name).toBe(false)
    }
  })
})
