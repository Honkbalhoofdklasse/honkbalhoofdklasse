import type { NextConfig } from 'next'
import { ROSTERS, slugify } from '../rosters/rosters-data'

type Redirect = Awaited<ReturnType<NonNullable<NextConfig['redirects']>>>[number]

const NEW_SITE = 'https://honkbalhoofdklasse.com'
const OLD_HOST = 'spel\\.honkbalhoofdklasse\\.com'

const SAME_PLACE = [
  '/',
  '/awards',
  '/compare',
  '/higher-lower',
  '/immaculate-grid',
  '/leaders',
  '/livescores',
  '/livestream',
  '/media',
  '/nieuws/:path*',
  '/notificaties',
  '/offline',
  '/partner-up',
  '/pick-em',
  '/pickle',
  '/postseason',
  '/rosters/:path*',
  '/schema',
  '/social',
  '/stand',
  '/teams/:path*',
  '/uitslagen',
]

const CLOSEST_MATCH: Record<string, string> = {
  '/holland-series': '/postseason',
  '/hs2026': '/postseason',
  '/win-the-series': '/spellen',
}

function toNewSite(source: string, path: string): Redirect {
  return {
    source,
    has: [{ type: 'host', value: OLD_HOST }],
    destination: `${NEW_SITE}${path}`,
    permanent: false,
  }
}

function playerRedirects(): Redirect[] {
  return Object.entries(ROSTERS).flatMap(([teamId, { players }]) =>
    players.map(({ name }) => {
      const slug = slugify(name)
      return toNewSite(`/players/${slug}`, `/rosters/${teamId}/${slug}`)
    }),
  )
}

export function oldPageRedirects(): Redirect[] {
  return [
    ...SAME_PLACE.map((path) => toNewSite(path, path)),
    ...Object.entries(CLOSEST_MATCH).map(([source, path]) => toNewSite(source, path)),
    ...playerRedirects(),
    toNewSite('/players/:slug', '/rosters'),
  ]
}
