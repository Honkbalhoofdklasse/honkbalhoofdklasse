import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { CSSProperties } from 'react'
import { getAdminUser } from '@/features/admin/api/admin-user'
import honkloper from '@/features/admin/assets/honkloper.webp'
import AdminShell from '@/features/admin/components/AdminShell'
import { hasPermission } from '@/features/admin/domain/permissions'
import { ADMIN_SECTIONS } from '@/features/admin/domain/sections'

export default async function AdminHomeScreen() {
  const admin = await getAdminUser()
  if (!admin) redirect('/admin/login')

  const sections = Object.values(ADMIN_SECTIONS).filter((s) => hasPermission(admin, s.permission))

  return (
    <AdminShell
      title="Beheer"
      intro={`Ingelogd als ${admin.name ?? admin.email}`}
      photo={honkloper}
      focus="45% 30%"
      links={[]}
    >
      {sections.length === 0 && (
        <p className="bh-message">
          Je account staat op de lijst, maar je hebt nog nergens toegang. Vraag Gijs of Louie.
        </p>
      )}
      <div className="bh-cards">
        {sections.map(({ href, label, intro, photo, focus }) => (
          <Link
            key={href}
            href={href}
            className="bh-card"
            style={{ '--focus': focus } as CSSProperties}
          >
            <Image src={photo} alt="" fill sizes="(min-width: 821px) 590px, 100vw" />
            <span>
              <strong>{label}</strong>
              {intro}
            </span>
          </Link>
        ))}
      </div>
    </AdminShell>
  )
}
