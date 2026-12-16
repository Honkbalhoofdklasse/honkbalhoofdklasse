import type { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/shared/supabase/legacy'
import { escapeHtml } from '@/shared/text/escapeHtml'
import { emailFromConfirmToken } from './confirm-token'

const UNIQUE_VIOLATION = '23505'

function page(title: string, body: string, status = 200): Response {
  return new Response(
    `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
    <body style="font-family:system-ui,sans-serif;text-align:center;padding:60px 24px;background:#060e1b;color:#fff">
      <h1 style="font-size:26px">${title}</h1>
      ${body}
      <p><a href="https://honkbalhoofdklasse.com" style="color:#ff7a4d">Naar honkbalhoofdklasse.com</a></p>
    </body></html>`,
    {
      status,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    },
  )
}

const invalidLink = () =>
  page(
    'Deze link werkt niet meer',
    '<p>Meld je opnieuw aan op de site. Je krijgt dan een nieuwe link.</p><p lang="en">This link has expired. Please sign up again.</p>',
    400,
  )

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') ?? ''
  const email = emailFromConfirmToken(token)
  if (!email) return invalidLink()

  return page(
    'Nog één klik',
    `<p>Wil je mail van Honkbal Hoofdklasse op ${escapeHtml(email)}?</p><p lang="en">Confirm that you want our emails.</p>
      <form method="post" action="/api/subscribe/confirm">
        <input type="hidden" name="token" value="${escapeHtml(token)}">
        <button type="submit" style="margin:16px 0;padding:14px 28px;border:0;border-radius:8px;background:#b82c00;color:#fff;font:inherit;font-weight:700;cursor:pointer">Ja, zet me op de lijst</button>
      </form>`,
  )
}

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null)
  const email = emailFromConfirmToken(String(form?.get('token') ?? ''))
  if (!email) return invalidLink()

  const { error } = await supabaseAdmin.from('subscribers').insert({ email })
  if (error && error.code !== UNIQUE_VIOLATION) {
    console.error('[subscribe-confirm]', error.code)
    return page('Dat lukte niet', '<p>Probeer het over een paar minuten nog een keer.</p>', 500)
  }

  return page(
    'Je staat op de lijst',
    '<p>Je krijgt een mail bij een nieuwe puzzel en als er een wedstrijd begint. Afmelden kan onderaan elke mail.</p><p lang="en">You are on the list. You can unsubscribe in every email.</p>',
  )
}
