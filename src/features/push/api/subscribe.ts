import { after, type NextRequest, NextResponse } from 'next/server'
import { sendSubscribeConfirmation } from '@/shared/email/email'
import { clientIp, isOverLimit } from '@/shared/http/rateLimitByIp'
import { supabaseAdmin } from '@/shared/supabase/legacy'
import { subscribeSchema } from '../domain/subscribeSchema'
import { createConfirmToken } from './confirm-token'

const SIGNUPS_PER_VISITOR = 5
const VISITOR_WINDOW_MS = 10 * 60_000
const MAILS_PER_ADDRESS = 3
const ADDRESS_WINDOW_MS = 24 * 60 * 60_000

async function mailConfirmationToNewAddress(email: string) {
  const { data: subscriber, error } = await supabaseAdmin
    .from('subscribers')
    .select('id')
    .eq('email', email)
    .maybeSingle()
  if (error) throw new Error(`subscriber lookup failed: ${error.code}`)
  if (!subscriber) await sendSubscribeConfirmation(email, createConfirmToken(email))
}

export async function POST(req: NextRequest) {
  if (isOverLimit(`subscribe-ip:${clientIp(req)}`, SIGNUPS_PER_VISITOR, VISITOR_WINDOW_MS)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  const parsed = subscribeSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
  }
  const { email } = parsed.data

  if (!isOverLimit(`subscribe-mail:${email}`, MAILS_PER_ADDRESS, ADDRESS_WINDOW_MS)) {
    after(() =>
      mailConfirmationToNewAddress(email).catch((error) => console.error('[subscribe]', error)),
    )
  }

  return NextResponse.json({ ok: true })
}

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get('email')
  const token = req.nextUrl.searchParams.get('token')

  if (!email || !token) {
    return new Response('<p>Ongeldige link.</p>', { headers: { 'content-type': 'text/html' } })
  }

  const { data } = await supabaseAdmin
    .from('subscribers')
    .select('id')
    .eq('email', email.toLowerCase())
    .eq('token', token)
    .maybeSingle()

  if (!data) {
    return new Response(
      '<html><body style="font-family:sans-serif;text-align:center;padding:60px"><h2>Already unsubscribed or invalid link.</h2></body></html>',
      { headers: { 'content-type': 'text/html' } },
    )
  }

  await supabaseAdmin.from('subscribers').delete().eq('id', data.id)

  return new Response(
    `<html><body style="font-family:sans-serif;text-align:center;padding:60px;background:#060e1b;color:#fff">
      <h2 style="color:#fe3d00">Unsubscribed</h2>
      <p>You will no longer receive notifications.</p>
      <a href="https://honkbalhoofdklasse.com" style="color:#fe3d00">Back to the website</a>
    </body></html>`,
    { headers: { 'content-type': 'text/html' } },
  )
}
