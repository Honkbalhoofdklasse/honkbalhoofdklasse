// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { sanitizeArticleHtml } from './sanitizeArticleHtml'

const ARTICLE =
  '<h2>Kop</h2><p>Tekst met <strong>nadruk</strong> en <a href="https://example.com">een link</a>.</p>' +
  '<ul><li>punt</li></ul><blockquote>citaat</blockquote>' +
  '<figure><img src="https://res.cloudinary.com/x.jpg" alt="Foto" /><figcaption>Bij</figcaption></figure>'

describe('sanitizeArticleHtml', () => {
  it('keeps the normal markup of an article', () => {
    expect(sanitizeArticleHtml(ARTICLE)).toBe(ARTICLE)
  })

  it('handles an article without content', () => {
    expect(sanitizeArticleHtml(null)).toBe('')
  })

  it.each([
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    '<<x>img src=x onerror=alert(1)>',
    '<img src="x" onerror="alert(1)"',
    '<a href="javascript:alert(1)">x</a>',
    '<a href="java&#10;script:alert(1)">x</a>',
    '<img src="data:image/svg+xml,<svg onload=alert(1)>">',
    '<svg><script>alert(1)</script></svg>',
    '<math><mtext><style><img src=x onerror=alert(1)></style></mtext></math>',
    '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
    '<p style="position:fixed" onclick="alert(1)">x</p>',
    '<form action="https://evil.example"><input name="wachtwoord"></form>',
  ])('leaves nothing that can run or load in %s', (html) => {
    const body = new DOMParser().parseFromString(sanitizeArticleHtml(html), 'text/html').body
    expect(body.querySelector('script,svg,math,style,iframe,form,input')).toBeNull()
    for (const element of body.querySelectorAll('*')) {
      for (const { name, value } of element.attributes) {
        expect(['href', 'src', 'alt', 'width', 'height']).toContain(name)
        expect(value).not.toMatch(/^\s*(javascript|data):/i)
      }
    }
  })
})
