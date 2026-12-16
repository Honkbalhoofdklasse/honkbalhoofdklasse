import AdminGate from '@/features/admin/components/AdminGate'
import UsersScreen from '@/features/admin/screens/UsersScreen'

export default function UsersPage() {
  return (
    <AdminGate section="users">
      <UsersScreen />
    </AdminGate>
  )
}
