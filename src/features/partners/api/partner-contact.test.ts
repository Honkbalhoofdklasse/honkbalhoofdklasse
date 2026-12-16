import { NextRequest } from 'next/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const sendMail = vi.fn()
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: sendMail }
  },
}))
vi.mock('@/shared/supabase/legacy', () => ({
  supabaseAdmin: { from: () => ({ insert: async () => ({ error: null }) }) },
}))

const { POST } = await import('./partner-contact')

beforeEach(() => {
  vi.stubEnv('RESEND_API_KEY', 'resend-key')
  vi.stubEnv('TELEGRAM_BOT_TOKEN', '')
})
afterEach(() => vi.unstubAllEnvs())

it('keeps the text of the visitor out of the confirmation and in the internal mail', async () => {
  const lead = {
    name: 'Naam www.spam.example',
    company: 'Bedrijf www.spam.example',
    email: 'target@example.com',
    phone: '0612345678',
    message: 'Bericht www.spam.example',
  }
  const res = await POST(
    new NextRequest('http://localhost/api/partner-contact', {
      method: 'POST',
      body: JSON.stringify(lead),
    }),
  )
  expect(res.status).toBe(200)

  const mails = sendMail.mock.calls.map(([mail]) => mail)
  const confirmation = mails.find((mail) => mail.to === lead.email)
  const internal = mails.find((mail) => mail.to !== lead.email)
  for (const typed of Object.values(lead)) {
    expect(confirmation.subject + confirmation.html).not.toContain(typed)
    expect(internal.html).toContain(typed)
  }
})
