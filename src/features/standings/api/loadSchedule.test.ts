import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadSchedule } from './loadSchedule'

const sharedGame = {
  id: 1,
  start: '2027-04-01T19:30',
  uit: 'UVV',
  thuis: 'HCAW',
  us: 3,
  ts: 13,
  soort: 'rs',
  plaats: 'Bussum',
  af: false,
}
const reserveGame = { id: 9, gamestatus: 0 }

function stubSources(sources: Record<string, unknown>) {
  vi.stubGlobal('fetch', async (url: string) => {
    const match = Object.entries(sources).find(([part]) => url.includes(part))
    return match ? Response.json(match[1]) : new Response('', { status: 503 })
  })
}

const shared = {
  '/data/wedstrijden.json': [sharedGame],
  '/live.json': { games: {} },
  '/uitslagen.json': {},
}
const reserve = { 'fetchschedule.php': { games: [reserveGame] } }

describe('loadSchedule', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('reads the shared data first', async () => {
    stubSources({ ...shared, ...reserve })
    expect(await loadSchedule(2027)).toMatchObject({ source: 'shared', games: [{ id: 1 }] })
  })
  it.each(Object.keys(shared))('uses the reserve when %s is missing', async (missing) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const partial = Object.fromEntries(Object.entries(shared).filter(([path]) => path !== missing))
    stubSources({ ...partial, ...reserve })
    expect(await loadSchedule(2027)).toEqual({ source: 'reserve', games: [reserveGame] })
  })
  it('uses the reserve when the season is not in the shared data', async () => {
    stubSources({ ...shared, ...reserve })
    expect(await loadSchedule(2028)).toMatchObject({ source: 'reserve' })
  })
  it('fails when both sources are down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    stubSources({})
    await expect(loadSchedule(2027)).rejects.toThrow('503')
  })
})
