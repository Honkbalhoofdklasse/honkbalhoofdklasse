import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

const usePathname = vi.fn()
vi.mock('next/navigation', () => ({ usePathname }))
const { default: SiteShell } = await import('./SiteShell')

const show = (path: string) => {
  usePathname.mockReturnValue(path)
  render(
    <SiteShell header={<p>menu</p>} footer={<p>voettekst</p>}>
      <p>pagina</p>
    </SiteShell>,
  )
}
afterEach(cleanup)

it.each(['/admin', '/admin/photos'])('leaves the site menu and footer out on %s', (path) => {
  show(path)
  expect(screen.getByText('pagina')).toBeTruthy()
  expect(screen.queryByText('menu')).toBeNull()
  expect(screen.queryByText('voettekst')).toBeNull()
})

it.each(['/', '/stand', '/administratie'])('keeps them on %s', (path) => {
  show(path)
  expect(screen.getByText('menu')).toBeTruthy()
  expect(screen.getByText('voettekst')).toBeTruthy()
})
