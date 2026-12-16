import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAdminUser } from '@/features/admin/api/admin-user'
import AdminShell from '@/features/admin/components/AdminShell'
import { hasPermission } from '@/features/admin/domain/permissions'
import { ADMIN_SECTIONS, type AdminSection } from '@/features/admin/domain/sections'

type Props = { section: AdminSection; children: React.ReactNode }

export default async function AdminGate({ section, children }: Props) {
  const admin = await getAdminUser()
  if (!admin) redirect('/admin/login')

  const { label, intro, permission, photo, focus } = ADMIN_SECTIONS[section]
  const links = Object.values(ADMIN_SECTIONS).filter((s) => hasPermission(admin, s.permission))

  if (!hasPermission(admin, permission)) {
    return (
      <AdminShell
        title="Geen toegang"
        intro={`Je account mag niet bij ${label}. Vraag Gijs of Louie om toegang.`}
        photo={photo}
        focus={focus}
        links={[]}
      >
        <p>
          <Link href="/admin" className="bh-button quiet">
            Terug naar het overzicht
          </Link>
        </p>
      </AdminShell>
    )
  }

  return (
    <AdminShell
      title={label}
      intro={intro}
      photo={photo}
      focus={focus}
      links={links.map(({ href, label }) => ({ href, label }))}
    >
      {children}
    </AdminShell>
  )
}
