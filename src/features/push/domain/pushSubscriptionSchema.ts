import { z } from 'zod'
import { TEAM_IDS } from '@/shared/teams/teams'

const PUSH_HOSTS = ['fcm.googleapis.com', 'android.googleapis.com', 'jmt17.google.com']
const PUSH_HOST_SUFFIXES = ['.push.apple.com', '.push.services.mozilla.com', '.notify.windows.com']

export function isPushServiceUrl(endpoint: string): boolean {
  if (!URL.canParse(endpoint)) return false
  const url = new URL(endpoint)
  if (url.protocol !== 'https:' || url.port || url.username || url.password) return false
  return (
    PUSH_HOSTS.includes(url.hostname) ||
    PUSH_HOST_SUFFIXES.some((suffix) => url.hostname.endsWith(suffix))
  )
}

const base64url = z.string().regex(/^[\w-]+={0,2}$/)

export const pushSubscriptionSchema = z.object({
  subscription: z.object({
    endpoint: z.string().max(2000).refine(isPushServiceUrl),
    keys: z.object({ p256dh: base64url.max(200), auth: base64url.max(100) }),
  }),
  teamIds: z.array(z.enum(TEAM_IDS)).max(TEAM_IDS.length).nullish(),
})

export const pushEndpointSchema = z.object({ endpoint: z.string().min(1).max(2000) })
