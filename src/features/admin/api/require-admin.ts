import { NextResponse } from 'next/server'
import { type AdminUser, getAdminUser } from '@/features/admin/api/admin-user'
import { hasPermission, type Permission } from '@/features/admin/domain/permissions'

type Access = { admin: AdminUser; denied: null } | { admin: null; denied: NextResponse }

export async function requireAdmin(permission: Permission): Promise<Access> {
  const admin = await getAdminUser()
  if (!admin) {
    return { admin: null, denied: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  if (!hasPermission(admin, permission)) {
    return { admin: null, denied: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }
  return { admin, denied: null }
}
