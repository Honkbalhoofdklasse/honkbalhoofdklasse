import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

const getAdminUser = vi.fn()
vi.mock('@/features/admin/api/admin-user', () => ({ getAdminUser }))
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`redirect ${path}`)
  },
}))

const { default: AdminGate } = await import('./AdminGate')
const gate = () => AdminGate({ permission: 'can_photos', children: <p>Foto&apos;s beheren</p> })

beforeEach(() => vi.resetAllMocks())

it('sends a visitor without a session to the login page', async () => {
  getAdminUser.mockResolvedValue(null)
  await expect(gate()).rejects.toThrow('redirect /admin/login')
})

it('hides the screen from an admin without the permission', async () => {
  getAdminUser.mockResolvedValue({ can_photos: false, is_super_admin: false })
  render(await gate())
  expect(screen.getByRole('heading', { name: 'Geen toegang' })).toBeTruthy()
  expect(screen.queryByText("Foto's beheren")).toBeNull()
})

it('shows the screen to an admin with the permission', async () => {
  getAdminUser.mockResolvedValue({ can_photos: true, is_super_admin: false })
  render(await gate())
  expect(screen.getByText("Foto's beheren")).toBeTruthy()
})
