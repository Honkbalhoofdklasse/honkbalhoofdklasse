import AdminGate from '@/features/admin/components/AdminGate'
import AnalyticsScreen from '@/features/admin/screens/AnalyticsScreen'

export default function AdminAnalyticsPage() {
  return (
    <AdminGate permission="can_analytics">
      <AnalyticsScreen />
    </AdminGate>
  )
}
