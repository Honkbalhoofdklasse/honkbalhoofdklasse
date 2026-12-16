import AdminGate from '@/features/admin/components/AdminGate'
import StatsImportScreen from '@/features/admin/screens/StatsImportScreen'

export default function StatsImportPage() {
  return (
    <AdminGate section="stats">
      <StatsImportScreen />
    </AdminGate>
  )
}
