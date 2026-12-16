import highFive from '@/features/admin/assets/high-five.webp'
import neptunus from '@/features/admin/assets/neptunus.webp'
import pirates from '@/features/admin/assets/pirates.webp'
import profiel from '@/features/admin/assets/profiel.webp'
import zonsondergang from '@/features/admin/assets/zonsondergang.webp'
import type { Permission } from '@/features/admin/domain/permissions'

export const ADMIN_SECTIONS = {
  photos: {
    href: '/admin/photos',
    label: "Foto's",
    intro: 'Portretten en banners van alle spelers.',
    permission: 'can_photos',
    photo: profiel,
    focus: '50% 20%',
  },
  streams: {
    href: '/admin/streams',
    label: 'Streams',
    intro: 'Zet de link erbij, dan gaat de stream vanzelf live.',
    permission: 'can_livestream',
    photo: pirates,
    focus: '50% 35%',
  },
  analytics: {
    href: '/admin/analytics',
    label: 'Analytics',
    intro: 'Hoe mensen de site vinden via Google.',
    permission: 'can_analytics',
    photo: zonsondergang,
    focus: '50% 40%',
  },
  stats: {
    href: '/admin/stats-import',
    label: 'Stats',
    intro: 'Haal per serie de stats op.',
    permission: 'is_super_admin',
    photo: neptunus,
    focus: '50% 30%',
  },
  users: {
    href: '/admin/users',
    label: 'Gebruikers',
    intro: 'Wie er in het beheer mag, en waarbij.',
    permission: 'is_super_admin',
    photo: highFive,
    focus: '50% 40%',
  },
} as const satisfies Record<
  string,
  {
    href: string
    label: string
    intro: string
    permission: Permission
    photo: unknown
    focus: string
  }
>

export type AdminSection = keyof typeof ADMIN_SECTIONS
