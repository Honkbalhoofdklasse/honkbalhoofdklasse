export type Permission = 'can_photos' | 'can_analytics' | 'can_livestream'

type Grants = Record<Permission | 'is_super_admin', boolean | null>

export function hasPermission(admin: Grants, permission: Permission): boolean {
  return admin.is_super_admin === true || admin[permission] === true
}
