import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/shared/supabase/legacy'
import { pushEndpointSchema, pushSubscriptionSchema } from '../domain/pushSubscriptionSchema'

const invalidSubscription = () =>
  NextResponse.json({ error: 'Invalid subscription' }, { status: 400 })

export async function POST(req: Request) {
  const parsed = pushSubscriptionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return invalidSubscription()
  const { subscription, teamIds } = parsed.data

  const { error } = await supabaseAdmin.from('push_subscriptions').upsert(
    {
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      team_ids: teamIds ?? [],
    },
    { onConflict: 'endpoint' },
  )

  if (error) {
    console.error('[push-subscribe]', error.code)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: Request) {
  const parsed = pushEndpointSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return invalidSubscription()
  await supabaseAdmin.from('push_subscriptions').delete().eq('endpoint', parsed.data.endpoint)
  return NextResponse.json({ ok: true })
}
