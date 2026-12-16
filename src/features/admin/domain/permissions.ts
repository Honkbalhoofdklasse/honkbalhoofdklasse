export type Permission = 'can_photos' | 'can_analytics' | 'can_livestream' | 'is_super_admin'

type Grants = Record<Permission, boolean | null>

export function hasPermission(admin: Grants, permission: Permission): boolean {
  return admin.is_super_admin === true || admin[permission] === true
}
