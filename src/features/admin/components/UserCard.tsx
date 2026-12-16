import type { AdminUser } from '@/features/admin/api/admin-user'
import { hasPermission, type Permission } from '@/features/admin/domain/permissions'
import { TEAM_IDS, TEAM_NAMES } from '@/shared/teams/teams'

const PERMISSIONS: { key: Permission; label: string }[] = [
  { key: 'can_photos', label: "Foto's" },
  { key: 'can_livestream', label: 'Streams' },
  { key: 'can_analytics', label: 'Analytics' },
  { key: 'is_super_admin', label: 'Alles, ook gebruikers' },
]

type Props = {
  user: AdminUser
  saving: boolean
  onChange: (key: Permission | 'stream_team', value: boolean | string | null) => void
  onRemove: () => void
}

export default function UserCard({ user, saving, onChange, onRemove }: Props) {
  return (
    <li className="bh-panel bh-user">
      <div className="bh-user-head">
        <div>
          <b>{user.name ?? user.email}</b>
          {user.name && <small>{user.email}</small>}
        </div>
        <button
          type="button"
          className="bh-link danger"
          aria-label={`${user.email} weghalen`}
          onClick={onRemove}
        >
          Weghalen
        </button>
      </div>
      {PERMISSIONS.map(({ key, label }) => (
        <label key={key} className="bh-switch">
          {label}
          <input
            type="checkbox"
            checked={hasPermission(user, key)}
            disabled={saving || (user.is_super_admin && key !== 'is_super_admin')}
            onChange={(e) => onChange(key, e.target.checked)}
          />
        </label>
      ))}
      {user.can_livestream && !user.is_super_admin && (
        <label className="bh-user-club">
          Streams van
          <select
            value={user.stream_team ?? ''}
            disabled={saving}
            onChange={(e) => onChange('stream_team', e.target.value || null)}
            className="bh-input"
          >
            <option value="">alle clubs</option>
            {TEAM_IDS.map((id) => (
              <option key={id} value={id}>
                {TEAM_NAMES[id]}
              </option>
            ))}
          </select>
        </label>
      )}
    </li>
  )
}
