import AdminGate from '@/features/admin/components/AdminGate'
import AnalyticsScreen from '@/features/admin/screens/AnalyticsScreen'

export default function AnalyticsPage() {
  return (
    <AdminGate permission="can_analytics">
      <AnalyticsScreen />
    </AdminGate>
  )
}
