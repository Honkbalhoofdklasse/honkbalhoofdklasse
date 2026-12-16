import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)
vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'sb_publishable_example')

const { GET } = await import('./widgetRoute')

const standings = [
  { season: 2027, team_id: 'neptunus', wins: 2, losses: 0, win_pct: 1, games_played: 2 },
  { season: 2027, team_id: 'hcaw', wins: 0, losses: 2, win_pct: 0, games_played: 2 },
  { season: 2026, team_id: 'pirates', wins: 30, losses: 5, win_pct: 0.857, games_played: 35 },
]
const game = { game_date: '2027-04-02', home_team_id: 'hcaw', away_team_id: 'neptunus' }

const requested = () => fetchMock.mock.calls.map(([url]) => new URL(String(url)))
const gamesWith = (status: string) =>
  requested().find((url) => url.searchParams.get('status') === `eq.${status}`)?.searchParams

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-04-02T22:30:00Z') })
  fetchMock.mockReset().mockImplementation(async (url: unknown) => {
    const rows = String(url).includes('/standings') ? standings : [game]
    return Response.json(rows)
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('gives the widget the newest season, three results, three games and what is live', async () => {
  const res = await GET()
  expect(await res.json()).toEqual({
    latestVersion: 2,
    season: 2027,
    standings: standings.slice(0, 2),
    recent: [game],
    upcoming: [game],
    live: [game],
  })
  expect(res.headers.get('Cache-Control')).toContain('s-maxage=60')
  expect(gamesWith('final')?.get('limit')).toBe('3')
  expect(gamesWith('scheduled')?.get('limit')).toBe('3')
  expect(gamesWith('live')).toBeDefined()
})

it('counts from today in the Netherlands', async () => {
  await GET()
  expect(gamesWith('scheduled')?.get('game_date')).toBe('gte.2027-04-03')
})

it('answers 503 without the reason when the database refuses', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  fetchMock.mockImplementation(async () =>
    Response.json({ message: 'Invalid API key' }, { status: 401 }),
  )
  const res = await GET()
  expect(res.status).toBe(503)
  expect(await res.json()).toEqual({ error: 'Widget data is unavailable' })
})

it('asks for the same version as the published widget script', async () => {
  const script = readFileSync('public/HonkbalWidget.js', 'utf8')
  const { latestVersion } = await (await GET()).json()
  expect(script).toContain(`const WIDGET_VERSION = ${latestVersion}\n`)
})
