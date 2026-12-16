import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

const script = readFileSync('public/HonkbalWidget.js', 'utf8')

const team = { season: 2027, team_id: 'neptunus', wins: 2, losses: 1, win_pct: 0.667 }
const game = {
  game_date: '2027-04-02',
  game_time: '19:30:00',
  home_team_id: 'hcaw',
  away_team_id: 'neptunus',
  home_score: 3,
  away_score: 8,
}
const data = {
  latestVersion: 2,
  season: 2027,
  standings: [{ ...team, games_played: 3 }],
  recent: [game],
  upcoming: [game],
  live: [],
}

type Answer = { status: number; body: unknown }

function runWidget(widgetFamily: string, { status, body }: Answer) {
  const texts: string[] = []
  const urls: string[] = []
  return new Promise<{ texts: string[]; urls: string[]; link: unknown }>((resolve) => {
    class Stack {
      url: unknown
      addText(text: string) {
        texts.push(text)
        return { centerAlignText() {} }
      }
      addStack() {
        return new Stack()
      }
      addImage() {
        return {}
      }
      addSpacer() {}
      setPadding() {}
      layoutHorizontally() {}
      layoutVertically() {}
      centerAlignContent() {}
    }
    const Color = Object.assign(class {}, { white: () => ({}), red: () => ({}) })
    class Request {
      response = { statusCode: status }
      constructor(url: string) {
        urls.push(url)
      }
      loadJSON = async () => body
      loadImage = async () => ({})
    }
    const files = {
      cacheDirectory: () => '/cache',
      joinPath: (...parts: string[]) => parts.join('/'),
      fileExists: () => false,
      createDirectory() {},
      writeImage() {},
    }
    runInNewContext(script, {
      Color,
      Request,
      ListWidget: Stack,
      Size: class {},
      Font: { systemFont() {}, boldSystemFont() {}, blackSystemFont() {} },
      FileManager: { local: () => files },
      config: { widgetFamily, runsInWidget: true },
      Script: { setWidget: (widget: Stack) => resolve({ texts, urls, link: widget.url }) },
    })
  })
}

describe('HonkbalWidget.js', () => {
  it('holds no database address and no key', () => {
    expect(script).not.toMatch(/supabase|eyJ|sb_publishable|sb_secret/i)
  })

  it.each([
    ['small', 'Neptunus'],
    ['medium', 'STAND 2027'],
    ['large', 'STAND 2027'],
  ])('fills the %s widget from the site', async (family, expected) => {
    const { texts, urls } = await runWidget(family, { status: 200, body: data })
    expect(texts).toContain(expected)
    expect(texts.join()).not.toContain('Nieuwe versie')
    const addresses = urls.filter((url) => !url.startsWith('https://res.cloudinary.com/'))
    expect(addresses).toEqual(['https://honkbalhoofdklasse.com/api/widget'])
  })

  it.each(['small', 'medium', 'large'])('tells the %s widget about a newer script', async (f) => {
    const { texts, link } = await runWidget(f, { status: 200, body: { ...data, latestVersion: 3 } })
    expect(texts.at(-1)).toBe('Nieuwe versie van deze widget: tik hier')
    expect(link).toBe('https://honkbalhoofdklasse.com/HonkbalWidget.js')
  })

  it('says so when the site has no data', async () => {
    const { texts } = await runWidget('large', { status: 503, body: { error: 'unavailable' } })
    expect(texts.join()).toContain('De gegevens zijn even niet beschikbaar')
  })
})
