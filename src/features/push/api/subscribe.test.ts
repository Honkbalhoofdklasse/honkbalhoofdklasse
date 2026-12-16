import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const afterResponse: (() => Promise<unknown>)[] = []
const findSubscriber = vi.fn()
const insert = vi.fn()
const sendMail = vi.fn()

vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (task: () => Promise<unknown>) => afterResponse.push(task),
}))
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: sendMail }
  },
}))
vi.mock('@/shared/supabase/legacy', () => ({
  supabaseAdmin: {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: findSubscriber }) }), insert }),
  },
}))

const { POST } = await import('./subscribe')
const confirm = await import('./subscribe-confirm')

let visitor = 0
const signUp = (email: unknown, ip = `10.0.0.${++visitor}`) =>
  POST(
    new NextRequest('http://localhost/api/subscribe', {
      method: 'POST',
      headers: { 'x-forwarded-for': ip },
      body: JSON.stringify({ email }),
    }),
  )
const runAfterResponse = () => Promise.all(afterResponse.splice(0).map((task) => task()))
const mailedToken = () => sendMail.mock.calls[0][0].html.match(/confirm\?token=([\w.-]+)/)[1]
const confirmUrl = 'http://localhost/api/subscribe/confirm'
const pressConfirm = (token: string) =>
  confirm.POST(
    new NextRequest(confirmUrl, { method: 'POST', body: new URLSearchParams({ token }) }),
  )

beforeEach(() => {
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-key')
  vi.stubEnv('RESEND_API_KEY', 'resend-key')
  findSubscriber.mockResolvedValue({ data: null, error: null })
  sendMail.mockResolvedValue({ error: null })
  insert.mockResolvedValue({ error: null })
})
afterEach(() => {
  afterResponse.length = 0
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

describe('mail sign-up', () => {
  it('puts an address on the list only after the confirm button', async () => {
    expect((await signUp(' New@Example.com ')).status).toBe(200)
    await runAfterResponse()
    expect(sendMail.mock.calls[0][0].to).toBe('new@example.com')
    expect(insert).not.toHaveBeenCalled()

    const token = mailedToken()
    const opened = await confirm.GET(new NextRequest(`${confirmUrl}?token=${token}`))
    expect(opened.status).toBe(200)
    expect(insert).not.toHaveBeenCalled()

    expect((await pressConfirm(token)).status).toBe(200)
    expect(insert).toHaveBeenCalledWith({ email: 'new@example.com' })
  })

  it('answers the same for a known and an unknown address and mails only the unknown one', async () => {
    const unknown = await signUp('unknown@example.com')
    await runAfterResponse()
    findSubscriber.mockResolvedValue({ data: { id: 1 }, error: null })
    const known = await signUp('known@example.com')
    await runAfterResponse()

    expect(known.status).toBe(unknown.status)
    expect(await known.json()).toEqual(await unknown.json())
    expect(sendMail).toHaveBeenCalledTimes(1)
  })

  it('mails one address at most three times a day and keeps the answer the same', async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const res = await signUp('victim@example.com')
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ ok: true })
    }
    await runAfterResponse()
    expect(sendMail).toHaveBeenCalledTimes(3)
  })

  it('stops a visitor after five attempts', async () => {
    const statuses: number[] = []
    for (let attempt = 0; attempt < 6; attempt++) {
      statuses.push((await signUp(`fan${attempt}@example.com`, '10.9.9.9')).status)
    }
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429])
  })

  it.each(['', 'fan', 'fan@', 42, null, `${'a'.repeat(250)}@example.com`])(
    'rejects %j',
    async (email) => {
      expect((await signUp(email)).status).toBe(400)
      expect(afterResponse).toHaveLength(0)
    },
  )
})

describe('confirm page', () => {
  it('refuses an invalid link', async () => {
    expect((await confirm.GET(new NextRequest(`${confirmUrl}?token=a.b`))).status).toBe(400)
    expect((await pressConfirm('a.b')).status).toBe(400)
    expect(insert).not.toHaveBeenCalled()
  })

  it('is fine with confirming twice and reports a database failure', async () => {
    await signUp('twice@example.com')
    await runAfterResponse()
    insert.mockResolvedValue({ error: { code: '23505' } })
    expect((await pressConfirm(mailedToken())).status).toBe(200)

    vi.spyOn(console, 'error').mockImplementation(() => {})
    insert.mockResolvedValue({ error: { code: '42501' } })
    expect((await pressConfirm(mailedToken())).status).toBe(500)
  })
})
