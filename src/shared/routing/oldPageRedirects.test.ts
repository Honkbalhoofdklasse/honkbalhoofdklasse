import { readdirSync } from 'node:fs'
import { unstable_getResponseFromNextConfig } from 'next/experimental/testing/server'
import { describe, expect, it } from 'vitest'
import nextConfig from '../../../next.config'

const OLD_HOST = 'spel.honkbalhoofdklasse.com'
const NEW_SITE = 'https://honkbalhoofdklasse.com'
const KEPT_SECTIONS = ['admin', 'analytics', 'franchise']

async function visit(path: string, host = OLD_HOST) {
  const response = await unstable_getResponseFromNextConfig({
    url: `https://${host}${path}`,
    nextConfig,
    headers: { host },
  })
  return { status: response.status, location: response.headers.get('location') }
}

const oldPages = readdirSync('src/app', { recursive: true, encoding: 'utf8' })
  .filter((file) => /(^|\/)page\.tsx$/.test(file))
  .map((file) => `/${file.replace(/\/?page\.tsx$/, '')}`)
  .map((route) => route.replace(/\[\w+\]/g, 'example'))
  .filter((route) => !KEPT_SECTIONS.includes(route.split('/')[1]))

describe('old pages on the spel host', () => {
  it('finds the pages to check', () => {
    expect(oldPages).toContain('/stand')
    expect(oldPages).toContain('/rosters/example/example')
  })

  it.each(oldPages)('sends %s to the new site with a temporary redirect', async (path) => {
    const { status, location } = await visit(path)
    expect(status).toBe(307)
    expect(new URL(location ?? '').origin).toBe(NEW_SITE)
  })

  it.each([
    ['/', '/'],
    ['/stand', '/stand'],
    ['/uitslagen', '/uitslagen'],
    ['/rosters', '/rosters'],
    ['/rosters/neptunus', '/rosters/neptunus'],
    ['/rosters/hcaw/jesse-aussems', '/rosters/hcaw/jesse-aussems'],
    ['/teams/uvv', '/teams/uvv'],
    ['/nieuws/een-artikel', '/nieuws/een-artikel'],
    ['/pick-em', '/pick-em'],
    ['/leaders?q=perez', '/leaders?q=perez'],
  ])('keeps the same place for %s', async (from, to) => {
    expect((await visit(from)).location).toBe(`${NEW_SITE}${to}`)
  })

  it.each([
    ['/players/jesse-aussems', '/rosters/hcaw/jesse-aussems'],
    ['/players/onbekende-speler', '/rosters'],
    ['/holland-series', '/postseason'],
    ['/hs2026', '/postseason'],
    ['/win-the-series', '/spellen'],
  ])('sends %s to its closest match', async (from, to) => {
    expect((await visit(from)).location).toBe(`${NEW_SITE}${to}`)
  })
})

describe('everything else keeps working', () => {
  it.each([
    '/api/pick-em',
    '/api/livescores',
    '/admin',
    '/admin/photos',
    '/admin/auth/callback?code=x',
    '/analytics',
    '/_next/static/chunks/main.js',
    '/_next/image?url=x&w=64&q=75',
    '/franchise',
    '/franchise/auth',
    '/franchise/game.html',
    '/icon.png',
    '/favicon.ico',
    '/HonkbalWidget.js',
    '/sw.js',
    '/gtag.js',
    '/icons/icon-192.png',
    '/manifest.webmanifest',
    '/robots.txt',
    '/sitemap.xml',
    '/llms.txt',
  ])('leaves %s alone', async (path) => {
    expect(await visit(path)).toEqual({ status: 200, location: null })
  })

  it.each([
    'honkbalhoofdklasse-git-feat.vercel.app',
    'localhost:3000',
    'honkbalhoofdklasse.com',
    'spelxhonkbalhoofdklasse.com',
  ])('does not redirect on %s', async (host) => {
    expect(await visit('/stand', host)).toEqual({ status: 200, location: null })
  })
})
