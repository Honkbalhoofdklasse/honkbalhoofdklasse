import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const getAdminUser = vi.fn()
vi.mock('@/features/admin/api/admin-user', () => ({ getAdminUser }))
vi.mock('next/image', () => ({ default: () => null }))
vi.mock('next/navigation', () => ({
  usePathname: () => '/admin/photos',
  useRouter: () => ({ push: vi.fn() }),
  redirect: (path: string) => {
    throw new Error(`redirect ${path}`)
  },
}))

const { default: AdminGate } = await import('./AdminGate')
const gate = () => AdminGate({ section: 'photos', children: <p>Spelerslijst</p> })
const menu = () => screen.queryAllByRole('navigation').flatMap((nav) => [...nav.children])

beforeEach(() => vi.resetAllMocks())
afterEach(() => {
  document.body.innerHTML = ''
})

it('sends a visitor without a session to the login page', async () => {
  getAdminUser.mockResolvedValue(null)
  await expect(gate()).rejects.toThrow('redirect /admin/login')
})

it('hides the screen from an admin without the permission', async () => {
  getAdminUser.mockResolvedValue({ can_livestream: true, is_super_admin: false })
  render(await gate())
  expect(screen.getByRole('heading', { name: 'Geen toegang' })).toBeTruthy()
  expect(screen.queryByText('Spelerslijst')).toBeNull()
})

it('shows the screen and only the sections the admin may open', async () => {
  getAdminUser.mockResolvedValue({ can_photos: true, can_livestream: true })
  render(await gate())
  expect(screen.getByText('Spelerslijst')).toBeTruthy()
  expect(menu().map((link) => link.textContent)).toEqual(["Foto's", 'Streams'])
  expect(menu()[0].getAttribute('aria-current')).toBe('page')
})

it('shows every section to a super admin', async () => {
  getAdminUser.mockResolvedValue({ is_super_admin: true })
  render(await gate())
  expect(menu()).toHaveLength(5)
})
