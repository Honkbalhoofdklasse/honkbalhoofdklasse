import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAdminUser } from '@/features/admin/api/admin-user'
import { hasPermission, type Permission } from '@/features/admin/domain/permissions'

type Props = { permission: Permission; children: React.ReactNode }

export default async function AdminGate({ permission, children }: Props) {
  const admin = await getAdminUser()
  if (!admin) redirect('/admin/login')
  if (hasPermission(admin, permission)) return <>{children}</>

  return (
    <div className="min-h-screen bg-[#06101e] flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="font-display font-800 text-white uppercase text-lg mb-2">Geen toegang</h1>
        <p className="font-display font-700 text-sm text-[var(--muted)] mb-6">
          Je account heeft geen rechten voor dit onderdeel.
        </p>
        <Link
          href="/admin"
          className="font-display font-700 text-xs text-[var(--accent)] uppercase tracking-wider"
        >
          ← Terug naar admin
        </Link>
      </div>
    </div>
  )
}
