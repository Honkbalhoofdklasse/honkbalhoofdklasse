import { beforeEach, describe, expect, it, vi } from 'vitest'

const upsert = vi.fn()
const sendNotification = vi.fn()
vi.mock('web-push', () => ({ default: { setVapidDetails: vi.fn(), sendNotification } }))
vi.mock('@/shared/supabase/legacy', () => ({ supabaseAdmin: { from: () => ({ upsert }) } }))

const { POST } = await import('./push-subscribe')
const { sendToTeams } = await import('./send-to-teams')

const keys = { p256dh: 'BNc-abc_123=', auth: 'k8J_x-1==' }
const subscribe = (endpoint: unknown, teamIds?: unknown) =>
  POST(
    new Request('http://localhost/api/push/subscribe', {
      method: 'POST',
      body: JSON.stringify({ subscription: { endpoint, expirationTime: null, keys }, teamIds }),
    }),
  )

beforeEach(() => {
  vi.resetAllMocks()
  upsert.mockResolvedValue({ error: null })
})

describe('push sign-up', () => {
  it.each([
    'https://web.push.apple.com/QGuQyavXutnMH',
    'https://fcm.googleapis.com/fcm/send/abc:def',
    'https://updates.push.services.mozilla.com/wpush/v2/gAAAA',
    'https://wns2-par02p.notify.windows.com/w/?token=BQYAAA',
  ])('accepts %s', async (endpoint) => {
    expect((await subscribe(endpoint, ['hcaw'])).status).toBe(200)
    expect(upsert).toHaveBeenCalledWith(
      { endpoint, p256dh: keys.p256dh, auth: keys.auth, team_ids: ['hcaw'] },
      { onConflict: 'endpoint' },
    )
  })

  it.each([
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://example.com/fcm.googleapis.com',
    'https://fcm.googleapis.com.example.com/x',
    'https://evilpush.apple.com/x',
    'https://fcm.googleapis.com@example.com/x',
    'https://fcm.googleapis.com:8443/x',
    'https://169.254.169.254/latest/meta-data',
    'https://localhost/x',
    'not a url',
    42,
    undefined,
  ])('rejects %s', async (endpoint) => {
    expect((await subscribe(endpoint)).status).toBe(400)
    expect(upsert).not.toHaveBeenCalled()
  })

  it('rejects unknown teams', async () => {
    expect((await subscribe('https://web.push.apple.com/x', ['yankees'])).status).toBe(400)
  })

  it('never sends to a stored address outside the push services', async () => {
    const row = { p256dh: 'p', auth: 'a', team_ids: [] }
    await sendToTeams(['hcaw'], { title: 't', body: 'b', icon: 'i', url: '/', tag: 'x' }, [
      { endpoint: 'https://web.push.apple.com/x', ...row },
      { endpoint: 'https://internal.example.com/x', ...row },
    ])
    expect(sendNotification).toHaveBeenCalledTimes(1)
    expect(sendNotification.mock.calls[0][0].endpoint).toBe('https://web.push.apple.com/x')
  })
})
